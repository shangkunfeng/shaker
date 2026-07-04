"use strict";
const common_vendor = require("../common/vendor.js");
const TAB_BAR_CONTENT_HEIGHT = 50;
function getSafeBottomInset(sys) {
  const info = sys || common_vendor.index.getSystemInfoSync();
  let safeBottom = 0;
  if (info.safeAreaInsets && info.safeAreaInsets.bottom) {
    safeBottom = info.safeAreaInsets.bottom;
  } else if (info.safeArea && info.screenHeight) {
    safeBottom = info.screenHeight - info.safeArea.bottom;
  }
  if (!safeBottom)
    safeBottom = 34;
  return safeBottom;
}
function getTabBarHeight() {
  return TAB_BAR_CONTENT_HEIGHT + getSafeBottomInset();
}
exports.getTabBarHeight = getTabBarHeight;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/tabNavLayout.js.map
