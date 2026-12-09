import { useRef } from "react";

import type { FC, ReactNode } from "react";
import type { DrawerChoice } from "./useDetectionDrawer";

import SectionBoundary from "./SectionBoundary";
import TimelineResizeGrip from "./TimelineResizeGrip";
import toTimelineRows from "./toTimelineRows";
import useStageLimit from "./useStageLimit";
import useTimelineHeight from "./useTimelineHeight";

type WorkspaceLayoutProps = {
  video: ReactNode;
  detection: ReactNode;
  detectionChoice: DrawerChoice;
  timeline: ReactNode;
};

type SectionProps = {
  label: string;
  className: string;
  children: ReactNode;
};

const sectionClassName = "flex min-w-0 items-center-safe justify-center rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground max-sm:p-3";
// The app fills the window and never scrolls as a page, at every size: the
// timeline keeps its height (or the one it was dragged to), the viewer takes
// the rest, and a panel that needs more room scrolls inside itself.
const mainClassName = "grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-3 p-3";
const stageClassName = "relative grid min-h-0 grid-rows-[minmax(0,1fr)] gap-3 max-lg:overflow-hidden";
const columnClassName = "lg:grid-cols-[minmax(0,1fr)_320px]";
// Below lg the same section slides in over the viewer from the right (the
// whole viewer on phones), so the viewer keeps its size and the timeline
// stays in view. It's moved off and made invisible rather than removed, so
// it can animate both ways.
const drawerClassName = "absolute inset-y-0 right-0 z-20 min-h-0 w-80 shadow-lg transition-[translate,visibility] duration-200 ease-out max-sm:w-full motion-reduce:transition-none lg:static lg:w-auto lg:translate-x-0 lg:shadow-none lg:transition-none";
// The panel scrolls inside its padding, never at its border, so text is
// never seen cut off by a visible edge.
const scrollAreaClassName = "flex min-h-0 w-full items-center-safe justify-center self-stretch overflow-y-auto max-lg:items-start";

const visibilityClassNames = {
  default: "max-lg:invisible max-lg:translate-x-full",
  open: "translate-x-0",
  closed: "invisible translate-x-full lg:hidden",
};

const Section: FC<SectionProps> = ({ label, className, children }) => (
  <section
    id={`${label.toLowerCase()}-section`}
    aria-label={label}
    className={`${sectionClassName} ${className}`}
  >
    <SectionBoundary name={label.toLowerCase()}>{children}</SectionBoundary>
  </section>
);

const WorkspaceLayout: FC<WorkspaceLayoutProps> = ({
  video,
  detection,
  detectionChoice,
  timeline,
}) => {
  const mainRef = useRef<HTMLElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const detectionRef = useRef<HTMLDivElement>(null);
  const { share } = useTimelineHeight();
  const rows = share === null ? undefined : toTimelineRows(`${share * 100}%`);
  const hasColumn = detectionChoice !== "closed";
  useStageLimit({ mainRef, stageRef, detectionRef }, hasColumn);
  const detectionClassName = [
    drawerClassName,
    visibilityClassNames[detectionChoice],
  ].join(" ");
  return (
    <main
      ref={mainRef}
      className={mainClassName}
      style={{ gridTemplateRows: rows }}
    >
      <div
        ref={stageRef}
        className={`${stageClassName} ${hasColumn ? columnClassName : ""}`}
      >
        <Section label="Viewer" className="min-h-0 p-2">
          {video}
        </Section>
        <Section label="Detection" className={detectionClassName}>
          <div ref={detectionRef} className={scrollAreaClassName}>
            {detection}
          </div>
        </Section>
      </div>
      <div ref={timelineRef} className="relative grid min-h-0">
        <TimelineResizeGrip mainRef={mainRef} timelineRef={timelineRef} />
        <Section label="Timeline" className="min-h-48">
          {timeline}
        </Section>
      </div>
    </main>
  );
};

export default WorkspaceLayout;
