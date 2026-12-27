import { H, AW, XW, XE, ZT, B, NAVE, CHOIR, TRANS } from './plan.js';
const R = .34, rect = (x, z, a, b, c, d) => x > a-R && x < b+R && z > c-R && z < d+R, disc = (x, z, cx, cz, r) => (x-cx)**2+(z-cz)**2 < (r+R)**2;
export const floorY = (x, z, t) => { if (t < .5) return 0; if (Math.abs(z) < 4.5 && x > 16.4 && x < 33.2) return x > 26.2 ? .45 : x > 22.6 ? .3 : .15; return .03; };
export function blocked(x, z, t) {
  const az = Math.abs(z);
  if (x < -106 || x > 116 || z < -58 || z > 128) return true;
  if (t < .5) {
    if (rect(x,z,XW-1.9,-H-.5,-AW-.75,-AW+.75)) return true;                      // north aisle wall
    if (rect(x,z,XW-1.9,XW,-AW,-2.9)) return true;                                // west front fragment
    if (disc(x,z,-H,-H,1.65) || rect(x,z,-H-.6,-H+.6,-10.6,-9.4)) return true;     // crossing pier
    if (rect(x,z,-H-.65,-H+.65,-ZT-1.6,-AW) || rect(x,z,-H,12,-ZT-1.6,-ZT-.1)) return true;
    if (rect(x,z,7,41,36,58.5)) return true;                                     // museum
    for (const cx of [H,-H]) if (disc(x,z,cx,H,1.6)) return true; if (disc(x,z,H,-H,1.6)) return true;
    if (rect(x,z,XW-1.3,XW+1.5,H-.6,H+.6) || disc(x,z,-H-B*3,H,.7)) return true; for (let i = 1; i < 5; i++) if (disc(x,z,H+B*i,H,.7)) return true;   // south-west respond, pier bases
  } else {
    if (rect(x,z,XW-1.9,XW,-14,14) && !(az < 1.95 && az > .45)) return true;       // west front, two door leaves
    if (rect(x,z,XE,XE+1.9,-13,13)) return true;
    for (const s of [-1,1]) { const zz = z*s;
      if (rect(x,zz,XW-1,-H-.6,AW-.75,AW+.75) || rect(x,zz,AW-.7,XE+1,AW-.75,AW+.75)) return true;
      if (rect(x,zz,-H-.65,-H+.65,H+B,ZT+1.8) || rect(x,zz,AW-.75,AW+.75,AW,ZT+1.8) || rect(x,zz,-H,AW,ZT,ZT+1.8)) return true;
      for (let i = 1; i < NAVE; i++) if (disc(x,zz,-H-B*i,H,.85)) return true; for (let i = 1; i < CHOIR; i++) if (disc(x,zz,H+B*i,H,.85)) return true;
      for (let i = 1; i < TRANS; i++) if (disc(x,zz,H,H+B*i,.85)) return true; for (const c of [-H,H]) if (disc(x,zz,c,H,1.65)) return true;
      if (rect(x,zz,-H-.9,-H+.5,.95,H)) return true; if (rect(x,zz,-3.7,14.1,1.5,3.75)) return true;          // pulpitum, stalls
      if (rect(x,zz,-H-B-.4,-H-B+.4,3.5,H) || rect(x,zz,32.3,33,3.95,H) || rect(x,zz,14.1,32.3,4.7,5.2)) return true; }
    if (rect(x,z,-H-B-1.3,-H-B+.4,-2.05,2.05)) return true;                         // rood screen, nave altar
    if (rect(x,z,32.3,33,-2.75,2.75) || rect(x,z,30.3,31.6,-1.9,1.9) || rect(x,z,50.9,52.2,-1.9,1.9)) return true;    // high altar and screen, Lady altar
    if (rect(x,z,-50.5,-41.5,14,58.5) || rect(x,z,-41.5,-9.5,44.3,54.3) || rect(x,z,-9.5,0,ZT+1.2,58) || rect(x,z,0,17.5,30,42)) return true;
  }
  if (rect(x,z,-88,-55,-50.5,-37.5)) return true; return false;                   // St Olave's
}
/** Move with wall sliding. If already inside something (after a change of era), let the visitor walk out. */
export function step(p, dx, dz, t) {
  if (blocked(p.x, p.z, t)) { p.x += dx; p.z += dz; return true; }
  if (!blocked(p.x+dx, p.z+dz, t)) { p.x += dx; p.z += dz; return true; }
  if (!blocked(p.x+dx, p.z, t)) { p.x += dx; return true; } if (!blocked(p.x, p.z+dz, t)) { p.z += dz; return true; } return false;
}
export function clearLine(a, b, t) { const n = Math.ceil(Math.hypot(b.x-a.x, b.z-a.z)/.5); for (let i = 1; i <= n; i++) if (blocked(a.x+(b.x-a.x)*i/n, a.z+(b.z-a.z)*i/n, t)) return false; return true; }
