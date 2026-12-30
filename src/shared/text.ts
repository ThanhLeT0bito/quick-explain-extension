import type { Kind } from "./messages";

export const MAX_TEXT = 1000;
export const MAX_SENTENCE = 500;

export const cleanText = (text: string): string => text.replace(/\s+/g, " ").trim();

export const hasLetters = (text: string): boolean => /\p{L}/u.test(text);

export function kindOf(text: string): Kind {
  const words = text.split(" ").length;
  return words <= 5 && !/[.!?;:…]/.test(text) ? "word" : "sentence";
}

/** The sentence of `text` that contains `offset`, shortened around the offset when it is very long. */
export function sentenceAt(text: string, offset: number): string {
  // Line breaks in HTML source are plain spaces to the reader, but the segmenter would end a sentence there.
  const flat = text.replace(/\s/g, " ");
  for (const { segment, index } of new Intl.Segmenter("en", { granularity: "sentence" }).segment(flat)) {
    if (offset >= index + segment.length) continue;
    if (segment.length <= MAX_SENTENCE) return cleanText(segment);
    const start = Math.max(0, Math.min(offset - index - MAX_SENTENCE / 2, segment.length - MAX_SENTENCE));
    return cleanText(segment.slice(start, start + MAX_SENTENCE));
  }
  return "";
}

/** True when a page's language is the one being translated into, so its words need no explaining. */
export const sameLanguage = (pageLanguage: string, target: string): boolean =>
  pageLanguage.toLowerCase().split("-")[0] === target.toLowerCase().split("-")[0];
