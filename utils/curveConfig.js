"use strict";
const CURVE_TYPES = {
  temp: {
    key: "temp",
    label: "温度曲线",
    legend: "Temp",
    color: "#e53935",
    yMax: 50,
    yStep: 10,
    unit: "℃",
    mockRange: [36, 38.5]
  },
  "rpm-left": {
    key: "rpm-left",
    label: "左转速曲线",
    legend: "Speed1",
    color: "#e53935",
    yMax: 400,
    yStep: 80,
    unit: "rpm",
    mockRange: [0, 18]
  },
  "rpm-right": {
    key: "rpm-right",
    label: "右转速曲线",
    legend: "Speed2",
    color: "#e53935",
    yMax: 400,
    yStep: 80,
    unit: "rpm",
    mockRange: [0, 18]
  },
  co2: {
    key: "co2",
    label: "CO2曲线",
    legend: "CO2",
    color: "#3949ab",
    yMax: 10,
    yStep: 2,
    unit: "%",
    mockRange: [4.5, 6.5]
  },
  humi: {
    key: "humi",
    label: "湿度曲线",
    legend: "Humi",
    color: "#43a047",
    yMax: 100,
    yStep: 20,
    unit: "%",
    mockRange: [55, 72]
  }
};
function getCurveConfig(key) {
  return CURVE_TYPES[key] || CURVE_TYPES["rpm-left"];
}
function buildMockSeries(config, count = 120) {
  const [min, max] = config.mockRange;
  const list = [];
  let value = (min + max) / 2;
  for (let i = 0; i < count; i++) {
    value += (Math.random() - 0.5) * (max - min) * 0.08;
    value = Math.max(min, Math.min(max, value));
    list.push(Number(value.toFixed(config.yMax <= 50 ? 1 : 0)));
  }
  return list;
}
exports.buildMockSeries = buildMockSeries;
exports.getCurveConfig = getCurveConfig;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/curveConfig.js.map
