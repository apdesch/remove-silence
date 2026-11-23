"use client";

import type { FC, ReactNode } from "react";
import DropZone from "@/components/media/DropZone";
import useMediaUpload, {
  type UploadState
} from "@/components/media/useMediaUpload";
import { IconButtonProvider } from "@/components/ui/iconButton";
import AppHeader from "./AppHeader";
import SectionBoundary from "./SectionBoundary";

type SectionProps = { label: string; className: string; children: ReactNode };
type VideoAreaProps = {
  uploadState: UploadState;
  onFile: (file: File) => void;
};

const sectionClassName = "flex min-w-0 items-center justify-center rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground";
const mainClassName = "grid flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)_auto]";

const Section: FC<SectionProps> = ({ label, className, children }) => (
  <section aria-label={label} className={`${sectionClassName} ${className}`}>
    <SectionBoundary name={label.toLowerCase()}>{children}</SectionBoundary>
  </section>
);

const VideoArea: FC<VideoAreaProps> = ({ uploadState, onFile }) => {
  const hasMedia = uploadState.status === "ready";
  if (!hasMedia) return <DropZone state={uploadState} onFile={onFile} />;
  return <p>Video preview appears here.</p>;
};

const AppShell: FC = () => {
  const { uploadState, upload } = useMediaUpload();
  const isReady = uploadState.status === "ready";
  const fileName = isReady ? uploadState.media.fileName : null;

  return (
    <IconButtonProvider delayDuration={400}>
      <div className="flex min-h-dvh flex-col">
        <AppHeader fileName={fileName} />
        <main className={mainClassName}>
          <Section label="Video" className="aspect-video p-2 lg:aspect-auto">
            <VideoArea uploadState={uploadState} onFile={upload} />
          </Section>
          <Section label="Detection" className="min-h-40">
            Detection settings appear here.
          </Section>
          <Section label="Timeline" className="min-h-48 lg:col-span-2">
            The timeline appears here.
          </Section>
        </main>
      </div>
    </IconButtonProvider>
  );
};

export default AppShell;
