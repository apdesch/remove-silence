"use client";

import { FolderOpen, X } from "lucide-react";
import {  useRef } from "react";

import type { ChangeEvent, FC } from "react";

import IconButton from "@/components/ui/IconButton";

type FileActionsProps = {
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
};

const FileActions: FC<FileActionsProps> = ({ onOpenFile, onCloseFile }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => inputRef.current?.click();

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onOpenFile(file);
  };

  return (
    <span className="flex shrink-0 items-center">
      <IconButton label="Open another file" onClick={openPicker}>
        <FolderOpen className="size-4" />
      </IconButton>
      <IconButton label="Close file" onClick={onCloseFile}>
        <X className="size-4" />
      </IconButton>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,video/*,.braw,.r3d"
        tabIndex={-1}
        aria-hidden
        className="hidden"
        onChange={handleChange}
      />
    </span>
  );
};

export default FileActions;
