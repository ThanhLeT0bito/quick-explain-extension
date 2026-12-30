import { cleanText, hasLetters, kindOf, sentenceAt } from "../shared/text";
import type { Kind } from "../shared/messages";

export interface Selected {
  text: string;
  kind: Kind;
  sentence: string;
  range: Range;
  pageLanguage: string;
}

const MAX_BLOCK = 20_000;
const CONTROLS = "input, textarea, select, button, summary, [role=button], [role=textbox]";

const elementOf = (node: Node): Element | null => (node instanceof Element ? node : node.parentElement);

export const isControl = (target: EventTarget | null | undefined): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.closest(CONTROLS) !== null);

export function readSelection(): Selected | null {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const text = cleanText(selection.toString());
  if (!hasLetters(text) || isControl(selection.anchorNode && elementOf(selection.anchorNode))) return null;

  const range = selection.getRangeAt(0).cloneRange();
  const kind = kindOf(text);
  return {
    text,
    kind,
    range,
    sentence: kind === "word" ? sentenceAround(range) : "",
    pageLanguage: elementOf(range.startContainer)?.closest("[lang]")?.getAttribute("lang") ?? "",
  };
}

function sentenceAround(range: Range): string {
  let block = elementOf(range.startContainer);
  while (block?.parentElement && getComputedStyle(block).display.startsWith("inline")) block = block.parentElement;
  if (!block) return "";

  let scope: Node = block;
  if ((block.textContent?.length ?? 0) > MAX_BLOCK) scope = range.startContainer;
  const before = document.createRange();
  before.setStart(scope, 0);
  before.setEnd(range.startContainer, range.startOffset);
  return sentenceAt(scope.textContent ?? "", before.toString().length);
}
