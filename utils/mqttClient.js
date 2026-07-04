"use strict";
const common_vendor = require("../common/vendor.js");
const utils_mqttConfig = require("./mqttConfig.js");
let socketTask = null;
let connected = false;
let connecting = false;
let manualDisconnect = false;
let packetId = 1;
let messageHandler = null;
let statusHandler = null;
let reconnectTimer = null;
let domainErrorShown = false;
let connSession = 0;
function utf8Encode(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 128) {
      bytes.push(c);
    } else if (c < 2048) {
      bytes.push(192 | c >> 6, 128 | c & 63);
    } else {
      bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
    }
  }
  return bytes;
}
function encodeString(str) {
  const body = utf8Encode(str);
  const buf = new Uint8Array(2 + body.length);
  buf[0] = body.length >> 8 & 255;
  buf[1] = body.length & 255;
  for (let i = 0; i < body.length; i++)
    buf[i + 2] = body[i];
  return buf;
}
function encodeRemainingLength(len) {
  const bytes = [];
  do {
    let b = len % 128;
    len = Math.floor(len / 128);
    if (len > 0)
      b |= 128;
    bytes.push(b);
  } while (len > 0);
  return bytes;
}
function concatArrays(arrays) {
  let total = 0;
  arrays.forEach((a) => {
    total += a.length;
  });
  const out = new Uint8Array(total);
  let offset = 0;
  arrays.forEach((a) => {
    out.set(a, offset);
    offset += a.length;
  });
  return out;
}
function buildConnectPacket(options) {
  const proto = encodeString("MQTT");
  const clientId = encodeString(options.clientId);
  const username = encodeString(options.username);
  const password = encodeString(options.password);
  const flags = 2 | 128 | 64;
  const keepalive = options.keepalive || 60;
  const variableTail = new Uint8Array(4);
  variableTail[0] = 4;
  variableTail[1] = flags;
  variableTail[2] = keepalive >> 8 & 255;
  variableTail[3] = keepalive & 255;
  const variable = concatArrays([proto, variableTail]);
  const payload = concatArrays([clientId, username, password]);
  const body = concatArrays([variable, payload]);
  const rem = encodeRemainingLength(body.length);
  const header = new Uint8Array(1 + rem.length);
  header[0] = 16;
  header.set(rem, 1);
  return concatArrays([header, body]).buffer;
}
function buildSubscribePacket(topic, qos) {
  const id = packetId++;
  const idBytes = new Uint8Array(2);
  idBytes[0] = id >> 8 & 255;
  idBytes[1] = id & 255;
  const topicBuf = encodeString(topic);
  const opts = new Uint8Array([qos & 3]);
  const body = concatArrays([idBytes, topicBuf, opts]);
  const rem = encodeRemainingLength(body.length);
  const header = new Uint8Array(1 + rem.length);
  header[0] = 130;
  header.set(rem, 1);
  return concatArrays([header, body]).buffer;
}
function buildPublishPacket(topic, message, qos) {
  const topicBuf = encodeString(topic);
  const msgBytes = utf8Encode(message);
  const msgBuf = new Uint8Array(msgBytes.length);
  msgBytes.forEach((b, i) => {
    msgBuf[i] = b;
  });
  let bodyParts = [topicBuf];
  let fixedHeader = 48 | (qos & 3) << 1;
  if (qos > 0) {
    const id = packetId++;
    const idBytes = new Uint8Array(2);
    idBytes[0] = id >> 8 & 255;
    idBytes[1] = id & 255;
    bodyParts.push(idBytes);
  }
  bodyParts.push(msgBuf);
  const body = concatArrays(bodyParts);
  const rem = encodeRemainingLength(body.length);
  const header = new Uint8Array(1 + rem.length);
  header[0] = fixedHeader;
  header.set(rem, 1);
  return concatArrays([header, body]).buffer;
}
function decodeRemainingLength(buffer, start) {
  let multiplier = 1;
  let value = 0;
  let pos = start;
  let encodedByte;
  do {
    encodedByte = buffer[pos++];
    value += (encodedByte & 127) * multiplier;
    multiplier *= 128;
  } while ((encodedByte & 128) !== 0);
  return { value, pos };
}
function decodeString(buffer, pos) {
  const len = (buffer[pos] << 8) + buffer[pos + 1];
  pos += 2;
  let str = "";
  for (let i = 0; i < len; i++)
    str += String.fromCharCode(buffer[pos + i]);
  return { str, pos: pos + len };
}
function handlePacket(buffer) {
  const data = new Uint8Array(buffer);
  const type = data[0] >> 4;
  const remain = decodeRemainingLength(data, 1);
  let pos = remain.pos;
  if (type === 2) {
    const returnCode = data[pos + 1];
    if (returnCode === 0) {
      connected = true;
      statusHandler && statusHandler("connected");
      utils_mqttConfig.mqttConfig.subscribeTopics.forEach(function(topic) {
        send(buildSubscribePacket(topic, 1));
        common_vendor.index.__f__("log", "at utils/mqttClient.js:165", "[MQTT] 已订阅:", topic);
      });
    } else {
      common_vendor.index.__f__("error", "at utils/mqttClient.js:168", "[MQTT] CONNACK 失败, code:", returnCode);
      statusHandler && statusHandler("error");
    }
    return;
  }
  if (type === 3) {
    const topic = decodeString(data, pos);
    pos = topic.pos;
    const qos = data[0] >> 1 & 3;
    if (qos > 0) {
      pos += 2;
    }
    let payload = "";
    for (let i = pos; i < data.length; i++) {
      payload += String.fromCharCode(data[i]);
    }
    let parsed = payload;
    try {
      parsed = JSON.parse(payload);
    } catch (e) {
    }
    messageHandler && messageHandler(topic.str, parsed);
  }
}
function send(buffer) {
  if (socketTask) {
    socketTask.send({ data: buffer });
  }
}
function getWsUrl() {
  return "wss://" + utils_mqttConfig.mqttConfig.host + ":" + utils_mqttConfig.mqttConfig.port + utils_mqttConfig.mqttConfig.path;
}
function scheduleReconnect() {
  if (manualDisconnect || reconnectTimer)
    return;
  reconnectTimer = setTimeout(function() {
    reconnectTimer = null;
    if (!manualDisconnect) {
      connectMqtt(messageHandler, statusHandler);
    }
  }, 5e3);
}
function closeSocket() {
  if (socketTask) {
    try {
      socketTask.close({});
    } catch (e) {
    }
    socketTask = null;
  }
  connecting = false;
  connected = false;
}
function connectMqtt(onMessage, onStatus) {
  if (connected && socketTask) {
    return socketTask;
  }
  if (connecting) {
    return socketTask;
  }
  messageHandler = onMessage;
  statusHandler = onStatus;
  manualDisconnect = false;
  connecting = true;
  connSession++;
  const session = connSession;
  onStatus && onStatus("connecting");
  const url = getWsUrl();
  const clientId = "app_" + Date.now();
  common_vendor.index.__f__("log", "at utils/mqttClient.js:243", "[MQTT] 开始连接:", url, "session:", session);
  socketTask = common_vendor.index.connectSocket({
    url,
    protocols: ["mqtt"],
    timeout: 15e3,
    success: function() {
      common_vendor.index.__f__("log", "at utils/mqttClient.js:250", "[MQTT] connectSocket 调用成功, session:", session);
    },
    fail: function(err) {
      if (session !== connSession)
        return;
      common_vendor.index.__f__("error", "at utils/mqttClient.js:254", "[MQTT] connectSocket 失败:", err);
      connecting = false;
      socketTask = null;
      onStatus && onStatus("error");
      showDomainTipOnce();
      scheduleReconnect();
    }
  });
  socketTask.onOpen(function() {
    if (session !== connSession)
      return;
    common_vendor.index.__f__("log", "at utils/mqttClient.js:265", "[MQTT] WebSocket 已打开，发送 MQTT CONNECT");
    connecting = false;
    const packet = buildConnectPacket({
      clientId,
      username: utils_mqttConfig.mqttConfig.username,
      password: utils_mqttConfig.mqttConfig.password,
      keepalive: 60
    });
    send(packet);
  });
  socketTask.onMessage(function(res) {
    if (session !== connSession)
      return;
    handlePacket(res.data);
  });
  socketTask.onError(function(err) {
    if (session !== connSession)
      return;
    common_vendor.index.__f__("error", "at utils/mqttClient.js:283", "[MQTT] WebSocket 错误:", err);
    connecting = false;
    connected = false;
    onStatus && onStatus("error");
    showDomainTipOnce();
  });
  socketTask.onClose(function(res) {
    if (session !== connSession)
      return;
    common_vendor.index.__f__("log", "at utils/mqttClient.js:292", "[MQTT] WebSocket 已关闭 code:", res && res.code, "reason:", res && res.reason);
    connecting = false;
    connected = false;
    socketTask = null;
    onStatus && onStatus("disconnected");
    if (!manualDisconnect) {
      scheduleReconnect();
    }
  });
  return socketTask;
}
function showDomainTipOnce() {
  if (domainErrorShown)
    return;
  domainErrorShown = true;
  common_vendor.index.showModal({
    title: "MQTT 连接失败",
    content: "请检查：\n1. 微信开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」\n2. 或在公众平台配置 socket 域名：\nwss://" + utils_mqttConfig.mqttConfig.host,
    showCancel: false
  });
}
function publishMqtt(topic, data, qos) {
  if (!connected) {
    common_vendor.index.showToast({ title: "MQTT 未连接", icon: "none" });
    return false;
  }
  if (qos === void 0)
    qos = 0;
  const payload = typeof data === "string" ? data : JSON.stringify(data);
  send(buildPublishPacket(topic, payload, qos));
  return true;
}
function publishCommand(action, value) {
  const topic = utils_mqttConfig.mqttConfig.topicPrefix + "/control/command";
  const payload = { action, timestamp: Date.now() };
  if (value !== void 0)
    payload.value = value;
  return publishMqtt(topic, payload, 1);
}
function disconnectMqtt() {
  manualDisconnect = true;
  connSession++;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  closeSocket();
}
exports.connectMqtt = connectMqtt;
exports.disconnectMqtt = disconnectMqtt;
exports.publishCommand = publishCommand;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/mqttClient.js.map
