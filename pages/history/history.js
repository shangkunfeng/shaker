"use strict";
const common_vendor = require("../../common/vendor.js");
const PAGE_SIZE = 15;
const TOTAL_PAGES = 307;
const TYPE_LIST = ["语言切换", "Language Switch", "运行", "停止"];
const USER_LIST = ["Admin", "HHH"];
const TIME_LIST = [
  "12:34:18",
  "11:59:51",
  "11:59:50",
  "11:59:49",
  "11:58:12",
  "11:57:03",
  "11:56:44",
  "11:55:20",
  "11:54:08",
  "11:53:31",
  "11:52:15",
  "11:51:02",
  "11:50:18",
  "11:49:33",
  "11:48:07"
];
function buildAllRecords() {
  const list = [];
  for (let i = 1; i <= PAGE_SIZE * TOTAL_PAGES; i++) {
    const idx = (i - 1) % PAGE_SIZE;
    list.push({
      no: i,
      user: USER_LIST[(i + idx) % USER_LIST.length],
      type: TYPE_LIST[(i + idx) % TYPE_LIST.length],
      date: "1970-01-01",
      time: TIME_LIST[idx]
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
        d: common_vendor.t(item.date),
        e: common_vendor.t(item.time),
        f: index
      };
    }),
    b: $data.scrollHeight + "px",
    c: common_vendor.t($data.currentPage),
    d: common_vendor.t($data.totalPages),
    e: $data.currentPage <= 1 ? 1 : "",
    f: common_vendor.o((...args) => $options.prevPage && $options.prevPage(...args), "89"),
    g: $data.currentPage >= $data.totalPages ? 1 : "",
    h: common_vendor.o((...args) => $options.nextPage && $options.nextPage(...args), "67"),
    i: common_vendor.o((...args) => $options.goJump && $options.goJump(...args), "12"),
    j: $data.jumpPage,
    k: common_vendor.o(($event) => $data.jumpPage = $event.detail.value, "1e"),
    l: common_vendor.o((...args) => $options.goJump && $options.goJump(...args), "ff")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-b2d018fa"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/history/history.js.map
