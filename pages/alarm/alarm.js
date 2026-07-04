"use strict";
const common_vendor = require("../../common/vendor.js");
const PAGE_SIZE = 15;
const TOTAL_PAGES = 17;
function buildAllRecords() {
  const times = [
    "08:00:15",
    "08:01:22",
    "08:02:08",
    "09:15:33",
    "09:16:41",
    "10:20:05",
    "10:21:18",
    "10:22:44",
    "11:10:04",
    "11:11:27",
    "11:12:55",
    "11:13:09",
    "11:14:36",
    "11:15:48",
    "11:16:02"
  ];
  const list = [];
  for (let i = 1; i <= PAGE_SIZE * TOTAL_PAGES; i++) {
    const pageIndex = (i - 1) % PAGE_SIZE;
    list.push({
      no: i,
      user: "HHH",
      type: "fault",
      code: "E003",
      date: i <= 10 ? "1970-01-01" : "2026-06-29",
      time: times[pageIndex]
    });
  }
  return list;
}
const _sfc_main = {
  data() {
    return {
      scrollHeight: 500,
      currentPage: 1,
      totalPages: TOTAL_PAGES,
      jumpPage: "1",
      allRecords: buildAllRecords(),
      pageList: []
    };
  },
  onLoad() {
    this.initScrollHeight();
    this.loadPage(1);
  },
  methods: {
    initScrollHeight() {
      const sys = common_vendor.index.getSystemInfoSync();
      const navBar = 44;
      const statusBar = sys.statusBarHeight || 20;
      const pagerHeight = 110;
      this.scrollHeight = sys.windowHeight - statusBar - navBar - pagerHeight;
    },
    loadPage(page) {
      let p = Number(page) || 1;
      if (p < 1)
        p = 1;
      if (p > this.totalPages)
        p = this.totalPages;
      this.currentPage = p;
      this.jumpPage = String(p);
      const start = (p - 1) * PAGE_SIZE;
      this.pageList = this.allRecords.slice(start, start + PAGE_SIZE);
    },
    prevPage() {
      if (this.currentPage > 1)
        this.loadPage(this.currentPage - 1);
    },
    nextPage() {
      if (this.currentPage < this.totalPages)
        this.loadPage(this.currentPage + 1);
    },
    goJump() {
      this.loadPage(this.jumpPage);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.pageList, (item, index, i0) => {
      return {
        a: common_vendor.t(item.no),
        b: common_vendor.t(item.user),
        c: common_vendor.t(item.type),
        d: common_vendor.t(item.code),
        e: common_vendor.t(item.date),
        f: common_vendor.t(item.time),
        g: index
      };
    }),
    b: $data.scrollHeight + "px",
    c: common_vendor.t($data.currentPage),
    d: common_vendor.t($data.totalPages),
    e: common_vendor.o((...args) => $options.prevPage && $options.prevPage(...args), "9c"),
    f: common_vendor.o((...args) => $options.nextPage && $options.nextPage(...args), "24"),
    g: common_vendor.o((...args) => $options.goJump && $options.goJump(...args), "7d"),
    h: $data.jumpPage,
    i: common_vendor.o(($event) => $data.jumpPage = $event.detail.value, "99"),
    j: common_vendor.o((...args) => $options.goJump && $options.goJump(...args), "63")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-c4bd5f5c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/alarm/alarm.js.map
