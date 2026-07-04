"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_curveConfig = require("../../utils/curveConfig.js");
const utils_curveRenderer = require("../../utils/curveRenderer.js");
const _sfc_main = {
  data() {
    return {
      bottomStackHeight: 160,
      config: null,
      series: [],
      canvasWidth: 375,
      chartHeight: 320,
      ctx: null,
      canvas: null,
      yMin: 0,
      yMax: 400,
      yStep: 80,
      xOffset: 0,
      xWindow: 60,
      defaultYMax: 400,
      defaultYStep: 80,
      defaultXWindow: 60,
      realtimeOn: true,
      realtimeTimer: null,
      cursorValue: "--",
      displayTime: ""
    };
  },
  onLoad(options) {
    const key = options.key || "rpm-left";
    this.config = utils_curveConfig.getCurveConfig(key);
    this.yMax = this.config.yMax;
    this.yStep = this.config.yStep;
    this.defaultYMax = this.config.yMax;
    this.defaultYStep = this.config.yStep;
    this.series = utils_curveConfig.buildMockSeries(this.config, 150);
    this.xOffset = Math.max(0, this.series.length - this.xWindow);
    common_vendor.index.setNavigationBarTitle({ title: this.config.label });
    this.updateDisplayTime();
  },
  onReady() {
    this.initLayout();
    this.initCanvas();
  },
  onUnload() {
    this.stopRealtime();
  },
  methods: {
    initLayout() {
      const sys = common_vendor.index.getSystemInfoSync();
      const rpx = sys.windowWidth / 750;
      this.canvasWidth = sys.windowWidth;
      const infoBarH = 72 * rpx;
      const ctrlPanelH = (16 + 72 + 12 + 72 + 12) * rpx;
      this.bottomStackHeight = infoBarH + ctrlPanelH;
      this.chartHeight = sys.windowHeight - this.bottomStackHeight;
    },
    initCanvas() {
      const query = common_vendor.index.createSelectorQuery().in(this);
      query.select("#curveCanvas").fields({ node: true, size: true }).exec((res) => {
        if (!res[0] || !res[0].node)
          return;
        const canvas = res[0].node;
        const ctx = canvas.getContext("2d");
        const dpr = common_vendor.index.getSystemInfoSync().pixelRatio || 2;
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);
        this.canvas = canvas;
        this.ctx = ctx;
        this.redraw();
        if (this.realtimeOn)
          this.startRealtime();
      });
    },
    redraw() {
      if (!this.ctx)
        return;
      const last = this.series[this.series.length - 1];
      this.cursorValue = last !== void 0 ? String(last) : "--";
      utils_curveRenderer.drawCurveChart(this.ctx, this.canvasWidth, this.chartHeight, {
        series: this.series,
        yMin: this.yMin,
        yMax: this.yMax,
        yStep: this.yStep,
        legend: this.config.legend,
        color: this.config.color,
        xOffset: this.xOffset,
        xWindow: this.xWindow
      });
    },
    updateDisplayTime() {
      const now = /* @__PURE__ */ new Date();
      const pad = (n) => n < 10 ? "0" + n : "" + n;
      this.displayTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    },
    startRealtime() {
      this.stopRealtime();
      this.realtimeTimer = setInterval(() => {
        const [min, max] = this.config.mockRange;
        const last = this.series[this.series.length - 1] || (min + max) / 2;
        let next = last + (Math.random() - 0.5) * (max - min) * 0.06;
        next = Math.max(min, Math.min(max, next));
        this.series.push(Number(next.toFixed(this.config.yMax <= 50 ? 1 : 0)));
        if (this.series.length > 500)
          this.series.shift();
        if (this.realtimeOn) {
          this.xOffset = Math.max(0, this.series.length - this.xWindow);
        }
        this.updateDisplayTime();
        this.redraw();
      }, 1200);
    },
    stopRealtime() {
      if (this.realtimeTimer) {
        clearInterval(this.realtimeTimer);
        this.realtimeTimer = null;
      }
    },
    toggleRealtime() {
      this.realtimeOn = !this.realtimeOn;
      if (this.realtimeOn) {
        this.xOffset = Math.max(0, this.series.length - this.xWindow);
        this.startRealtime();
      } else {
        this.stopRealtime();
      }
    },
    zoomYOut() {
      this.yMax = Math.min(this.yMax * 1.25, this.defaultYMax * 4);
      this.yStep = Math.max(this.defaultYStep, Math.round(this.yMax / 5));
      this.redraw();
    },
    zoomYIn() {
      this.yMax = Math.max(this.yMax * 0.8, this.defaultYMax * 0.2);
      this.yStep = Math.max(1, Math.round(this.yMax / 5));
      this.redraw();
    },
    zoomXOut() {
      this.xWindow = Math.min(this.xWindow + 10, this.series.length);
      if (this.realtimeOn) {
        this.xOffset = Math.max(0, this.series.length - this.xWindow);
      }
      this.redraw();
    },
    zoomXIn() {
      this.xWindow = Math.max(this.xWindow - 10, 10);
      if (this.realtimeOn) {
        this.xOffset = Math.max(0, this.series.length - this.xWindow);
      } else {
        this.xOffset = Math.min(this.xOffset, Math.max(0, this.series.length - this.xWindow));
      }
      this.redraw();
    },
    panLeft() {
      this.realtimeOn = false;
      this.stopRealtime();
      this.xOffset = Math.max(0, this.xOffset - 5);
      this.redraw();
    },
    panRight() {
      this.realtimeOn = false;
      this.stopRealtime();
      this.xOffset = Math.min(Math.max(0, this.series.length - this.xWindow), this.xOffset + 5);
      this.redraw();
    },
    resetView() {
      this.yMax = this.defaultYMax;
      this.yStep = this.defaultYStep;
      this.xWindow = this.defaultXWindow;
      this.xOffset = Math.max(0, this.series.length - this.xWindow);
      this.realtimeOn = true;
      this.startRealtime();
      this.redraw();
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: $data.canvasWidth + "px",
    b: $data.chartHeight + "px",
    c: $data.chartHeight + "px",
    d: $data.bottomStackHeight + "px",
    e: common_vendor.t($data.cursorValue),
    f: common_vendor.t($data.displayTime),
    g: $data.realtimeOn ? 1 : "",
    h: $data.realtimeOn ? 1 : "",
    i: common_vendor.o((...args) => $options.toggleRealtime && $options.toggleRealtime(...args), "89"),
    j: common_vendor.o((...args) => $options.zoomYOut && $options.zoomYOut(...args), "cb"),
    k: common_vendor.o((...args) => $options.zoomYIn && $options.zoomYIn(...args), "9b"),
    l: common_vendor.o((...args) => $options.zoomXOut && $options.zoomXOut(...args), "93"),
    m: common_vendor.o((...args) => $options.zoomXIn && $options.zoomXIn(...args), "be"),
    n: common_vendor.o((...args) => $options.panLeft && $options.panLeft(...args), "b8"),
    o: common_vendor.o((...args) => $options.panRight && $options.panRight(...args), "0b"),
    p: common_vendor.o((...args) => $options.resetView && $options.resetView(...args), "84")
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-6573c117"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/curve-detail/curve-detail.js.map
