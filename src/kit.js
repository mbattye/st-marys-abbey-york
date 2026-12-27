// Parametric Gothic masonry kit. Everything is generated: there are no imported models.
import * as THREE from 'three';
export let Q = 1;                                  // tessellation quality, 0.5 (phones) .. 1
export const setQ = q => { Q = q; };
const N = (n, min = 2) => Math.max(min, Math.round(n * Q));
export const P = { WALL: 0, GILT: 1, EXT: 3 };     // paint zones; mouldings use 2.0 .. 2.9

/** Collects raw triangles per material, then emits BufferGeometry. */
export class Builder {
  constructor() { this.m = {}; }
  bin(mat) { return this.m[mat] ||= { p: [], n: [], a: [], u: [] }; }
  tri(mat, a, b, c, na, nb, nc, pa, ua, ub, uc) {
    const o = this.bin(mat);
    const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
    const gx = uy*vz-uz*vy, gy = uz*vx-ux*vz, gz = ux*vy-uy*vx;
    if (gx*gx+gy*gy+gz*gz < 1e-14) return;
    if (gx*(na[0]+nb[0]+nc[0]) + gy*(na[1]+nb[1]+nc[1]) + gz*(na[2]+nb[2]+nc[2]) < 0) { [b,c]=[c,b]; [nb,nc]=[nc,nb]; if (ub) [ub,uc]=[uc,ub]; }
    o.p.push(...a, ...b, ...c); o.n.push(...na, ...nb, ...nc); o.a.push(pa, pa, pa);
    if (ua) o.u.push(...ua, ...ub, ...uc); else o.u.push(0,0,0,0,0,0);
  }
  quad(mat, a, b, c, d, na, nb, nc, nd, pa, u) {   // a b / d c in ring order
    this.tri(mat, a, b, c, na, nb, nc, pa, u && u[0], u && u[1], u && u[2]);
    this.tri(mat, a, c, d, na, nc, nd, pa, u && u[0], u && u[2], u && u[3]);
  }
  /** Merge another builder (or three geometry) under a matrix. */
  add(src, mtx, mat, pa = P.EXT) {
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mtx || new THREE.Matrix4()), flip = mtx && mtx.determinant() < 0;
    const push = (o, P0, N0, A0, U0) => {
      const n = P0.length / 3;
      for (let t = 0; t < n; t += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) {
        const i = t + k; v.fromArray(P0, i*3); if (mtx) v.applyMatrix4(mtx); o.p.push(v.x, v.y, v.z);
        v.fromArray(N0, i*3); if (mtx) v.applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z);
        o.a.push(A0 ? A0[i] : (typeof pa === 'function' ? pa(v) : pa)); o.u.push(U0 ? U0[i*2] : 0, U0 ? U0[i*2+1] : 0);
      }
    };
    if (src instanceof Builder) for (const k in src.m) push(this.bin(k), src.m[k].p, src.m[k].n, src.m[k].a, src.m[k].u);
    else { const g = src.index ? src.toNonIndexed() : src; push(this.bin(mat), g.attributes.position.array, g.attributes.normal.array, null, null); }
    return this;
  }
  geometries() {
    const out = {};
    for (const k in this.m) {
      const o = this.m[k], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3));
      const nn = new Int8Array(o.n.length); for (let i = 0; i < nn.length; i++) nn[i] = Math.round(Math.max(-1, Math.min(1, o.n[i])) * 127);
      g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true));
      g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(o.a), 1));
      if (k === 'glass') g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.u), 2));
      out[k] = g;
    }
    return out;
  }
  box(mat, x0, x1, y0, y1, z0, z1, pa = P.EXT) {
    const f = (a,b,c,d,n) => this.quad(mat,a,b,c,d,n,n,n,n, typeof pa === 'function' ? pa(n) : pa);
    f([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]); f([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1]);
    f([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]); f([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0]);
    f([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0]); f([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);
    return this;
  }
}

// ---------- 2D paths ----------
/** Pointed (two-centred) arch, left springing to right springing, optional legs down to yb. */
export function arch(span, y0, rise, yb = null, xc = 0, seg = 12) {
  const a = span/2, R = (a*a + rise*rise) / (2*a), n = N(seg, 5), end = Math.asin(rise/R), pts = [];
  if (yb !== null && yb < y0) pts.push([xc-a, yb]);
  for (let i = 0; i <= n; i++) { const t = end*i/n; pts.push([xc + (R-a) - R*Math.cos(t), y0 + R*Math.sin(t)]); }
  for (let i = n-1; i >= 0; i--) { const t = end*i/n; pts.push([xc - (R-a) + R*Math.cos(t), y0 + R*Math.sin(t)]); }
  if (yb !== null && yb < y0) pts.push([xc+a, yb]);
  return pts;
}
/** Height (0..1) of a pointed arch at |t| in 0..1 from the crown, for half-span a and rise r. */
export function archY(t, a, r) { const R = (a*a+r*r)/(2*a), x = Math.min(1,Math.abs(t))*a + R - a; return Math.sqrt(Math.max(0, R*R - x*x)) / r; }
function envelope(circles, ox, oy, angles) {
  return angles.map(t => { const dx = Math.cos(t), dy = Math.sin(t); let best = 0;
    for (const [cx, cy, r] of circles) { const px = cx-ox, py = cy-oy, b = px*dx+py*dy, d = b*b - (px*px+py*py-r*r); if (d >= 0) best = Math.max(best, b + Math.sqrt(d)); }
    return [ox+dx*best, oy+dy*best]; });
}
export function trefoil(s, y0, yb = null, xc = 0, seg = 18) {
  const c = [[xc-.262*s, y0+.05*s, .238*s], [xc+.262*s, y0+.05*s, .238*s], [xc, y0+.44*s, .235*s]], n = N(seg, 10), pts = [];
  const a0 = Math.PI*1.075, ang = []; for (let i = 0; i <= n; i++) ang.push(a0 - (a0 + .075*Math.PI)*i/n);
  if (yb !== null) pts.push([xc-s/2, yb]); pts.push(...envelope(c, xc, y0+.2*s, ang)); if (yb !== null) pts.push([xc+s/2, yb]);
  return pts;
}
export function foil(n, R, xc, yc, rot = Math.PI/2, per = 7) {
  const rho = R*({3:.54,4:.5,5:.43,6:.38,8:.31}[n]), d = R-rho, c = []; for (let i = 0; i < n; i++) { const t = rot+i*2*Math.PI/n; c.push([xc+d*Math.cos(t), yc+d*Math.sin(t), rho]); }
  const m = n*N(per,4), ang = []; for (let i = 0; i < m; i++) ang.push(rot + i*2*Math.PI/m); return envelope(c, xc, yc, ang);
}
export function circle(R, xc, yc, seg = 28) { const n = N(seg, 12), p = []; for (let i = 0; i < n; i++) { const t = i*2*Math.PI/n; p.push([xc+R*Math.cos(t), yc+R*Math.sin(t)]); } return p; }
/** Mitred outward normals of a path (left side of travel for arches drawn left to right = outward/up). */
function pathNormals(path, closed) {
  const n = path.length, out = [];
  const seg = i => { const a = path[(i+n)%n], b = path[(i+1+n)%n], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy)||1; return [-dy/l, dx/l]; };
  for (let i = 0; i < n; i++) {
    let a = (i > 0 || closed) ? seg(i-1) : seg(0), b = (i < n-1 || closed) ? seg(i) : seg(n-2);
    let x = a[0]+b[0], y = a[1]+b[1], l = Math.hypot(x,y)||1; x/=l; y/=l; const c = Math.max(.45, x*a[0]+y*a[1]); out.push([x/c, y/c, x, y]);
  }
  return out;
}
export const offset = (path, d, closed) => { const nn = pathNormals(path, closed); return path.map((p, i) => [p[0]+nn[i][0]*d, p[1]+nn[i][1]*d]); };

// ---------- sweeps ----------
/** Sweep a moulding profile [[n,z,paint?]...] along a 2D path; n is measured along the path normal, z through the wall. */
export function sweep(b, mat, path, prof, { closedPath = false, closedProf = false, paint = 2, smooth = .5, centre = null } = {}) {
  const nn = pathNormals(path, closedPath), m = prof.length, segs = closedProf ? m : m-1;
  let cx = 0, cz = 0; if (closedProf) { for (const q of prof) { cx += q[0]/m; cz += q[1]/m; } } else if (centre) [cx, cz] = centre;
  const sn = []; for (let k = 0; k < segs; k++) { const a = prof[k], c = prof[(k+1)%m]; let x = c[1]-a[1], y = -(c[0]-a[0]); const l = Math.hypot(x,y)||1; x/=l; y/=l;
    if (closedProf && x*((a[0]+c[0])/2-cx) + y*((a[1]+c[1])/2-cz) < 0) { x=-x; y=-y; } sn.push([x,y]); }
  if (!closedProf) { // orient consistently: normals face away from the solid, i.e. towards the opening (-n) on balance
    let s = 0; for (let k = 0; k < segs; k++) { const a = prof[k], c = prof[k+1]; s += sn[k][0]*Math.hypot(c[0]-a[0], c[1]-a[1]); } if (s > 0) for (const q of sn) { q[0]=-q[0]; q[1]=-q[1]; } }
  const vn = (k, end) => { const o = end ? k+1 : k-1, a = sn[k], c = (closedProf || (o >= 0 && o < segs)) ? sn[(o+segs)%segs] : null; if (!c || a[0]*c[0]+a[1]*c[1] < smooth) return a; const x=a[0]+c[0], y=a[1]+c[1], l=Math.hypot(x,y); return [x/l,y/l]; };
  const last = closedPath ? path.length : path.length-1;
  for (let k = 0; k < segs; k++) {
    const p0 = prof[k], p1 = prof[(k+1)%m], n0 = vn(k,false), n1 = vn(k,true), pa = p0[2] ?? paint;
    for (let i = 0; i < last; i++) {
      const j = (i+1)%path.length, A = path[i], C = path[j], a = nn[i], c = nn[j];
      const V = (Pt, q, pr) => [Pt[0]+q[0]*pr[0], Pt[1]+q[1]*pr[0], pr[1]], Nn = (q, s) => [q[2]*s[0], q[3]*s[0], s[1]];
      b.quad(mat, V(A,a,p0), V(C,c,p0), V(C,c,p1), V(A,a,p1), Nn(a,n0), Nn(c,n0), Nn(c,n1), Nn(a,n1), pa);
    }
  }
}
export const bar = (w, d, z = 0) => [[-w/2,z+d*.16],[-w*.16,z+d/2],[w*.16,z+d/2],[w/2,z+d*.16],[w/2,z-d*.16],[w*.16,z-d/2],[-w*.16,z-d/2],[-w/2,z-d*.16]];
/** Moulded orders: k alternating rolls and hollows on the splay from (n0,z0) to (n1,z1). */
export function orders(n0, z0, n1, z1, k, painted = true) {
  const pts = [], dx = (n1-n0)/k, dz = (z1-z0)/k, L = Math.hypot(dx,dz), tx = dx/L, tz = dz/L; let ux = -tz, uz = tx; if (ux > 0) { ux=-ux; uz=-uz; }
  const s = N(5,3);
  for (let i = 0; i < k; i++) { const ox = n0+dx*i, oz = n0===undefined?0:z0+dz*i, r = L*.31, h = L*.38;
    for (let j = 0; j <= s; j++) { const t = Math.PI*j/s, a = r*(1-Math.cos(t)), c = r*Math.sin(t)*1.12; pts.push([ox+tx*a+ux*c, oz+tz*a+uz*c, painted ? 2+(i%3)*.3+.05 : P.EXT]); }
    for (let j = 1; j <= s; j++) { const t = Math.PI*j/s, a = 2*r+h*(j/s)*.98, c = -h*.42*Math.sin(t); pts.push([ox+tx*a+ux*c, oz+tz*a+uz*c, painted ? 2.95 : P.EXT]); } }
  pts.push([n1,z1,painted?2.95:P.EXT]); return pts;
}
/** Vertical clustered shaft: union outline of circles [x,z,r], lofted through levels [y, growth, paint?, leafy?]. */
export function cluster(b, mat, cx, cz, circles, levels, { seg = 56, a0 = 0, a1 = Math.PI*2 } = {}) {
  const n = N(seg, 14), full = a1-a0 > 6.28, ang = []; for (let i = 0; i <= n; i++) ang.push(a0+(a1-a0)*i/n);
  const mx = circles.reduce((s,c)=>s+c[0],0)/circles.length, mz = circles.reduce((s,c)=>s+c[1],0)/circles.length, pts = envelope(circles, mx, mz, ang);
  const nor = pts.map((p,i) => { const q = pts[full ? (i-1+n)%n : Math.max(0,i-1)], r = pts[full ? (i+1)%n : Math.min(n,i+1)]; let x = r[1]-q[1], z = -(r[0]-q[0]); const l = Math.hypot(x,z)||1; x/=l; z/=l; return x*(p[0]-mx)+z*(p[1]-mz) < 0 ? [-x,-z] : [x,z]; });
  const at = (lv, i) => { const g = lv[1] + (lv[3] ? lv[3]*(.5+.5*Math.cos(ang[i]*lv[4])) : 0); return [cx+pts[i][0]+nor[i][0]*g, lv[0], cz+pts[i][1]+nor[i][1]*g]; };
  for (let k = 0; k < levels.length-1; k++) { const A = levels[k], C = levels[k+1], dy = C[0]-A[0], dg = C[1]-A[1], l = Math.hypot(dy,dg)||1, ny = -dg/l, nr = dy/l;
    for (let i = 0; i < n; i++) { const f = j => [nor[j][0]*nr, ny, nor[j][1]*nr]; b.quad(mat, at(A,i), at(A,i+1), at(C,i+1), at(C,i), f(i), f(i+1), f(i+1), f(i), A[2] ?? P.WALL); } }
  const T = levels[levels.length-1], up = [0,1,0]; for (let i = 0; i < n; i++) b.tri(mat, [cx+mx,T[0],cz+mz], at(T,i), at(T,i+1), up, up, up, T[2] ?? P.WALL);
}
/** Standard base / shaft / foliate capital level list. */
export function shaftLevels(y0, y1, { base = .12, cap = .16, capH = .55, leaf = 9, paint = P.WALL } = {}) {
  const c = y1-capH;
  return [[y0,base*1.5,P.EXT],[y0+base*2.2,base*1.5,P.EXT],[y0+base*2.6,base*.95],[y0+base*3.1,base*1.05],[y0+base*3.6,base*.35],[y0+base*4.4,0,paint],
    [c-.05,0,P.GILT],[c-.02,.045,P.GILT],[c+.04,.045,P.GILT],[c+.07,.01,P.GILT],[c+capH*.3,cap*.25,P.GILT,cap*.45,leaf],[c+capH*.52,cap*.5,P.GILT,cap*.75,leaf],[c+capH*.62,cap*.62,2.05],[c+capH*.7,cap*1.12,2.05],[c+capH*.86,cap*1.2,2.35],[y1,cap*1.05,2.35]];
}

// ---------- walls ----------
/** Extruded wall panel in the xy plane between z0 and z1. outline and holes are 2D polylines. */
export function panel(b, mat, outline, holes, z0, z1, pa) {
  const sh = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0],p[1]))); for (const h of holes || []) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0],p[1]))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1-z0, bevelEnabled: false, curveSegments: 1 }); g.translate(0,0,z0); b.add(g, null, mat, pa ?? (n => n.z > .5 ? P.WALL : P.EXT)); g.dispose();
}
export function plate(b, mat, outline, z, { nz = 1, lightW = 1, seed = 0, x0 = 0 } = {}) {
  const sh = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ShapeGeometry(sh), i = g.index.array, p = g.attributes.position.array, n = [0,0,nz], u = [];
  for (let k = 0; k < i.length; k += 3) { const v = [0,1,2].map(j => [p[i[k+j]*3], p[i[k+j]*3+1], z]); const q = v.map(w => [(w[0]-x0)/lightW + seed*4, w[1]/lightW/4]); b.tri(mat, v[0], v[1], v[2], n, n, n, P.EXT, q[0], q[1], q[2]); }
}
/** Horizontal string course / cornice along x. prof = [[y,z]...] */
export function stringX(b, mat, x0, x1, y, z, h = .22, d = .16, dir = 1, pa = 2.35) {
  const s = [[y-h*.5,z],[y-h*.3,z+dir*d*.55],[y,z+dir*d],[y+h*.28,z+dir*d],[y+h*.5,z]];
  for (let k = 0; k < s.length-1; k++) { const a = s[k], c = s[k+1]; let ny = -(c[1]-a[1])*dir, nz = (c[0]-a[0])*dir; const l = Math.hypot(ny,nz)||1, n = [0,ny/l,nz/l]; b.quad(mat,[x0,a[0],a[1]],[x1,a[0],a[1]],[x1,c[0],c[1]],[x0,c[0],c[1]],n,n,n,n,pa); }
}

// ---------- tracery ----------
/** Geometric bar tracery in an equilateral head: two-light units under circles, recursively; or three lights. */
export function tracery(b, xc, S, sill, y0, n, z, w, opt = {}) {
  const { dep = .30, mat = 'stone', paint = 2.95, head = true } = opt, o = { paint };
  const br = k => bar(w*k, dep*k, z), arcs = (x, s, k) => sweep(b, mat, arch(s, y0, s*.866, null, x, 9), br(k), { ...o, closedProf: true });
  const mull = (x, k) => sweep(b, mat, [[x, sill],[x, y0]], br(k), { ...o, closedProf: true });
  const ring = (R, x, y, k, f) => { sweep(b, mat, circle(R-w*k*.3, x, y), br(k), { ...o, closedPath: true, closedProf: true }); if (f) sweep(b, mat, foil(f, R-w*k*.62, x, y), br(.62), { ...o, closedPath: true, closedProf: true }); };
  const light = (x, s) => sweep(b, mat, trefoil(s-w*.9, y0-.10*s, null, x, 14), br(.62), { ...o, closedProf: true });
  const rec = (x, s, m, k) => {
    if (m === 1) return light(x, s);
    if (m === 3) {
      for (const q of [-1,0,1]) { light(x+q*s/3, s/3); if (head) arcs(x+q*s/3, s/3, k*.85); } mull(x-s/6, k*.9); mull(x+s/6, k*.9);
      if (head) { ring(.15*s, x-s/6, y0+.35*s, .8, 4); ring(.15*s, x+s/6, y0+.35*s, .8, 4); ring(.185*s, x, y0+.643*s, .85, 4); } return;
    }
    mull(x, k); if (head) { for (const q of [-1,1]) arcs(x+q*s/4, s/2, k*.9); ring(s/4, x, y0+.559*s, k*.9, m === 2 ? 4 : m === 4 ? 6 : 8); if (m === 8) for (let i = 0; i < 6; i++) { const t = i*Math.PI/3+Math.PI/6; ring(s*.052, x+s*.128*Math.cos(t), y0+.559*s+s*.128*Math.sin(t), .5, 4); } }
    rec(x-s/4, s/2, m/2, k*.86); rec(x+s/4, s/2, m/2, k*.86);
  };
  rec(xc, S, n, 1);
}
/** A complete window: splayed moulded reveals both sides, sill, tracery and glass. Returns the hole for the wall panel. */
export function windowUnit(b, { xc = 0, S, sill, y0, n, zi, zo, zg, splay = .34, k = 3, w = .13, glass = true, trac = true, head = true, seed = 0, shafts = true }) {
  const rise = S*.866, path = arch(S, y0, rise, sill, xc), hole = offset(path, splay);
  sweep(b, 'stone', path, orders(splay, zi, 0, zg+.10, k)); sweep(b, 'stone', path, orders(splay, zo, 0, zg-.10, 2, false));
  hole[0][1] = hole[hole.length-1][1] = sill-.35; const x0 = xc-S/2-splay, x1 = xc+S/2+splay, si = Math.sign(zi-zo);
  const nn = [0,.8,.6*si], no = [0,.8,-.6*si], G = [0,.8,0]; b.quad('stone',[x0,sill-.35,zi],[x1,sill-.35,zi],[x1,sill+.04,zg],[x0,sill+.04,zg],nn,nn,nn,nn,P.WALL); b.quad('stone',[x0,sill-.35,zo],[x1,sill-.35,zo],[x1,sill+.04,zg],[x0,sill+.04,zg],no,no,no,no,P.EXT);
  if (shafts) for (const s of [-1,1]) cluster(b, 'stone', xc+s*(S/2+splay*.55), zi-si*.05, [[0,0,.075]], shaftLevels(sill-.1, y0+.02, { base:.04, cap:.07, capH:.28, leaf:6 }), { seg: 12 });
  if (trac) tracery(b, xc, S, sill, y0, n, zg, w, { head });
  if (glass) plate(b, 'glass', path, zg, { nz: si, lightW: S/n, seed, x0: xc-S/2 });
  return hole;
}
/** Blind trefoiled arcade: a pierced plate on free shafts. */
export function blindArcade(b, x0, x1, n, yb, y0, yTop, zWall, dir, { d = .2, paint = P.WALL } = {}) {
  const s = (x1-x0)/n, holes = []; for (let i = 0; i < n; i++) { const xc = x0+s*(i+.5), pth = trefoil(s-.16, y0, null, xc, 14); holes.push(pth); }
  // comb-shaped outline: open at the bottom of every arch
  const out = [[x0, y0-.02]]; for (const h of holes) { out.push([h[0][0], y0-.02]); out.push(...h); out.push([h[h.length-1][0], y0-.02]); } out.push([x1,y0-.02],[x1,yTop],[x0,yTop]);
  const z0 = Math.min(zWall, zWall+dir*d), z1 = Math.max(zWall, zWall+dir*d); panel(b, 'stone', out, [], z0, z1, nv => nv.z*dir > .5 ? paint : 2.95);
  for (const h of holes) sweep(b, 'stone', h, bar(.07,.07,zWall+dir*(d+.005)), { closedProf: true, paint: 2.05 });
  for (let i = 0; i <= n; i++) cluster(b, 'stone', x0+s*i, zWall+dir*d*.62, [[0,0,.062]], shaftLevels(yb, y0, { base:.035, cap:.06, capH:.2, leaf:6, paint:2.95 }), { seg: 12 });
}

/** The abbey's own wall arcade (RCHME 1975): each arch holds two smaller uncusped arches beneath a roundel. */
export function pairArcade(b, x0, x1, n, yb, y0, yTop, zWall, dir, { d = .2, paint = P.WALL } = {}) {
  const s = (x1-x0)/n, sw = s/2-.13, rise = sw*.8, r = s*.13, cy = y0+rise+r*.95, subs = [], rounds = [];
  for (let i = 0; i < n; i++) { const xc = x0+s*(i+.5); for (const q of [-1,1]) subs.push(arch(sw, y0, rise, null, xc+q*s*.25, 10)); rounds.push(circle(r, xc, cy, 18)); }
  const out = [[x0, y0-.02]]; for (const h of subs) out.push([h[0][0], y0-.02], ...h, [h[h.length-1][0], y0-.02]); out.push([x1,y0-.02],[x1,yTop],[x0,yTop]);
  panel(b, 'stone', out, rounds, Math.min(zWall, zWall+dir*d), Math.max(zWall, zWall+dir*d), nv => nv.z*dir > .5 ? paint : 2.95); const z = zWall+dir*(d+.005);
  for (const h of subs) sweep(b, 'stone', h, bar(.06,.06,z), { closedProf: true, paint: 2.05 }); for (const c of rounds) sweep(b, 'stone', c, bar(.07,.07,z), { closedPath: true, closedProf: true, paint: 2.35 });
  for (let i = 0; i < n; i++) sweep(b, 'stone', arch(s-.1, y0, Math.min(yTop-y0-.06, s*.80), null, x0+s*(i+.5), 14), bar(.10,.12,z+dir*.02), { closedProf: true, paint: 2.05 });
  for (let i = 0; i <= 2*n; i++) cluster(b, 'stone', x0+s*i/2, zWall+dir*d*.62, [[0,0,i%2 ? .05 : .062]], shaftLevels(yb, y0, { base:.035, cap:.06, capH:.2, leaf:6, paint:2.95 }), { seg: 12 });
}

// ---------- vaults ----------
/** Quadripartite rib vault with ridge ribs over a bay (width bx along x, span sz along z), springing at y0. */
export function vaultBay(b, bx, sz, y0, rise, { rw = .3, ridge = true, trans = true, wall = true } = {}) {
  const a = sz/2, c = bx/2, f = t => archY(t, a, rise), nU = N(9,5), nV = N(10,5);
  const pt = (tx, tz) => [tx*c, y0+rise*f(Math.min(Math.abs(tx),Math.abs(tz))), tz*a];
  // four sectors; in each, s runs from the ridge (0) to the groin (1) and r from the crown (0) to the wall (1)
  const par = i => Math.sin(i*Math.PI/2);
  for (const [ax, sg] of [[0,1],[0,-1],[1,1],[1,-1]]) for (const h of [-1,1]) for (let i = 0; i < nV; i++) for (let j = 0; j < nU; j++) {
    const g = (r, s) => { const m = r, q = h*s*r; return ax ? pt(sg*m, q) : pt(q, sg*m); };
    const nm = (r, s) => { const e = 1e-3, r0 = Math.max(.02,Math.min(.985,r)), s0 = Math.max(.01,Math.min(.99,s)), p = g(r0,s0), u = g(r0+e,s0), v = g(r0,s0+e); let A=[u[0]-p[0],u[1]-p[1],u[2]-p[2]], C=[v[0]-p[0],v[1]-p[1],v[2]-p[2]]; let n=[A[1]*C[2]-A[2]*C[1],A[2]*C[0]-A[0]*C[2],A[0]*C[1]-A[1]*C[0]]; const l=Math.hypot(...n)||1, k = n[1]>0?-1/l:1/l; return n.map(w=>w*k); };
    const r0 = par(i/nV), r1 = par((i+1)/nV), s0 = par(j/nU), s1 = par((j+1)/nU);
    b.quad('stone', g(r0,s0), g(r0,s1), g(r1,s1), g(r1,s0), nm(r0,s0), nm(r0,s1), nm(r1,s1), nm(r1,s0), P.WALL);
  }
  const rib = (L, ang, x, z, w, y = 0) => { const n = N(12,6), pth = []; for (let i = -n; i <= n; i++) { const q = Math.sign(i)*par(Math.abs(i)/n); pth.push([q*L, y0+rise*f(Math.abs(q))+y]); }
    const t = new Builder(), r = w/2, pr = [[.10,-r],[-.02,-r],[-.06,-r*.55],[-.17,-r*.42,2.05],[-.22,0,2.05],[-.17,r*.42,2.05],[-.06,r*.55],[-.02,r],[.10,r]]; sweep(t, 'stone', pth, pr, { paint: 2.65, smooth: .3 }); b.add(t, new THREE.Matrix4().makeRotationY(ang).setPosition(x,0,z)); };
  const D = Math.hypot(a,c); rib(D, Math.atan2(a,c), 0, 0, rw*.8); rib(D, -Math.atan2(a,c), 0, 0, rw*.8);
  if (trans) rib(a, Math.PI/2, -c, 0, rw*1.25);
  if (wall) { rib(c, 0, 0, a-.06, rw*.55); rib(c, 0, 0, -a+.06, rw*.55); }
  if (ridge) { const y = y0+rise; b.box('stone', -c, c, y-.17, y+.05, -rw*.22, rw*.22, 2.65); b.box('stone', -rw*.2, rw*.2, y-.15, y+.05, -a, a, 2.65); }
  const boss = [[0,0,rw*.85]]; const y = y0+rise; cluster(b,'stone',0,0,boss,[[y-.42,-rw*.55,P.GILT],[y-.38,-rw*.15,P.GILT],[y-.28,.02,P.GILT,.05,7],[y-.12,0,P.GILT,.05,7],[y,-.06,P.GILT]],{seg:20});
  const dn=[0,-1,0]; for (let i=0;i<8;i++){const t=i*Math.PI/4,u=t+Math.PI/4,r=rw*.31; b.tri('stone',[0,y-.44,0],[r*Math.cos(t),y-.42,r*Math.sin(t)],[r*Math.cos(u),y-.42,r*Math.sin(u)],dn,dn,dn,P.GILT);}
}

// ---------- exterior ----------
export function pinnacle(b, x, z, y, w, h) {
  const s = w/2; b.box('stone', x-s, x+s, y, y+h*.42, z-s, z+s); const e = s*1.25; b.box('stone', x-e, x+e, y+h*.40, y+h*.45, z-e, z+e);
  const c = [[-1,-1],[1,-1],[1,1],[-1,1]], y0 = y+h*.45, top = [x,y+h,z];
  for (let i = 0; i < 4; i++) { const a = c[i], d = c[(i+1)%4], n0 = [(a[0]+d[0])/2*.97,.22,(a[1]+d[1])/2*.97]; b.tri('stone',[x+a[0]*s,y0,z+a[1]*s],[x+d[0]*s,y0,z+d[1]*s],top,n0,n0,n0,P.EXT);
    // gablets, then crockets up the arrises
    const m = [(a[0]+d[0])/2,(a[1]+d[1])/2], g = [x+m[0]*e,y+h*.60,z+m[1]*e], q0=[x+(m[0]*e+(m[1]?-s:0)),y0,z+(m[1]*e+(m[0]?-s:0))], q1=[x+(m[0]*e+(m[1]?s:0)),y0,z+(m[1]*e+(m[0]?s:0))]; b.tri('stone',q0,q1,g,[m[0],0,m[1]],[m[0],0,m[1]],[m[0],0,m[1]],P.EXT);
    for (let k = 1; k < 5; k++) { const t = k/5, r = s*(1-t)*1.06, cy = y0+(h*.55)*t, px = x+a[0]*r, pz = z+a[1]*r, q = .055*w+.02; b.box('stone',px-q,px+q,cy-q,cy+q*1.3,pz-q,pz+q); } }
  b.box('stone', x-.07*w-.03, x+.07*w+.03, y+h-.12, y+h+.12, z-.07*w-.03, z+.07*w+.03);
}
/** Stepped buttress projecting in -z from z=0. */
export function buttress(b, w, steps) { // steps: [[yTop, projection]...] ascending
  let y = 0; for (let i = 0; i < steps.length; i++) { const [t, p] = steps[i], nx = steps[i+1] ? steps[i+1][1] : .05, h = w/2; b.box('stone', -h, h, y, t, -p, .2);
    const s = (p-nx)*1.5, n = [0,.55,-.83]; b.quad('stone',[-h,t,-p],[h,t,-p],[h,t+s,-nx],[-h,t+s,-nx],n,n,n,n,P.EXT); for (const q of [-1,1]) b.tri('stone',[q*h,t,-p],[q*h,t,-nx],[q*h,t+s,-nx],[q,0,0],[q,0,0],[q,0,0],P.EXT); y = t; }
}
export function gableRoof(b, mat, x0, x1, z0, z1, y, ridge, axis = 'x', over = .25) { // sloped slabs
  const put = (a,c,d,e,n) => b.quad(mat,a,c,d,e,n,n,n,n,P.EXT);
  if (axis === 'x') { const m = (z0+z1)/2, l = Math.hypot(ridge-y,(z1-z0)/2), ny = (z1-z0)/2/l, nz = (ridge-y)/l; put([x0,y,z0-over],[x1,y,z0-over],[x1,ridge,m],[x0,ridge,m],[0,ny,-nz]); put([x0,y,z1+over],[x1,y,z1+over],[x1,ridge,m],[x0,ridge,m],[0,ny,nz]); }
  else { const m = (x0+x1)/2, l = Math.hypot(ridge-y,(x1-x0)/2), ny = (x1-x0)/2/l, nx = (ridge-y)/l; put([x0-over,y,z0],[x0-over,y,z1],[m,ridge,z1],[m,ridge,z0],[-nx,ny,0]); put([x1+over,y,z0],[x1+over,y,z1],[m,ridge,z1],[m,ridge,z0],[nx,ny,0]); }
}
