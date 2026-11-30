export const SIDE_MQ = "(min-width: 1200px) and (orientation: landscape)";

/** World-space size (projected, in scene units) that must stay visible. */
export const FIT_W = 78; // all zones + most of the city, with room for the crane jib
export const FIT_H = 52; // crane mast top to the lowest building

const GAP = 16; // px between card and map
const MIN_FREE = 120; // px; below this the free rect is considered degenerate

export type Rect = { x: number; y: number; w: number; h: number };
export type CardBox = { left: number; top: number; width: number; height: number };

/** Region of the canvas (px) that the map should be fitted and centred into. */
export function freeRect(side: boolean, w: number, h: number, card: CardBox | null): Rect {
  const full: Rect = { x: 0, y: 0, w, h };
  if (!card) return full;
  const r: Rect = side
    ? { x: card.left + card.width + GAP, y: 0, w: w - (card.left + card.width + GAP), h }
    : { x: 0, y: 0, w, h: card.top - GAP };
  return r.w < MIN_FREE || r.h < MIN_FREE ? full : r;
}

/**
 * Orthographic frustum (for the FULL canvas) + view offset that puts the
 * world origin at the centre of `free` and fits FIT_W x FIT_H inside it.
 */
export function computeView(w: number, h: number, free: Rect) {
  const pxPerUnit = Math.min(free.w / FIT_W, free.h / FIT_H);
  const halfW = w / pxPerUnit / 2;
  const halfH = h / pxPerUnit / 2;
  return {
    left: -halfW,
    right: halfW,
    top: halfH,
    bottom: -halfH,
    // three.js view offset: negative x shifts content right, positive y shifts it up
    offX: w / 2 - (free.x + free.w / 2),
    offY: h / 2 - (free.y + free.h / 2),
    pxPerUnit,
  };
}
