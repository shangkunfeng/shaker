"use strict";
function formatYLabel(value) {
  if (Number.isInteger(value))
    return String(value);
  return value.toFixed(1);
}
function drawCurveChart(ctx, width, height, options) {
  const {
    series,
    yMin = 0,
    yMax,
    yStep,
    legend,
    color,
    xOffset = 0,
    xWindow = 60
  } = options;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f8f8f8";
  ctx.fillRect(0, 0, width, height);
  const padLeft = 42;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 10;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const plotX = padLeft;
  const plotY = padTop;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(plotX, plotY, plotW, plotH);
  const minorY = 5;
  const minorX = 10;
  for (let i = 0; i <= minorY; i++) {
    const y = plotY + plotH / minorY * i;
    ctx.strokeStyle = i % 1 === 0 ? "#e0e0e0" : "#ececec";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
    ctx.stroke();
  }
  for (let i = 0; i <= minorX; i++) {
    const x = plotX + plotW / minorX * i;
    ctx.strokeStyle = "#ececec";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, plotY);
    ctx.lineTo(x, plotY + plotH);
    ctx.stroke();
  }
  const majorCount = Math.round((yMax - yMin) / yStep);
  for (let i = 0; i <= majorCount; i++) {
    const val = yMin + yStep * i;
    const y = plotY + plotH - (val - yMin) / (yMax - yMin) * plotH;
    ctx.strokeStyle = "#bdbdbd";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
    ctx.stroke();
    ctx.fillStyle = "#333333";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(formatYLabel(val), padLeft - 6, y);
  }
  const end = Math.min(series.length, xOffset + xWindow);
  const slice = series.slice(xOffset, end);
  if (slice.length > 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    slice.forEach((val, idx) => {
      const x = plotX + idx / Math.max(slice.length - 1, 1) * plotW;
      const y = plotY + plotH - (val - yMin) / (yMax - yMin) * plotH;
      if (idx === 0)
        ctx.moveTo(x, y);
      else
        ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  const legendW = Math.max(58, legend.length * 8 + 28);
  const legendH = 18;
  const legendX = plotX + plotW - legendW - 4;
  const legendY = plotY + 6;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#cccccc";
  ctx.lineWidth = 1;
  ctx.fillRect(legendX, legendY, legendW, legendH);
  ctx.strokeRect(legendX, legendY, legendW, legendH);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(legendX + 6, legendY + legendH / 2);
  ctx.lineTo(legendX + 22, legendY + legendH / 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "11px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(legend, legendX + 26, legendY + legendH / 2);
}
exports.drawCurveChart = drawCurveChart;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/curveRenderer.js.map
