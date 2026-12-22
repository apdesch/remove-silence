type ErrorCode =
  | "forbidden"
  | "too-large"
  | "empty"
  | "write-failed"
  | "disk-full"
  | "unreadable"
  | "no-audio"
  | "invalid-duration"
  | "not-found"
  | "storage-unsafe"
  | "canceled"
  | "offline"
  | "invalid-export"
  | "unexpected";

const errorMessages: Record<ErrorCode, string> = {
  "forbidden": "This app only accepts requests from this computer.",
  "too-large": "That file is larger than the upload limit.",
  "empty": "That file is empty.",
  "write-failed": "The file couldn't be saved. Check that the disk has space.",
  "disk-full":
    "There isn't enough disk space to open this file. " +
    "Free some space and try again.",
  "unreadable": "That file isn't an audio or video file this app can read.",
  "no-audio": "That file has no audio track.",
  "invalid-duration": "That file's length couldn't be read.",
  "not-found": "That media file is no longer available.",
  "storage-unsafe": "The media folder isn't safe to use. See the server log.",
  "canceled": "The upload was canceled.",
  "invalid-export": "That export couldn't be started.",
  "offline": "The app's server didn't answer. Check that it's still running.",
  "unexpected": "Something went wrong. Please try again.",
};

export type { ErrorCode };
export default errorMessages;
