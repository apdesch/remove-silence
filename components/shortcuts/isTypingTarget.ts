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

// Where keys type text. A file picker, checkbox or radio isn't one: after
// choosing a file, shortcuts must work straight away.
const textFields =
  "textarea, select, input:not([type=file], [type=checkbox], [type=radio])";
const pressables =
  "button, [role='menuitem'], input[type=checkbox], input[type=radio]";

// Keys that belong to what has focus: typing in a field, a slider's own
// keys, and Space or Enter pressing a button.
const isTypingTarget = (event: KeyboardEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  const isField = target.closest(textFields) !== null;
  if (isField || target.isContentEditable) return true;
  const isSlider = target.getAttribute("role") === "slider";
  if (isSlider && sliderKeys.has(event.key)) return true;
  const isPress = event.key === " " || event.key === "Enter";
  return isPress && target.closest(pressables) !== null;
};

export default isTypingTarget;
