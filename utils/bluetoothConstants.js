"use strict";
const BOARD_NAME_KEYWORDS = ["Shaker", "BlueZ", "HHH", "shaker", "摇床", "embedsky", "HC-05", "HC-06"];
const BLE_UART_SERVICE = "6E400001-B5A3-F393-E0A9-E50E24DCCA9E";
const BLE_UART_WRITE_CHAR = "6E400002-B5A3-F393-E0A9-E50E24DCCA9E";
const CUSTOM_WIFI_SERVICE = "0000FFE0-0000-1000-8000-00805F9B34FB";
const CUSTOM_WIFI_CHAR = "0000FFE1-0000-1000-8000-00805F9B34FB";
const STORAGE_BOARD_KEY = "shaker_bluetooth_board";
const LINK_STATE = {
  NONE: "none",
  CONNECTED: "connected",
  IDLE: "idle",
  SCANNING: "scanning",
  CONNECTING: "connecting",
  SENDING: "sending",
  ERROR: "error"
};
exports.BLE_UART_SERVICE = BLE_UART_SERVICE;
exports.BLE_UART_WRITE_CHAR = BLE_UART_WRITE_CHAR;
exports.BOARD_NAME_KEYWORDS = BOARD_NAME_KEYWORDS;
exports.CUSTOM_WIFI_CHAR = CUSTOM_WIFI_CHAR;
exports.CUSTOM_WIFI_SERVICE = CUSTOM_WIFI_SERVICE;
exports.LINK_STATE = LINK_STATE;
exports.STORAGE_BOARD_KEY = STORAGE_BOARD_KEY;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/bluetoothConstants.js.map
