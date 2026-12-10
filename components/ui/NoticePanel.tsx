import type { FC, ReactNode } from "react";

type NoticePanelProps = { children: ReactNode };

// The upload notice's look, so the panel doesn't change from one loading
// step to the next; the viewer turns black only when the video is ready.
const panelClassName = "absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground";

const NoticePanel: FC<NoticePanelProps> = ({ children }) => (
  <div className={panelClassName}>{children}</div>
);

export default NoticePanel;
