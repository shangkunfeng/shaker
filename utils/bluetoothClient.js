"use strict";
const common_vendor = require("../common/vendor.js");
const utils_bluetoothConstants = require("./bluetoothConstants.js");
const utils_bleGattProtocol = require("./bleGattProtocol.js");
let statusCallback = null;
let activeBoard = null;
let linkState = utils_bluetoothConstants.LINK_STATE.NONE;
let adapterOpen = false;
let scanning = false;
let writeCharMeta = null;
let notifyCharMeta = null;
let negotiatedMtu = 23;
let notifyListenerBound = false;
let notifyAckWaiter = null;
let suppressIdleUntil = 0;
let connectionListenerBound = false;
let deviceFoundListenerBound = false;
let scanFoundCallback = null;
const deviceNameCache = {};
function readStoredBoard() {
  try {
    const stored = common_vendor.index.getStorageSync(utils_bluetoothConstants.STORAGE_BOARD_KEY);
    if (stored && stored.deviceId)
      return stored;
  } catch (e) {
    common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:55", "[BT] read storage failed", e);
  }
  return null;
}
function cacheDeviceName(deviceId, name) {
  if (!deviceId || !name)
    return;
  deviceNameCache[deviceId] = name;
}
function emitStatus() {
  if (typeof statusCallback === "function") {
    statusCallback({
      linkState,
      activeBoard: activeBoard ? { ...activeBoard } : null,
      adapterOpen,
      scanning
    });
  }
}
function setLinkState(state) {
  linkState = state;
  emitStatus();
}
function saveBoard(board) {
  if (!board || !board.deviceId)
    return;
  const name = board.name || board.localName || deviceNameCache[board.deviceId] || "开发板";
  activeBoard = {
    deviceId: board.deviceId,
    name,
    address: board.deviceId
  };
  cacheDeviceName(board.deviceId, name);
  common_vendor.index.setStorageSync(utils_bluetoothConstants.STORAGE_BOARD_KEY, activeBoard);
  setLinkState(utils_bluetoothConstants.LINK_STATE.CONNECTED);
}
function normalizeUuid(uuid) {
  return String(uuid || "").replace(/-/g, "").toUpperCase();
}
function matchesService(serviceId) {
  const id = normalizeUuid(serviceId);
  return utils_bleGattProtocol.isBleGattService(id) || id === normalizeUuid(utils_bluetoothConstants.BLE_UART_SERVICE) || id === normalizeUuid(utils_bluetoothConstants.CUSTOM_WIFI_SERVICE);
}
function matchesWriteChar(charId) {
  const id = normalizeUuid(charId);
  return utils_bleGattProtocol.isBleGattWriteChar(id) || id === normalizeUuid(utils_bluetoothConstants.BLE_UART_WRITE_CHAR) || id === normalizeUuid(utils_bluetoothConstants.CUSTOM_WIFI_CHAR);
}
function matchesNotifyChar(charId) {
  return utils_bleGattProtocol.isBleGattNotifyChar(charId);
}
function deviceAdvertisesGattService(device) {
  const uuids = device.advertisServiceUUIDs || [];
  return uuids.some((uuid) => utils_bleGattProtocol.isBleGattService(uuid));
}
function isBoardName(name) {
  if (!name)
    return false;
  const lower = name.toLowerCase();
  return utils_bluetoothConstants.BOARD_NAME_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
}
function isBoardDevice(device) {
  if (!device || !device.deviceId)
    return false;
  if (deviceAdvertisesGattService(device))
    return true;
  const name = device.name || device.localName || deviceNameCache[device.deviceId] || "";
  if (isBoardName(name))
    return true;
  const stored = activeBoard || readStoredBoard();
  return !!(stored && stored.deviceId === device.deviceId);
}
function normalizeScannedDevice(device) {
  if (!device || !device.deviceId)
    return null;
  const name = device.name || device.localName || deviceNameCache[device.deviceId] || "";
  if (name)
    cacheDeviceName(device.deviceId, name);
  return {
    deviceId: device.deviceId,
    name: name || "未知设备",
    localName: device.localName || "",
    RSSI: typeof device.RSSI === "number" ? device.RSSI : null,
    isBoard: isBoardDevice(device)
  };
}
function normalizeDevice(device) {
  const item = normalizeScannedDevice(device);
  if (!item)
    return null;
  if (item.name === "未知设备") {
    item.name = "开发板";
  }
  return item;
}
function bindDeviceFoundListener() {
  if (deviceFoundListenerBound)
    return;
  deviceFoundListenerBound = true;
  common_vendor.index.onBluetoothDeviceFound((res) => {
    const callback = scanFoundCallback;
    if (!callback)
      return;
    const devices = res.devices || [];
    devices.forEach((device) => {
      if (!device.deviceId)
        return;
      const item = normalizeScannedDevice(device);
      if (item)
        callback(item);
    });
  });
}
function promisify(fn, options = {}) {
  return new Promise((resolve, reject) => {
    fn({
      ...options,
      success: resolve,
      fail: reject
    });
  });
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function resolveDeviceById(deviceId) {
  if (!deviceId)
    return null;
  if (activeBoard && activeBoard.deviceId === deviceId) {
    return { ...activeBoard };
  }
  const stored = readStoredBoard();
  if (stored && stored.deviceId === deviceId) {
    return { deviceId: stored.deviceId, name: stored.name || "开发板" };
  }
  if (deviceNameCache[deviceId]) {
    return { deviceId, name: deviceNameCache[deviceId] };
  }
  try {
    const res = await promisify(common_vendor.index.getBluetoothDevices);
    const found = (res.devices || []).find((d) => d.deviceId === deviceId);
    if (found) {
      return normalizeDevice(found);
    }
  } catch (e) {
    common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:262", "[BT] resolveDeviceById", e);
  }
  return { deviceId, name: "开发板" };
}
async function deviceHasBoardService(deviceId) {
  try {
    const servicesRes = await promisify(common_vendor.index.getBLEDeviceServices, { deviceId });
    return (servicesRes.services || []).some((s) => matchesService(s.uuid));
  } catch (e) {
    return false;
  }
}
async function isExternalBoardDevice(device) {
  if (!device || !device.deviceId)
    return false;
  if (isBoardDevice(device))
    return true;
  return deviceHasBoardService(device.deviceId);
}
async function discoverGattCharacteristics(deviceId) {
  const servicesRes = await promisify(common_vendor.index.getBLEDeviceServices, { deviceId });
  const services = servicesRes.services || [];
  const orderedServices = services.slice().sort((a, b) => {
    const aGatt = utils_bleGattProtocol.isBleGattService(a.uuid) ? 0 : 1;
    const bGatt = utils_bleGattProtocol.isBleGattService(b.uuid) ? 0 : 1;
    return aGatt - bGatt;
  });
  let writeMeta = null;
  let notifyMeta = null;
  for (const service of orderedServices) {
    if (!matchesService(service.uuid))
      continue;
    const charsRes = await promisify(common_vendor.index.getBLEDeviceCharacteristics, {
      deviceId,
      serviceId: service.uuid
    });
    const chars = charsRes.characteristics || [];
    for (const ch of chars) {
      if (!writeMeta && matchesWriteChar(ch.uuid) && (ch.properties.write || ch.properties.writeNoResponse)) {
        writeMeta = {
          serviceId: service.uuid,
          characteristicId: ch.uuid,
          writeType: ch.properties.writeNoResponse ? "writeNoResponse" : "write"
        };
      }
      if (!notifyMeta && matchesNotifyChar(ch.uuid) && (ch.properties.notify || ch.properties.indicate)) {
        notifyMeta = {
          serviceId: service.uuid,
          characteristicId: ch.uuid
        };
      }
    }
  }
  if (!writeMeta) {
    for (const service of services) {
      const charsRes = await promisify(common_vendor.index.getBLEDeviceCharacteristics, {
        deviceId,
        serviceId: service.uuid
      });
      const chars = charsRes.characteristics || [];
      for (const ch of chars) {
        if (ch.properties.write || ch.properties.writeNoResponse) {
          writeMeta = {
            serviceId: service.uuid,
            characteristicId: ch.uuid,
            writeType: ch.properties.writeNoResponse ? "writeNoResponse" : "write"
          };
          break;
        }
      }
      if (writeMeta)
        break;
    }
  }
  if (!writeMeta) {
    throw new Error("未找到 BLEGATT 写特征 FFF1，请确认开发板 GATT 服务已启动");
  }
  return { writeMeta, notifyMeta };
}
async function negotiateBleMtu(deviceId) {
  try {
    const res = await promisify(common_vendor.index.setBLEMTU, {
      deviceId,
      mtu: utils_bleGattProtocol.BLEGATT_TARGET_MTU
    });
    negotiatedMtu = res.mtu || utils_bleGattProtocol.BLEGATT_TARGET_MTU;
  } catch (e) {
    common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:356", "[BT] setBLEMTU", e);
    negotiatedMtu = 23;
  }
}
function getWriteChunkSize() {
  const mtu = negotiatedMtu > 23 ? negotiatedMtu : 23;
  return Math.max(20, Math.min(509, mtu - 3));
}
function bindNotifyListener() {
  if (notifyListenerBound)
    return;
  notifyListenerBound = true;
  common_vendor.index.onBLECharacteristicValueChange((res) => {
    if (!res || !res.value)
      return;
    if (!notifyCharMeta || normalizeUuid(res.characteristicId) !== normalizeUuid(notifyCharMeta.characteristicId)) {
      return;
    }
    const text = utils_bleGattProtocol.utf8Decode(res.value);
    common_vendor.index.__f__("log", "at utils/bluetoothClient.js:380", "[BT] GATT notify:", text);
    if (notifyAckWaiter && typeof notifyAckWaiter.append === "function") {
      notifyAckWaiter.append(text);
    }
  });
}
async function enableGattNotify(deviceId) {
  if (!notifyCharMeta)
    return false;
  bindNotifyListener();
  await promisify(common_vendor.index.notifyBLECharacteristicValueChange, {
    deviceId,
    serviceId: notifyCharMeta.serviceId,
    characteristicId: notifyCharMeta.characteristicId,
    state: true
  });
  return true;
}
function waitForNotifyEcho(expectedPayload, timeoutMs = 5e3) {
  return new Promise((resolve, reject) => {
    if (!notifyCharMeta) {
      resolve("");
      return;
    }
    let accumulated = "";
    const timer = setTimeout(() => {
      notifyAckWaiter = null;
      if (accumulated.length > 0) {
        resolve(accumulated);
        return;
      }
      reject(new Error("开发板未回显数据，请确认 GATT 服务已启动"));
    }, timeoutMs);
    notifyAckWaiter = {
      append: (chunk) => {
        accumulated += chunk;
        if (expectedPayload && accumulated === expectedPayload) {
          clearTimeout(timer);
          notifyAckWaiter = null;
          resolve(accumulated);
          return;
        }
        if (accumulated.includes('"cmd":"WIFI_SET_RESULT"') || accumulated.includes('"cmd": "WIFI_SET_RESULT"')) {
          clearTimeout(timer);
          notifyAckWaiter = null;
          resolve(accumulated);
        }
      }
    };
  });
}
async function setupGattAfterConnect(deviceId) {
  const { writeMeta, notifyMeta } = await discoverGattCharacteristics(deviceId);
  writeCharMeta = writeMeta;
  notifyCharMeta = notifyMeta;
  await negotiateBleMtu(deviceId);
  if (notifyCharMeta) {
    try {
      await enableGattNotify(deviceId);
    } catch (e) {
      common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:451", "[BT] enable notify failed", e);
    }
  }
}
async function adoptPassiveConnection(device) {
  if (!device || !device.deviceId)
    return null;
  if (linkState === utils_bluetoothConstants.LINK_STATE.CONNECTED && (activeBoard == null ? void 0 : activeBoard.deviceId) === device.deviceId) {
    return activeBoard;
  }
  try {
    const { writeMeta } = await discoverGattCharacteristics(device.deviceId);
    writeCharMeta = writeMeta;
  } catch (e) {
    common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:468", "[BT] passive adopt without write char", e);
    writeCharMeta = null;
  }
  saveBoard(device);
  return activeBoard;
}
async function handleExternalConnected(deviceId) {
  const device = await resolveDeviceById(deviceId);
  if (!device)
    return null;
  const isBoard = await isExternalBoardDevice(device);
  if (!isBoard)
    return null;
  return adoptPassiveConnection(device);
}
function bindConnectionStateListener() {
  if (connectionListenerBound)
    return;
  connectionListenerBound = true;
  common_vendor.index.onBLEConnectionStateChange((res) => {
    if (!res || !res.deviceId)
      return;
    if (Date.now() < suppressIdleUntil)
      return;
    if (!res.connected) {
      if (activeBoard && res.deviceId === activeBoard.deviceId) {
        writeCharMeta = null;
        notifyCharMeta = null;
        setLinkState(utils_bluetoothConstants.LINK_STATE.NONE);
      }
      return;
    }
    common_vendor.index.__f__("log", "at utils/bluetoothClient.js:503", "[BT] 外部设备已连接手机:", res.deviceId);
    handleExternalConnected(res.deviceId).catch((e) => {
      common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:505", "[BT] handleExternalConnected failed", e);
    });
  });
}
function setBluetoothStatusCallback(callback) {
  statusCallback = callback;
  emitStatus();
}
function getBluetoothSnapshot() {
  return {
    linkState,
    activeBoard: activeBoard ? { ...activeBoard } : null,
    adapterOpen,
    scanning
  };
}
async function openBluetoothAdapter() {
  try {
    await promisify(common_vendor.index.openBluetoothAdapter);
    adapterOpen = true;
    bindConnectionStateListener();
    emitStatus();
    return true;
  } catch (e) {
    adapterOpen = false;
    setLinkState(utils_bluetoothConstants.LINK_STATE.ERROR);
    throw new Error(e.errMsg || "请打开手机蓝牙");
  }
}
async function startScan(onDeviceFound, options = {}) {
  await openBluetoothAdapter();
  const { filterGattService = false } = options;
  if (scanning && scanFoundCallback === onDeviceFound)
    return;
  if (scanning) {
    await stopScan();
  }
  scanning = true;
  scanFoundCallback = typeof onDeviceFound === "function" ? onDeviceFound : null;
  bindDeviceFoundListener();
  if (linkState !== utils_bluetoothConstants.LINK_STATE.CONNECTED) {
    setLinkState(utils_bluetoothConstants.LINK_STATE.SCANNING);
  }
  const discoveryOptions = {
    allowDuplicatesKey: true,
    powerLevel: "high"
  };
  if (filterGattService) {
    discoveryOptions.services = [utils_bleGattProtocol.BLEGATT_SERVICE];
  }
  await promisify(common_vendor.index.startBluetoothDevicesDiscovery, discoveryOptions);
}
async function stopScan() {
  if (!scanning) {
    scanFoundCallback = null;
    return;
  }
  scanning = false;
  scanFoundCallback = null;
  try {
    await promisify(common_vendor.index.stopBluetoothDevicesDiscovery);
  } catch (e) {
    common_vendor.index.__f__("warn", "at utils/bluetoothClient.js:646", "[BT] stop scan", e);
  }
  if (linkState === utils_bluetoothConstants.LINK_STATE.SCANNING) {
    setLinkState(utils_bluetoothConstants.LINK_STATE.NONE);
  }
  emitStatus();
}
async function writeBlePayload(payloadStr) {
  if (!activeBoard || !writeCharMeta) {
    throw new Error("蓝牙未就绪，未找到 BLEGATT 写特征 FFF1");
  }
  const buffer = utils_bleGattProtocol.arrayBufferFromUtf8(payloadStr);
  const bytes = new Uint8Array(buffer);
  const chunkSize = getWriteChunkSize();
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const end = Math.min(offset + chunkSize, bytes.length);
    const chunk = bytes.subarray(offset, end);
    await promisify(common_vendor.index.writeBLECharacteristicValue, {
      deviceId: activeBoard.deviceId,
      serviceId: writeCharMeta.serviceId,
      characteristicId: writeCharMeta.characteristicId,
      value: chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength),
      writeType: writeCharMeta.writeType
    });
    if (end < bytes.length) {
      await delay(30);
    }
  }
}
async function connectToBoardDevice(device) {
  if (!device || !device.deviceId) {
    throw new Error("无效的开发板设备");
  }
  if (scanning) {
    await stopScan();
  }
  setLinkState(utils_bluetoothConstants.LINK_STATE.CONNECTING);
  try {
    await promisify(common_vendor.index.createBLEConnection, { deviceId: device.deviceId });
    suppressIdleUntil = Date.now() + 3e3;
    await setupGattAfterConnect(device.deviceId);
    saveBoard(device);
    return activeBoard;
  } catch (e) {
    setLinkState(utils_bluetoothConstants.LINK_STATE.ERROR);
    throw new Error(e.errMsg || e.message || "连接开发板失败");
  }
}
async function connectBoardDevice(device) {
  return connectToBoardDevice(device);
}
async function ensureBoardConnected() {
  await openBluetoothAdapter();
  if (!activeBoard || linkState !== utils_bluetoothConstants.LINK_STATE.CONNECTED) {
    throw new Error("请先扫描蓝牙设备并点击连接");
  }
  if (!writeCharMeta) {
    await setupGattAfterConnect(activeBoard.deviceId);
  }
  return activeBoard;
}
async function sendWifiCredentialsCommand(ssid, password) {
  if (!ssid || !password) {
    throw new Error("WiFi 名称和密码不能为空");
  }
  await ensureBoardConnected();
  setLinkState(utils_bluetoothConstants.LINK_STATE.SENDING);
  suppressIdleUntil = Date.now() + 8e3;
  try {
    const payload = utils_bleGattProtocol.buildWifiCredentialsPayload(ssid, password);
    const ackPromise = notifyCharMeta ? waitForNotifyEcho(payload, 8e3) : Promise.resolve("");
    await writeBlePayload(payload);
    if (notifyCharMeta) {
      await ackPromise;
    }
    setLinkState(utils_bluetoothConstants.LINK_STATE.CONNECTED);
    return true;
  } catch (e) {
    setLinkState(utils_bluetoothConstants.LINK_STATE.CONNECTED);
    throw new Error(e.errMsg || e.message || "发送 WiFi 名称和密码失败");
  }
}
exports.connectBoardDevice = connectBoardDevice;
exports.getBluetoothSnapshot = getBluetoothSnapshot;
exports.openBluetoothAdapter = openBluetoothAdapter;
exports.sendWifiCredentialsCommand = sendWifiCredentialsCommand;
exports.setBluetoothStatusCallback = setBluetoothStatusCallback;
exports.startScan = startScan;
exports.stopScan = stopScan;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/bluetoothClient.js.map
