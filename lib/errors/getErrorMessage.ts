import errorMessages from "./errorMessages";

type ErrorCode = keyof typeof errorMessages;

const isErrorCode = (value: unknown): value is ErrorCode => {
  return typeof value === "string" && Object.hasOwn(errorMessages, value);
};

const getErrorMessage = (code: unknown) => {
  if (!isErrorCode(code)) return errorMessages.unexpected;
  return errorMessages[code];
};

export type { ErrorCode };
export default getErrorMessage;
