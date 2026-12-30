import { expect, test } from "vitest";
import { DEFAULT_MODELS, normalize, pageSettings } from "../../src/shared/settings";
import { cleanText, kindOf, MAX_SENTENCE, sameLanguage, sentenceAt } from "../../src/shared/text";

test("settings: empty or broken values become defaults", () => {
  const settings = normalize({ provider: "x", select: 5, target: "xx", disabledHosts: ["a.com", "a.com", 3], models: { groq: " " } });
  expect(settings).toMatchObject({ provider: "gemini", doubleClick: "explain", select: "icon", target: "vi", translator: "chrome", disabledHosts: ["a.com"] });
  expect(settings.models).toEqual(DEFAULT_MODELS);
  expect(normalize(undefined).keys).toEqual({ gemini: "", groq: "", claude: "" });
});

test("settings: pages never receive the keys", () => {
  const settings = normalize({ keys: { gemini: "secret-key" } });
  expect(JSON.stringify(pageSettings(settings))).not.toContain("secret-key");
});

test("kind: short phrases are words, punctuation or length makes a sentence", () => {
  expect(kindOf("resilient")).toBe("word");
  expect(kindOf("take it for granted")).toBe("word");
  expect(kindOf("It works.")).toBe("sentence");
  expect(kindOf("one two three four five six")).toBe("sentence");
});

test("sentence: finds the one holding the offset", () => {
  const text = "First one here. The system is\n  resilient now! Last one.";
  expect(sentenceAt(text, text.indexOf("resilient"))).toBe("The system is resilient now!");
  expect(sentenceAt(text, 0)).toBe("First one here.");
  expect(sentenceAt("", 0)).toBe("");
});

test("sentence: a very long one is cut around the word", () => {
  const text = `${"a ".repeat(600)}target ${"b ".repeat(600)}`;
  const sentence = sentenceAt(text, text.indexOf("target"));
  expect(sentence).toContain("target");
  expect(sentence.length).toBeLessThanOrEqual(MAX_SENTENCE);
});

test("text helpers", () => {
  expect(cleanText("  a\n b\u00a0c ")).toBe("a b c");
  expect(sameLanguage("vi-VN", "vi")).toBe(true);
  expect(sameLanguage("zh-CN", "zh-Hans")).toBe(true);
  expect(sameLanguage("", "vi")).toBe(false);
});
