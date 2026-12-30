import { expect, test } from "vitest";
import { placeIcon, placePopup } from "../../src/content/position";

const viewport = { width: 1000, height: 600 };
const size = { width: 340, height: 200 };
const box = (left: number, top: number) => ({ left, top, right: left + 60, bottom: top + 20 });

test("popup sits below the selection", () => {
  expect(placePopup(box(100, 100), size, viewport)).toEqual({ left: 100, top: 128 });
});

test("popup flips above near the bottom", () => {
  expect(placePopup(box(100, 500), size, viewport)).toEqual({ left: 100, top: 292 });
});

test("popup and icon stay inside the viewport", () => {
  expect(placePopup(box(950, 100), size, viewport).left).toBe(652);
  expect(placePopup(box(-50, 100), size, viewport).left).toBe(8);
  expect(placePopup(box(100, 100), { width: 340, height: 580 }, viewport).top).toBe(12);
  expect(placeIcon(box(960, 590), { width: 30, height: 30 }, viewport)).toEqual({ left: 962, top: 562 });
});
