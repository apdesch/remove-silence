import errorMessages from "./errorMessages";
import type { ErrorCode } from "./getErrorMessage";

const errorResponse = (code: ErrorCode, status: number) => {
  const body = { error: code, message: errorMessages[code] };
  return Response.json(body, { status });
};

export default errorResponse;
