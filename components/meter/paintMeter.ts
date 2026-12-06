import type { MeterChannel } from "@/lib/meter/silentChannel";

import meterDeflection from "@/lib/meter/meterDeflection";
import silentChannel from "@/lib/meter/silentChannel";

type MeterColors = Readonly<{
  zones: readonly string[];
  clip: string;
  ring: string;
  label: string;
  unlit: string;
  font: string;
}>;
type MeterScene = Readonly<{
  channels: readonly MeterChannel[];
  thresholdDb: number;
  now: number;
}>;
type MeterLayout = Readonly<{
  top: number;
  barsHeight: number;
  isTall: boolean;
}>;
type Painter = Readonly<{
  context: CanvasRenderingContext2D;
  colors: MeterColors;
  layout: MeterLayout;
}>;

const barWidth = 12;
const barGap = 16;
// The scale's labels end here, 6 px before the first bar.
const scaleEnd = 26;
const headHeight = 22;
const tallFoot = 30;
const shortFoot = 16;
// Below this the scale drops to five labels, so none overlap.
const tallBars = 230;
const tallScale: readonly number[] = [0, -6, -12, -18, -24, -30, -40, -50, -60];
const shortScale: readonly number[] = [0, -6, -18, -40, -60];
const zones: readonly Readonly<{ from: number; to: number }>[] = [
  { from: -70, to: -18 },
  { from: -18, to: -6 },
  { from: -6, to: 0 },
];
const unlitAlpha = 0.13;
const channelNames: readonly string[] = ["L", "R"];

const toLayout = (height: number): MeterLayout => {
  const isTall = height - headHeight - tallFoot >= tallBars;
  const foot = isTall ? tallFoot : shortFoot;
  return {
    top: headHeight,
    barsHeight: Math.max(0, height - headHeight - foot),
    isTall,
  };
};

const levelY = ({ top, barsHeight }: MeterLayout, decibels: number) => {
  return top + barsHeight * (1 - meterDeflection(decibels));
};

const barX = (index: number) => scaleEnd + 6 + index * (barWidth + barGap);

const zoneColor = (colors: MeterColors, decibels: number) => {
  const index = zones.findLastIndex(({ from }) => decibels >= from);
  return colors.zones[Math.max(index, 0)] ?? colors.label;
};

const setFont = (painter: Painter, size: number) => {
  const { context, colors } = painter;
  context.font = `${size}px ${colors.font}`;
  context.textBaseline = "middle";
};

const paintScale = (painter: Painter, thresholdDb: number) => {
  const { context, colors, layout } = painter;
  setFont(painter, 9);
  context.textAlign = "right";
  const scale = layout.isTall ? tallScale : shortScale;
  for (const decibels of scale) {
    const isThreshold = decibels === thresholdDb;
    context.fillStyle = isThreshold ? colors.ring : colors.label;
    context.fillText(String(decibels), scaleEnd, levelY(layout, decibels));
  }
};

type Span = Readonly<{ from: number; to: number }>;

const fillSpan = (painter: Painter, x: number, span: Span) => {
  const { context, layout } = painter;
  const top = levelY(layout, span.to);
  context.fillRect(x, top, barWidth, levelY(layout, span.from) - top);
};

const paintBar = (painter: Painter, channel: MeterChannel, index: number) => {
  const { context, colors } = painter;
  const x = barX(index);
  zones.forEach((zone, zoneIndex) => {
    context.fillStyle = colors.zones[zoneIndex] ?? colors.label;
    context.globalAlpha = unlitAlpha;
    fillSpan(painter, x, zone);
    context.globalAlpha = 1;
    const lit = Math.min(zone.to, channel.level);
    if (lit > zone.from) fillSpan(painter, x, { from: zone.from, to: lit });
  });
  if (channel.hold > silentChannel.level) {
    context.fillStyle = zoneColor(colors, channel.hold);
    context.fillRect(x, levelY(painter.layout, channel.hold) - 1, barWidth, 2);
  }
};

const peakText = (hold: number) => (hold < -60 ? "—" : hold.toFixed(1));

const paintHead = (
  painter: Painter,
  channel: MeterChannel,
  scene: MeterScene,
) => {
  const { context, colors } = painter;
  const index = scene.channels.indexOf(channel);
  const x = barX(index);
  const isClipped = scene.now < channel.clipUntil;
  context.fillStyle = isClipped ? colors.clip : colors.unlit;
  context.fillRect(x, headHeight - 7, barWidth, 4);
  setFont(painter, 9);
  context.textAlign = "center";
  context.fillStyle = isClipped ? colors.clip : colors.label;
  context.fillText(peakText(channel.hold), x + barWidth / 2, 7);
};

const paintFoot = (painter: Painter, count: number) => {
  const { context, colors, layout } = painter;
  const bottom = layout.top + layout.barsHeight;
  setFont(painter, 10);
  context.textAlign = "center";
  context.fillStyle = colors.label;
  if (count === channelNames.length) {
    channelNames.forEach((name, index) => {
      context.fillText(name, barX(index) + barWidth / 2, bottom + 9);
    });
  }
  if (!layout.isTall) return;
  setFont(painter, 9);
  context.fillStyle = colors.ring;
  context.fillText("Threshold", barX(0) + barWidth + barGap / 2, bottom + 23);
};

const paintThreshold = (painter: Painter, scene: MeterScene) => {
  const { context, colors, layout } = painter;
  const y = levelY(layout, scene.thresholdDb);
  const right = barX(scene.channels.length - 1) + barWidth + 3;
  context.fillStyle = colors.ring;
  context.fillRect(scaleEnd + 3, y - 0.75, right - scaleEnd - 3, 1.5);
};

// The whole meter, in CSS pixels on a canvas scaled to the device.
const paintMeter = (
  context: CanvasRenderingContext2D,
  colors: MeterColors,
  scene: MeterScene,
) => {
  const { canvas } = context;
  const ratio = canvas.width / Math.max(canvas.clientWidth, 1);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const painter = { context, colors, layout: toLayout(canvas.clientHeight) };
  paintScale(painter, scene.thresholdDb);
  scene.channels.forEach((channel, index) => {
    paintBar(painter, channel, index);
    paintHead(painter, channel, scene);
  });
  paintThreshold(painter, scene);
  paintFoot(painter, scene.channels.length);
};

export type { MeterColors };
export default paintMeter;
