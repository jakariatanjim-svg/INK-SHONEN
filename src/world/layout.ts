// Fixed city numbers, copied from the original map so every road, lake and
// block sits where it did before.

/** Half-length of the main road, from -Z to +Z. */
export const Z = 420;

/** Hatirjheel lake (water) rectangle. */
export const LAKE = { x0: 62, x1: 150, z0: -160, z1: 160 };

/** Z positions of the cross streets. */
export const CROSS = [-220, 0, 220];

/** Z centre of the station block. */
export const STATION = 100;

/** A box the player cannot walk through. y0..top, footprint x0..x1, z0..z1. */
export interface Solid {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  top: number;
}

export const solids: Solid[] = [];

/** Register a solid box by its centre, size and base height. */
export function addSolid(x: number, z: number, w: number, d: number, h: number, y0 = 0): void {
  solids.push({
    x0: x - w / 2,
    x1: x + w / 2,
    z0: z - d / 2,
    z1: z + d / 2,
    y0,
    top: y0 + h,
  });
}

/** True when a point is near a cross street, so buildings and trees skip it. */
export function nearCross(a: number, b: number): boolean {
  return CROSS.some((c) => b > c - 8 && a < c + 8);
}
