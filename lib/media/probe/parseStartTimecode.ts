type StartTimecode = Readonly<{ text: string; dropFrame: boolean }>;

const timecodePattern = /^\d{2}:\d{2}:\d{2}[:;.]\d{2,3}$/;

// A timecode tag like "01:00:00;00": a ";" or "." before the frames means
// drop-frame, written back with ";".
const parseStartTimecode = (text?: string): StartTimecode | null => {
  if (!text || !timecodePattern.test(text)) return null;
  const isDropFrame = /[;.]\d+$/.test(text);
  return {
    text: text.replace(/[;.](\d+)$/, isDropFrame ? ";$1" : ":$1"),
    dropFrame: isDropFrame,
  };
};

export type { StartTimecode };
export default parseStartTimecode;
