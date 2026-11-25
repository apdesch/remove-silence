import type { Tape } from "./createTape";

type SnippetPlayer = Readonly<{
  play: (sample: number, rate: number) => void;
  hush: () => void;
  isOver: () => boolean;
  from: () => number;
}>;

// Long enough to hear a word, short enough to keep up with the hand; the
// snippets in DaVinci Resolve measure about 150–250 ms.
const snippetMilliseconds = 200;

// Plays scrub snippets on the tape: each from a sample at ±1×, and hush
// fades out the one sounding once it's over (the tape would otherwise
// carry on past it).
const createSnippetPlayer = (readTape: () => Tape | null): SnippetPlayer => {
  let from = 0;
  let startedAt = 0;
  let isSounding = false;
  return {
    play: (sample, rate) => {
      from = sample;
      startedAt = performance.now();
      isSounding = true;
      void readTape()?.play(sample, rate);
    },
    hush: () => {
      if (isSounding) void readTape()?.stop();
      isSounding = false;
    },
    isOver: () => performance.now() - startedAt >= snippetMilliseconds,
    from: () => from,
  };
};

export type { SnippetPlayer };
export default createSnippetPlayer;
