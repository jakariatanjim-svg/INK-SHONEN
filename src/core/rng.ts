// Seeded random numbers, so the city layout is the same on every load.
// Same generator as the original game (Park-Miller).

let seed = 7;

export function rnd(a = 1, b = 0): number {
  seed = (seed * 16807) % 2147483647;
  return b + (seed / 2147483647) * (a - b);
}

export function pick<T>(list: readonly T[]): T {
  return list[Math.floor(rnd(list.length)) % list.length];
}
