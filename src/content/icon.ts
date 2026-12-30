import { iconButton } from "./dom";
import { Overlay } from "./overlay";
import { placeIcon } from "./position";
import type { Selected } from "./selection";

export function showIcon(selected: Selected, onOpen: () => void, onClose: () => void): Overlay {
  const icon = iconButton("translate", chrome.i18n.getMessage("openPopup"), onOpen, "icon");
  // Keeps the page's selection when the icon is pressed.
  icon.addEventListener("mousedown", (event) => event.preventDefault());

  const overlay = new Overlay(icon, onClose);
  const rects = selected.range.getClientRects();
  const end = rects[rects.length - 1] ?? selected.range.getBoundingClientRect();
  const { left, top } = placeIcon(end, { width: 30, height: 30 }, { width: innerWidth, height: innerHeight });
  icon.style.left = `${left}px`;
  icon.style.top = `${top}px`;

  const { signal } = overlay;
  window.addEventListener("scroll", () => overlay.dispose(), { capture: true, passive: true, signal });
  document.addEventListener("selectionchange", () => document.getSelection()?.isCollapsed && overlay.dispose(), { signal });
  return overlay;
}
