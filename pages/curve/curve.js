"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      scrollHeight: 500,
      curveList: [
        { key: "temp", label: "温度曲线", icon: "temp", theme: "theme-temp", bars: [35, 55, 40, 70, 50, 85, 60] },
        { key: "rpm-left", label: "左转速曲线", icon: "gauge", theme: "theme-rpm", needle: 25, bars: [45, 60, 35, 75, 55, 90, 65] },
        { key: "rpm-right", label: "右转速曲线", icon: "gauge", theme: "theme-rpm", needle: 55, bars: [50, 40, 65, 45, 80, 55, 70] },
        { key: "co2", label: "CO2曲线", icon: "co2", theme: "theme-co2", bars: [30, 50, 45, 60, 40, 55, 48] },
        { key: "humi", label: "湿度曲线", icon: "humi", theme: "theme-humi", bars: [55, 45, 65, 50, 75, 58, 68] }
      ]
    };
  },
  onLoad() {
    this.initScrollHeight();
  },
  methods: {
    initScrollHeight() {
      const sys = common_vendor.index.getSystemInfoSync();
      const navBar = 44;
      const statusBar = sys.statusBarHeight || 20;
      this.scrollHeight = sys.windowHeight - statusBar - navBar;
    },
    onCurveTap(item) {
      common_vendor.index.navigateTo({
        url: `/pages/curve-detail/curve-detail?key=${item.key}`
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.curveList, (item, index, i0) => {
      return common_vendor.e({
        a: item.icon === "temp"
      }, item.icon === "temp" ? {
        b: common_vendor.f(4, (n, k1, i1) => {
          return {
            a: n
          };
        })
      } : item.icon === "gauge" ? {
        d: "rotate(" + item.needle + "deg)"
      } : item.icon === "co2" ? {} : item.icon === "humi" ? {} : {}, {
        c: item.icon === "gauge",
        e: item.icon === "co2",
        f: item.icon === "humi",
        g: common_vendor.f(item.bars, (h, bi, i1) => {
          return {
            a: bi,
            b: h + "%"
          };
        }),
        h: common_vendor.n(item.theme),
        i: common_vendor.n(item.theme),
        j: common_vendor.t(item.label),
        k: index,
        l: common_vendor.o(($event) => $options.onCurveTap(item), index)
      });
    }),
    b: $data.scrollHeight + "px"
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-db3fbf35"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/curve/curve.js.map
