import type { FC } from "react";
import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";
import type { UploadedVideo } from "@/lib/media/uploadMedia";

type UnplayableMessageProps = {
  video: UploadedVideo;
};

const messageClassName = "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-white/80";

const UnplayableMessage: FC<UnplayableMessageProps> = ({ video }) => {
  const codecName = describeVideoCodec(video);
  return (
    <div role="status" className={messageClassName}>
      <p>This browser can’t play {codecName} video.</p>
      <p>
        Detection and export still use your original file, frame for frame.
      </p>
    </div>
  );
};

export default UnplayableMessage;
