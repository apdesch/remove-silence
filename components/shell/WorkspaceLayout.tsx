import type { FC, ReactNode } from "react";
import SectionBoundary from "./SectionBoundary";

type WorkspaceLayoutProps = {
  video: ReactNode;
  detection: ReactNode | null;
  timeline: ReactNode;
};
type SectionProps = { label: string; className: string; children: ReactNode };

const sectionClassName = "flex min-w-0 items-center justify-center rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground";
const mainClassName = "grid flex-1 gap-3 p-3 max-sm:pb-24 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)_auto]";

const Section: FC<SectionProps> = ({ label, className, children }) => (
  <section aria-label={label} className={`${sectionClassName} ${className}`}>
    <SectionBoundary name={label.toLowerCase()}>{children}</SectionBoundary>
  </section>
);

const WorkspaceLayout: FC<WorkspaceLayoutProps> = ({
  video,
  detection,
  timeline,
}) => (
  <main className={mainClassName}>
    <Section label="Video" className="aspect-video p-2 lg:aspect-auto">
      {video}
    </Section>
    {detection && (
      <Section label="Detection" className="min-h-40 items-start">
        {detection}
      </Section>
    )}
    <Section label="Timeline" className="min-h-48 lg:col-span-2">
      {timeline}
    </Section>
  </main>
);

export default WorkspaceLayout;
