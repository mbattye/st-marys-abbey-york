// Master dimensions in metres. Origin = centre of the crossing. +x east, +z south, +y up.
// Bay counts (nave 8, transepts 3, east arm 9, all aisled) are from the York HER; overall length ~350 ft (107 m).
// Bay size, widths and all heights above the surviving wall are this model's reconstruction.
export const B = 5.5;            // bay
export const H = 5.25;           // half width of the central vessel (to arcade centre line)
export const AW = 11.35;         // aisle wall centre line
export const AT = 1.5;           // aisle wall thickness
export const NAVE = 8, CHOIR = 9, TRANS = 3;
export const XW = -H - NAVE * B; // -49.25 west wall inner line
export const XE = H + CHOIR * B; //  54.75 east wall inner line
export const ZT = H + TRANS * B; //  21.75 transept end
export const Y = { cap: 7.0, arch: 3.6, triLo: 12.0, triHi: 14.95, spring: 15.8, vault: 6.9, head: 23.4, ridge: 31,
  aisleSpring: 7.0, aisleVault: 4.0, aisleHead: 12.2, tower: 43, spire: 80 };
export const SUN = [-0.47, 0.62, 0.63];       // direction towards the sun (mid-afternoon, south-west)

// Building sequence, 0..1. The chronicle has the east arm begun first; the front then runs west and up.
// Mirrored in GLSL (materials.js): keep the two in step.
export function phase(x, y, z) {
  const u = Math.min(1, Math.max(0, (56 - x) / 107));
  if (y > 24.5 && Math.abs(x) < 7.5 && Math.abs(z) < 7.5) return 0.66 + 0.33 * Math.min(1, (y - 24.5) / 56);
  return 0.02 + 0.56 * u + 0.36 * Math.min(1, Math.max(0, y) / 32);
}
export const ZONES = ['West front', 'Nave', 'Crossing, tower and spire', 'Transepts', 'Choir and east end'];
export function zoneOf(x, z) {
  if (x < XW + 0.6) return 0;
  if (Math.abs(x) < 6.9 && Math.abs(z) < 6.9) return 2;
  if (Math.abs(z) > 12.15 && x > -7.5 && x < 13.5) return 3;
  if (Math.abs(x) < 5.4) return 3;
  return x < 0 ? 1 : 4;
}
