import type { PageSettings } from "./settings";

export type Kind = "word" | "sentence";

export type ErrorCode =
  | "noKey"
  | "badKey"
  | "rateLimit"
  | "busy"
  | "network"
  | "timeout"
  | "badAnswer"
  | "provider"
  /** Chrome has no translator for this and AI was not allowed; the explanation brings a translation instead. */
  | "unavailable"
  | "reload";

export interface LookupRequest {
  part: "translate" | "explain";
  kind: Kind;
  text: string;
  /** "text" with its formatting (see format.ts); empty when it has none. */
  formatted: string;
  /** The sentence around a word, empty for sentences. */
  sentence: string;
  /** Who may translate. "chrome" when an AI answer that includes a translation is already on its way. */
  by: "any" | "chrome" | "ai";
}

export interface Explanation {
  translation: string;
  meaning: string;
  /** Words only; empty for sentences. */
  ipa: string;
  partOfSpeech: string;
  example: string;
  /** Sentences only. */
  points: string[];
}

export type LookupReply =
  | { ok: true; part: "translate"; translation: string; source: "chrome" | "ai"; /** Ask again with by: "ai" for the translation the reader prefers. */ preview: boolean }
  | { ok: true; part: "explain"; explanation: Explanation }
  | { ok: false; code: ErrorCode; detail?: string };

/** One port carries one request and one reply; closing it cancels the request. */
export const LOOKUP_PORT = "lookup";

export type RuntimeMessage =
  | { type: "getPageSettings" }
  | { type: "openOptions" }
  | { type: "speak"; text: string }
  | { type: "stopSpeaking" }
  | { type: "testAi" }
  | { type: "offscreenTranslate"; lines: string[]; target: string };

export type TabMessage = { type: "pageSettings"; settings: PageSettings };

export type OffscreenReply = { lines: string[] | null };
