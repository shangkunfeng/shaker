"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      keyword: "",
      deviceList: [
        {
          id: "001",
          name: "摇床 HHH",
          location: "实验室 A",
          online: true,
          current: true,
          temp: "30.0"
        },
        {
          id: "002",
          name: "摇床 002",
          location: "实验室 B",
          online: false,
          current: false,
          temp: "--"
        },
        {
          id: "003",
          name: "摇床 003",
          location: "实验室 C",
          online: true,
          current: false,
          temp: "25.5"
        }
      ],
      filteredList: []
    };
  },
  computed: {
    onlineCount() {
      return this.deviceList.filter((d) => d.online).length;
    },
    offlineCount() {
      return this.deviceList.filter((d) => !d.online).length;
    }
  },
  onLoad() {
    this.filteredList = this.deviceList;
  },
  onShow() {
    this.filteredList = this.filterDevices(this.keyword);
  },
  methods: {
    filterDevices(keyword) {
      if (!keyword.trim())
        return this.deviceList;
      const kw = keyword.trim().toLowerCase();
      return this.deviceList.filter(
        (d) => d.name.toLowerCase().includes(kw) || d.id.includes(kw)
      );
    },
    onSearch() {
      this.filteredList = this.filterDevices(this.keyword);
    },
    onDeviceTap(item) {
      if (!item.online) {
        common_vendor.index.showToast({ title: "设备离线，无法查看", icon: "none" });
        return;
      }
      common_vendor.index.navigateTo({
        url: "/pages/device/device?id=" + item.id + "&tab=list"
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.o([($event) => $data.keyword = $event.detail.value, (...args) => $options.onSearch && $options.onSearch(...args)], "ed"),
    b: $data.keyword,
    c: common_vendor.t($data.deviceList.length),
    d: common_vendor.t($options.onlineCount),
    e: common_vendor.t($options.offlineCount),
    f: common_vendor.f($data.filteredList, (item, index, i0) => {
      return common_vendor.e({
        a: common_vendor.n(item.online ? "icon-online" : "icon-offline"),
        b: common_vendor.t(item.name),
        c: common_vendor.t(item.id),
        d: common_vendor.t(item.location),
        e: item.current
      }, item.current ? {} : {}, {
        f: item.online
      }, item.online ? {
        g: common_vendor.t(item.temp)
      } : {}, {
        h: common_vendor.t(item.online ? "在线" : "离线"),
        i: common_vendor.n(item.online ? "online" : "offline"),
        j: index,
        k: common_vendor.o(($event) => $options.onDeviceTap(item), index)
      });
    }),
    g: $data.filteredList.length === 0
  }, $data.filteredList.length === 0 ? {} : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-98a9e0b2"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/list/list.js.map
