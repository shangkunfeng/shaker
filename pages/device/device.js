"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      scrollHeight: 500,
      infoList: [
        { label: "设定运行里程", value: "200000", unit: "Km" },
        { label: "电机运行里程", value: "1", unit: "Km" },
        { label: "设备运行时间", value: "68 H 31 M", unit: "" },
        { label: "产品售后电话", value: "0755-23727863", unit: "" },
        { label: "设备序列编号", value: "0", unit: "" },
        { label: "主控硬件版本", value: "0", unit: "" },
        { label: "主控软件版本", value: "EM100", unit: "" },
        { label: "屏幕软件版本", value: "101", unit: "" }
      ]
    };
  },
  onLoad(options) {
    if (options.id) {
      this.loadDeviceInfo(options.id);
    }
    this.initScrollHeight();
  },
  methods: {
    initScrollHeight() {
      const sys = common_vendor.index.getSystemInfoSync();
      const navBar = 44;
      const statusBar = sys.statusBarHeight || 20;
      this.scrollHeight = sys.windowHeight - statusBar - navBar;
    },
    loadDeviceInfo(id) {
      if (id === "001") {
        this.infoList[4].value = "shaker_001";
      }
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.infoList, (item, index, i0) => {
      return common_vendor.e({
        a: common_vendor.t(item.label),
        b: common_vendor.t(item.value),
        c: !item.unit ? 1 : "",
        d: item.unit
      }, item.unit ? {
        e: common_vendor.t(item.unit)
      } : {}, {
        f: index
      });
    }),
    b: $data.scrollHeight + "px"
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-165c9ab9"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/device/device.js.map
