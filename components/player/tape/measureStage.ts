// The stage's size in device pixels: pictures are decoded at it and the
// canvas covering the stage is drawn at it.
const measureStage = (stage: HTMLElement) => {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(stage.clientWidth * ratio);
  return { width, height: Math.round(stage.clientHeight * ratio) };
};

export default measureStage;
