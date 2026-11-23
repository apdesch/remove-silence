"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { Upload } from "lucide-react";
import ProgressBar from "@/components/ui/progressBar";
import type { UploadState } from "./useMediaUpload";

type DropZoneProps = Readonly<{
  state: UploadState;
  onFile: (file: File) => void;
}>;
type UploadingProps = Readonly<{ fileName: string; progress: number }>;

const FORMATS = "MP4, MOV, MKV, WebM, WAV, MP3, M4A, AAC, OGG or FLAC";
const CHOOSE_CLASSES = [
  "cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium",
  "text-primary-foreground has-focus-visible:ring-2",
  "has-focus-visible:ring-ring has-focus-visible:ring-offset-2",
  "pointer-coarse:py-3"
].join(" ");
const DROP_CLASSES = [
  "flex size-full flex-col items-center justify-center gap-3 rounded-md",
  "border-2 border-dashed border-border p-6 text-center",
  "data-[dragging=true]:border-ring data-[dragging=true]:bg-muted"
].join(" ");

const ChooseFile = ({ onFile }: Pick<DropZoneProps, "onFile">) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
  };
  return (
    <label className={CHOOSE_CLASSES}>
      Choose file
      <input
        type="file"
        accept="audio/*,video/*"
        className="sr-only"
        onChange={handleChange}
      />
    </label>
  );
};

const DropPrompt = ({ state, onFile }: DropZoneProps) => (
  <>
    <Upload className="size-6 text-muted-foreground" aria-hidden />
    <p className="font-medium text-foreground">Drop an audio or video file</p>
    <ChooseFile onFile={onFile} />
    <p className="text-xs text-muted-foreground">{FORMATS}</p>
    {state.status === "failed" ? (
      <p role="alert" className="text-sm text-silence">
        {state.message}
      </p>
    ) : null}
  </>
);

const UploadingNotice = ({ fileName, progress }: UploadingProps) => (
  <>
    <p className="max-w-full truncate font-medium text-foreground">
      Uploading {fileName}
    </p>
    <ProgressBar label="Upload progress" fraction={progress} />
  </>
);

const DropZoneContent = ({ state, onFile }: DropZoneProps) => {
  if (state.status === "uploading") return <UploadingNotice {...state} />;
  return <DropPrompt state={state} onFile={onFile} />;
};

const useDragHighlight = () => {
  const [isDragging, setIsDragging] = useState(false);
  const onDragOver = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };
  const stopHighlight = () => setIsDragging(false);
  return {
    isDragging,
    onDragOver,
    stopHighlight
  };
};

const droppedFile = (event: DragEvent) => {
  event.preventDefault();
  return event.dataTransfer.files[0];
};

const DropZone = ({ state, onFile }: DropZoneProps) => {
  const isUploading = state.status === "uploading";
  const { isDragging, onDragOver, stopHighlight } = useDragHighlight();
  const onDrop = (event: DragEvent) => {
    stopHighlight();
    const file = droppedFile(event);
    if (file && !isUploading) onFile(file);
  };
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={stopHighlight}
      onDrop={onDrop}
      data-dragging={isDragging}
      className={DROP_CLASSES}
    >
      <DropZoneContent state={state} onFile={onFile} />
    </div>
  );
};

export default DropZone;
