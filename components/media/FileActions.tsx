"use client";

import { useRef, type ChangeEvent, type FC } from "react";
import { FolderOpen, X } from "lucide-react";
import IconButton from "@/components/ui/IconButton";

type FileActionsProps = {
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
};

// Beside the file name: pick a different file, which replaces this one, or
// close it and go back to the drop zone. The original file is never
// touched; only the app's temporary copy is removed.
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
        accept="audio/*,video/*"
        tabIndex={-1}
        aria-hidden
        className="hidden"
        onChange={handleChange}
      />
    </span>
  );
};

export default FileActions;
