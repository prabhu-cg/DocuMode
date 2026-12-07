import { z } from "zod";

export const ERROR_STATUS = {
  validation_failed: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  unsafe_content: 422,
  rate_limited: 429,
  internal: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

/** An expected failure whose message is safe to show to the user. */
export class AppError extends Error {
  override readonly name = "AppError";
  constructor(
    readonly code: ErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
  get status(): number {
    return ERROR_STATUS[this.code];
  }
}

export interface PublicError {
  code: ErrorCode;
  message: string;
  status: number;
}

/** The only way an error should cross to the client. Unknown errors become opaque. */
export function toPublicError(error: unknown): PublicError {
  if (error instanceof AppError) {
    return { code: error.code, message: error.message, status: error.status };
  }
  return { code: "internal", message: "Something went wrong. Please try again.", status: 500 };
}

/** Server-side validation of untrusted input. Reports field paths, never echoes values. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((i) => i.path.join(".") || "(root)"))];
    throw new AppError("validation_failed", `Invalid input: ${fields.join(", ")}`, {
      cause: result.error,
    });
  }
  return result.data;
}
