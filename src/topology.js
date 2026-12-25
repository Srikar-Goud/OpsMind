// Coordinates are percentages of a 2:1 illustrative scene. No telemetry is implied.
export const nodes = [
  ['Client', 11, 48],
  ['Gateway', 33, 48],
  ['Service', 56, 48],
  ['Cache', 83, 25],
  ['Database', 83, 72],
];
export const edges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
];
export const path = [
  [50, 50],
  [37, 32],
  [59, 20],
  [73, 39],
  [68, 62],
  [47, 75],
  [27, 62],
];
export function random(seed = 77) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
