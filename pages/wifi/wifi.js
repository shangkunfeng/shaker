"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_appSession = require("../../utils/appSession.js");
const utils_bluetoothClient = require("../../utils/bluetoothClient.js");
const utils_bluetoothConstants = require("../../utils/bluetoothConstants.js");
const _sfc_main = {
  data() {
    return {
      statusBarHeight: 20,
      wifiSsid: "",
      wifiPassword: "",
      submitting: false,
      hasSavedWifi: false,
      scanning: false,
      connecting: false,
      linkState: utils_bluetoothConstants.LINK_STATE.NONE,
      connectedBoard: null,
      selectedDevice: null,
      selectedDeviceId: "",
      deviceMap: {}
    };
  },
  computed: {
    deviceList() {
      return Object.values(this.deviceMap);
    },
    sortedDeviceList() {
      return this.deviceList.slice().sort((a, b) => {
        if (a.isBoard !== b.isBoard)
          return a.isBoard ? -1 : 1;
        const ar = typeof a.RSSI === "number" ? a.RSSI : -999;
        const br = typeof b.RSSI === "number" ? b.RSSI : -999;
        return br - ar;
      });
    },
    isConnected() {
      return this.linkState === utils_bluetoothConstants.LINK_STATE.CONNECTED && !!this.connectedBoard;
    }
  },
  onLoad() {
    const sysInfo = common_vendor.index.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const saved = utils_appSession.loadWifiCredentials();
    this.wifiSsid = saved.ssid;
    this.wifiPassword = saved.password;
    this.hasSavedWifi = !!(saved.password && utils_appSession.isControlSessionUnlocked());
  },
  onShow() {
    utils_bluetoothClient.setBluetoothStatusCallback((snapshot) => {
      this.applySnapshot(snapshot);
    });
    this.applySnapshot(utils_bluetoothClient.getBluetoothSnapshot());
  },
  onHide() {
    if (this.scanning) {
      utils_bluetoothClient.stopScan().catch(() => {
      });
      this.scanning = false;
    }
  },
  onUnload() {
    if (this.scanning) {
      utils_bluetoothClient.stopScan().catch(() => {
      });
    }
  },
  methods: {
    applySnapshot(snapshot) {
      var _a;
      this.linkState = snapshot.linkState;
      this.connectedBoard = snapshot.activeBoard;
      this.scanning = snapshot.scanning;
      if ((_a = snapshot.activeBoard) == null ? void 0 : _a.deviceId) {
        this.selectedDeviceId = snapshot.activeBoard.deviceId;
        this.selectedDevice = snapshot.activeBoard;
        this.upsertDevice(snapshot.activeBoard);
      }
    },
    upsertDevice(device) {
      if (!(device == null ? void 0 : device.deviceId))
        return;
      const prev = this.deviceMap[device.deviceId] || {};
      this.deviceMap = {
        ...this.deviceMap,
        [device.deviceId]: {
          ...prev,
          ...device,
          name: device.name || prev.name || "未知设备"
        }
      };
    },
    formatRssi(rssi) {
      return typeof rssi === "number" ? `${rssi} dBm` : "";
    },
    selectDevice(device) {
      if (!(device == null ? void 0 : device.deviceId))
        return;
      this.selectedDevice = device;
      this.selectedDeviceId = device.deviceId;
    },
    async toggleScan() {
      if (this.connecting)
        return;
      if (this.scanning) {
        await utils_bluetoothClient.stopScan().catch(() => {
        });
        this.scanning = false;
        return;
      }
      try {
        await utils_bluetoothClient.openBluetoothAdapter();
      } catch (e) {
        common_vendor.index.showModal({
          title: "需要蓝牙权限",
          content: e.message || "请打开手机蓝牙并授权",
          showCancel: false
        });
        return;
      }
      this.scanning = true;
      try {
        await utils_bluetoothClient.startScan((device) => {
          this.upsertDevice(device);
        });
      } catch (e) {
        this.scanning = false;
        common_vendor.index.showToast({ title: e.message || "扫描失败", icon: "none" });
      }
    },
    async onConnectBluetooth() {
      if (!this.selectedDevice || this.connecting || this.isConnected)
        return;
      this.connecting = true;
      try {
        await utils_bluetoothClient.connectBoardDevice(this.selectedDevice);
        common_vendor.index.showToast({ title: "蓝牙连接成功", icon: "success" });
      } catch (e) {
        common_vendor.index.showModal({
          title: "连接失败",
          content: e.message || "请确认设备在附近并已开启蓝牙",
          showCancel: false
        });
      } finally {
        this.connecting = false;
        this.applySnapshot(utils_bluetoothClient.getBluetoothSnapshot());
      }
    },
    async onSendWifi() {
      if (this.submitting)
        return;
      if (!this.isConnected) {
        common_vendor.index.showToast({ title: "请先连接蓝牙设备", icon: "none" });
        return;
      }
      if (!this.wifiSsid.trim()) {
        common_vendor.index.showToast({ title: "请输入WiFi名称", icon: "none" });
        return;
      }
      if (!this.wifiPassword.trim()) {
        common_vendor.index.showToast({ title: "请输入WiFi密码", icon: "none" });
        return;
      }
      this.submitting = true;
      const ssid = this.wifiSsid.trim();
      const password = this.wifiPassword;
      try {
        await utils_bluetoothClient.sendWifiCredentialsCommand(ssid, password);
        utils_appSession.saveWifiCredentials(ssid, password);
        common_vendor.index.showToast({ title: "WiFi 名称和密码已发送", icon: "success", duration: 2e3 });
        setTimeout(() => {
          this.goControl();
        }, 1200);
      } catch (e) {
        common_vendor.index.showModal({
          title: "发送失败",
          content: e.message || "请确认已连接开发板",
          showCancel: false
        });
      } finally {
        this.submitting = false;
      }
    },
    goControl() {
      common_vendor.index.switchTab({ url: "/pages/index/index" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.statusBarHeight + "px",
    b: common_vendor.t($data.scanning ? "停止扫描" : "扫描蓝牙"),
    c: $data.scanning,
    d: $data.connecting,
    e: common_vendor.o((...args) => $options.toggleScan && $options.toggleScan(...args), "0a"),
    f: $data.connectedBoard
  }, $data.connectedBoard ? {
    g: common_vendor.t($data.connectedBoard.name)
  } : {}, {
    h: common_vendor.f($options.sortedDeviceList, (item, k0, i0) => {
      return common_vendor.e({
        a: common_vendor.t(item.name),
        b: item.isBoard
      }, item.isBoard ? {} : {}, {
        c: common_vendor.t($options.formatRssi(item.RSSI)),
        d: item.deviceId,
        e: $data.selectedDeviceId === item.deviceId ? 1 : "",
        f: common_vendor.o(($event) => $options.selectDevice(item), item.deviceId)
      });
    }),
    i: $data.scanning && !$options.deviceList.length
  }, $data.scanning && !$options.deviceList.length ? {} : !$data.scanning && !$options.deviceList.length ? {} : {}, {
    j: !$data.scanning && !$options.deviceList.length,
    k: common_vendor.t($data.connecting ? "连接中..." : $options.isConnected ? "已连接" : "连接"),
    l: $data.connecting,
    m: !$data.selectedDevice || $data.connecting || $options.isConnected,
    n: common_vendor.o((...args) => $options.onConnectBluetooth && $options.onConnectBluetooth(...args), "39"),
    o: $data.wifiSsid,
    p: common_vendor.o(($event) => $data.wifiSsid = $event.detail.value, "8c"),
    q: $data.wifiPassword,
    r: common_vendor.o(($event) => $data.wifiPassword = $event.detail.value, "28"),
    s: common_vendor.t($data.submitting ? "发送中..." : "发送WiFi名称和密码"),
    t: $data.submitting,
    v: $data.submitting || !$options.isConnected,
    w: common_vendor.o((...args) => $options.onSendWifi && $options.onSendWifi(...args), "c3"),
    x: $data.hasSavedWifi
  }, $data.hasSavedWifi ? {
    y: common_vendor.o((...args) => $options.goControl && $options.goControl(...args), "8d")
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-dd4911ec"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/wifi/wifi.js.map
