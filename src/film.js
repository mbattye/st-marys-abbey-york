// The shareable film: a list of shots, playable live, recordable in the browser, or rendered frame by frame (tools/film.mjs).
import * as THREE from 'three';
import { PLAN_CUT } from './plan.js';
const V = a => new THREE.Vector3(...a);
export const SHOTS = [
  { d: 6.0, T: [0,0], p: [[-54.04,2.0,17],[-39.43,2.3,14],[-24.82,2.6,11]], l: [[-35.25,6,-11],[-27.95,5.5,-11],[-14.38,6.5,-9]], cap: ['St Mary’s Abbey, York', 'The Museum Gardens today'], title: true },
  { d: 14.5, T: [0,1], p: [[-74.91,20,54],[-51.95,30,62],[-22.73,34,64],[31.08,30,62]], l: [[-22.73,5,-4],[-12.29,9,0],[-2,16,0],[-2,26,0]], cap: ['Rebuilt in the order it was built', 'East arm first, then crossing, transepts and nave: 1270 to 1294'], note: 'Spire and stone vault are conjectural', ease: true },
  { d: 5.0, T: [1,1], p: [[-95.79,3,10],[-82.22,2.2,6],[-68.65,1.9,2.6]], l: [[-31.08,22,0],[-39.43,17,0],[-49.87,8,.6]], cap: ['The west front', 'As it may have looked about 1300'] },
  { d: 9.0, T: [1,1], p: [[-49.87,1.8,.4],[-39.43,2.0,-1.1],[-26.91,2.2,-1.0],[-17.51,2.4,0]], l: [[-10.21,6.5,0],[-8.12,9,1],[-2,11,0],[4,9,0]], cap: ['The nave', 'Eight bays of limestone, limewash, colour and glass'] },
  { d: 5.0, T: [1,1], p: [[-3,1.7,.7],[-0.8,1.7,.3],[1.4,1.8,-.3]], l: [[-2,28,-2],[0,31,0],[2,28,2]], cap: ['The crossing', 'Lightning struck the steeple in 1377'], note: 'This vault and the spire above it are conjectural' },
  { d: 7.0, T: [1,1], p: [[2,2.0,0],[12.29,2.2,0],[24.82,2.6,0]], l: [[31.08,5.2,0],[37.34,5.6,0],[49.87,8.2,0]], cap: ['The monks’ choir', 'Placed by the abbey’s own service book of the 1390s'] },
  { d: 8.5, T: [1,1], p: [[1,152,38],[1,170,8],[1,175,.02]], l: [[1,0,0],[1,0,0],[1,0,0]], plan: [0,1], fov: 42, cap: null, cost: true },
  { d: 5.0, T: [1,0], p: [[-83.26,2.6,9],[-77,2.4,8]], l: [[-41.52,13,-3],[-41.52,8,-6]], cap: ['Walk through it yourself', 'On your phone or computer'], note: 'Free to share and adapt with credit: CC BY 4.0', end: true },
];
export const LENGTH = SHOTS.reduce((s, q) => s+q.d, 0);
const ss = t => t*t*(3-2*t);
const curves = SHOTS.map(s => ({ p: new THREE.CatmullRomCurve3(s.p.map(V)), l: new THREE.CatmullRomCurve3(s.l.map(V)) }));
// the plan shot slices quickly down through the spire, then slowly through the church
const cutAt = t => t < 1.6 ? 82-54*t/1.6 : PLAN_CUT+(28-PLAN_CUT)*(1-Math.min(1, (t-1.6)/3.9))**1.35;
export function at(time) {
  let i = 0, t = Math.max(0, Math.min(LENGTH-1e-4, time)); while (t >= SHOTS[i].d) t -= SHOTS[i++].d; const s = SHOTS[i], u = t/s.d, e = s.ease ? u : ss(u)*.35+u*.65, c = curves[i];
  const fade = Math.min(1, Math.min(t/.45, (s.d-t)/.45)); const k = s.ease ? Math.min(1, Math.max(0, (u-.07)/.84)) : ss(u);
  return { i, shot: s, u, local: t, fade: i === 0 && t < .45 ? t/.45 : fade, T: s.T[0]+(s.T[1]-s.T[0])*k, pos: c.p.getPoint(e), look: c.l.getPoint(e), plan: s.plan ? ss(Math.min(1, t/4.4)) : 0, cut: s.plan ? cutAt(t) : 200, fov: s.fov || 58 };
}
/** Captions and cost card, drawn on a 2D canvas so they end up inside the video file. */
export function overlay(x, W, Hh, f, cost) {
  const m = Math.min(W, Hh), pad = m*.06, tall = Hh > W; x.save(); x.textBaseline = 'alphabetic'; const inn = Math.min(1, f.local/.7), a = Math.min(inn, Math.min(1, (f.shot.d-f.local)/.5));
  if (f.shot.cap) { const g = x.createLinearGradient(0, Hh*.62, 0, Hh); g.addColorStop(0, 'rgba(12,10,8,0)'); g.addColorStop(1, 'rgba(12,10,8,.72)'); x.fillStyle = g; x.fillRect(0, Hh*.62, W, Hh*.38); x.globalAlpha = a; x.fillStyle = '#fff'; const big = f.shot.title || f.shot.end; let fs = m*(big ? .088 : .062); x.font = `700 ${fs}px Alegreya, serif`; const wmax = W-pad*2; while (x.measureText(f.shot.cap[0]).width > wmax) { fs *= .95; x.font = `700 ${fs}px Alegreya, serif`; }
    let f2 = m*.044; x.font = `500 ${f2}px "Alegreya Sans", sans-serif`; const words = f.shot.cap[1].split(' '), lines = ['']; for (const w of words) { const t = lines[lines.length-1]+(lines[lines.length-1] ? ' ' : '')+w; if (x.measureText(t).width > wmax) lines.push(w); else lines[lines.length-1] = t; } const y = Hh-pad-(lines.length-1)*f2*1.25; lines.forEach((s, i) => x.fillText(s, pad, y+i*f2*1.25)); x.font = `700 ${fs}px Alegreya, serif`; x.fillText(f.shot.cap[0], pad, y-f2*1.35);
    if (f.shot.note) { x.font = `500 ${m*.032}px "Alegreya Sans", sans-serif`; x.textAlign = 'right'; const nw = x.measureText(f.shot.note).width+m*.044, ny = m*.05; x.fillStyle = 'rgba(20,16,12,.72)'; x.fillRect(W-pad-nw, ny, nw, m*.058); x.fillStyle = '#fff'; x.fillText(f.shot.note, W-pad-m*.022, ny+m*.040); x.textAlign = 'left'; } }
  if (f.shot.cost) { const k = ss(Math.min(1, Math.max(0, (f.local-1.6)/1.2))), n = ss(Math.min(1, Math.max(0, (f.local-1.8)/2.2))); x.globalAlpha = k*Math.min(1, (f.shot.d-f.local)/.5); const w = tall ? W-pad*2 : W*.37, h = tall ? Hh*.33 : Hh-pad*2, X = W-pad-w, Yy = tall ? Hh-pad-h : pad; x.fillStyle = '#fff'; x.fillRect(X, Yy, w, h); const p = m*.04; x.fillStyle = '#1d1a16'; x.font = `500 ${m*.036}px "Alegreya Sans", sans-serif`; x.fillText('To rebuild the church today, about', X+p, Yy+p+m*.02); x.font = `700 ${m*.105}px Alegreya, serif`; x.fillText(cost.money(cost.total*n), X+p, Yy+p+m*.125);
    const top = Yy+p+m*.165, bw = w-p*2, n5 = cost.zones.length, rh = Math.min(m*.094, (h-(top-Yy)-p-m*(tall ? .06 : .16))/n5), mx = Math.max(...cost.zones.map(z => z.v)); cost.zones.forEach((z, i) => { const y = top+i*rh; x.fillStyle = z.c; x.fillRect(X+p, y+rh*.52, bw*z.v/mx*n, rh*.2); x.fillStyle = '#1d1a16'; x.font = `500 ${rh*.42}px "Alegreya Sans", sans-serif`; x.fillText(z.n, X+p, y+rh*.38); x.textAlign = 'right'; x.fillText(cost.money(z.v), X+p+bw, y+rh*.38); x.textAlign = 'left'; });
    x.fillStyle = '#1d1a16'; const fy = Yy+h-p; x.font = `500 ${m*.034}px "Alegreya Sans", sans-serif`; if (!tall) { x.fillText('In 1270 to 1294, perhaps £16,000:', X+p, fy-m*.088); x.fillText('some 210 people for 24 years.', X+p, fy-m*.046); } x.fillStyle = '#6b635a'; x.font = `400 ${m*.025}px "Alegreya Sans", sans-serif`; x.fillText('Indicative estimates, not a professional costing.', X+p, fy); }
  x.globalAlpha = 1; if (f.fade < 1) { x.fillStyle = `rgba(8,7,6,${1-Math.max(0, f.fade)})`; x.fillRect(0, 0, W, Hh); } x.restore();
}
