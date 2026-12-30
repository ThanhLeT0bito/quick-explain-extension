export interface JsonSchema {
  type: "object";
  properties: Record<string, { type: "string" | "array"; items?: { type: "string" }; description?: string }>;
  required: string[];
  additionalProperties: false;
}

export interface Completion {
  system: string;
  user: string;
  schema: JsonSchema;
  model: string;
  key: string;
  signal: AbortSignal;
}

/** Sends one request and returns the parsed JSON answer, unchecked. Throws LookupError. */
export type Complete = (request: Completion) => Promise<unknown>;
