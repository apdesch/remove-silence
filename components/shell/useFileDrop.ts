import { useState } from "react";

import type { DragEvent } from "react";

type FileDrop = {
  isDragging: boolean;
  onDragOver: (event: DragEvent) => void;
  onDragLeave: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
};

// The whole window takes a dropped file. Moving onto a child element fires a
// leave too, so only leaving the window itself ends the highlight.
const useFileDrop = (
  onFile: (file: File) => void,
  isEnabled: boolean,
): FileDrop => {
  const [isDragging, setIsDragging] = useState(false);

  const onDragOver = (event: DragEvent) => {
    if (!isEnabled) return;
    event.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (event: DragEvent) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setIsDragging(false);
  };

  const onDrop = (event: DragEvent) => {
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (!isEnabled || !file) return;
    event.preventDefault();
    onFile(file);
  };

  return {
    isDragging,
    onDragOver,
    onDragLeave,
    onDrop,
  };
};

export default useFileDrop;
