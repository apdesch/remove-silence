import type { ReverseIndex } from "@/lib/reverse/decodeVideoIndex";
import type { Run } from "@/lib/reverse/planRun";
import type { RunPictures } from "./decodeRun";

import planRun from "@/lib/reverse/planRun";

type CachedRun = Readonly<{
  run: Run;
  pictures: Promise<RunPictures | null>;
}>;

type RunCache = Readonly<{
  runFor: (frame: number) => CachedRun | null;
  clear: () => void;
}>;

type DecodeRun = (run: Run) => Promise<RunPictures | null>;

const covers = (cached: CachedRun, frame: number) => {
  return frame >= cached.run.firstFrame && frame <= cached.run.lastFrame;
};

const release = (cached: CachedRun) => {
  void cached.pictures.then((pictures) => {
    pictures?.forEach((bitmap) => bitmap.close());
  });
};

// Holds the run being shown and the one before it, decoded ahead so
// reverse playback crosses a keyframe without a gap; any other run's
// pictures are closed.
const createRunCache = (index: ReverseIndex, decode: DecodeRun): RunCache => {
  let held: CachedRun[] = [];
  const hold = (frame: number) => {
    const found = held.find((cached) => covers(cached, frame));
    const run = found ? null : planRun(index, frame);
    return found ?? (run ? { run, pictures: decode(run) } : null);
  };
  const runFor = (frame: number) => {
    const current = hold(frame);
    const { firstFrame = 0 } = current?.run ?? {};
    const before = firstFrame > 0 ? hold(firstFrame - 1) : null;
    const keep = [current, before].filter((cached) => cached !== null);
    held.filter((cached) => !keep.includes(cached)).forEach(release);
    held = keep;
    return current;
  };
  const clear = () => runFor(-1);
  return { runFor, clear };
};

export type { CachedRun, RunCache };
export default createRunCache;
