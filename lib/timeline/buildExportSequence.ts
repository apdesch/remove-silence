import type { SequenceMode } from "./buildSequence";
import type { TimelineDocument } from "./createTimelineDocument";

import buildSequence from "./buildSequence";
import rippleDelete from "./edits/rippleDelete";

// People see silences skipped while playing and expect the export to match,
// even if they never pressed Cut: an uncut document exports as if it were
// cut, so a file never comes back unchanged. A real cut exports as it is.
const buildExportSequence = (
  document: TimelineDocument,
  mode: SequenceMode,
) => {
  const { cuts } = rippleDelete(document);
  return buildSequence(cuts, document.totalFrames, mode);
};

export default buildExportSequence;
