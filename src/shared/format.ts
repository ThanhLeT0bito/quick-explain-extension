/**
 * Formatted text is a small part of Markdown, one block per line: "# " headings, "- " and "1. " list items
 * (two spaces of indent per level), **bold** and `code`.
 */
export const MAX_FORMATTED = 2000;

export interface Block {
  level: number;
  /** "#", "-", "1." or "" for a paragraph. */
  marker: string;
  body: string;
}

export type Inline = { style: "plain" | "bold" | "code"; text: string };

export function readBlock(line: string): Block {
  const [, indent = "", marker = "", body = ""] = /^(\s*)(?:(#|[-•*]|\d+\.)\s+)?(.*)$/.exec(line) ?? [];
  return { level: Math.floor(indent.length / 2), marker: /^[•*]$/.test(marker) ? "-" : marker, body: body.trim() };
}

export const writeBlock = ({ level, marker, body }: Block): string =>
  `${"  ".repeat(level)}${marker ? `${marker} ` : ""}${body}`;

export function readInline(body: string): Inline[] {
  const parts: Inline[] = [];
  const add = (style: Inline["style"], text: string) => text && parts.push({ style, text });
  // Translators may put spaces inside the asterisks.
  const pattern = /`([^`]+)`|\*\*\s*((?:`[^`]*`|[^*])+?)\s*\*\*/g;
  let end = 0;
  for (const match of body.matchAll(pattern)) {
    add("plain", body.slice(end, match.index));
    if (match[1] !== undefined) add("code", match[1]);
    else for (const inner of readInline(match[2]!)) add(inner.style === "plain" ? "bold" : inner.style, inner.text);
    end = match.index + match[0].length;
  }
  add("plain", body.slice(end).replaceAll("**", ""));
  return parts;
}

/** Joins styled pieces of one block, keeping spaces outside the markers. */
export function writeInline(parts: readonly Inline[]): string {
  const merged: Inline[] = [];
  for (const { style, text } of parts) {
    const last = merged.at(-1);
    if (last?.style === style) last.text += text;
    else merged.push({ style, text });
  }
  return merged
    .map(({ style, text }) => {
      const flat = text.replace(/\s+/g, " ").replaceAll("`", "'").replaceAll("**", "*");
      const inner = flat.trim();
      if (style === "plain" || !inner) return flat;
      const mark = style === "code" ? "`" : "**";
      return `${flat.startsWith(" ") ? " " : ""}${mark}${inner}${mark}${flat.endsWith(" ") ? " " : ""}`;
    })
    .join("")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** What to put on the clipboard: list markers stay, bold and code markers go. */
export const withoutMarks = (text: string): string =>
  text
    .split("\n")
    .map((line) => {
      const block = readBlock(line);
      return writeBlock({
        ...block,
        marker: block.marker === "#" ? "" : block.marker,
        body: readInline(block.body).map((part) => part.text).join(""),
      });
    })
    .join("\n");

/**
 * Translates formatted text with a translator that knows nothing about formatting: line by line, with code
 * swapped for {0}, {1}... which it leaves alone. Null when the translator gives up.
 */
export async function translateFormatted(
  text: string,
  translate: (lines: string[]) => Promise<string[] | null>,
): Promise<string | null> {
  const blocks = text.split("\n").map(readBlock);
  const lines = blocks.map(({ body }) => {
    const code: string[] = [];
    // A page's own "{0}" would be mistaken for a placeholder, so such a line keeps its code as it is.
    const masked = /\{\d+\}/.test(body) ? body : body.replace(/`[^`]+`/g, (match) => `{${code.push(match) - 1}}`);
    return { body, code, masked, translate: /\p{L}/u.test(masked) };
  });
  const wanted = lines.filter((line) => line.translate);
  if (wanted.length === 0) return text;
  const answers = await translate(wanted.map((line) => line.masked));
  if (answers?.length !== wanted.length) return null;

  let next = 0;
  return lines
    .map((line, index) => {
      const block = blocks[index]!;
      if (!line.translate) return writeBlock(block);
      let body = answers[next++]!.trim();
      if (!line.body.includes("$ ")) body = body.replace(/\$ (?=\d)/g, "$");
      const lost: string[] = [];
      line.code.forEach((code, i) => {
        if (body.includes(`{${i}}`)) body = body.replaceAll(`{${i}}`, () => code);
        else lost.push(code);
      });
      if (lost.length > 0) body += ` (${lost.join(", ")})`;
      return writeBlock({ ...block, body });
    })
    .join("\n");
}
