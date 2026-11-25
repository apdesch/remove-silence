import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";

type FollowState = Readonly<{
  mode: FollowMode;
  direction: number;
  playheadX: number;
  scrollLeft: number;
  viewWidth: number;
  contentWidth: number;
}>;

const scrollMark = 0.75;
const catchUpMark = 0.25;

// Playing backwards (J) mirrors it: the playhead is kept a quarter of the
// way in from the left, and one out of view ahead is brought to ¾.
const findReverseTarget = (state: FollowState) => {
  const { playheadX, scrollLeft, viewWidth } = state;
  const isAhead = playheadX > scrollLeft + viewWidth;
  if (isAhead) return playheadX - viewWidth * scrollMark;
  const isPastMark = playheadX - scrollLeft < viewWidth * catchUpMark;
  return isPastMark ? playheadX - viewWidth * catchUpMark : null;
};

const findTarget = (state: FollowState) => {
  const { mode, playheadX, scrollLeft, viewWidth } = state;
  if (mode === "fixed") return playheadX - viewWidth / 2;
  if (state.direction < 0) return findReverseTarget(state);
  if (playheadX < scrollLeft) return playheadX - viewWidth * catchUpMark;
  const isPastMark = playheadX - scrollLeft > viewWidth * scrollMark;
  if (isPastMark) return playheadX - viewWidth * scrollMark;
  return null;
};

const getFollowScroll = (state: FollowState) => {
  if (state.mode === "off") return null;
  const target = findTarget(state);
  if (target === null) return null;
  const maxScroll = Math.max(state.contentWidth - state.viewWidth, 0);
  const next = Math.round(Math.min(Math.max(target, 0), maxScroll));
  return next === Math.round(state.scrollLeft) ? null : next;
};

export default getFollowScroll;
