import type { Cut } from "@/lib/skip/findNextCut";

import estimateStartup from "@/lib/skip/estimateStartup";
import judgeHandover from "@/lib/skip/judgeHandover";
import steerSpeed from "@/lib/skip/steerSpeed";

import takeOver from "./takeOver";

type Turn = Readonly<{
  active: HTMLMediaElement;
  standby: HTMLMediaElement;
  cut: Cut | null;
  onSwap: () => void;
}>;

type Rolling = Readonly<{
  phase: "rolling";
  cut: Cut;
  from: number;
  startedAt: number;
}>;

type Step =
  | Readonly<{ phase: "idle" }>
  | Readonly<{ phase: "waiting"; target: number }>
  | Readonly<{ phase: "takenOver"; by: HTMLMediaElement }>
  | Rolling;

type State = Readonly<{ step: Step; startup: number }>;

type Standby = Readonly<{ tick: (turn: Turn) => boolean }>;

// How far before the next clip the standby player waits and starts, and
// how long it runs before its clock is steady enough to steer by.
const rollSeconds = 0.4;
const settleMilliseconds = 100;

const idle: Step = { phase: "idle" };

const cue = (state: State, turn: Turn, cut: Cut): State => {
  const { active, standby } = turn;
  const lead = rollSeconds * active.playbackRate;
  standby.pause();
  standby.muted = true;
  standby.currentTime = Math.max(cut.target - lead, 0);
  return { ...state, step: { phase: "waiting", target: cut.target } };
};

// Ready when it has loaded, and started so that it reaches the next clip
// just as this one ends. Pressing Play just before a cut leaves too
// little time.
const canRoll = (state: State, turn: Turn, cut: Cut) => {
  const { active, standby } = turn;
  if (standby.seeking) return false;
  if (standby.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return false;
  const speed = active.playbackRate;
  const left = (cut.end - active.currentTime) / speed;
  const run = (cut.target - standby.currentTime) / speed;
  return left <= run + state.startup && left >= run - 0.1;
};

const wait = (state: State, turn: Turn): State => {
  const { active, standby, cut } = turn;
  if (!cut) return { ...state, step: idle };
  const { step } = state;
  const isCued = step.phase === "waiting" && step.target === cut.target;
  if (!isCued) return cue(state, turn, cut);
  if (!canRoll(state, turn, cut)) return state;
  const from = standby.currentTime;
  const startedAt = performance.now();
  standby.playbackRate = active.playbackRate;
  standby.play().catch(() => undefined);
  return { ...state, step: {
    phase: "rolling",
    cut,
    from,
    startedAt,
  } };
};

const measureStartup = (rolling: Rolling, turn: Turn) => {
  const elapsed = (performance.now() - rolling.startedAt) / 1000;
  const played = turn.standby.currentTime - rolling.from;
  return elapsed - played / turn.active.playbackRate;
};

const steer = (rolling: Rolling, turn: Turn, behind: number) => {
  const { active, standby } = turn;
  if (performance.now() - rolling.startedAt < settleMilliseconds) return;
  standby.playbackRate = steerSpeed(active.playbackRate, behind);
};

const abandon = (state: State, turn: Turn): State => {
  turn.standby.pause();
  return { ...state, step: idle };
};

const roll = (state: State, rolling: Rolling, turn: Turn): State => {
  const { active, standby } = turn;
  if (standby.paused || active.seeking) return abandon(state, turn);
  const speed = active.playbackRate;
  const left = (rolling.cut.end - active.currentTime) / speed;
  const short = (rolling.cut.target - standby.currentTime) / speed;
  const handover = judgeHandover({ left, short });
  if (handover === "lost") return abandon(state, turn);
  if (handover === "wait") {
    steer(rolling, turn, short - left);
    return state;
  }
  const startup = estimateStartup(state.startup, measureStartup(rolling, turn));
  takeOver(turn);
  turn.onSwap();
  return { startup, step: { phase: "takenOver", by: standby } };
};

// The shuttle's speeds (L) last only until a pause, so they're left to the
// plain jump.
const isBlocked = ({ active, standby }: Turn) => {
  const isShuttling = active.playbackRate !== active.defaultPlaybackRate;
  return isShuttling || standby.readyState === HTMLMediaElement.HAVE_NOTHING;
};

const advance = (state: State, turn: Turn): State => {
  const { step } = state;
  if (step.phase === "takenOver" && step.by !== turn.active) return state;
  if (isBlocked(turn)) return abandon(state, turn);
  if (step.phase === "rolling") return roll(state, step, turn);
  return wait(state, turn);
};

// A second player that makes skips seamless: it waits, muted, just before
// the next clip, starts early, and takes over at the cut, so nothing on
// screen ever seeks. tick runs on every animation frame while playing, and
// is true while the standby player has the skip in hand.
const createStandby = (): Standby => {
  let state: State = { step: idle, startup: 0.04 };
  return {
    tick: (turn) => {
      state = advance(state, turn);
      const { phase } = state.step;
      return phase === "rolling" || phase === "takenOver";
    },
  };
};

export default createStandby;
