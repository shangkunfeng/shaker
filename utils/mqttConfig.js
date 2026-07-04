"use strict";
const mqttConfig = {
  host: "ceb51019.ala.cn-shenzhen.emqxsl.cn",
  port: 8084,
  path: "/mqtt",
  username: "app_user",
  password: "1234567890",
  deviceId: "001",
  get topicPrefix() {
    return "lab/shaker/" + this.deviceId;
  },
  get subscribeTopics() {
    var p = this.topicPrefix;
    return [
      "shaker/test",
      "Shaker_Test",
      "shaker/shaker_001/data",
      p + "/telemetry/#",
      p + "/status",
      p + "/meta/online"
    ];
  }
};
exports.mqttConfig = mqttConfig;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/mqttConfig.js.map
