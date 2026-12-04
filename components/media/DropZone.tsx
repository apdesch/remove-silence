"use client";

import { Upload } from "lucide-react";
import { useState } from "react";

import type { ChangeEvent, DragEvent, FC } from "react";
import type { UploadState } from "./useMediaUpload";

import ProgressBar from "@/components/ui/ProgressBar";
import StepNumber from "@/components/ui/StepNumber";

import NoAudioDialog from "./NoAudioDialog";

type DropZoneProps = {
  state: UploadState;
  onFile: (file: File) => void;
  onCancel: () => void;
};
type DropPromptProps = { state: UploadState; onFile: (file: File) => void };
type ChooseFileProps = { onFile: (file: File) => void };
type UploadingNoticeProps = {
  fileName: string;
  progress: number;
  isStepped: boolean;
  onCancel: () => void;
};

const uploadFormats = "MP4, MOV, MKV, WebM, WAV, MP3, M4A, AAC, OGG or FLAC";
const chooseClassName = "cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 pointer-coarse:py-3";
const cancelClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const dropClassName = "flex size-full flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-border p-6 text-center data-[dragging=true]:border-ring data-[dragging=true]:bg-muted";

const ChooseFile: FC<ChooseFileProps> = ({ onFile }) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
  };

  return (
    <label className={chooseClassName}>
      Choose file
      <input
        type="file"
        accept="audio/*,video/*,.braw,.r3d"
        className="sr-only"
        onChange={handleChange}
      />
    </label>
  );
};

const DropPrompt: FC<DropPromptProps> = ({ state, onFile }) => (
  <>
    <Upload className="size-6 text-muted-foreground" aria-hidden />
    <p className="font-medium text-foreground">Drop an audio or video file</p>
    <ChooseFile onFile={onFile} />
    <p className="text-xs text-muted-foreground">{uploadFormats}</p>
    {state.status === "failed" && !state.isNoAudio && (
      <p role="alert" className="text-sm text-silence">
        {state.message}
      </p>
    )}
  </>
);

const UploadingNotice: FC<UploadingNoticeProps> = ({
  fileName,
  progress,
  isStepped,
  onCancel,
}) => (
  <>
    <p className="max-w-full truncate font-medium text-foreground">
      {isStepped && <StepNumber step={1} />}
      Uploading {fileName}…
    </p>
    <ProgressBar
      label="Upload progress"
      fraction={isStepped ? progress / 2 : progress}
    />
    {isStepped && (
      <p className="text-xs text-muted-foreground">
        This browser can’t play this video, so a playback copy follows.
      </p>
    )}
    <button type="button" onClick={onCancel} className={cancelClassName}>
      Cancel
    </button>
  </>
);

const DropZone: FC<DropZoneProps> = ({ state, onFile, onCancel }) => {
  const [isDragging, setIsDragging] = useState(false);
  const isUploading = state.status === "uploading";

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !isUploading) onFile(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      data-dragging={isDragging}
      className={dropClassName}
    >
      {state.status === "uploading" && (
        <UploadingNotice {...state} onCancel={onCancel} />
      )}
      {state.status !== "uploading" && (
        <DropPrompt state={state} onFile={onFile} />
      )}
      <NoAudioDialog
        isOpen={state.status === "failed" && state.isNoAudio}
        onFile={onFile}
        onClose={onCancel}
      />
    </div>
  );
};

export default DropZone;
