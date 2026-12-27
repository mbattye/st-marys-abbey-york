// The plan view slices the building at PLAN_CUT. A flat surface level with the slice is drawn or dropped at random, pixel by pixel, and flickers.
//   node tools/test-cut.mjs [height]
import * as THREE from 'three'; import { buildAbbey } from '../src/abbey.js'; import { PLAN_CUT } from '../src/plan.js';
const cut = +(process.argv[2] ?? PLAN_CUT), v = [0,1,2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3(), hit = {}; let area = 0;
for (const p of buildAbbey({ which: ['rebuilt'] })) { const a = p.geometry.attributes.position, ix = p.geometry.index, n = ix ? ix.count : a.count;
  for (const m of p.matrices) for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(a, ix ? ix.getX(i+k) : i+k).applyMatrix4(m); if (v.some(q => Math.abs(q.y-cut) > .03)) continue; const s = e.subVectors(v[1],v[0]).cross(f.subVectors(v[2],v[0])).length()/2; area += s; hit[p.name] = (hit[p.name] || 0)+s; } }
console.log(area < 3 ? 'ok  ' : 'FAIL', `flat surface within 3 cm of the ${cut} m slice: ${area.toFixed(1)} m²`, area < 3 ? '' : hit); process.exit(area < 3 ? 0 : 1);
