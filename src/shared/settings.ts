import { findLanguage } from "./languages";

export type Provider = "gemini" | "groq" | "claude";
export type Action = "explain" | "translate" | "icon" | "off";

export interface Settings {
  provider: Provider;
  keys: Record<Provider, string>;
  models: Record<Provider, string>;
  doubleClick: Action;
  select: Action;
  target: string;
  explainIn: "native" | "english";
  /** "chrome" still falls back to the AI when Chrome cannot translate. */
  translator: "chrome" | "ai";
  disabledHosts: string[];
}

/** The part of the settings web pages' content scripts may see: no keys. */
export type PageSettings = Pick<Settings, "doubleClick" | "select" | "target" | "disabledHosts">;

export const PROVIDERS: readonly Provider[] = ["gemini", "groq", "claude"];

export const DEFAULT_MODELS: Record<Provider, string> = {
  gemini: "gemini-3.8-flash",
  groq: "openai/gpt-oss-120b",
  claude: "claude-haiku-5-5",
};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

const ACTIONS: readonly Action[] = ["explain", "translate", "icon", "off"];

export function normalize(raw: unknown): Settings {
  const value = (raw ?? {}) as Partial<Settings>;
  const perProvider = (source: unknown, fallback: Record<Provider, string>) =>
    Object.fromEntries(
      PROVIDERS.map((provider) => {
        const text = (source as Record<string, unknown> | undefined)?.[provider];
        return [provider, (typeof text === "string" && text.trim()) || fallback[provider]];
      }),
    ) as Record<Provider, string>;

  return {
    provider: oneOf(value.provider, PROVIDERS, "gemini"),
    keys: perProvider(value.keys, { gemini: "", groq: "", claude: "" }),
    models: perProvider(value.models, DEFAULT_MODELS),
    doubleClick: oneOf(value.doubleClick, ACTIONS, "explain"),
    select: oneOf(value.select, ACTIONS, "icon"),
    target: findLanguage(value.target).code,
    explainIn: oneOf(value.explainIn, ["native", "english"], "native"),
    translator: oneOf(value.translator, ["chrome", "ai"], "chrome"),
    disabledHosts: Array.isArray(value.disabledHosts)
      ? [...new Set(value.disabledHosts.filter((host) => typeof host === "string" && host))]
      : [],
  };
}

export const loadSettings = async (): Promise<Settings> =>
  normalize((await chrome.storage.local.get("settings")).settings);

export async function updateSettings(change: (settings: Settings) => Partial<Settings>): Promise<Settings> {
  const current = await loadSettings();
  const next = normalize({ ...current, ...change(current) });
  await chrome.storage.local.set({ settings: next });
  return next;
}

export const pageSettings = ({ doubleClick, select, target, disabledHosts }: Settings): PageSettings => ({
  doubleClick,
  select,
  target,
  disabledHosts,
});
