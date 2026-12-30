export const CACHE_LIMIT = 200;
const STORAGE_KEY = "cache";

/** Most recently used answers, kept in session storage so they survive the service worker sleeping. */
export class AnswerCache {
  private entries: Promise<Map<string, unknown>> | undefined;

  constructor(private readonly storage: Pick<chrome.storage.StorageArea, "get" | "set">) {}

  async get<T>(key: string): Promise<T | undefined> {
    const entries = await this.load();
    const value = entries.get(key);
    if (value === undefined) return undefined;
    entries.delete(key);
    entries.set(key, value);
    return value as T;
  }

  async set(key: string, value: unknown): Promise<void> {
    const entries = await this.load();
    entries.delete(key);
    entries.set(key, value);
    for (const oldest of entries.keys()) {
      if (entries.size <= CACHE_LIMIT) break;
      entries.delete(oldest);
    }
    await this.storage.set({ [STORAGE_KEY]: [...entries] });
  }

  private load(): Promise<Map<string, unknown>> {
    return (this.entries ??= this.storage
      .get(STORAGE_KEY)
      .then((stored) => new Map((stored[STORAGE_KEY] as [string, unknown][] | undefined) ?? [])));
  }
}
