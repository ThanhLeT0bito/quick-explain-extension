import type { Provider, Settings } from "../../shared/settings";
import { claude } from "./claude";
import { LookupError } from "./errors";
import { gemini } from "./gemini";
import { groq } from "./groq";
import type { Prompt } from "./prompt";
import type { Complete } from "./types";

const CLIENTS: Record<Provider, Complete> = { gemini, groq, claude };

export const TIMEOUT_MS = 20_000;

/** Asks the selected AI and turns every failure into a LookupError. */
export async function askAi<T>(
  settings: Settings,
  prompt: Prompt,
  read: (answer: unknown) => T,
  signal: AbortSignal,
  timeoutMs = TIMEOUT_MS,
): Promise<T> {
  const { provider } = settings;
  const key = settings.keys[provider];
  if (!key) throw new LookupError("noKey");

  const timeout = AbortSignal.timeout(timeoutMs);
  try {
    const answer = await CLIENTS[provider]({
      ...prompt,
      key,
      model: settings.models[provider],
      signal: AbortSignal.any([signal, timeout]),
    });
    return read(answer);
  } catch (error) {
    if (error instanceof LookupError) throw error;
    throw new LookupError(timeout.aborted ? "timeout" : "network");
  }
}
