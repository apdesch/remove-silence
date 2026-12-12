// The track's own width: the scroller's content, leaving out a trim handle
// that bleeds past the fitted track's edge (scrollWidth would count it).
const readContentWidth = (scroller: HTMLElement) => {
  const content = scroller.firstElementChild;
  if (content instanceof HTMLElement) return content.offsetWidth;
  return scroller.scrollWidth;
};

export default readContentWidth;
