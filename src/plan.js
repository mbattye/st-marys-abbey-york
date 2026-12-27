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
// Heights as first drawn. HEIGHTS below bends them to the levels measured from the 1975 survey photographs.
export const Y = { cap: 7.0, arch: 3.6, triLo: 12.0, triHi: 14.95, spring: 15.8, vault: 6.9, head: 23.4, ridge: 31,
  aisleSpring: 7.0, aisleVault: 4.0, aisleHead: 12.2, tower: 43, spire: 80 };
/** Old level to new level, piecewise. Arches, circles and vaults sit where the slope is 1, so only straight shafts change length. */
export const HEIGHTS = {
  main:  [[0,0],[6.2,5.2],[7,6],[11.4,9.95],[11.72,10.15],[11.95,10.35],[14.95,12.45],[15.8,13.2]],
  aisle: [[0,0],[.5,.5],[1.75,2.3],[3.3,3.85],[6.3,5.25],[7,5.95],[11,9.95],[12.2,10.3]],
  west:  [[0,0],[8.7,8.7],[13,10.4]], east: [[0,0],[4.6,4.6],[13,10.4]],
  roof:  [[0,0],[12.55,10.65],[14.85,12.65],[20,17.4]],
};
export const level = (y, m) => { if (y <= 0) return y; for (let i = 1; i < m.length; i++) if (y <= m[i][0]) { const [a,b] = m[i-1], [c,d] = m[i]; return b+(d-b)*(y-a)/(c-a); } const e = m[m.length-1]; return y-e[0]+e[1]; };
export const unlevel = (y, m) => level(y, m.map(q => [q[1],q[0]]));
export const SUN = [-0.47, 0.62, 0.63];       // direction towards the sun (mid-afternoon, south-west)

// Building sequence, 0..1. The chronicle has the east arm begun first; the front then runs west and up.
// Mirrored in GLSL (materials.js): keep the two in step.
export function phase(x, y, z) {
  const u = Math.min(1, Math.max(0, (56 - x) / 107));
  if (y > 21.9 && Math.abs(x) < 7.5 && Math.abs(z) < 7.5) return 0.66 + 0.33 * Math.min(1, (y - 21.9) / 56);
  return 0.02 + 0.56 * u + 0.36 * Math.min(1, Math.max(0, y) / 29.4);
}
export const ZONES = ['West front', 'Nave', 'Crossing, tower and spire', 'Transepts', 'Choir and east end'];
export function zoneOf(x, z) {
  if (x < XW + 0.6) return 0;
  if (Math.abs(x) < 6.9 && Math.abs(z) < 6.9) return 2;
  if (Math.abs(z) > 12.15 && x > -7.5 && x < 13.5) return 3;
  if (Math.abs(x) < 5.4) return 3;
  return x < 0 ? 1 : 4;
}
