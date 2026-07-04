"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_mqttClient = require("../../utils/mqttClient.js");
const utils_appSession = require("../../utils/appSession.js");
const utils_tabNavLayout = require("../../utils/tabNavLayout.js");
const common_assets = require("../../common/assets.js");
const _sfc_main = {
  data() {
    return {
      statusBarHeight: 20,
      paramScrollHeight: 500,
      paramRowHeight: 125,
      commStatus: "disconnected",
      commDisplayText: "通讯中断",
      commDisplayClass: "comm-error",
      wifiStatusText: "未配置",
      runMode: "普通",
      runTime: "00:00",
      setTime: "00:01",
      paramList: [
        {
          key: "temp",
          name: "温度",
          status: "停止",
          value: "0.0",
          subValue: "",
          unit: "℃",
          setLabel: "设定温度",
          setValue: "30.0",
          cardColor: "#e8860c",
          stateRun: "",
          stateHeatRun: "",
          stateCoolRun: ""
        },
        {
          key: "rpm-left",
          name: "左转速",
          status: "停止",
          value: "0",
          subValue: "",
          unit: "RPM",
          setLabel: "设定转速",
          setValue: "30",
          cardColor: "#8bc34a",
          stateRun: "",
          stateFWRun: ""
        },
        {
          key: "rpm-right",
          name: "右转速",
          status: "停止",
          value: "0",
          subValue: "",
          unit: "RPM",
          setLabel: "设定转速",
          setValue: "20",
          cardColor: "#2e7d32",
          stateRun: "",
          stateFWRun: ""
        },
        {
          key: "co2",
          name: "CO2",
          status: "停止",
          value: "0.0",
          subValue: "",
          unit: "%",
          setLabel: "设定CO2",
          setValue: "30.0",
          cardColor: "#26a69a",
          stateRun: ""
        },
        {
          key: "humi",
          name: "湿度",
          status: "停止",
          value: "0.0",
          subValue: "",
          unit: "%",
          setLabel: "设定湿度",
          setValue: "30.0",
          cardColor: "#66bb6a",
          stateRun: ""
        }
      ]
    };
  },
  onLoad() {
    if (!utils_appSession.isControlSessionUnlocked()) {
      common_vendor.index.reLaunch({ url: "/pages/wifi/wifi" });
      return;
    }
    const saved = utils_appSession.loadWifiCredentials();
    this.wifiStatusText = saved.ssid || "已配置";
    const sysInfo = common_vendor.index.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    this.initParamScrollLayout(sysInfo);
    setTimeout(() => {
      this.initMqtt();
    }, 500);
  },
  onUnload() {
    utils_mqttClient.disconnectMqtt();
  },
  methods: {
    initParamScrollLayout(sysInfo) {
      const windowHeight = sysInfo.windowHeight || 667;
      const sb = sysInfo.statusBarHeight || 20;
      const headerHeight = 58;
      const runStatusHeight = 56;
      const tabBarHeight = utils_tabNavLayout.getTabBarHeight();
      const visibleRows = 4;
      const scrollHeight = windowHeight - sb - headerHeight - runStatusHeight - tabBarHeight;
      this.paramRowHeight = Math.max(96, Math.floor(scrollHeight / visibleRows));
      this.paramScrollHeight = this.paramRowHeight * visibleRows;
    },
    goWifi() {
      common_vendor.index.reLaunch({ url: "/pages/wifi/wifi" });
    },
    updateCommStatus(status) {
      this.commStatus = status;
      const textMap = {
        connecting: "连接中...",
        connected: "通讯正常",
        disconnected: "通讯中断",
        error: "通讯异常"
      };
      this.commDisplayText = textMap[status] || "通讯";
      if (status === "connected") {
        this.commDisplayClass = "comm-ok";
      } else if (status === "connecting") {
        this.commDisplayClass = "comm-warn";
      } else {
        this.commDisplayClass = "comm-error";
      }
    },
    initMqtt() {
      utils_mqttClient.connectMqtt(
        (topic, data) => this.onMqttMessage(topic, data),
        (status) => this.updateCommStatus(status)
      );
    },
    onMqttMessage(topic, data) {
      common_vendor.index.__f__("log", "at pages/index/index.vue:281", "[MQTT 收到]", topic, data);
      if (topic === "shaker/shaker_001/data") {
        if (data && data.params) {
          this.applyShakerDataToUI(data.params);
        }
        return;
      }
      if (topic === "shaker/test" || topic === "Shaker_Test") {
        return;
      }
      if (topic.includes("telemetry/temperature")) {
        this.paramList[0].value = String(data.value ?? data);
      } else if (topic.includes("telemetry/rpm-left")) {
        this.paramList[1].value = String(data.value ?? data);
      } else if (topic.includes("telemetry/rpm-right")) {
        this.paramList[2].value = String(data.value ?? data);
      } else if (topic.includes("telemetry/co2")) {
        this.paramList[3].value = String(data.value ?? data);
      } else if (topic.includes("status") && typeof data === "object") {
        if (data.mode)
          this.runMode = data.mode;
        if (data.runTime !== void 0)
          this.runTime = this.formatSeconds(data.runTime);
        if (data.setTime !== void 0)
          this.setTime = this.formatSeconds(data.setTime);
      }
    },
    formatShakerParamText(key, val) {
      const num = Number(val);
      if (isNaN(num))
        return String(val);
      if (key === "rpm_real_val" || key === "rpm_set_val") {
        return String(Math.round(num));
      }
      return num.toFixed(1);
    },
    applyShakerDataToUI(params) {
      if (!params || typeof params !== "object")
        return;
      if (params.temp_set_val !== void 0) {
        this.paramList[0].setValue = this.formatShakerParamText("temp_set_val", params.temp_set_val);
      }
      if (params.rpm_set_val !== void 0) {
        const rpmSet = this.formatShakerParamText("rpm_set_val", params.rpm_set_val);
        this.paramList[1].setValue = rpmSet;
        this.paramList[2].setValue = rpmSet;
      }
      if (params.co2_set_val !== void 0) {
        this.paramList[3].setValue = this.formatShakerParamText("co2_set_val", params.co2_set_val);
      }
      if (params.humi_set_val !== void 0) {
        this.paramList[4].setValue = this.formatShakerParamText("humi_set_val", params.humi_set_val);
      }
      if (params.temp_real_val !== void 0) {
        this.paramList[0].value = this.formatShakerParamText("temp_real_val", params.temp_real_val);
      }
      if (params.rpm_real_val !== void 0) {
        const rpmReal = this.formatShakerParamText("rpm_real_val", params.rpm_real_val);
        this.paramList[1].value = rpmReal;
        this.paramList[2].value = rpmReal;
      }
      if (params.co2_real_val !== void 0) {
        this.paramList[3].value = this.formatShakerParamText("co2_real_val", params.co2_real_val);
      }
      if (params.humi_real_val !== void 0) {
        this.paramList[4].value = this.formatShakerParamText("humi_real_val", params.humi_real_val);
      }
      if (params.temp_is_run_flag !== void 0) {
        this.paramList[0].stateRun = this.formatShakerParamText("temp_is_run_flag", params.temp_is_run_flag);
      }
      if (params.temp_is_heat_flag !== void 0) {
        this.paramList[0].stateHeatRun = this.formatShakerParamText("temp_is_heat_flag", params.temp_is_heat_flag);
      }
      if (params.temp_is_cool_flag !== void 0) {
        this.paramList[0].stateCoolRun = this.formatShakerParamText("temp_is_cool_flag", params.temp_is_cool_flag);
      }
      if (params.left_motor_is_run_flag !== void 0) {
        this.paramList[1].stateRun = this.formatShakerParamText("left_motor_is_run_flag", params.left_motor_is_run_flag);
      }
      if (params.left_motor_is_fw_flag !== void 0) {
        this.paramList[1].stateFWRun = this.formatShakerParamText("left_motor_is_fw_flag", params.left_motor_is_fw_flag);
      }
      if (params.right_motor_is_run_flag !== void 0) {
        this.paramList[2].stateRun = this.formatShakerParamText("right_motor_is_run_flag", params.right_motor_is_run_flag);
      }
      if (params.right_motor_is_fw_flag !== void 0) {
        this.paramList[2].stateFWRun = this.formatShakerParamText("right_motor_is_fw_flag", params.right_motor_is_fw_flag);
      }
      if (params.CO2_is_run_flag !== void 0) {
        this.paramList[3].stateRun = this.formatShakerParamText("CO2_is_run_flag", params.CO2_is_run_flag);
      }
      if (params.humid_is_run_flag !== void 0) {
        this.paramList[4].stateRun = this.formatShakerParamText("humid_is_run_flag", params.humid_is_run_flag);
      }
      this.paramList.forEach((item) => {
        if (item.stateRun === "1.0") {
          item.status = "运行";
          item.key === "temp" ? item.stateCoolRun === "1.0" ? "rotate-anim" : "pulse-anim" : item.key === "rpm-left" || item.key === "rpm-right" ? item.stateFWRun === "1.0" ? "rotate-anim" : "rotate-reverse" : item.key === "co2" || item.key === "humi" ? "pulse-anim" : "";
        } else {
          item.status = "停止";
        }
      });
      this.paramList = this.paramList.slice();
    },
    formatSeconds(sec) {
      const s = Number(sec) || 0;
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const r = String(s % 60).padStart(2, "0");
      return `${m}:${r}`;
    },
    onParamStop(index) {
      this.paramList[index].status = "停止";
      utils_mqttClient.publishCommand("stop");
      common_vendor.index.showToast({ title: "已停止", icon: "none" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: $data.statusBarHeight + "px",
    b: common_vendor.t($data.wifiStatusText),
    c: common_vendor.t($data.commDisplayText),
    d: common_vendor.n($data.commDisplayClass),
    e: common_vendor.o((...args) => $options.goWifi && $options.goWifi(...args), "e6"),
    f: common_vendor.f($data.paramList, (item, index, i0) => {
      return common_vendor.e({
        a: common_vendor.t(item.name),
        b: common_vendor.t(item.status),
        c: item.subValue
      }, item.subValue ? {
        d: common_vendor.t(item.subValue)
      } : {}, {
        e: common_vendor.t(item.value),
        f: common_vendor.t(item.unit),
        g: common_vendor.n(item.stateRun === "1.0" ? item.key === "temp" ? item.stateCoolRun === "1.0" ? "rotate-anim" : "pulse-anim" : item.key === "rpm-left" || item.key === "rpm-right" ? item.stateFWRun === "1.0" ? "rotate-anim" : "rotate-reverse" : item.key === "co2" || item.key === "humi" ? "pulse-anim" : "" : ""),
        h: common_vendor.n(item.stateRun === "1.0" ? item.status = "运行" : item.status = "停止"),
        i: item.key === "temp" ? item.stateRun === "0.0" ? "/static/state/temp_default.png" : item.stateCoolRun === "1.0" ? "/static/state/coolRunLogo.png" : item.stateHeatRun === "1.0" ? "/static/state/heatRunLogo.png" : "/static/state/temp_default.png" : item.key === "rpm-left" ? item.stateRun === "0.0" ? "/static/state/left_motor_default.png" : item.stateFWRun === "1.0" ? "/static/state/ClockwiseRunLogo.png" : "/static/state/AnticlockwiseRunLogo.png" : item.key === "rpm-right" ? item.stateRun === "0.0" ? "/static/state/right_motor_default.png" : item.stateFWRun === "1.0" ? "/static/state/ClockwiseRunLogo.png" : "/static/state/AnticlockwiseRunLogo.png" : item.key === "co2" ? item.stateRun === "1.0" ? "/static/state/ExhaustRunLogo.png" : "/static/state/co2_default.png" : item.key === "humi" ? item.stateRun === "1.0" ? "/static/state/HumidityRunLogo.png" : "/static/state/humid_default.png" : "/static/state/default.png",
        j: common_vendor.t(item.setLabel),
        k: common_vendor.t(item.setValue),
        l: common_vendor.o(($event) => $options.onParamStop(index), item.key),
        m: item.cardColor,
        n: item.key
      });
    }),
    g: $data.paramRowHeight + "px",
    h: $data.paramScrollHeight + "px",
    i: common_vendor.t($data.runMode),
    j: common_vendor.t($data.runTime),
    k: common_vendor.t($data.setTime),
    l: common_assets._imports_0,
    m: common_assets._imports_1,
    n: common_assets._imports_2
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-1cf27b2a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
