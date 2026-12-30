const ICONS = {
  translate: ["M4 6h10", "M9 3v3", "M12 6c-1 4-4 7-8 8", "M6 9c1 3 4 5 7 6", "M12 21l4-10 4 10", "M13.5 17.5h5"],
  sound: ["M4 9v6h4l5 4V5L8 9H4", "M17 8.5a5 5 0 0 1 0 7"],
  copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
  settings: ["M4 7h9", "M17 7h3", "M15 5v4", "M4 17h3", "M11 17h9", "M9 15v4"],
  close: ["M6 6l12 12", "M18 6L6 18"],
};

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function button(text: string, onClick: () => void, className = ""): HTMLButtonElement {
  const node = element("button", className, text);
  node.type = "button";
  // Owned by the button: removed from the page together with it.
  node.addEventListener("click", onClick);
  return node;
}

export function iconButton(icon: keyof typeof ICONS, label: string, onClick: () => void, className: string): HTMLButtonElement {
  const node = button("", onClick, className);
  node.title = label;
  node.setAttribute("aria-label", label);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  for (const d of ICONS[icon]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  node.append(svg);
  return node;
}
