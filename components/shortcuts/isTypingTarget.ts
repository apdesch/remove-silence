import isFocusKey from "./isFocusKey";

const sliderKeys = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

// Where keys type text. A file picker, checkbox, radio or range slider
// isn't one: after choosing a file or dragging a slider, shortcuts (undo
// above all) must work straight away.
const textFields = [
  "textarea",
  "select",
  "input:not([type=file], [type=checkbox], [type=radio], [type=range])",
].join(", ");

const pressables =
  "button, [role='menuitem'], input[type=checkbox], input[type=radio]";

// Outside a popup, Space and Enter on a button go to isFocusKey.
const isButtonPress = (event: KeyboardEvent, target: HTMLElement) => {
  const isPress = event.key === " " || event.key === "Enter";
  if (!isPress || isFocusKey(event)) return false;
  return target.closest(pressables) !== null;
};

// Keys that belong to what has focus: typing in a field, a slider's own
// keys, and Space or Enter pressing a button.
const isTypingTarget = (event: KeyboardEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  const isField = target.closest(textFields) !== null;
  if (isField || target.isContentEditable) return true;
  const isRange = target.matches("input[type=range]");
  // The big waveform is the playhead, so the playback keys drive it.
  const isSlider = target.matches("[role=slider]:not([data-app-keys])");
  if ((isRange || isSlider) && sliderKeys.has(event.key)) return true;
  return isButtonPress(event, target);
};

export default isTypingTarget;
