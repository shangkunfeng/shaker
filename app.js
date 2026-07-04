"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
if (!Math) {
  "./pages/wifi/wifi.js";
  "./pages/index/index.js";
  "./pages/list/list.js";
  "./pages/mine/mine.js";
  "./pages/device/device.js";
  "./pages/history/history.js";
  "./pages/alarm/alarm.js";
  "./pages/curve/curve.js";
  "./pages/curve-detail/curve-detail.js";
}
const _sfc_main = {
  onLaunch: function() {
    if (typeof global === "undefined") {
      globalThis.global = globalThis;
    }
    common_vendor.index.__f__("log", "at App.vue:9", "App Launch");
  },
  onShow: function() {
    common_vendor.index.__f__("log", "at App.vue:12", "App Show");
  },
  onHide: function() {
    common_vendor.index.__f__("log", "at App.vue:15", "App Hide");
  }
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
//# sourceMappingURL=../.sourcemap/mp-weixin/app.js.map
