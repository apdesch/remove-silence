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
  isCompact: boolean;
}>;

type MeterSize = Readonly<{
  barWidth: number;
  barGap: number;
  // The scale's labels end here, 6 px before the first bar.
  scaleEnd: number;
  decimals: number;
  footFont: number;
  // Whether "Threshold" fits under the bars of a tall meter.
  hasThresholdName: boolean;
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
  size: MeterSize;
}>;

const regularSize: MeterSize = {
  barWidth: 12,
  barGap: 16,
  scaleEnd: 26,
  decimals: 1,
  footFont: 10,
  hasThresholdName: true,
};

// Phones: slimmer bars and whole decibels, so the lanes keep their room.
const compactSize: MeterSize = {
  barWidth: 8,
  barGap: 10,
  scaleEnd: 20,
  decimals: 0,
  footFont: 9,
  hasThresholdName: false,
};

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

const barX = ({ size }: Painter, index: number) => {
  return size.scaleEnd + 6 + index * (size.barWidth + size.barGap);
};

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
  const { context, colors, layout, size } = painter;
  setFont(painter, 9);
  context.textAlign = "right";
  const scale = layout.isTall ? tallScale : shortScale;
  for (const decibels of scale) {
    const isThreshold = decibels === thresholdDb;
    context.fillStyle = isThreshold ? colors.ring : colors.label;
    const y = levelY(layout, decibels);
    context.fillText(String(decibels), size.scaleEnd, y);
  }
};

type Span = Readonly<{ from: number; to: number }>;

const fillSpan = (painter: Painter, x: number, span: Span) => {
  const { context, layout, size } = painter;
  const top = levelY(layout, span.to);
  const height = levelY(layout, span.from) - top;
  context.fillRect(x, top, size.barWidth, height);
};

const paintBar = (painter: Painter, channel: MeterChannel, index: number) => {
  const { context, colors, size } = painter;
  const x = barX(painter, index);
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
    const y = levelY(painter.layout, channel.hold) - 1;
    context.fillRect(x, y, size.barWidth, 2);
  }
};

const peakText = (hold: number, { decimals }: MeterSize) => {
  return hold < -60 ? "—" : hold.toFixed(decimals);
};

const paintHead = (
  painter: Painter,
  channel: MeterChannel,
  scene: MeterScene,
) => {
  const { context, colors, size } = painter;
  const index = scene.channels.indexOf(channel);
  const x = barX(painter, index);
  const isClipped = scene.now < channel.clipUntil;
  context.fillStyle = isClipped ? colors.clip : colors.unlit;
  context.fillRect(x, headHeight - 7, size.barWidth, 4);
  setFont(painter, 9);
  context.textAlign = "center";
  context.fillStyle = isClipped ? colors.clip : colors.label;
  const text = peakText(channel.hold, size);
  context.fillText(text, x + size.barWidth / 2, 7);
};

const paintFoot = (painter: Painter, count: number) => {
  const { context, colors, layout, size } = painter;
  const bottom = layout.top + layout.barsHeight;
  const center = (index: number) => barX(painter, index) + size.barWidth / 2;
  setFont(painter, size.footFont);
  context.textAlign = "center";
  context.fillStyle = colors.label;
  if (count === channelNames.length) {
    channelNames.forEach((name, index) => {
      context.fillText(name, center(index), bottom + 9);
    });
  }
  if (!layout.isTall || !size.hasThresholdName) return;
  setFont(painter, 9);
  context.fillStyle = colors.ring;
  const middle = (center(0) + center(1)) / 2;
  context.fillText("Threshold", middle, bottom + 23);
};

const paintThreshold = (painter: Painter, scene: MeterScene) => {
  const { context, colors, layout, size } = painter;
  const y = levelY(layout, scene.thresholdDb);
  const last = barX(painter, scene.channels.length - 1);
  const left = size.scaleEnd + 3;
  context.fillStyle = colors.ring;
  context.fillRect(left, y - 0.75, last + size.barWidth + 3 - left, 1.5);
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
  const size = scene.isCompact ? compactSize : regularSize;
  const painter = {
    context,
    colors,
    layout: toLayout(canvas.clientHeight),
    size,
  };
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
