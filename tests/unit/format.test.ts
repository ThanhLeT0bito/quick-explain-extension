import { expect, test } from "vitest";
import { readBlock, readInline, translateFormatted, withoutMarks, writeInline } from "../../src/shared/format";

test("inline: spaces stay outside the markers and page symbols cannot fake them", () => {
  expect(writeInline([{ style: "bold", text: "Fix: " }, { style: "plain", text: "use " }, { style: "code", text: " A_B" }]))
    .toBe("**Fix:** use `A_B`");
  expect(writeInline([{ style: "plain", text: "a ` b ** c" }])).toBe("a ' b * c");
});

test("inline: reads bold, code, code in bold and loose asterisks", () => {
  expect(readInline("x ** $5 ** `a*b` **use `c` now** y**")).toEqual([
    { style: "plain", text: "x " }, { style: "bold", text: "$5" }, { style: "plain", text: " " },
    { style: "code", text: "a*b" }, { style: "plain", text: " " }, { style: "bold", text: "use " },
    { style: "code", text: "c" }, { style: "bold", text: " now" }, { style: "plain", text: " y" },
  ]);
});

test("blocks: list items, numbers, headings; a bold start is not a bullet", () => {
  expect(readBlock("  12. go")).toEqual({ level: 1, marker: "12.", body: "go" });
  expect(readBlock("# Title")).toEqual({ level: 0, marker: "#", body: "Title" });
  expect(readBlock("**Fix:** it")).toEqual({ level: 0, marker: "", body: "**Fix:** it" });
});

test("translating keeps structure and code", async () => {
  const seen: string[][] = [];
  const upper = async (lines: string[]) => (seen.push(lines), lines.map((line) => line.toUpperCase().replace("$5", "$ 5")));
  expect(await translateFormatted("# Top\n- `doIt` costs $5\n`const x = 1`\n  2. see {0} and `y`", upper))
    .toBe("# TOP\n- `doIt` COSTS $5\n`const x = 1`\n  2. SEE {0} AND `Y`");
  expect(seen).toEqual([["Top", "{0} costs $5", "see {0} and `y`"]]);
});

test("translating: code the translator dropped is not lost; failure gives null", async () => {
  expect(await translateFormatted("run `x` now", async () => ["chạy ngay"])).toBe("chạy ngay (`x`)");
  expect(await translateFormatted("run now", async () => null)).toBeNull();
});

test("clipboard text has no bold or code marks", () => {
  expect(withoutMarks("# A\n- **b** `c`\n  1. d")).toBe("A\n- b c\n  1. d");
});
