"use client";

import type { ReactNode } from "react";
import DropZone from "@/components/media/DropZone";
import useMediaUpload, {
  type UploadState
} from "@/components/media/useMediaUpload";
import { IconButtonProvider } from "@/components/ui/iconButton";
import AppHeader from "./AppHeader";
import SectionBoundary from "./SectionBoundary";

type SectionProps = Readonly<{
  label: string;
  className: string;
  children: ReactNode;
}>;

const SECTION_CLASSES = [
  "flex min-w-0 items-center justify-center rounded-lg border",
  "border-border bg-card p-4 text-sm text-muted-foreground"
].join(" ");
const MAIN_CLASSES = [
  "grid flex-1 gap-3 p-3",
  "lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)_auto]"
].join(" ");

const Section = ({ label, className, children }: SectionProps) => (
  <section aria-label={label} className={`${SECTION_CLASSES} ${className}`}>
    <SectionBoundary name={label.toLowerCase()}>{children}</SectionBoundary>
  </section>
);

const VideoArea = ({ state, onFile }: VideoAreaProps) => {
  const isEmpty = state.status !== "ready";
  if (isEmpty) return <DropZone state={state} onFile={onFile} />;
  return <p>Video preview appears here.</p>;
};

type VideoAreaProps = Readonly<{
  state: UploadState;
  onFile: (file: File) => void;
}>;

const EditorSections = (props: VideoAreaProps) => (
  <main className={MAIN_CLASSES}>
    <Section label="Video" className="aspect-video p-2 lg:aspect-auto">
      <VideoArea {...props} />
    </Section>
    <Section label="Detection" className="min-h-40">
      Detection settings appear here.
    </Section>
    <Section label="Timeline" className="min-h-48 lg:col-span-2">
      The timeline appears here.
    </Section>
  </main>
);

const AppShell = () => {
  const { state, upload } = useMediaUpload();
  const fileName = state.status === "ready" ? state.media.fileName : null;
  return (
    <IconButtonProvider delayDuration={400}>
      <div className="flex min-h-dvh flex-col">
        <AppHeader fileName={fileName} />
        <EditorSections state={state} onFile={upload} />
      </div>
    </IconButtonProvider>
  );
};

export default AppShell;
