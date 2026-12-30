import type { ErrorCode } from "../../shared/messages";

export class LookupError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly detail?: string,
  ) {
    super(detail ?? code);
  }
}

export function errorForStatus(status: number, detail?: string): LookupError {
  if (status === 401 || status === 403) return new LookupError("badKey", detail);
  if (status === 503 || status === 529) return new LookupError("busy", detail);
  if (status === 429) return new LookupError("rateLimit", detail);
  // Gemini answers 400, not 401, to a malformed key.
  if (status === 400 && /api key/i.test(detail ?? "")) return new LookupError("badKey", detail);
  return new LookupError("provider", `${status}${detail ? `: ${detail.slice(0, 200)}` : ""}`);
}
