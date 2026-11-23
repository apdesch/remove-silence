const ERROR_MESSAGES = {
  "forbidden": "This app only accepts requests from this computer.",
  "too-large": "That file is larger than the upload limit.",
  "empty": "That file is empty.",
  "write-failed": "The file couldn't be saved. Check that the disk has space.",
  "unreadable": "That file isn't an audio or video file this app can read.",
  "no-audio": "That file has no audio track.",
  "invalid-duration": "That file's length couldn't be read.",
  "not-found": "That media file is no longer available.",
  "storage-unsafe": "The media folder isn't safe to use. See the server log.",
  "offline": "The app's server didn't answer. Check that it's still running.",
  "unexpected": "Something went wrong. Please try again."
} as const;

type ErrorCode = keyof typeof ERROR_MESSAGES;

const isErrorCode = (value: unknown): value is ErrorCode => {
  return typeof value === "string" && Object.hasOwn(ERROR_MESSAGES, value);
};

const getErrorMessage = (code: unknown) => {
  if (!isErrorCode(code)) return ERROR_MESSAGES.unexpected;
  return ERROR_MESSAGES[code];
};

const errorResponse = (code: ErrorCode, status: number) => {
  const body = { error: code, message: ERROR_MESSAGES[code] };
  return Response.json(body, { status });
};

export { errorResponse, getErrorMessage };
