import { TriangleAlert } from "lucide-react";

import type { FC } from "react";

const noticeClassName = "flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center";
const commandClassName = "rounded-md border border-border bg-muted px-3 py-1.5 font-mono text-sm text-foreground";
const linkClassName = "underline underline-offset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const FfmpegNotice: FC = () => (
  <main className={noticeClassName}>
    <TriangleAlert aria-hidden className="size-8 text-muted-foreground" />
    <h1 className="text-lg font-semibold text-foreground">
      ffmpeg wasn’t found. Install it and restart the app.
    </h1>
    <p className="max-w-md text-sm text-muted-foreground">
      Remove Silence needs ffmpeg 6 or newer to read, play and export media.
      In the project folder, run:
    </p>
    <code className={commandClassName}>pnpm setup:system</code>
    <p className="max-w-md text-sm text-muted-foreground">
      Or install it yourself from{" "}
      <a href="https://ffmpeg.org/download.html" className={linkClassName}>
        ffmpeg.org
      </a>
      .
    </p>
  </main>
);

export default FfmpegNotice;
