import { readBlock, readInline } from "../shared/format";
import { element } from "./dom";

/** Formatted text as page elements. Everything goes in as text, never as HTML. */
export function showFormatted(text: string): HTMLElement[] {
  return text
    .split("\n")
    .map(readBlock)
    .filter(({ body }) => body)
    .map(({ level, marker, body }) => {
      const content = element("div");
      content.append(
        ...readInline(body).map((part) =>
          part.style === "plain" ? part.text : element(part.style === "bold" ? "strong" : "code", "", part.text),
        ),
      );
      if (marker === "#") content.className = "heading";
      const line = element("div", "line");
      line.style.marginLeft = `${level * 16}px`;
      if (marker && marker !== "#") line.append(element("span", "marker", marker === "-" ? "•" : marker));
      line.append(content);
      return line;
    });
}
