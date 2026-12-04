import type { FC, ReactNode } from "react";
import type { DetectionDrawer } from "./useDetectionDrawer";

import DetectionToggle from "@/components/detection/DetectionToggle";

import AppHeader from "./AppHeader";
import WorkspaceLayout from "./WorkspaceLayout";

type EmptyWorkspaceProps = { viewer: ReactNode; drawer: DetectionDrawer };

// The screen before a file is ready: the drop zone, the upload, and the
// playback copy all show here, so nothing moves until the file opens.
const EmptyWorkspace: FC<EmptyWorkspaceProps> = ({ viewer, drawer }) => (
  <>
    <AppHeader
      fileName={null}
      fileActions={null}
      actions={
        <DetectionToggle isOpen={drawer.isOpen} onToggle={drawer.toggle} />
      }
      history={null}
      exportMenu={null}
    />
    <WorkspaceLayout
      video={viewer}
      detection="Detection settings appear once a file is open."
      detectionChoice={drawer.choice}
      timeline="The timeline appears here."
    />
  </>
);

export default EmptyWorkspace;
