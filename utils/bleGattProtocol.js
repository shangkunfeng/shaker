"use strict";
const BLEGATT_SERVICE = "0000FFF0-0000-1000-8000-00805F9B34FB";
const BLEGATT_WRITE_CHAR = "0000FFF1-0000-1000-8000-00805F9B34FB";
const BLEGATT_NOTIFY_CHAR = "0000FFF2-0000-1000-8000-00805F9B34FB";
const BLEGATT_MAX_WRITE_BYTES = 512;
const BLEGATT_TARGET_MTU = 512;
function normalizeGattUuid(uuid) {
  return String(uuid || "").replace(/-/g, "").toUpperCase();
}
function isBleGattService(uuid) {
  const id = normalizeGattUuid(uuid);
  return id === normalizeGattUuid(BLEGATT_SERVICE) || id.endsWith("FFF0");
}
function isBleGattWriteChar(uuid) {
  const id = normalizeGattUuid(uuid);
  return id === normalizeGattUuid(BLEGATT_WRITE_CHAR) || id.endsWith("FFF1");
}
function isBleGattNotifyChar(uuid) {
  const id = normalizeGattUuid(uuid);
  return id === normalizeGattUuid(BLEGATT_NOTIFY_CHAR) || id.endsWith("FFF2");
}
function buildWifiCredentialsPayload(ssid, password) {
  const payload = JSON.stringify({
    cmd: "WIFI_SET",
    ssid: String(ssid || ""),
    password: String(password || "")
  });
  if (utf8ByteLength(payload) > BLEGATT_MAX_WRITE_BYTES) {
    throw new Error("WiFi 名称或密码过长，请缩短后重试");
  }
  return payload;
}
function utf8ByteLength(str) {
  return utf8Encode(str).length;
}
function utf8Encode(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 128) {
      bytes.push(c);
    } else if (c < 2048) {
      bytes.push(192 | c >> 6, 128 | c & 63);
    } else if (c >= 55296 && c <= 56319 && i + 1 < str.length) {
      const c2 = str.charCodeAt(++i);
      const code = 65536 + ((c & 1023) << 10) + (c2 & 1023);
      bytes.push(
        240 | code >> 18,
        128 | code >> 12 & 63,
        128 | code >> 6 & 63,
        128 | code & 63
      );
    } else {
      bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
    }
  }
  return bytes;
}
function arrayBufferFromUtf8(str) {
  const bytes = utf8Encode(str);
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}
function utf8Decode(buffer) {
  const view = new Uint8Array(buffer);
  let str = "";
  let i = 0;
  while (i < view.length) {
    const b = view[i++];
    if (b < 128) {
      str += String.fromCharCode(b);
    } else if ((b & 224) === 192) {
      const b2 = view[i++];
      str += String.fromCharCode((b & 31) << 6 | b2 & 63);
    } else if ((b & 240) === 224) {
      const b2 = view[i++];
      const b3 = view[i++];
      str += String.fromCharCode((b & 15) << 12 | (b2 & 63) << 6 | b3 & 63);
    } else {
      const b2 = view[i++];
      const b3 = view[i++];
      const b4 = view[i++];
      const code = (b & 7) << 18 | (b2 & 63) << 12 | (b3 & 63) << 6 | b4 & 63;
      const offset = code - 65536;
      str += String.fromCharCode(55296 + (offset >> 10), 56320 + (offset & 1023));
    }
  }
  return str;
}
exports.BLEGATT_SERVICE = BLEGATT_SERVICE;
exports.BLEGATT_TARGET_MTU = BLEGATT_TARGET_MTU;
exports.arrayBufferFromUtf8 = arrayBufferFromUtf8;
exports.buildWifiCredentialsPayload = buildWifiCredentialsPayload;
exports.isBleGattNotifyChar = isBleGattNotifyChar;
exports.isBleGattService = isBleGattService;
exports.isBleGattWriteChar = isBleGattWriteChar;
exports.utf8Decode = utf8Decode;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/bleGattProtocol.js.map
