import { writeBlock, writeInline, type Inline } from "../shared/format";

const CODE = "code, kbd, samp, tt, pre";
const HEADING = "h1, h2, h3, h4, h5, h6, [role=heading]";

/** The selected part of the page as formatted text; see shared/format.ts. */
export function readFormatted(range: Range): string {
  const lines: string[] = [];
  const seenItems = new Set<Element>();
  let block: Element | null = null;
  let parts: Inline[] = [];

  const endLine = () => {
    const body = writeInline(parts);
    parts = [];
    if (!body || !block) return;
    lines.push(writeBlock({ ...describe(block, seenItems), body }));
  };

  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node: Node | null = root; node; node = walker.nextNode()) {
    if (node instanceof HTMLBRElement) {
      if (range.intersectsNode(node)) endLine();
      continue;
    }
    if (!(node instanceof Text) || !range.intersectsNode(node)) continue;
    const parent = node.parentElement;
    if (!parent || parent.closest("script, style, noscript") || !parent.checkVisibility({ visibilityProperty: true })) continue;

    const owner = blockOf(parent);
    if (owner !== block) {
      endLine();
      block = owner;
    }
    const text = node.data.slice(
      node === range.startContainer ? range.startOffset : 0,
      node === range.endContainer ? range.endOffset : undefined,
    );
    const style = styleOf(parent, owner);
    const rows = parent.closest("pre") ? text.split("\n") : [text];
    rows.forEach((row, index) => {
      if (index > 0) endLine();
      parts.push({ style, text: row });
    });
  }
  endLine();
  return lines.join("\n");
}

function blockOf(element: Element): Element {
  let block = element;
  while (block.parentElement && /^(inline|contents)/.test(getComputedStyle(block).display)) block = block.parentElement;
  return block;
}

function styleOf(element: Element, block: Element): Inline["style"] {
  if (element.closest(CODE)) return "code";
  return Number(getComputedStyle(element).fontWeight) >= 600 && !block.closest(HEADING) ? "bold" : "plain";
}

/** List level and marker; only the first line of a list item gets the marker. */
function describe(block: Element, seenItems: Set<Element>): { level: number; marker: string } {
  if (block.closest(HEADING)) return { level: 0, marker: "#" };
  const item = block.closest("li");
  if (!item || getComputedStyle(item).listStyleType === "none") return { level: 0, marker: "" };

  let level = -1;
  for (let list = item.closest("ul, ol"); list; list = list.parentElement?.closest("ul, ol") ?? null) level++;
  level = Math.max(level, 0);
  if (seenItems.has(item)) return { level: level + 1, marker: "" };
  seenItems.add(item);

  const list = item.parentElement;
  if (!(list instanceof HTMLOListElement)) return { level, marker: "-" };
  const items = [...list.children].filter((child) => child instanceof HTMLLIElement);
  return { level, marker: `${list.start + items.indexOf(item)}.` };
}
