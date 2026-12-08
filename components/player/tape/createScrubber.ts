import type { SnippetPlayer } from "./createSnippetPlayer";
import type { Tape } from "./createTape";

import createFrameLoop from "./createFrameLoop";
import createSnippetPlayer from "./createSnippetPlayer";

type Scrubber = Readonly<{
  start: (sample: number) => void;
  move: (sample: number) => void;
  end: () => void;
}>;

// When a snippet ends: the next one plays from where the pointer is now,
// in the direction it moved (reversed when dragging back); if it hasn't
// moved, the sound stops until it does.
const followPointer = (snippets: SnippetPlayer, pointer: number) => {
  const direction = Math.sign(pointer - snippets.from());
  if (direction === 0) return snippets.hush();
  snippets.play(pointer, direction);
};

// Each animation frame while the drag lasts (readPointer gives null once
// it ends), checks whether the snippet is over.
const loopSnippets = (
  snippets: SnippetPlayer,
  readPointer: () => number | null,
) => {
  return createFrameLoop(() => {
    const pointer = readPointer();
    if (pointer === null) return false;
    if (snippets.isOver()) followPointer(snippets, pointer);
    return true;
  });
};

// Scrubbing as in DaVinci Resolve: snippets of normal-speed audio from the
// playhead, back to back while the pointer moves, and silence once it
// pauses. The first snippet plays forward from where the drag starts,
// which is already 3 px from the press (useScrubDrag).
const createScrubber = (readTape: () => Tape | null) => {
  const snippets = createSnippetPlayer(readTape);
  let pointer: number | null = null;
  const loop = loopSnippets(snippets, () => pointer);
  const scrubber: Scrubber = {
    start: (sample) => {
      pointer = sample;
      snippets.play(sample, 1);
      loop.start();
    },
    move: (sample) => {
      pointer = sample;
    },
    end: () => {
      pointer = null;
      snippets.hush();
    },
  };
  return scrubber;
};

export default createScrubber;
