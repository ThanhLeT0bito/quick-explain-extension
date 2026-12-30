import type { Provider, Settings } from "../../shared/settings";
import { claude } from "./claude";
import { LookupError } from "./errors";
import { gemini } from "./gemini";
import { groq } from "./groq";
import type { Prompt } from "./prompt";
import type { Complete } from "./types";

const CLIENTS: Record<Provider, Complete> = { gemini, groq, claude };

/** A faster model of the same service, used while the chosen one is overloaded or slow. */
const BACKUP: Partial<Record<Provider, string>> = { gemini: "gemini-3.5-flash-lite" };

export const TIMEOUT_MS = 20_000;
export const SLOW_MS = 5_000;
const AVOID_MS = 5 * 60_000;

/** Models to skip until the given time, so that only the first lookup waits for an overloaded one. */
const avoidUntil = new Map<string, number>();
export const forgetSlowModels = () => avoidUntil.clear();

/** Asks the selected AI and turns every failure into a LookupError. */
export async function askAi<T>(
  settings: Settings,
  prompt: Prompt,
  read: (answer: unknown) => T,
  signal: AbortSignal,
  { timeoutMs = TIMEOUT_MS, slowMs = SLOW_MS } = {},
): Promise<T> {
  const { provider } = settings;
  const model = settings.models[provider];
  const key = settings.keys[provider];
  if (!key) throw new LookupError("noKey");

  const timeout = AbortSignal.timeout(timeoutMs);
  const finished = new AbortController();
  const ask = async (name: string): Promise<T> => {
    try {
      const both = AbortSignal.any([signal, timeout, finished.signal]);
      return read(await CLIENTS[provider]({ ...prompt, key, model: name, signal: both }));
    } catch (error) {
      if (error instanceof LookupError) throw error;
      throw new LookupError(timeout.aborted ? "timeout" : "network");
    }
  };

  const backup = BACKUP[provider];
  if (!backup || backup === model) return ask(model);
  if ((avoidUntil.get(model) ?? 0) > Date.now()) return ask(backup);
  const avoid = () => avoidUntil.set(model, Date.now() + AVOID_MS);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const first = ask(model);
    const slow = new Promise<"slow">((resolve) => (timer = setTimeout(resolve, slowMs, "slow")));
    const outcome = await Promise.race([first.then((value) => ({ value }), (error: LookupError) => ({ error })), slow]);
    if (outcome !== "slow") {
      if ("value" in outcome) return outcome.value;
      if (outcome.error.code !== "busy") throw outcome.error;
      avoid();
      return await ask(backup);
    }
    // Keep waiting for the chosen model too; whichever answers first wins.
    const second = ask(backup).then((value) => (avoid(), value));
    return await Promise.any([first, second]).catch((all: AggregateError) => Promise.reject(all.errors[0]));
  } finally {
    clearTimeout(timer);
    finished.abort();
  }
}
