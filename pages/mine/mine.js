"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      username: "摇床用户",
      userId: "U10086",
      deviceCount: 3,
      runDays: 28,
      alarmCount: 2
    };
  },
  computed: {
    avatarText() {
      return this.username.charAt(0);
    }
  },
  methods: {
    onEditProfile() {
      common_vendor.index.showToast({ title: "编辑资料", icon: "none" });
    },
    goDevice() {
      common_vendor.index.navigateTo({ url: "/pages/device/device?tab=mine" });
    },
    goList() {
      common_vendor.index.switchTab({ url: "/pages/list/list" });
    },
    goHome() {
      common_vendor.index.switchTab({ url: "/pages/index/index" });
    },
    onMenu(type) {
      if (type === "wifi") {
        common_vendor.index.reLaunch({ url: "/pages/wifi/wifi" });
        return;
      }
      if (type === "history") {
        common_vendor.index.navigateTo({ url: "/pages/history/history?tab=mine" });
        return;
      }
      if (type === "alarm") {
        common_vendor.index.navigateTo({ url: "/pages/alarm/alarm?tab=mine" });
        return;
      }
      if (type === "curve") {
        common_vendor.index.navigateTo({ url: "/pages/curve/curve?tab=mine" });
        return;
      }
      const titles = {
        mqtt: "MQTT 连接设置",
        settings: "系统设置",
        about: "关于"
      };
      common_vendor.index.showToast({ title: titles[type] || "功能开发中", icon: "none" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.t($options.avatarText),
    b: common_vendor.o((...args) => $options.onEditProfile && $options.onEditProfile(...args), "2b"),
    c: common_vendor.t($data.username),
    d: common_vendor.t($data.userId),
    e: common_vendor.t($data.deviceCount),
    f: common_vendor.o((...args) => $options.goDevice && $options.goDevice(...args), "b6"),
    g: common_vendor.t($data.runDays),
    h: common_vendor.t($data.alarmCount),
    i: common_vendor.o((...args) => $options.goDevice && $options.goDevice(...args), "e2"),
    j: common_vendor.o(($event) => $options.onMenu("history"), "3e"),
    k: $data.alarmCount > 0
  }, $data.alarmCount > 0 ? {
    l: common_vendor.t($data.alarmCount)
  } : {}, {
    m: common_vendor.o(($event) => $options.onMenu("alarm"), "2b"),
    n: common_vendor.o(($event) => $options.onMenu("curve"), "70"),
    o: common_vendor.o(($event) => $options.onMenu("wifi"), "77"),
    p: common_vendor.o(($event) => $options.onMenu("mqtt"), "1a"),
    q: common_vendor.o(($event) => $options.onMenu("settings"), "cf"),
    r: common_vendor.o(($event) => $options.onMenu("about"), "ae")
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-7c2ebfa5"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/mine/mine.js.map
