// Renderer, lighting, geometry upload, light volumes and post-processing.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { H, NAVE, CHOIR, B, SUN, phase, Y } from './plan.js';
import { setQ } from './kit.js';
import { buildAbbey } from './abbey.js';
import { buildSite } from './site.js';
import { U, SUNDIR, loadTextures, makeMaterials, depthMaterial, makeSky } from './materials.js';

const tick = () => new Promise(r => setTimeout(r, 0));
async function loadVolume(meta, name) {
  const img = await new THREE.ImageLoader().loadAsync('assets/vol/' + name + '.png');
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
  const [nx, ny, nz] = meta.size, out = new Uint8Array(nx*ny*nz*4), per = meta.cols;                 // slices of constant y, tiled
  for (let y = 0; y < ny; y++) { const ox = (y%per)*nx, oy = Math.floor(y/per)*nz; for (let z = 0; z < nz; z++) { const s = ((oy+z)*c.width+ox)*4; out.set(d.subarray(s, s+nx*4), (z*ny*nx + y*nx)*4); } }
  const t = new THREE.Data3DTexture(out, nx, ny, nz); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export async function createScene(canvas, { quality = 'high', onProgress = () => {}, dpr = null, preserve = false } = {}) {
  const low = quality === 'low', mid = quality === 'mid';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: low || mid, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.setPixelRatio(dpr ?? Math.min(devicePixelRatio || 1, low ? 1.5 : mid ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .12, 1600);
  onProgress(.05, 'Loading stone, glass and lead');
  const T = loadTextures(Math.min(low ? 4 : 8, renderer.capabilities.getMaxAnisotropy())), mat = makeMaterials(T);
  await T.ready; onProgress(.30, 'Setting the light');
  try {
    const meta = await (await fetch('assets/vol/meta.json')).json(); const [a,b,c,d] = await Promise.all(['re_a','re_b','ru_a','ru_b'].map(n => loadVolume(meta, n)));
    U.uVolA.value = a; U.uVolB.value = b; U.uRuA.value = c; U.uRuB.value = d; U.uVMin.value.fromArray(meta.min); U.uVSize.value.fromArray(meta.extent); U.uHasVol.value = 1; scene.userData.vol = { meta, re: a.image.data, ru: c.image.data };
  } catch (e) { const z = () => { const t = new THREE.Data3DTexture(new Uint8Array([128,128,128,255]),1,1,1); t.needsUpdate = true; return t; }; U.uVolA.value = z(); U.uVolB.value = z(); U.uRuA.value = z(); U.uRuB.value = z(); console.warn('no light volume', e.message); }

  const sky = makeSky(); scene.add(sky);
  { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), s = makeSky(); s.material.uniforms.uEnv.value = 1; es.add(s); s.material.toneMapped = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = pm.fromScene(es, 0, .1, 10).texture; renderer.toneMapping = tm; }
  scene.fog = new THREE.FogExp2(0xb9cbdc, .00135);
  const sun = new THREE.DirectionalLight(0xffe9c8, 9.5); sun.position.copy(SUNDIR).multiplyScalar(160); sun.target.position.set(2,0,-4); sun.castShadow = true;
  const sm = low ? 2048 : 4096, sc = sun.shadow.camera; sun.shadow.mapSize.set(sm, sm); sun.shadow.normalBias = .05; sun.shadow.bias = -.0004; sun.shadow.radius = low ? 1.5 : 2;
  { const m = new THREE.Matrix4().lookAt(sun.position, sun.target.position, new THREE.Vector3(0,1,0)).setPosition(sun.position).invert(), bx = new THREE.Box3(), v = new THREE.Vector3(); for (const x of [-68,68]) for (const y of [0,34]) for (const z of [-36,32]) bx.expandByPoint(v.set(x,y,z).applyMatrix4(m)); bx.expandByPoint(v.set(0,82,0).applyMatrix4(m)); sc.left = bx.min.x; sc.right = bx.max.x; sc.bottom = bx.min.y; sc.top = bx.max.y; sc.near = 20; sc.far = 330; sc.updateProjectionMatrix(); }
  scene.add(sun, sun.target);

  // When each piece is standing: bounds of phase() over its box, so work not yet built (or already gone) is never drawn.
  const staged = [], bx = new THREE.Box3(), span = (g, m) => { if (!g.boundingBox) g.computeBoundingBox(); const { min: a, max: b } = bx.copy(g.boundingBox).applyMatrix4(m); let lo = phase(b.x,Math.min(a.y,21.8),40), hi = phase(a.x,b.y,40); if (b.y > 21.9 && a.x < 7.5 && b.x > -7.5 && a.z < 7.5 && b.z > -7.5) { lo = Math.min(lo, phase(0,Math.max(a.y,22),0)); hi = Math.max(hi, phase(0,b.y,0)); } return [lo-.014, hi+.014]; };
  const stage = t => { for (const s of staged) { let n = 0; if (s.kind === 'ruin') while (n < s.at.length && (t <= 0 || t < s.at[n][1])) n++; else if (s.kind === 'rebuilt') while (n < s.at.length && (t >= 1 || t > s.at[n][0])) n++; else n = s.at.some(a => t > a[0]-.055 && t < a[1]+.02) ? s.at.length : 0; s.o.visible = n > 0; if (s.o.isInstancedMesh) s.o.count = n; } };
  const groups = {}; for (const k of ['ruin','rebuilt','scaffold','static']) scene.add(groups[k] = new THREE.Group());
  const addPart = p => {
    const m = mat(p.mat, p.group), sector = x => x < -27 ? 0 : x < -6 ? 1 : x < 13 ? 2 : x < 33 ? 3 : 4, by = {};
    if (p.matrices.length > 3 && p.name !== 'blades') for (const q of p.matrices) (by[sector(q.elements[12])] ||= []).push(q); else if (p.name === 'blades') for (const q of p.matrices) (by[Math.floor(q.elements[12]/16)+':'+Math.floor(q.elements[14]/16)] ||= []).push(q); else by[0] = p.matrices;
    for (const k in by) { const neg = by[k].filter(q => q.determinant() < 0); if (neg.length && by[k].length > 1) { by[k] = by[k].filter(q => q.determinant() >= 0); neg.forEach((q, i) => by[k+'n'+i] = [q]); if (!by[k].length) delete by[k]; } }
    for (const k in by) { const l = by[k]; let o, at = null; if (p.group !== 'static') { at = l.map(q => [q, span(p.geometry, q)]).sort((a, b) => p.group === 'ruin' ? b[1][1]-a[1][1] : a[1][0]-b[1][0]); l.splice(0, l.length, ...at.map(a => a[0])); at = at.map(a => a[1]); }
      if (l.length === 1) { o = new THREE.Mesh(p.geometry, m); o.matrixAutoUpdate = false; o.matrix.copy(l[0]); } else { o = new THREE.InstancedMesh(p.geometry, m, l.length); l.forEach((q, i) => o.setMatrixAt(i, q)); o.computeBoundingSphere(); }
      o.name = p.name; o.castShadow = !p.noCast && !['glass','flame','grass','gravel'].includes(p.mat); o.receiveShadow = p.mat !== 'glass'; if (o.castShadow) o.customDepthMaterial = depthMaterial(p.group); if (p.name === 'blades') o.userData.blade = 1; groups[p.group].add(o); if (at) staged.push({ o, kind: p.group, at }); }
  };
  setQ(low ? .42 : mid ? .65 : 1); onProgress(.42, 'Cutting the stone'); await tick();
  for (const p of buildAbbey({ which: ['ruin','scaffold'] })) addPart(p); onProgress(.55, 'Raising piers and vaults'); await tick();
  for (const p of buildAbbey({ which: ['rebuilt'] })) addPart(p); onProgress(.78, 'Planting the gardens'); await tick();
  scene.add(buildSite(mat, addPart, T, { low: low || mid }));

  // sunbeams falling from the south clerestory
  const beams = (() => { const v = [], uv = [], wx = i => i < NAVE ? -H-B*(i+.5) : H+B*(i-NAVE+.5), L = SUNDIR; for (let i = 0; i < NAVE+CHOIR; i++) for (const o of [-.75,0,.75]) { const x = wx(i)+o, z = H-.1, y0 = 13.8, y1 = 17.6, len = 25, a=[x,y0,z], b=[x,y1,z], c=[x-L.x*len,y1-L.y*len,z-L.z*len], d=[x-L.x*len,y0-L.y*len,z-L.z*len]; v.push(...a,...b,...c,...a,...c,...d); uv.push(0,0,0,1,1,1,0,0,1,1,1,0); } const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ uA:{value:0}, uTime:U.uTime, uNoise:U.uNoise, uCut:U.uCut }, vertexShader:'varying vec2 vU; varying vec3 vW; void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader:'varying vec2 vU; varying vec3 vW; uniform float uA,uTime,uCut; uniform sampler2D uNoise; void main(){ if(vW.y<.05||vW.y>uCut) discard; float n=texture2D(uNoise,vW.xy*.05+vec2(uTime*.004,0.)).r; float e=smoothstep(0.,.35,vU.y)*smoothstep(1.,.65,vU.y)*smoothstep(0.,.04,vU.x)*(1.-vU.x*.75); gl_FragColor=vec4(vec3(1.,.86,.66)*uA*e*(.5+n),1.); }' })); m.frustumCulled = false; scene.add(m); return m; })();
  // dust and sparks riding the building front
  const dust = (() => { const n = low ? 700 : 2200, p = new Float32Array(n*3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const w = Math.random(); p[i*3] = -50+Math.random()*106; p[i*3+1] = Math.random()*(w<.15?80:32); p[i*3+2] = (w<.15?(Math.random()-.5)*12:(Math.random()<.5?-1:1)*(5+Math.random()*7)); if (w<.15) p[i*3] = (Math.random()-.5)*12; s[i] = phase(p[i*3],p[i*3+1],p[i*3+2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('s',new THREE.BufferAttribute(s,1)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ uT:U.uT, uTime:U.uTime, uS:{value:900} }, vertexShader:'attribute float s; uniform float uT,uTime,uS; varying float vA; void main(){ float a=uT-s; vA=smoothstep(-.03,.0,a)*smoothstep(.06,.0,a); vec3 p=position; p.y+=max(a,0.)*30.; p.x+=sin(uTime*.7+s*90.+p.z)*.5; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=vA*uS*.10/-mv.z; }', fragmentShader:'varying float vA; void main(){ float r=length(gl_PointCoord-.5); if(r>.5||vA<.01) discard; gl_FragColor=vec4(vec3(1.,.66,.28)*1.8*vA*smoothstep(.5,.0,r),1.); }' })); m.frustumCulled = false; scene.add(m); return m; })();

  // post
  let composer = null, gtao, bloom, rp; if (!low && !mid) { const rt = new THREE.WebGLRenderTarget(4,4,{ type:THREE.HalfFloatType, samples:4 }); composer = new EffectComposer(renderer, rt); rp = new RenderPass(scene, camera); composer.addPass(rp);
    gtao = new GTAOPass(scene, camera, 4, 4); gtao.updateGtaoMaterial({ radius:.9, distanceExponent:1.6, thickness:1.2, scale:1.25, samples:12 }); const ov = gtao.overrideVisibility; gtao.overrideVisibility = function () { ov.call(this); for (const o of [beams, sky, dust]) { this._visibilityCache.set(o, o.visible); o.visible = false; } scene.traverse(o => { if (o.name === 'leaves' || o.userData.blade) { this._visibilityCache.set(o, o.visible); o.visible = false; } }); }; composer.addPass(gtao); gtao.enabled = false; // turned on for still states only
    bloom = new UnrealBloomPass(new THREE.Vector2(4,4), .22, .7, 2.2); composer.addPass(bloom); composer.addPass(new OutputPass()); }
  const api = { THREE, renderer, scene, camera, U, groups, gtao, bloom, composer, low, mid, exposure: .5, exposureBias: 1, aoOn: true, dirtyShadow: 2, plan: 0 };
  api.resize = (w, h) => { renderer.setSize(w, h, false); camera.aspect = w/h; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } dust.material.uniforms.uS.value = h*renderer.getPixelRatio(); };
  api.setT = t => { t = Math.max(0, Math.min(1, t)); if (t === U.uT.value && api._init) return; api._init = 1; U.uT.value = t; groups.ruin.visible = t < 1; groups.rebuilt.visible = t > 0; groups.scaffold.visible = t > 0 && t < 1; dust.visible = t > 0 && t < 1; stage(t); api.dirtyShadow = 2; };
  api.setPlan = (k, cut) => { if (cut !== U.uCut.value && Math.min(cut, U.uCut.value) < 85) api.dirtyShadow = 1; api.plan = k; U.uPlan.value = k; U.uCut.value = cut; };
  api.lumAt = p => { const V = scene.userData.vol; if (!V) return null; const { meta } = V, [nx,ny,nz] = meta.size, q = [0,1,2].map(i => (p.getComponent(i)-meta.min[i])/meta.extent[i]); if (q.some(v => v < 0 || v > 1)) return null; const i = Math.min(nx-1,q[0]*nx|0), j = Math.min(ny-1,q[1]*ny|0), k = Math.min(nz-1,q[2]*nz|0), o = (k*ny*nx+j*nx+i)*4, l = a => { let s = 0; for (let c = 0; c < 3; c++) s += (a[o+c]/255)**2; return 8*s/3; }; const t = U.uT.value, w = t <= 0 ? 0 : t >= 1 ? 1 : Math.max(0, Math.min(1, (t-phase(p.x,p.y,p.z)-.1)/.25)); return l(V.ru)*(1-w)+l(V.re)*w; };
  const fwd = new THREE.Vector3(), pt = new THREE.Vector3();
  api.targetExposure = () => { if (api.plan > .5) return .52; camera.getWorldDirection(fwd); let s = 0, n = 0; for (const [d,w] of [[0,1],[5,1],[11,1]]) { const l = api.lumAt(pt.copy(camera.position).addScaledVector(fwd, d)); s += w*(l === null ? 3 : l); n += w; } const L = s/n; return Math.max(.40, Math.min(4.8, .74/Math.pow(Math.max(.05, L/2.2), .62))); };
  const nearBase = camera.near; api.render = dt => {
    { const near = camera.position.y > 25 ? 3 : nearBase; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } }   // from high up, a far near-plane keeps thin gaps (floor over grass) from flickering
    U.uTime.value += dt; const te = api.targetExposure(); api.exposure += (te-api.exposure)*Math.min(1, dt*2.2); renderer.toneMappingExposure = api.exposure*api.exposureBias;
    beams.material.uniforms.uA.value = .055*Math.max(0, Math.min(1, (U.uT.value-.8)*5))*(1-api.plan)/Math.max(.5,api.exposure); beams.visible = beams.material.uniforms.uA.value > .001;
    if (api.dirtyShadow > 0) { renderer.shadowMap.needsUpdate = true; api.dirtyShadow--; }
    if (composer) { gtao.enabled = api.aoOn && (U.uT.value === 0 || U.uT.value === 1) && api.plan < .01; composer.render(dt); } else renderer.render(scene, camera);
  };
  api.setT(0); onProgress(1, 'Ready'); return api;
}
