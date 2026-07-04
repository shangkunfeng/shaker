"use strict";
const common_vendor = require("../common/vendor.js");
const SESSION_CONTROL_KEY = "shaker_session_control_ok";
const STORAGE_WIFI_SSID_KEY = "shaker_wifi_ssid";
const STORAGE_WIFI_PASSWORD_KEY = "shaker_wifi_password";
function unlockControlSession() {
  common_vendor.index.setStorageSync(SESSION_CONTROL_KEY, "1");
}
function isControlSessionUnlocked() {
  return common_vendor.index.getStorageSync(SESSION_CONTROL_KEY) === "1";
}
function saveWifiCredentials(ssid, password) {
  if (ssid)
    common_vendor.index.setStorageSync(STORAGE_WIFI_SSID_KEY, ssid);
  if (password)
    common_vendor.index.setStorageSync(STORAGE_WIFI_PASSWORD_KEY, password);
  unlockControlSession();
}
function loadWifiCredentials() {
  return {
    ssid: common_vendor.index.getStorageSync(STORAGE_WIFI_SSID_KEY) || "",
    password: common_vendor.index.getStorageSync(STORAGE_WIFI_PASSWORD_KEY) || ""
  };
}
exports.isControlSessionUnlocked = isControlSessionUnlocked;
exports.loadWifiCredentials = loadWifiCredentials;
exports.saveWifiCredentials = saveWifiCredentials;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/appSession.js.map
