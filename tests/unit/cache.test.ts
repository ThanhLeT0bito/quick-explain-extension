import { expect, test } from "vitest";
import { AnswerCache, CACHE_LIMIT } from "../../src/background/cache";

function fakeStorage() {
  const data: Record<string, unknown> = {};
  return {
    get: async () => structuredClone(data),
    set: async (values: object) => void Object.assign(data, structuredClone(values)),
  } as unknown as chrome.storage.StorageArea;
}

test("keeps answers across service worker restarts", async () => {
  const storage = fakeStorage();
  await new AnswerCache(storage).set("a", "one");
  expect(await new AnswerCache(storage).get("a")).toBe("one");
  expect(await new AnswerCache(storage).get("b")).toBeUndefined();
});

test("drops the least recently used answer", async () => {
  const cache = new AnswerCache(fakeStorage());
  for (let i = 0; i < CACHE_LIMIT; i++) await cache.set(`k${i}`, i + 1);
  await cache.get("k0");
  await cache.set("new", 1);
  expect(await cache.get("k0")).toBe(1);
  expect(await cache.get("k1")).toBeUndefined();
});
