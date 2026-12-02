type LocalPlayback = "plays" | "needs-copy" | "unknown";

const videoExtensions = /\.(mov|mp4|m4v|mkv|webm|avi|mxf|mts|m2ts)$/i;
const waitLimitMs = 1500;

const isVideoFile = (file: File) => {
  return file.type.startsWith("video/") || videoExtensions.test(file.name);
};

// Chrome opens a ProRes .mov and plays its sound but reports no picture,
// so a video with no width counts as needing a copy.
const waitForMetadata = (video: HTMLVideoElement) => {
  return new Promise<LocalPlayback>((resolve) => {
    const timer = setTimeout(() => resolve("unknown"), waitLimitMs);
    const settle = (result: LocalPlayback) => {
      clearTimeout(timer);
      resolve(result);
    };
    video.addEventListener("loadedmetadata", () => {
      settle(video.videoWidth > 0 ? "plays" : "needs-copy");
    }, { once: true });
    video.addEventListener("error", () => settle("needs-copy"), { once: true });
  });
};

const release = (video: HTMLVideoElement, url: string) => {
  video.removeAttribute("src");
  URL.revokeObjectURL(url);
};

// Before uploading, whether this browser can play the picked file: it
// reads only the file's header, from this computer, so it's quick. The
// server's check after the upload still decides whether a copy is made.
const checkLocalPlayback = async (file: File): Promise<LocalPlayback> => {
  if (!isVideoFile(file)) return "plays";
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  video.preload = "metadata";
  video.src = url;
  const result = await waitForMetadata(video);
  release(video, url);
  return result;
};

export default checkLocalPlayback;
