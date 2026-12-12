"use client";

import type { FC } from "react";

import useMediaLog from "./useMediaLog";
import useTouchLog from "./useTouchLog";

const fingerColors = ["#e11d48", "#2563eb", "#16a34a", "#d97706"];

const layerClassName = "pointer-events-none fixed inset-0 z-[100]";
const fingerClassName = "absolute size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-4";
const panelClassName = "absolute top-2 left-2 rounded bg-black/80 p-2 font-mono text-xs text-white";
const mediaPanelClassName = "absolute bottom-2 left-2 right-2 rounded bg-black/80 p-2 font-mono text-[10px] text-white";

// The timeline's zoom, read from the page so the overlay needs no wiring.
// The server has no page, so it renders a dash.
const readZoom = () => {
  if (typeof document === "undefined") return "–";
  const scroller = document.querySelector("[data-timeline-scroller]");
  const isShown = scroller instanceof HTMLElement && scroller.clientWidth > 0;
  if (!isShown) return "–";
  return `${(scroller.scrollWidth / scroller.clientWidth).toFixed(2)}×`;
};

// Only with pnpm dev:lan --touch-debug: a circle under each finger and the
// last touch events, so a screen recording shows what the browser saw.
const TouchDebug: FC = () => {
  const { fingers, lines } = useTouchLog();
  const mediaLines = useMediaLog();
  return (
    <div className={layerClassName} aria-hidden>
      {fingers.map((finger, index) => (
        <div
          key={finger.id}
          className={fingerClassName}
          style={{
            left: finger.x,
            top: finger.y,
            borderColor: fingerColors[index % fingerColors.length],
          }}
        />
      ))}
      <div className={panelClassName}>
        <div suppressHydrationWarning>
          zoom {readZoom()} · fingers {fingers.length}
        </div>
        {lines.map((line, index) => (
          <div key={`${index}-${line}`}>{line}</div>
        ))}
      </div>
      {mediaLines.length > 0 && (
        <div className={mediaPanelClassName}>
          {mediaLines.map((line, index) => (
            <div key={`${index}-${line}`}>{line}</div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TouchDebug;
