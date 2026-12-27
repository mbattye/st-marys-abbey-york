// Assembles the church from repeated units. Returns [{name, group, mat, geometry, matrices}]
import * as THREE from 'three';
import { B, BT, H, AW, AT, NAVE, CHOIR, TRANS, XW, XE, ZT, Y, HEIGHTS, level, unlevel } from './plan.js';
import { Builder, P, arch, trefoil, foil, circle, offset, sweep, bar, orders, cluster, shaftLevels, panel, plate, stringX, tracery, windowUnit, blindArcade, pairArcade, vaultBay, pinnacle, buttress, gableRoof, archY } from './kit.js';

const M = (x, z, r = 0, y = 0) => new THREE.Matrix4().makeRotationY(r * Math.PI / 180).setPosition(x, y, z);
const h2 = B / 2, W = .65;                       // half bay, half thickness of the main walls
const rnd = s => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** Run fn on a scratch builder and mark everything unpainted (exterior work). */
function outside(b, fn) { const t = new Builder(); fn(t); for (const k in t.m) t.m[k].a.fill(P.EXT); b.add(t); }
const inOut = n => n.z > .5 ? P.WALL : P.EXT;

// ---------- rebuilt units (interior faces +z) ----------
function mainBay(nl, seed, { arcade = true, wide = B } = {}) {
  const b = new Builder(), h = wide/2, S = 2*(h-.75), pth = arch(S, Y.cap, Y.arch, null), hole = offset(pth, .6);
  const S3 = nl === 3 ? 2.7 : 2.3, cy = 18.55, cl = windowUnit(b, { S: S3, sill: 16.3, y0: cy, n: nl, zi: W, zo: -W, zg: -.15, splay: .27, k: 2, w: .11, seed });
  const up = p => p.map(q => [q[0], unlevel(q[1], HEIGHTS.main)]), semi = [[-1.92,10.42]]; for (let i = 0; i <= 20; i++) { const t = Math.PI*(1-i/20); semi.push([1.92*Math.cos(t), 11+1.92*Math.sin(t)]); } semi.push([1.92,10.42]); const tri = up(semi);
  hole[0][1] = hole[hole.length-1][1] = Y.cap;
  const outline = arcade ? [[-h,Y.cap],...hole,[h,Y.cap],[h,Y.head],[-h,Y.head]] : [[-h,0],[h,0],[h,Y.head],[-h,Y.head]], holes = [cl, tri];
  if (!arcade) holes.push(windowUnit(b, { S: 2.6, sill: 3.6, y0: 7.4, n: 2, zi: W, zo: -W, zg: -.1, splay: .32, seed: seed+1 }));
  panel(b, 'stone', outline, holes, -W, W, inOut);
  if (arcade) {
    sweep(b, 'stone', pth, orders(.6, W, 0, .16, 4)); sweep(b, 'stone', pth, orders(.6, -W, 0, -.16, 4)); sweep(b, 'stone', pth, [[0,-.16,2.35],[-.05,-.1,2.35],[-.05,.1,2.35],[0,.16,2.35]]);
    sweep(b, 'stone', offset(pth,.60), [[0,W,2.05],[-.02,W+.10,2.05],[.10,W+.12,2.05],[.16,W,2.05]], { centre: [.08, W-.2] });
  }
  // triforium after Lodge's drawing of about 1677: a round arch over four openings and three quatrefoils
  const lights = [-1.36,-.46,.46,1.36].map(x => up(trefoil(.78, 11.05, 10.46, x, 14))), foils = [[-.92,12.02,.34],[.92,12.02,.34],[0,12.42,.36]].map(([x,y,r]) => up(foil(4,r,x,y)));
  panel(b, 'stone', tri, [...lights, ...foils], W-.34, W-.10, n => n.z > .5 ? P.WALL : 2.95);
  for (const l of lights) sweep(b, 'stone', l, [[0,W-.10,2.05],[-.045,W-.04,2.05],[.03,W-.005,2.05],[.08,W-.10,2.05]], { centre: [.03,W-.24] }); for (const f of foils) sweep(b, 'stone', f, bar(.07,.08,W-.09), { closedPath: true, closedProf: true, paint: 2.35 });
  sweep(b, 'stone', tri, [[0,W-.10,2.35],[-.07,W-.03,2.05],[0,W+.05,2.05],[.05,W+.12,2.05],[.15,W+.12,2.05],[.2,W,2.05]], { centre: [.08,W-.2] });
  for (const x of [-1.80,-.91,0,.91,1.80]) cluster(b, 'stone', x, W-.06, [[0,0,.07]], shaftLevels(unlevel(10.42,HEIGHTS.main), unlevel(11.08,HEIGHTS.main), { base:.035, cap:.06, capH:.26, leaf:6 }), { seg: 12 });
  b.box('dark', -2.05, 2.05, Y.triLo, 15.5, -W+.12, -W+.16); b.box('stone', -2.05, 2.05, Y.triLo, 15.5, -W, -W+.1);
  stringX(b, 'stone', -h, h, 11.72, W, .26, .17); stringX(b, 'stone', -h, h, 15.66, W, .22, .15);
  stringX(b, 'stone', -h, h, Y.head-.2, -W, .5, .3, -1, P.EXT); b.box('stone', -h, h, Y.head, Y.head+1.0, -W-.18, -W+.18);
  for (let i = 0; i < 6; i++) { const x = -h+wide*(i+.5)/6; b.box('stone', x-.27, x+.27, Y.head+1, Y.head+1.45, -W-.18, -W+.18); }
  return b;
}
const PIER = (() => { const c = [[0,0,.53]]; for (let i = 0; i < 8; i++) { const t = i*Math.PI/4, r = i%2 ? .115 : .15; c.push([.585*Math.cos(t), .585*Math.sin(t), r]); } return c; })();
const TRIPLE = [[0,.06,.125],[-.21,0,.085],[.21,0,.085]];
const slim = (y0, y1) => shaftLevels(y0, y1, { base:.05, cap:.13, capH:.5, leaf:9 });
function vaultShaft(b, y0) {
  if (y0 > 1) cluster(b, 'stone', 0, W+.02, TRIPLE, [[y0-.75,-.10,P.GILT],[y0-.55,.0,P.GILT,.05,9],[y0-.2,.06,P.GILT,.09,9],[y0-.05,.13,2.05],[y0,.13,2.05]], { seg: 30 });
  cluster(b, 'stone', 0, W+.02, TRIPLE, slim(y0, Y.spring), { seg: 30 });
}
function pierUnit() {
  const b = new Builder(); cluster(b, 'stone', 0, 0, PIER, shaftLevels(0, Y.cap, { base:.17, cap:.17, capH:.72, leaf:16 }), { seg: 72 });
  b.box('stone', -.94, .94, 0, .16, -.94, .94); vaultShaft(b, 8.0);
  b.box('stone', -.45, .45, 14.9, 22.4, -W-.55, -W); pinnacle(b, 0, -W-.18, Y.head+.6, .7, 4.2); return b;
}
function flyer() { // from the clerestory (z=0 at arcade line) out to the aisle buttress
  const b = new Builder(), z1 = -W-.5, z0 = -(AW-H)-1.2, pts = [], top = [], n = 10;
  for (let i = 0; i <= n; i++) { const t = i/n, z = z0+(z1-z0)*t; pts.push([z, 14.1+4.6*Math.sqrt(1-(1-t)*(1-t))]); top.push([z, 16.2+3.6*t]); }
  const t = new Builder(); panel(t, 'stone', [...pts, ...top.reverse()], [], -.27, .27, P.EXT); b.add(t, M(0,0,-90)); return b;
}
function aisleShafts(b, top = Y.aisleSpring, zi = AT/2) { cluster(b, 'stone', 0, zi+.03, TRIPLE, slim(0, top), { seg: 30 }); }
const BUTT = [[3.2,2.2],[8.6,1.75],[12.4,1.35]];
function aislePier({ pin = true } = {}) {
  const b = new Builder(), z = AT/2; aisleShafts(b);
  const t = new Builder(); buttress(t, 1.15, BUTT); b.add(t, M(0,-z)); if (pin) pinnacle(b, 0, -z-.62, 13.2, 1.1, 6.2); return b;
}
function plinth(b, h, z, gap = 0) { if (gap) { const t = new Builder(), w = (h-gap)/2; plinth(t, w, z); for (const s of [-1,1]) b.add(t, M(s*(gap+w), 0)); return; } for (const [y0,y1,d] of [[0,.55,.28],[.55,1.0,.16]]) { b.box('stone', -h, h, y0, y1-.06, z-d, z+.05); const n=[0,.7,-.7]; b.quad('stone',[-h,y1-.06,z-d],[h,y1-.06,z-d],[h,y1+.06,z-d+.13],[-h,y1+.06,z-d+.13],n,n,n,n,P.EXT); } stringX(b, 'stone', -h, h, 3.05, z, .24, .16, -1, P.EXT); }
export const aisleWin = nl => ({ S: 2.5, sill: 3.6, y0: 6.95, n: nl }); // all windows are the same size (RCHME)
const DOOR = arch(1.5, 1.72, 1.22, 0), doorHole = () => { const o = offset(DOOR, .28); o[0][1] = o[o.length-1][1] = 0; return o; };
/** Narrow blind arch each side of every window, inside and out. */
function flanks(b, holes, z, painted = true) { for (const s of [-1,1]) { const p = arch(.5, 6.95, .98, 3.72, s*2.09, 8); holes.push(p); b.box('stone', s*2.09-.32, s*2.09+.32, 3.66, 8.05, -.22, .22, painted ? P.WALL : P.EXT);
  sweep(b, 'stone', p, orders(.1, z, 0, .2, 2, painted)); sweep(b, 'stone', p, orders(.1, -z, 0, -.2, 2, false)); } }
function doorway(b, z, painted, leaf) { for (const s of [-1,1]) sweep(b, 'stone', DOOR, orders(.28, s*z, 0, s*.18, 3, painted && s > 0)); sweep(b, 'stone', DOOR, [[0,-.18,P.EXT],[0,.18,P.EXT]]); if (leaf) { b.box('timber', -.75, .75, .03, 2.95, -.12, -.03); for (const y of [.5,1.4]) for (const s of [-1,1]) b.box('iron', -.7, .7, y, y+.08, s > 0 ? -.03 : -.14, s > 0 ? -.01 : -.12); } }
function aisleBay(nl, seed, { arc = true, door = false } = {}) {
  const b = new Builder(), z = AT/2, w = aisleWin(nl), hole = windowUnit(b, { ...w, zi: z, zo: -z, zg: -.1, splay: .36, k: 3, w: .13, seed });
  const holes = [hole]; flanks(b, holes, z); if (door) doorway(b, z, true, true);
  panel(b, 'stone', [[-h2,0],...(door ? doorHole() : []),[h2,0],[h2,Y.aisleHead],[-h2,Y.aisleHead]], holes, -z, z, inOut); bayDress(b, z, arc, door);
  stringX(b, 'stone', -h2, h2, Y.aisleHead-.1, -z, .5, .28, -1, P.EXT); b.box('stone', -h2, h2, Y.aisleHead, Y.aisleHead+.75, -z-.16, -z+.18);
  for (let i = 0; i < 6; i++) { const x = -h2+B*(i+.5)/6; b.box('stone', x-.27, x+.27, Y.aisleHead+.75, Y.aisleHead+1.15, -z-.16, -z+.18); }
  sweep(b, 'stone', offset(arch(w.S, w.y0, w.S*.866),.42), [[0,-z],[-.02,-z-.1],[.1,-z-.13],[.14,-z]], { paint: P.EXT, centre: [.07,-z+.2] }); return b;
}
function bayDress(b, z, arc, door = false) {
  plinth(b, h2, -z, door ? 1.08 : 0); if (!arc) return; const x = h2-.36;
  for (const [p,q,n] of door ? [[-x,-1.1,1],[1.1,x,1]] : [[-x,x,3]]) { b.box('stone', p, q, 0, .48, z, z+.42, P.WALL); pairArcade(b, p, q, n, .48, 1.92, 3.12, z, 1); } stringX(b, 'stone', -h2, h2, 3.2, z, .2, .2);
}
function vaultU(sz, y0, rise, rw) { const b = new Builder(); vaultBay(b, B, sz, y0, rise, { rw }); return b; }

// ---------- crossing, tower, spire ----------
// diamond plan 3.7 m across, from the measured drawing (RCHME fig. 13)
const BIG = (() => { const c = [[0,0,1.12]]; for (let q = 0; q < 4; q++) { const t = q*Math.PI/2, C = Math.cos(t), S = Math.sin(t); for (const [u,v,r] of [[1.62,0,.22],[1.36,.36,.13],[1.12,.58,.16],[.86,.86,.13],[.58,1.12,.16],[.36,1.36,.13]]) c.push([C*u-S*v, S*u+C*v, r]); } return c; })();
function crossPier() { const b = new Builder(); cluster(b, 'stone', 0, 0, BIG, shaftLevels(0, Y.spring, { base:.2, cap:.2, capH:.85, leaf:24 }), { seg: 110 }); b.box('stone',-.95,.95,Y.spring,24,-.95,.95,P.WALL); return b; }
function towerSide() { // plane z=0 is the wall centre; interior +z
  const b = new Builder(), h = H, t = .85, S = 2*(h-1.6), p = arch(S, Y.spring, 6.1, null, 0, 16), hole = offset(p, .8); hole[0][1] = hole[hole.length-1][1] = Y.spring;
  panel(b, 'stone', [[-h,Y.spring],...hole,[h,Y.spring],[h,24.6],[-h,24.6]], [], -t, t, P.WALL);
  sweep(b, 'stone', p, orders(.8, t, 0, .2, 6)); sweep(b, 'stone', p, orders(.8, -t, 0, -.2, 6)); sweep(b, 'stone', p, [[0,-.2,2.35],[-.06,0,2.35],[0,.2,2.35]]);
  const holes = []; for (const x of [-2.1,2.1]) { holes.push(windowUnit(b, { xc: x, S: 2.6, sill: 26.2, y0: 30.6, n: 2, zi: t, zo: -t, zg: 0, splay: .32, seed: 2 })); holes.push(windowUnit(b, { xc: x, S: 2.5, sill: 35.6, y0: 39, n: 2, zi: t, zo: -t, zg: .1, splay: .34, glass: false })); for (let i = 0; i < 9; i++) b.box('timber', x-1.25, x+1.25, 35.7+i*.5, 35.78+i*.5, -.35, .3); }
  panel(b, 'stone', [[-h-1.05,24.6],[h+1.05,24.6],[h+1.05,Y.tower],[-h-1.05,Y.tower]], holes, -t, t, inOut);
  for (const y of [25.2,34.4,42.6]) stringX(b, 'stone', -h-1.1, h+1.1, y, -t, .4, .26, -1, P.EXT); stringX(b, 'stone', -h, h, 25.0, t, .3, .2);
  const mer = []; b.box('stone', -h-1.05, h+1.05, Y.tower, Y.tower+1.1, -t-.1, -t+.3); for (let i = 0; i < 8; i++) { const x = -h-.7+(2*h+1.4)*(i+.5)/8; b.box('stone', x-.45, x+.45, Y.tower+1.1, Y.tower+1.8, -t-.1, -t+.3); }
  outside(b, b => blindArcade(b, -h, h, 14, 32.6, 33.5, 34.2, -t, -1, { d:.14, paint: P.EXT })); return b;
}
function towerCorner() { const b = new Builder(); for (const [a, r] of [[0,0],[1,90]]) { const t = new Builder(); buttress(t, 1.5, [[24,1.2],[34,1.0],[42,.7]]); b.add(t, M(r ? 0 : 0, 0, r ? 90 : 0)); } b.box('stone',-.9,.9,24,Y.tower,-.9,.9); pinnacle(b, 0, 0, Y.tower, 1.7, 9.5); return b; }
function spire() {
  const b = new Builder(), r = 5.0, y0 = Y.tower+.6, y1 = Y.spire, o = i => { const t = Math.PI/8+i*Math.PI/4; return [Math.cos(t), Math.sin(t)]; };
  for (let i = 0; i < 8; i++) { const a = o(i), c = o(i+1), m = [(a[0]+c[0])/2,(a[1]+c[1])/2], l = Math.hypot(...m), n = [m[0]/l*.99,.14,m[1]/l*.99], K = 10;
    for (let k = 0; k < K; k++) { const t0 = k/K, t1 = (k+1)/K, R = t => r*(1-t)*(t < .06 ? 1.12-t*2 : 1)+.06, y = t => y0+(y1-y0)*t, q = (d,t) => [d[0]*R(t), y(t), d[1]*R(t)]; b.quad('lead', q(a,t0), q(c,t0), q(c,t1), q(a,t1), n,n,n,n, P.EXT); }
    for (let k = 1; k < 16; k++) { const t = k/16.5, R = r*(1-t)+.1; b.box('lead', a[0]*R-.13, a[0]*R+.13, y0+(y1-y0)*t-.1, y0+(y1-y0)*t+.22, a[1]*R-.13, a[1]*R+.13); }
    if (i%2 === 0) { const R = r*.80; const t = new Builder(); b.add((() => { t.box('lead',-.6,.6,0,2.2,-.7,.35); gableRoof(t,'lead',-.6,.6,-.8,.35,2.2,3.7,'z',.1); t.tri('lead',[-.7,2.2,-.8],[.7,2.2,-.8],[0,3.7,-.8],[0,0,-1],[0,0,-1],[0,0,-1],P.EXT); t.box('dark',-.38,.38,.3,1.9,-.74,-.7); return t; })(), new THREE.Matrix4().makeRotationY(-Math.atan2(m[1],m[0])-Math.PI/2).setPosition(m[0]/l*R*.92, y0+5.5, m[1]/l*R*.92)); } }
  cluster(b,'gold',0,0,[[0,0,.12]],[[y1-.2,0,3],[y1+.6,0,3],[y1+.7,.35,3],[y1+1.0,.42,3],[y1+1.3,.3,3],[y1+1.4,0,3],[y1+2,0,3]],{seg:14}); b.box('gold',-.07,.07,y1+1.8,y1+4.2,-.07,.07); b.box('gold',-.75,.75,y1+3.2,y1+3.36,-.07,.07); return b;
}
function lanternVault() { // timber vault high in the tower
  const b = new Builder(); vaultBay(b, 2*H-.9, 2*H-.9, 30.5, 4.1, { rw:.34, trans:false }); return b;
}

// ---------- end walls ----------
function gableWall({ S, sill, y0, n, door = null, west = false, rose = true, seed = 0 }) { // interior +z, centred, exterior -z
  const b = new Builder(), t = .95, h = H+1.0, holes = [windowUnit(b, { S, sill, y0, n, zi: t, zo: -t, zg: -.15, splay: .55, k: 4, w: .2, seed })];
  const outl = [[-h,0]]; 
  if (door) { const dp = arch(door.S, door.y0, door.S*.80, null, 0, 14), dh = offset(dp, 1.15); dh[0][1] = dh[dh.length-1][1] = 0; const legs = [[-door.S/2,0],...dp,[door.S/2,0]];
    outl.push(...dh.map((q,i)=> (i===0||i===dh.length-1)?[q[0],0]:q)); sweep(b, 'stone', legs, orders(1.15, -t, 0, .1, 6, false)); sweep(b, 'stone', legs, orders(1.15, t, 0, .3, 4));
    outside(b, b => { for (let i = 0; i < 4; i++) for (const s of [-1,1]) cluster(b, 'stone', s*(door.S/2+.2+i*.25), -.1-i*.21, [[0,0,.085]], shaftLevels(0, door.y0, { base:.05, cap:.08, capH:.34, leaf:7, paint:P.EXT }), { seg: 14 }); });
    // trumeau, tympanum and open leaves
    const hs = door.S/2; b.box('stone', -.2, .2, 0, door.y0, -.12, .22, P.EXT); const tr = [-1,1].map(s => trefoil(hs-.28, door.y0-.55, null, s*hs/2, 16));
    const ty = [[-hs,door.y0-.6]]; for (const q of tr) ty.push([q[0][0],door.y0-.6],...q,[q[q.length-1][0],door.y0-.6]); ty.push([hs,door.y0-.6],...dp.slice().reverse()); panel(b, 'stone', ty, [], -.1, .15, P.EXT);
    outside(b, b => b.add(figure(1.25, 7), M(0, -.2, 180, door.y0+.95))); sweep(b,'stone',foil(4,.95,0,door.y0+1.55),bar(.12,.14,-.13),{closedPath:true,closedProf:true,paint:P.EXT});
    for (const s of [-1,1]) { const d = new Builder(); d.box('timber', 0, hs-.25, .05, door.y0-.55, -.05, .05); for (const y of [.8,2.2,door.y0-1.1]) d.box('iron', 0, hs-.45, y, y+.09, -.075, .075); b.add(d, new THREE.Matrix4().makeRotationY(s>0 ? -1.75 : -Math.PI+1.75).setPosition(s*(hs-.02), 0, .25)); } }
  outl.push([h,0],[h,Y.head+.6],[0,Y.ridge+1.2],[-h,Y.head+.6]);
  if (rose) { const R = 1.15; holes.push(circle(R+.2,0,26.3)); sweep(b,'stone',circle(R,0,26.3),orders(.2,-t,0,-.2,2,false),{closedPath:true}); sweep(b,'stone',foil(6,R,0,26.3),bar(.14,.2,-.15),{closedPath:true,closedProf:true,paint:P.EXT}); b.box('dark',-1.4,1.4,24.9,27.7,.3,.34); }
  panel(b, 'stone', outl, holes, -t, t, inOut);
  for (const s of [-1,1]) { const a = [s*(h+.1),Y.head+.5], c = [0,Y.ridge+1.35], l = Math.hypot(a[0],c[1]-a[1]), n0 = [s*(c[1]-a[1])/l, Math.abs(a[0])/l, 0]; b.quad('stone',[a[0],a[1],-t-.15],[a[0],a[1],t],[c[0],c[1],t],[c[0],c[1],-t-.15],n0,n0,n0,n0,P.EXT); b.quad('stone',[a[0],a[1],-t-.15],[c[0],c[1],-t-.15],[c[0],c[1]-.5,-t-.15],[a[0],a[1]-.5,-t-.15],[0,0,-1],[0,0,-1],[0,0,-1],[0,0,-1],P.EXT); for (let k = 1; k < 8; k++) { const q = k/8; b.box('stone', a[0]*(1-q)-.14, a[0]*(1-q)+.14, a[1]+(c[1]-a[1])*q-.1, a[1]+(c[1]-a[1])*q+.32, -t-.15, -t+.15); } }
  b.box('stone',-.09,.09,Y.ridge+1.2,Y.ridge+3,-.6,-.45); b.box('stone',-.5,.5,Y.ridge+2.2,Y.ridge+2.4,-.6,-.45);
  if (!door) { plinth(b, h, -t); }
  if (west) { outside(b, b => { for (const s of [-1,1]) { blindArcade(b, s>0?2.95:-h+.05, s>0?h-.05:-2.95, 4, 1.0, 3.6, 4.6, -t, -1, { d:.16, paint:P.EXT }); blindArcade(b, s>0?S/2+.95:-h, s>0?h:-S/2-.95, 3, 9.6, 13.2, 14.6, -t, -1, { d:.16, paint:P.EXT }); blindArcade(b, s>0?S/2+.95:-h, s>0?h:-S/2-.95, 3, 15.4, 18.6, 20, -t, -1, { d:.16, paint:P.EXT }); } stringX(b,'stone',-h,h,8.55,-t,.35,.24,-1,P.EXT); }); }
  stringX(b,'stone',-h,h,22.7,-t,.4,.26,-1,P.EXT); stringX(b,'stone',-h,h,west?8.1:sill-.6,t,.28,.18); return b;
}
function aisleEnd(nl, seed) { // closes an aisle: width between arcade line and aisle wall
  const b = new Builder(), z = .9, h = (AW-H)/2+.2, w = aisleWin(nl), hole = windowUnit(b, { ...w, S: w.S-.3, zi: z, zo: -z, zg: -.1, splay: .42, k: 3, w: .13, seed });
  const top = [[-h,0],[h,0],[h,Y.aisleHead+.9],[-h,15.6]]; panel(b, 'stone', top, [hole], -z, z, inOut); plinth(b, h, -z); b.box('stone',-h+.5,h-.3,0,.48,z,z+.42,P.WALL); pairArcade(b,-h+.7,h-.5,3,.48,1.92,3.12,z,1); stringX(b,'stone',-h,h,3.2,z,.2,.2); return b;
}
function turret(hgt) { const b = new Builder(), r = 1.35, oct = []; for (let i = 0; i < 8; i++) { const t = Math.PI/8+i*Math.PI/4; oct.push([r*Math.cos(t), r*Math.sin(t)]); }
  for (let i = 0; i < 8; i++) { const a = oct[i], c = oct[(i+1)%8], m = [(a[0]+c[0])/2,(a[1]+c[1])/2], l = Math.hypot(...m), n = [m[0]/l,0,m[1]/l]; b.quad('stone',[a[0],0,a[1]],[c[0],0,c[1]],[c[0],hgt,c[1]],[a[0],hgt,a[1]],n,n,n,n,P.EXT); const ns=[n[0]*.95,.3,n[2]*.95], T=[0,hgt+7,0]; b.tri('stone',[a[0]*1.1,hgt+.3,a[1]*1.1],[c[0]*1.1,hgt+.3,c[1]*1.1],T,ns,ns,ns,P.EXT); b.quad('stone',[a[0]*1.12,hgt-.5,a[1]*1.12],[c[0]*1.12,hgt-.5,c[1]*1.12],[c[0]*1.12,hgt+.35,c[1]*1.12],[a[0]*1.12,hgt+.35,a[1]*1.12],n,n,n,n,P.EXT);
    if (i%2 === 0) for (const y of [9,14.5,20]) if (y+1.6 < hgt) b.box('dark', m[0]*.985-.05, m[0]*.985+.05, y, y+1.0, m[1]*.985-.05, m[1]*.985+.05); for (const y of [3.05,8.5,14.9,22.7]) if (y < hgt) b.quad('stone',[a[0]*1.1,y-.12,a[1]*1.1],[c[0]*1.1,y-.12,c[1]*1.1],[c[0]*1.0,y+.2,c[1]*1.0],[a[0]*1.0,y+.2,a[1]*1.0],[n[0]*.7,.7,n[2]*.7],[n[0]*.7,.7,n[2]*.7],[n[0]*.7,.7,n[2]*.7],[n[0]*.7,.7,n[2]*.7],P.EXT); }
  b.box('stone',-.1,.1,hgt+6.6,hgt+7.6,-.1,.1); return b; }

// ---------- furnishings ----------
/** Draped standing figure for niches. */
export function figure(h = 1.7, seed = 0) {
  const b = new Builder(), k = h/1.75, fold = 7+seed%3, A = [2.05,2.65,2.35,2.65,2.05,2.95][seed%6], C = [2.65,2.35,2.05,2.95,2.35][seed%5]; cluster(b, 'stone', 0, 0, [[0,0,.17*k],[-.1*k,0,.14*k],[.1*k,0,.14*k]], [[0,.05*k,A,.045*k,fold],[.3*k,.02*k,A,.04*k,fold],[.8*k,-.01*k,C,.03*k,fold],[1.05*k,-.02*k,C,.025*k,5],[1.3*k,.015*k,C,.012*k,4],[1.40*k,-.02*k,C],[1.45*k,-.10*k,P.EXT],[1.49*k,-.13*k,P.EXT]], { seg: 30 });
  const g = new THREE.SphereGeometry(.105*k, 12, 9); g.scale(.86,1.2,.95); g.translate(0,1.6*k,.02*k); b.add(g, null, 'stone', P.EXT); const hd = new THREE.TorusGeometry(.19*k,.022*k,5,18); hd.translate(0,1.62*k,-.06*k); b.add(hd,null,'stone',P.GILT);
  const ar = new THREE.CapsuleGeometry(.055*k,.32*k,3,8); ar.rotateZ(1.05); ar.translate(.06*k,1.08*k,.16*k); b.add(ar,null,'stone',C); b.box('stone',-.1*k,.06*k,.98*k,1.22*k,.15*k,.21*k,P.GILT); return b;
}
function canopyRow(b, x0, x1, n, y0, h, z, dir, mat) { // gabled tabernacle work over seats or niches
  const s = (x1-x0)/n; for (let i = 0; i < n; i++) { const xc = x0+s*(i+.5), p = trefoil(s-.08, y0, null, xc, 12), o = [[x0+s*i,y0],...p,[x0+s*(i+1),y0],[x0+s*(i+1),y0+h*.35],[xc,y0+h*.8],[x0+s*i,y0+h*.35]]; panel(b, mat, o, [], Math.min(z,z+dir*.07), Math.max(z,z+dir*.07), mat === 'timber' ? P.EXT : 2.05);
    b.box(mat, xc-.025, xc+.025, y0+h*.75, y0+h, z-.02, z+.06, P.GILT); b.box(mat, x0+s*i-.035, x0+s*i+.035, y0-.1, y0+h*.95, z-.03, z+.09, mat === 'timber' ? P.EXT : 2.05); }
}
function screen() { // pulpitum, facing west (-z local = west), under the western crossing arch (RCHME, from the abbey's Ordinal)
  const b = new Builder(), h = 4.1, d = arch(1.7, 2.15, 1.35, 0), o = offset(d,.3); o[0][1]=o[o.length-1][1]=0; panel(b, 'stone', [[-h,0],...o,[h,0],[h,4.4],[-h,4.4]], [], -.7, .7, P.WALL); for (const s of [-1,1]) { sweep(b,'stone',d,orders(.3,s*.7,0,s*.3,2)); sweep(b,'stone',d,[[0,-.3,2.35],[0,.3,2.35]]); }
  for (const s of [-1,1]) for (const f of [-1,1]) { const x0 = s>0?1.35:-h+.1, x1 = s>0?h-.1:-1.35; blindArcade(b, x0, x1, 4, .9, 2.75, 3.7, f*.7, f, { d:.22 }); if (f<0) for (let i = 0; i < 4; i++) b.add(figure(1.35, i+(s>0?4:0)), M(x0+(x1-x0)*(i+.5)/4, -.80, 180, 1.05)); stringX(b,'stone',s>0?1.2:-h,s>0?h:-1.2,.8,f*.7,.2,.2,f); }
  stringX(b,'stone',-h,h,3.95,-.7,.3,.25,-1,P.GILT); stringX(b,'stone',-h,h,3.95,.7,.3,.25,1,P.GILT); blindArcade(b,-h,h,20,4.4,4.95,5.4,-.7,1,{d:.1}); blindArcade(b,-h,h,20,4.4,4.95,5.4,.6,1,{d:.1}); return b;
}
function roodScreen() { // one bay west of the pulpitum: two doors either side of the nave altar
  const b = new Builder(), h = 4.4, d = s => arch(1.25, 1.95, 1.0, 0, s*2.75), o = s => { const p = offset(d(s), .22); p[0][1] = p[p.length-1][1] = 0; return p; }; panel(b, 'stone', [[-h,0],...o(-1),...o(1),[h,0],[h,3.9],[-h,3.9]], [], -.35, .35, P.WALL);
  for (const s of [-1,1]) { for (const f of [-1,1]) sweep(b,'stone',d(s),orders(.22,f*.35,0,f*.15,2)); sweep(b,'stone',d(s),[[0,-.15,2.35],[0,.15,2.35]]); }
  for (const f of [-1,1]) { blindArcade(b,-1.75,1.75,5,1.75,2.75,3.45,f*.35,f,{d:.18}); stringX(b,'stone',-h,h,3.7,f*.35,.3,.22,f,P.GILT); } for (let i = 0; i < 5; i++) b.add(figure(1.0,i+3),M(-1.4+.7*i,-.44,180,1.72)); blindArcade(b,-h,h,20,3.9,4.4,4.8,-.1,1,{d:.1});
  b.box('stone',-3.4,3.4,0,.18,-2.0,-.35,P.WALL); b.box('stone',-1.25,1.25,.18,1.15,-1.2,-.4,P.WALL); b.box('cloth',-1.27,1.27,.3,1.15,-1.225,-1.2); b.box('linen',-1.32,1.32,1.15,1.18,-1.26,-.4); for (const x of [-.9,.9]) candle(b,x,-.8,1.18,.45); return b;
}
function stalls() { // one side, seats facing +z: 24 places a side for the 48 monks of 1284
  const b = new Builder(), L = 8.9, n = 24; b.box('timber', -L, L, 0, .35, -1.1, 1.5); b.box('timber', -L, L, .35, .9, -.95, -.45); b.box('timber', -L, L, .35, 3.0, -1.12, -1.02);
  for (let i = 0; i <= n; i++) { const x = -L+2*L*i/n; b.box('timber', x-.035, x+.035, .35, 1.35, -1.0, -.35); b.box('timber', x-.06, x+.06, 1.3, 1.38, -1.0, -.25); b.box('timber', x-.035, x+.035, 1.38, 2.85, -.66, -.59); b.box('timber', x-.03, x+.03, 1.38, 2.9, -1.03, -.62); b.box('timber', x-.055, x+.055, 2.6, 2.74, -.68, -.57, P.GILT); if (i < n) { b.box('timber', x+.09, x+2*L/n-.09, .72, .8, -1.0, -.45); b.box('timber', x+.1, x+2*L/n-.1, 1.5, 1.56, -1.03, -.98); b.box('timber', x+.1, x+2*L/n-.1, 2.35, 2.43, -1.03, -.97, P.GILT); } }
  canopyRow(b, -L, L, n, 2.75, 1.9, -.62, 1, 'timber'); b.box('timber',-L,L,2.95,3.02,-1.1,-.55);
  for (const s of [-1,1]) b.box('timber', s>0?.7:-L, s>0?L:-.7, .35, 1.25, .25, .37); for (const s of [-1,1]) { b.box('timber', s>0?.7:-L, s>0?L:-.7, 1.2, 1.27, .02, .45); const x0=s>0?.7:-L,x1=s>0?L:-.7; for(let i=0;i<=14;i++){const x=x0+(x1-x0)*i/14; b.box('timber',x-.03,x+.03,.4,1.2,.37,.41);} b.box('timber',x0,x1,.62,.68,.37,.40); b.box('timber',x0,x1,.72,.78,.86,1.34); b.box('timber',x0,x1,0,.75,1.2,1.3); b.box('timber',x0,x1,.42,.48,.8,1.3);}
  for (const s of [-1,1]) b.box('timber', s*L-.06, s*L+.06, 0, 3.0, -1.1, -.3); return b;
}
function altar(high = true) { // facing west: local +z = west
  const b = new Builder(); if (high) b.box('stone', -2.6, 2.6, .3, .54, -1.3, 1.9, P.WALL); else { b.box('stone', -4.2, 4.2, 0, .18, -1.2, 2.8, P.WALL); b.box('stone', -3.2, 3.2, .18, .36, -1.2, 2.3, P.WALL); b.box('stone', -2.6, 2.6, .36, .54, -1.2, 1.9, P.WALL); }
  b.box('stone', -1.7, 1.7, .54, 1.5, -.5, .6, P.WALL); b.box('cloth', -1.72, 1.72, .62, 1.5, .6, .625); b.box('linen', -1.8, 1.8, 1.5, 1.53, -.52, .66); b.box('gold', -1.72, 1.72, 1.36, 1.44, .625, .64);
  b.box('gold', -1.6, 1.6, 1.53, 2.5, -.46, -.38); for (let i = 0; i < 5; i++) { b.add(figure(.7, i), M(-1.2+i*.6, -.34, 0, 1.64)); } canopyRow(b, -1.6, 1.6, 5, 2.25, .75, -.36, 1, 'gold');
  for (const x of [-1.35,-.8,.8,1.35]) candle(b, x, .1, 1.53, .55); b.box('gold',-.03,.03,1.53,2.35,.12,.17); b.box('gold',-.2,.2,2.05,2.11,.12,.17);
  if (!high) return b;
  // screen between the fifth pair of piers, with a door each side into the chapel behind
  b.box('stone', -2.75, 2.75, 0, 6.2, -1.9, -1.35, P.WALL); for (const s of [-1,1]) { b.box('stone', s>0?3.85:-4.3, s>0?4.3:-3.85, 0, 6.2, -1.9, -1.35, P.WALL); b.box('stone', s>0?2.7:-3.9, s>0?3.9:-2.7, 2.5, 6.2, -1.9, -1.35, P.WALL); } for (let r = 0; r < 2; r++) { const w = r?4.2:2.7, n = r?12:8; blindArcade(b, -w, w, n, r?4.1:1.9, r?5.4:3.3, r?6.1:3.9, -1.35, 1, { d:.28 }); for (let i = 0; i < n; i++) if (r || Math.abs(i-3.5) > 2.6) b.add(figure(1.15, i+r*3), M(-w+2*w*(i+.5)/n, -1.24, 0, r?4.1:1.9)); } stringX(b,'stone',-4.3,4.3,6.25,-1.35,.35,.35,1,P.GILT); blindArcade(b,-4.2,4.2,24,6.35,6.8,7.2,-1.5,1,{d:.1});
  return b;
}
function candle(b, x, z, y, h) { b.box('gold', x-.09, x+.09, y, y+.04, z-.09, z+.09); b.box('gold', x-.022, x+.022, y, y+h*.55, z-.022, z+.022); b.box('gold', x-.07, x+.07, y+h*.5, y+h*.56, z-.07, z+.07); b.box('linen', x-.025, x+.025, y+h*.56, y+h, z-.025, z+.025); b.box('flame', x-.014, x+.014, y+h+.01, y+h+.075, z-.014, z+.014); }
function corona() { const b = new Builder(), g = new THREE.TorusGeometry(1.15,.045,6,40); g.rotateX(Math.PI/2); b.add(g,null,'gold',3); for (let i = 0; i < 12; i++) { const t = i*Math.PI/6, x = 1.15*Math.cos(t), z = 1.15*Math.sin(t); candle(b, x, z, 0, .32); } for (let i = 0; i < 4; i++) { const t = i*Math.PI/2+.2, x = 1.15*Math.cos(t), z = 1.15*Math.sin(t); const c = new THREE.CylinderGeometry(.012,.012,2.6,4); c.lookAt(new THREE.Vector3(0,1,0)); const q = new THREE.Matrix4().lookAt(new THREE.Vector3(x,0,z), new THREE.Vector3(0,2.3,0), new THREE.Vector3(1,0,.3)); const d = new THREE.CylinderGeometry(.012,.012,2.57,4); d.rotateX(Math.PI/2); d.translate(0,0,-1.28); b.add(d, q.setPosition(x,0,z), 'gold', 3); } b.box('gold',-.012,.012,2.3,12.6,-.012,.012); return b; }
function rood() { const b = new Builder(); b.box('timber',-3.9,3.9,0,.38,-.18,.18,2.05); b.box('timber',-.1,.1,.38,4.0,-.08,.08,P.GILT); b.box('timber',-1.25,1.25,2.75,2.95,-.08,.08,P.GILT); for (const s of [-1,1]) b.add(figure(2.0,s+2), M(s*1.9,0,180,.38)); const c = figure(1.7,1); b.add(c, M(0,-.2,180,.95)); return b; }

// ---------- cloister and conventual ranges (simplified massing) ----------
function cloisterBay() { const b = new Builder(), h = 2, hole = windowUnit(b, { S: 2.8, sill: 1.0, y0: 2.3, n: 4, zi: .3, zo: -.3, zg: 0, splay: .2, k: 2, w: .1, glass: false }); panel(b,'stone',[[-h,0],[h,0],[h,5.0],[-h,5.0]],[hole],-.3,.3,P.EXT); b.box('stone',-h-.3,-h+.3,0,4.4,-1.0,-.3); stringX(b,'stone',-h,h,4.9,-.3,.35,.25,-1,P.EXT); return b; }
function cloister() {
  const b = new Builder(), x0 = -41.5, x1 = -9.5, z0 = 12.1, zN = z0+4.2, zS = zN+24; const cb = cloisterBay();
  for (let i = 0; i < 6; i++) { b.add(cb, M(-37.3+4*i+1.8, zN, 180)); b.add(cb, M(-37.3+4*i+1.8, zS, 0)); b.add(cb, M(-37.6, zN+4*i+2, -90)); b.add(cb, M(-13.4, zN+4*i+2, 90)); }
  const slope = (a,c,d,e,n) => b.quad('lead',a,c,d,e,n,n,n,n,P.EXT); slope([x0,6.2,z0],[x1,6.2,z0],[x1,4.9,zN],[x0,4.9,zN],[0,.95,.3]); slope([x0,6.2,zS+4.2],[x1,6.2,zS+4.2],[x1,4.9,zS],[x0,4.9,zS],[0,.95,-.3]); slope([x0,6.2,z0],[-37.6,4.9,z0],[-37.6,4.9,zS+4],[x0,6.2,zS+4],[.3,.95,0]); slope([x1,6.2,z0],[-13.4,4.9,z0],[-13.4,4.9,zS+4],[x1,6.2,zS+4],[-.3,.95,0]);
  const range = (a,c,d,e,hh,rr,ax) => { b.box('stone',a,c,0,hh,d,e); gableRoof(b,'lead',a,c,d,e,hh,rr,ax,.4); const m = ax==='x'?(d+e)/2:(a+c)/2; if (ax==='x') for (const [x,s] of [[a,-1],[c,1]]) b.tri('stone',[x,hh,d],[x,hh,e],[x,rr,m],[s,0,0],[s,0,0],[s,0,0],P.EXT); else for (const [z,s] of [[d,-1],[e,1]]) b.tri('stone',[a,hh,z],[c,hh,z],[m,rr,z],[0,0,s],[0,0,s],[0,0,s],P.EXT); };
  // 5 cm between neighbours: end walls in the same plane flicker
  range(x1,x1+9.5,ZT+1.2,58,9.5,15,'z'); range(x0+.05,x1-.05,zS+4.2,zS+14,9,14.5,'x'); range(x0-9,x0,z0+2,zS+14,8.5,13.5,'z'); range(x1+9.55,x1+27,30,42,11,18,'x');
  const ww = (x,z,r,y) => { const t = new Builder(); const p = arch(1.3,2.4,1.12,0); plate(t,'glass',p,.05,{nz:-1,lightW:.65}); sweep(t,'stone',p,[[0,.06],[-.05,-.16],[.12,-.2],[.2,0]],{paint:P.EXT,centre:[.07,.3]}); sweep(t,'stone',[[0,0],[0,3.4]],bar(.09,.12,-.02),{closedProf:true,paint:P.EXT}); b.add(t,M(x,z,r,y)); };
  for (let i = 0; i < 7; i++) { ww(-39+i*4.4, zS+14.0, 180, 3.8); ww(x1+9.5, 26+i*4.3, -90, 4.4); ww(x0-9, z0+5+i*5, 90, 3.4); } for (let i = 0; i < 4; i++) { ww(x1+12+i*3.9, 42, 180, 4); ww(x1+12+i*3.9, 30, 0, 4); } return b;
}

// ---------- the ruin as it stands ----------
/** Ragged wall top built from whole stones: list of [x,y] from right to left. */
function ragged(x0, x1, f, seed) { const p = []; let x = x1, i = 0; while (x > x0) { const w = .32+.5*rnd(seed+i), y = Math.round(f(x-w/2)/.3)*.3+(rnd(seed+i+.5) > .72 ? .3 : 0); p.push([x,y]); x = Math.max(x0, x-w); p.push([x,y]); i++; } return p; }
function ruinBay(nl, seed, f, { broken = 0, trac = 1, door = false } = {}) {
  const b = new Builder(), z = AT/2, w = aisleWin(nl), rise = w.S*.866, path = arch(w.S, w.y0, rise, w.sill), o = .36; let holes = [];
  if (!broken) { const t = new Builder(), hole = windowUnit(t, { ...w, zi: z, zo: -z, zg: -.1, splay: o, k: 3, w: .13, glass: false, trac: trac === 1, seed }); b.add(t); holes = [hole]; flanks(b, holes, z, false); if (door) doorway(b, z, false, false);
    if (trac === .5) { for (let i = 1; i < nl; i++) { const x = -w.S/2+w.S*i/nl; sweep(b,'stone',[[x,w.sill],[x,w.sill+1.0+1.6*rnd(seed+i)]],bar(.13,.3,-.1),{closedProf:true,paint:3}); } const s = nl===2?1:1; tracery(b, w.S/nl*(-(nl-1)/2)+0, w.S/nl, w.sill, w.y0, 1, -.1, .13, {}); }
    panel(b, 'stone', [[-h2,0],...(door ? doorHole() : []),[h2,0],...ragged(-h2,h2,f,seed)], holes, -z, z, P.EXT);
  } else { // the head has fallen: two standing jambs
    const hole = offset(path,o); hole[0][1]=hole[hole.length-1][1]=w.sill-.35; const L = hole.filter(q=>q[0]<=0&&q[1]<=broken), R = hole.filter(q=>q[0]>0&&q[1]<=broken-.7), lx = L[L.length-1], rx = R[0];
    panel(b,'stone',[[-h2,0],[h2,0],...ragged(rx[0],h2,f,seed),...R,...L.slice().reverse().reverse().map(q=>q).reverse().reverse().slice(0,0),[L[0][0],w.sill-.35],...L,...ragged(-h2,lx[0],f,seed+9)],[],-z,z,P.EXT);
    const pl = path.filter(q=>q[0]<=0&&q[1]<=broken), pr = path.filter(q=>q[0]>0&&q[1]<=broken-.7); for (const p of [pl,pr]) if (p.length>1) { sweep(b,'stone',p,orders(o,z,0,0,3,false)); sweep(b,'stone',p,orders(o,-z,0,-.2,2,false)); }
    for (const s of [-1,1]) cluster(b,'stone',s*(w.S/2+o*.55),z-.05,[[0,0,.075]],shaftLevels(w.sill-.1,w.y0,{base:.04,cap:.07,capH:.28,leaf:6}),{seg:12}); }
  bayDress(b, z, true, door); return b;
}
function lowWall(b, x0, x1, z0, z1, hgt, seed) { // robbed walling: irregular low masonry
  const alongX = x1-x0 > z1-z0, L = alongX ? x1-x0 : z1-z0, D = alongX ? z1-z0 : x1-x0, rows = Math.max(1, Math.round(D/.62)), hi = hgt > .8;
  for (let r = 0; r < rows; r++) { let t = 0, i = 0; while (t < L) { const w = .35+.55*rnd(seed+r*31+i), k = rnd(seed+r*17+i*1.7), gone = !hi && k < .30, y = hi ? hgt*(.6+.7*rnd(seed+Math.floor(i/3)+r)) : hgt*(.25+.75*k);
    if (!gone) { const q = new Builder(), c = t+w/2, e = (r+.5)/rows*D+(hi ? 0 : (rnd(seed+i*3.1+r)-.5)*.22), dw = w/2*.97, dd = D/rows/2*(hi ? 1 : .78+.2*k); q.box('stone',-dw,dw,-.4,y,-dd,dd); b.add(q, M(alongX ? x0+c : x0+e, alongX ? z0+e : z0+c, (alongX ? 0 : 90)+(hi ? 0 : (rnd(seed+i+r*9)-.5)*11))); }
    t += w; i++; } }
}
function ruinParts(add) {
  const tops = [10.6,10.5,10.7,10.5,10.6,10.7,10.8,11.2], tr = [.5,.5,.5,.5,.5,.5,0,0];
  for (let i = 0; i < NAVE; i++) { const xc = -H-B*(i+.5), nl = i%2 ? 2 : 3, t0 = tops[i], t1 = tops[Math.min(7,i+1)]; add('ruinBay'+i, 'ruin', ruinBay(nl, i*13+1, x => t0+(t1-t0)*Math.max(0,-x/B)+.45-1.15*(x/h2)**2+.25*Math.sin(x*1.7+i*2.1), { trac: tr[i], door: i === 6 }), [M(xc,-AW)]); }
  const p = new Builder(); aisleShafts(p, Y.aisleSpring); // stumps of the vault springers
  for (const [dx, a] of [[-.5,1],[.5,1],[0,1.3]]) cluster(p,'stone',dx*.25,AT/2+.12,[[0,0,.16]],[[7,0,3],[7.5,.03,3],[7.9+a*.2,-.05,3]],{seg:10}); const t = new Builder(); buttress(t,1.15,[[3.2,2.2],[8.2,1.75],[10.2,1.2]]); p.add(t,M(0,-AT/2)); add('ruinPier','ruin',p,Array.from({length:NAVE},(_, i)=>M(-H-B*i-(i?0:.4),-AW)));
  // west front, north half: aisle west window complete to the head, then the tall broken jamb of the great doorway
  const w = new Builder(); { const z = .9, h = (AW-H)/2+.2, a = aisleWin(3), hole = windowUnit(w,{...a,S:a.S-.3,zi:z,zo:-z,zg:-.1,splay:.42,k:3,glass:false,trac:false}); panel(w,'stone',[[-h,0],[h,0],...ragged(-h,h,x=>12.6-1.1*(x/h)+.4*Math.sin(x*2),71)],[hole],-z,z,P.EXT); plinth(w,h,-z); w.box('stone',-h+.5,h-.3,0,.48,z,z+.42); pairArcade(w,-h+.7,h-.5,3,.48,1.92,3.12,z,1,{paint:P.EXT}); stringX(w,'stone',-h,h,3.2,z,.2,.2); }
  add('ruinWest','ruin',w,[new THREE.Matrix4().makeScale(1,1,-1).premultiply(M(XW-.95,-(H+AW)/2,-90))]);
  const j = new Builder(); { const f = z => 17.2-2.1*Math.max(0,z)*1.1+.7*Math.sin(z*3); panel(j,'stone',[[-1.6,0],[2.05,0],[2.05,3.2],[2.25,4.1],[2.0,6],[1.55,7.8],[1.35,9.4],...ragged(-1.6,1.35,f,31)],[],-.95,.95,P.EXT); for (let i = 0; i < 4; i++) cluster(j,'stone',2.0+i*.17-.2,-.15-i*.2,[[0,0,.085]],shaftLevels(0,3.8,{base:.05,cap:.08,capH:.34,leaf:7}),{seg:14}); blindArcade(j,-1.5,1.2,3,1,3.6,4.6,-.95,-1,{d:.16}); blindArcade(j,-1.5,1.1,3,9.4,12.4,13.6,-.95,-1,{d:.16}); cluster(j,'stone',-.6,1.0,TRIPLE,slim(0,Y.spring-1),{seg:30}); stringX(j,'stone',-1.6,1.5,8.55,-.95,.35,.24,-1); }
  add('ruinJamb','ruin',j,[M(XW-.95,-H+.4,90)].map(m=>m.multiply(new THREE.Matrix4().makeScale(-1,1,1))));
  // north-west crossing pier, intact to its springing, with walling clinging to it
  const c = new Builder(); cluster(c,'stone',0,0,BIG,shaftLevels(0,Y.spring,{base:.2,cap:.2,capH:.85,leaf:24}),{seg:110}); for (let i=0;i<9;i++) { const a=rnd(i)*1.4-.7,d=rnd(i+20)*1.4-.7,q=.35+.3*rnd(i+4); c.box('stone',a-q,a+q,Y.spring-.1,Y.spring+.25+1.5*rnd(i+8),d-q,d+q); }
  const tw = new Builder(); { const S = 2*((AW-H)/2-1.25), pth = arch(S,Y.aisleSpring,2.6), hol = offset(pth,.5); hol[0][1]=hol[hol.length-1][1]=Y.aisleSpring; const h=(AW-H)/2-.7; panel(tw,'stone',[[-h,0],[-S/2-.5,0],[-S/2-.5,Y.aisleSpring],...hol,[S/2+.5,Y.aisleSpring],[S/2+.5,0],[h,0],...ragged(-h,h,x=>13.6+x*.9,51)],[],-.62,.62,P.EXT); sweep(tw,'stone',pth,orders(.5,.62,0,.15,3,false)); sweep(tw,'stone',pth,orders(.5,-.62,0,-.15,3,false)); sweep(tw,'stone',pth,[[0,-.15,3],[0,.15,3]]); for (const s of [-1,1]) cluster(tw,'stone',s*(S/2+.33),0,[[0,0,.3],[0,.4,.13],[0,-.4,.13],[-s*.3,0,.13]],shaftLevels(0,Y.aisleSpring,{base:.08,cap:.12,capH:.5,leaf:9}),{seg:34}); }
  c.add(tw,M(0,-(AW-H)/2,90)); const cw = new Builder(); panel(cw,'stone',[[-1.4,Y.cap],[1.2,Y.cap],[.9,9],...ragged(-1.4,.7,x=>14.4+x*1.6,44)],[],-.6,.6,P.EXT); c.add(cw,M(-1.9,0,180)); add('ruinCross','ruin',c,[M(-H,-H)]);
  // north transept and everything robbed to its lowest courses
  const g = new Builder(); lowWall(g,-H-.65,-H+.65,-ZT-1,-AW-.7,2.3,3); lowWall(g,-H-.65,6,-ZT-1.6,-ZT-.1,1.3,14); lowWall(g,6,12,-ZT-1.6,-ZT-.1,.6,33); lowWall(g,10.7,12.1,-ZT,-AW,.45,37);
  const stump = (x,z,hh,s) => cluster(g,'stone',x,z,PIER,[[-.3,.2,3],[.18,.2,3],[.3,.06,3],[hh*(.7+.7*rnd(s)),.0,3]],{seg:40});
  // the nave arcades are gone but for one base, a rough footing and the south-west respond, about 18 ft high
  stump(-H-B*3,H,.5,3); lowWall(g,-H-B*5-.8,-H-B*5+.8,H-.8,H+.8,.3,55); { const r = new Builder(); panel(r,'stone',[[-1.3,0],[1.15,0],...ragged(-1.3,1.15,x=>5.5+.6*Math.sin(x*3),77)],[],-.6,.6,P.EXT); cluster(r,'stone',1.0,0,[[0,0,.42],[.3,.3,.14],[.42,0,.16],[.3,-.3,.14]],[[0,.12,3],[.3,.12,3],[.5,0,3],[4.6,0,3],[4.9,.1,3],[5.2,.14,3]],{seg:36}); g.add(r,M(XW,H)); }
  for (const [x,z,s] of [[H,-H,1],[H,H,2],[-H,H,3]]) cluster(g,'stone',x,z,BIG,[[-.3,.25,3],[.2,.25,3],[.35,.05,3],[1.3+.3*rnd(s),0,3]],{seg:50});
  lowWall(g,XW-1,-H,AW-.7,AW+.7,.32,41); lowWall(g,XW-1.8,XW+.1,-1.6,AW+.8,.4,61); lowWall(g,H,XE+1.7,-AW-.7,-AW+.7,.24,81); lowWall(g,H,XE+1.7,AW-.7,AW+.7,.26,91); lowWall(g,XE,XE+1.8,-AW,AW,.3,101); lowWall(g,-H-.7,-H+.6,AW,ZT+1.4,.35,111); lowWall(g,-H,12,ZT,ZT+1.4,.35,121); for (let i = 1; i < CHOIR; i++) for (const s of [-1,1]) if (s > 0 && i < 5) stump(H+B*i,H,.85,i+40); else g.box('stone',H+B*i-.8,H+B*i+.8,-.3,.09,s*H-.8,s*H+.8);
  // apse in the south transept found in 2014-15, marked in the turf (position indicative)
  for (let i = 0; i < 9; i++) { const t0 = -Math.PI/2+i*Math.PI/9, t1 = t0+Math.PI/9, R = 2.6, x = 3+R*Math.cos((t0+t1)/2), z = 16.5+R*Math.sin((t0+t1)/2); const s = new Builder(); s.box('stone',-.5,.5,-.3,.10+.06*rnd(i),-.38,.38); g.add(s,M(x,z,-((t0+t1)/2*180/Math.PI)+90)); }
  add('ruinLow','ruin',g,[M(0,0)]);
}
function scaffold() { // timber lifts, shown only around the moving building front
  const b = new Builder(), pole = (x,z,y0,y1) => b.box('timber',x-.07,x+.07,y0,y1,z-.07,z+.07); const run = (x0,x1,z,s,top) => { for (let x = x0; x <= x1+.1; x += 2.75) { pole(x,z,0,top); pole(x,z+s*1.4,0,top); for (let y = 2; y < top; y += 2) b.box('timber',x-.05,x+.05,y,y+.1,z,z+s*1.4); } for (let y = 2; y < top; y += 2) { b.box('timber',x0,x1,y+.1,y+.16,z,z+s*1.3); b.box('timber',x0,x1,y+1.1,y+1.18,z+s*1.35,z+s*1.45); } };
  for (const s of [-1,1]) { run(XW,-7,s*(AW+3.2),s,13); run(13,XE,s*(AW+3.2),s,13); run(-6,12,s*(ZT+2.4),s,30); run(XW,-7,s*(H-1.9),-s,23); run(8,XE,s*(H-1.9),-s,23); }
  return b;
}

/** @returns {{name:string,group:string,mat:string,geometry:THREE.BufferGeometry,matrices:THREE.Matrix4[]}[]} */
export function buildAbbey({ which = ['rebuilt','ruin','scaffold'], furnish = true } = {}) {
  const parts = [], MAP = { main3:'main', main2:'main', solid:'main', wallShaft:'main', pier:'main', flyer:'main', vault:'main', crossPier:'main', towerSide:'main', towerCorner:'main', spire:'main', lantern:'main', turretW:'main', turretE:'main', scaffold:'main', ruinJamb:'main', ruinCross:'main', aisleVault:'aisle', aisle3:'aisle', aisle2:'aisle', aisleDoor:'aisle', aislePier:'aisle', aisleEnd:'aisle', turretC:'aisle', ruinPier:'aisle', ruinWest:'aisle', roof:'roof', east:'east', tgable:'east', west:'west' },
    add = (name, group, b, mats) => { if (!mats.length) return; const g = b.geometries(), h = HEIGHTS[MAP[name] ?? (name.startsWith('ruinBay') ? 'aisle' : '')]; if (h) for (const k in g) { const p = g[k].attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, level(p.getY(i), h)); } for (const k in g) parts.push({ name, group, mat: k, geometry: g[k], matrices: mats }); };
  if (which.includes('ruin')) ruinParts(add);
  if (which.includes('scaffold')) add('scaffold','scaffold',scaffold(),[M(0,0)]);
  if (which.includes('rebuilt')) {
    const G = 'rebuilt', n3 = [], n2 = [], piers = [], fly = [], hv = [], av = [], a3 = [], a2 = [], dr = [], ap = [];
    const nv = i => -H-B*(i+.5), ch = i => H+B*(i+.5);
    for (let i = 0; i < NAVE; i++) { (i%2?n2:n3).push(M(nv(i),-H),M(nv(i),H,180)); hv.push(M(nv(i),0)); av.push(M(nv(i),-(H+AW)/2+.35),M(nv(i),(H+AW)/2-.35)); if (i === 6) { dr.push(M(nv(i),-AW)); a3.push(M(nv(i),AW,180)); } else (i%2?a2:a3).push(M(nv(i),-AW),M(nv(i),AW,180)); const x = -H-B*(i+1); ap.push(M(x+(i===7?.0:0),-AW),M(x,AW,180)); piers.push(M(x,-H),M(x,H,180)); if (i<7) fly.push(M(x,-H),M(x,H,180)); }
    for (let i = 0; i < CHOIR; i++) { (i%2?n2:n3).push(M(ch(i),-H),M(ch(i),H,180)); hv.push(M(ch(i),0)); av.push(M(ch(i),-(H+AW)/2+.35),M(ch(i),(H+AW)/2-.35)); if (i) (i%2?a2:a3).push(M(ch(i),-AW),M(ch(i),AW,180)); const x = H+B*(i+1); if (i) ap.push(M(x,-AW),M(x,AW,180)); piers.push(M(x,-H),M(x,H,180)); if (i&&i<8) fly.push(M(x,-H),M(x,H,180)); }
    const solid3 = [], tap = [];
    const T = (x, z, r) => M(x, z, r).multiply(new THREE.Matrix4().makeScale(BT/B, 1, 1));   // transept bays are shorter
    for (const s of [-1,1]) for (let i = 0; i < TRANS; i++) { const z = s*(H+BT*(i+.5)), zl = s*(H+BT*(i+1)); (i%2?n2:n3).push(T(H,z,-90)); hv.push(T(0,z,90)); piers.push(M(H,zl,-90)); if (i === 0) n3.push(T(-H,z,90)); else solid3.push(T(-H,z,90)); if (i) { av.push(T((H+AW)/2-.35,z,90)); (i%2?a2:a3).push(T(AW,z,-90)); } }
    for (const s of [-1,1]) { tap.push(M(AW,s*(H+BT*2),-90)); piers.push(M(-H,s*(H+BT),90)); }
    const wallShaft = new Builder(); cluster(wallShaft,'stone',0,W+.02,TRIPLE,slim(0,Y.spring),{seg:30}); { const t = new Builder(); buttress(t,1.1,[[8,1.5],[16,1.1],[22,.7]]); wallShaft.add(t,M(0,-W)); pinnacle(wallShaft,0,-W-.2,Y.head+.6,.7,4.2); } const ws = []; for (const s of [-1,1]) for (const k of [2,3]) ws.push(M(-H,s*(H+BT*k)*(k===3?.995:1),90));
    add('main3',G,mainBay(3,0),n3); add('main2',G,mainBay(2,1),n2); add('solid',G,mainBay(3,2,{arcade:false}),solid3); add('wallShaft',G,wallShaft,ws); add('pier',G,pierUnit(),piers); add('flyer',G,flyer(),fly); add('vault',G,vaultU(2*H-1.2,Y.spring,Y.vault,.3),hv); add('aisleVault',G,vaultU(AW-H-1.35,Y.aisleSpring,Y.aisleVault,.24),av);
    add('aisle3',G,aisleBay(3,0),a3); add('aisle2',G,aisleBay(2,1),a2); add('aisleDoor',G,aisleBay(3,4,{door:true}),dr); add('aislePier',G,aislePier(),ap.concat(tap));
    add('crossPier',G,crossPier(),[M(-H,-H),M(H,-H),M(-H,H),M(H,H)]); add('towerSide',G,towerSide(),[M(0,-H-.2),M(0,H+.2,180),M(-H-.2,0,90),M(H+.2,0,-90)]); add('towerCorner',G,towerCorner(),[M(-H-1,-H-1,0),M(H+1,-H-1,-90),M(H+1,H+1,180),M(-H-1,H+1,90)]); add('spire',G,spire(),[M(0,0)]); add('lantern',G,lanternVault(),[M(0,0)]);
    add('east',G,gableWall({S:8.0,sill:5.4,y0:13.6,n:8,seed:1}),[M(XE+.9,0,-90)]); add('west',G,gableWall({S:6.4,sill:9.6,y0:15.0,n:4,door:{S:4.2,y0:3.9},west:true,seed:3}),[M(XW-.9,0,90)]); add('tgable',G,gableWall({S:6.4,sill:6.0,y0:14.2,n:4,seed:2}),[M(0,-ZT-.9,0),M(0,ZT+.9,180)]);
    const e = (H+AW)/2, mir = m => m.multiply(new THREE.Matrix4().makeScale(-1,1,1)); add('aisleEnd',G,aisleEnd(3,1),[M(XW-.9,-e,90),mir(M(XW-.9,e,90)),mir(M(XE+.9,-e,-90)),M(XE+.9,e,-90),M(e,-ZT-.9,0),mir(M(e,ZT+.9,180))]);
    add('turretW',G,turret(29),[M(XW-1.1,-H-1.1),M(XW-1.1,H+1.1)]); add('turretE',G,turret(27),[M(XE+1.2,-H-1.1),M(XE+1.2,H+1.1),M(-H-1.1,-ZT-1.1),M(H+1.1,-ZT-1.1),M(-H-1.1,ZT+1.1),M(H+1.1,ZT+1.1)]); add('turretC',G,turret(14),[M(XW-1.1,-AW-.7),M(XW-1.1,AW+.7),M(XE+1.2,-AW-.7),M(XE+1.2,AW+.7),M(AW+.7,-ZT-1.2),M(AW+.7,ZT+1.2)]);
    // roofs
    const r = new Builder(), q = H+.35; gableRoof(r,'lead',XW-.4,-H-.6,-q,q,Y.head+.25,Y.ridge,'x',0); gableRoof(r,'lead',H+.6,XE+.4,-q,q,Y.head+.25,Y.ridge,'x',0); gableRoof(r,'lead',-q,q,-ZT-.4,-H-.6,Y.head+.25,Y.ridge,'z',0); gableRoof(r,'lead',-q,q,H+.6,ZT+.4,Y.head+.25,Y.ridge,'z',0);
    const lean = (x0,x1,s) => { const zo = s*(AW-.3), zi = s*(H+W-.05), n = [0,.93,s*.36]; r.quad('lead',[x0,Y.aisleHead+.35,zo],[x1,Y.aisleHead+.35,zo],[x1,14.85,zi],[x0,14.85,zi],n,n,n,n,P.EXT); }; for (const s of [-1,1]) { lean(XW-.5,-H-.5,s); lean(H+.5,XE+.5,s); const zo = s*(ZT+.5), zi = s*(AW-1), n = [.36,.93,0]; r.quad('lead',[AW-.3,Y.aisleHead+.35,zo],[AW-.3,Y.aisleHead+.35,zi],[H+W-.05,14.85,zi],[H+W-.05,14.85,zo],n,n,n,n,P.EXT); }
    add('roof',G,r,[M(0,0)]);
    const f = new Builder(), fl = (x0,x1,z0,z1,y,m='tiles') => { const n=[0,1,0]; f.quad(m,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],n,n,n,n,P.EXT); }; fl(XW-1.6,XE+.5,-AW-.4,AW+.4,.03); fl(-H-.4,AW+.4,-ZT-.4,-AW,.03); fl(-H-.4,AW+.4,AW,ZT+.4,.03);
    f.box('stone',-63,XW-1.7,-.3,.02,-5,5); for (let i=0;i<3;i++) f.box('stone',XW-2.6-i*.4,XW-1.5,-.2,.02-i*.12+.0,-4,4); f.box('tiles',16.9,34.4,0,.15,-4.45,4.45,P.EXT); f.box('tiles',23.4,34.4,.15,.30,-4.45,4.45,P.EXT); f.box('tiles',27.2,34.4,.30,.45,-4.45,4.45,P.EXT); add('floor',G,f,[M(0,0)]);
    if (furnish) { add('pulpitum',G,screen(),[M(-H-.2,0,90)]); add('roodScreen',G,roodScreen(),[M(-H-B,0,90)]); add('stalls',G,stalls(),[M(5.2,-H+2.75,0),M(5.2,H-2.75,180)]); add('altar',G,altar(),[M(H+5*B-1.75,0,-90)]); add('ladyAltar',G,altar(false),[M(XE-3.2,0,-90)]);
      add('corona',G,corona(),[M(-21.2,0,0,7.55),M(-37.9,0,0,7.55),M(25.4,0,0,7.55),M(45.4,0,0,7.55)]); add('rood',G,rood(),[M(-H-B,0,90,6.4)]); add('cloister',G,cloister(),[M(0,0)]); }
  }
  return parts;
}
