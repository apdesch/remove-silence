import type { FC, ReactNode } from "react";

import AppHeader from "./AppHeader";

type EmptyWorkspaceProps = { children: ReactNode };

// One size for every step (choose, upload, playback copy), so the panel
// never jumps; the editor replaces the whole screen once the file is ready.
const panelClassName = "relative h-64 w-full max-w-[560px]";
const mainClassName = "flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-auto p-4";

const EmptyWorkspace: FC<EmptyWorkspaceProps> = ({ children }) => (
  <>
    <AppHeader
      fileName={null}
      fileActions={null}
      actions={null}
      history={null}
      exportMenu={null}
    />
    <main className={mainClassName}>
      <h2 className="text-center text-2xl font-semibold text-foreground">
        Find and remove silences in audio and video
      </h2>
      <div className={panelClassName}>{children}</div>
    </main>
  </>
);

export default EmptyWorkspace;
