// Open menus, dialogs and lists keep their keys for choosing items.
const popups = "[role='menu'], [role='dialog'], [role='listbox']";

// Keys the focused control would take for itself: Space or Enter pressing a
// button, and Tab moving focus. Bound to an action, they run it instead
// (DESIGN_SPEC §11), as in Resolve; unbound, the browser keeps them.
const isFocusKey = (event: KeyboardEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest(popups) !== null) return false;
  if (event.key === "Tab") return true;
  const isPress = event.key === " " || event.key === "Enter";
  return isPress && target.closest("button") !== null;
};

export default isFocusKey;
