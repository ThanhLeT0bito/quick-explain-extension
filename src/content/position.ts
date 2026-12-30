export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Size {
  width: number;
  height: number;
}

const GAP = 8;
const MARGIN = 8;

const clamp = (value: number, max: number) => Math.max(MARGIN, Math.min(value, max));

/** Below the selection, above it when only that fits, always inside the viewport. */
export function placePopup(anchor: Box, size: Size, viewport: Size): { left: number; top: number } {
  const below = anchor.bottom + GAP;
  const above = anchor.top - GAP - size.height;
  const fitsBelow = below + size.height + MARGIN <= viewport.height;
  return {
    left: clamp(anchor.left, viewport.width - size.width - MARGIN),
    top: clamp(fitsBelow || above < MARGIN ? below : above, viewport.height - size.height - MARGIN),
  };
}

/** Just after the end of the selection. */
export function placeIcon(end: Box, size: Size, viewport: Size): { left: number; top: number } {
  return {
    left: clamp(end.right + 4, viewport.width - size.width - MARGIN),
    top: clamp(end.bottom + 4, viewport.height - size.height - MARGIN),
  };
}
