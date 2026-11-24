import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";

type FollowState = Readonly<{
  mode: FollowMode;
  playheadX: number;
  scrollLeft: number;
  viewWidth: number;
  contentWidth: number;
}>;

const scrollMark = 0.75;
const catchUpMark = 0.25;

const findTarget = (state: FollowState) => {
  const { mode, playheadX, scrollLeft, viewWidth } = state;
  if (mode === "fixed") return playheadX - viewWidth / 2;
  if (playheadX < scrollLeft) return playheadX - viewWidth * catchUpMark;
  const isPastMark = playheadX - scrollLeft > viewWidth * scrollMark;
  if (isPastMark) return playheadX - viewWidth * scrollMark;
  return null;
};

// The scroll position that keeps the playing playhead in view, or null when
// the view should stay where it is. Always within the content's bounds.
const getFollowScroll = (state: FollowState) => {
  if (state.mode === "off") return null;
  const target = findTarget(state);
  if (target === null) return null;
  const maxScroll = Math.max(state.contentWidth - state.viewWidth, 0);
  const next = Math.round(Math.min(Math.max(target, 0), maxScroll));
  return next === Math.round(state.scrollLeft) ? null : next;
};

export type { FollowState };
export default getFollowScroll;
