import * as THREE from 'three';
import { H, AW, XW, XE, ZT, SUN } from './plan.js';
const L = new THREE.Vector3(...SUN).normalize();
export const SUNDIR = L;
export const U = {                                   // shared uniforms
  uT: { value: 0 }, uPaint: { value: 1 }, uPlan: { value: 0 }, uCut: { value: 200 }, uHi: { value: -1 }, uTime: { value: 0 }, uIn: { value: 0 },
  uVolA: { value: null }, uVolB: { value: null }, uRuA: { value: null }, uRuB: { value: null }, uHasVol: { value: 0 }, uVMin: { value: new THREE.Vector3() }, uVSize: { value: new THREE.Vector3(1,1,1) },
  uNoise: { value: null }, uGlass: { value: null }, uL: { value: L }, uShaft: { value: 1 },
};
const f = n => Number(n).toFixed(4);
const COMMON = /* glsl */`
precision highp sampler3D;
uniform float uT, uPaint, uPlan, uCut, uHi, uTime, uHasVol; uniform sampler2D uNoise, uGlass; uniform vec3 uL, uVMin, uVSize; uniform sampler3D uVolA, uVolB, uRuA, uRuB;
float phaseAt(vec3 p){ float u=clamp((58.3-p.x)/111.3,0.,1.);
  if(p.y>21.9&&abs(p.x)<7.5&&abs(p.z)<7.5) return .66+.33*min(1.,(p.y-21.9)/56.);
  return .02+.56*u+.36*min(1.,max(0.,p.y)/29.4); }
int zoneOf(vec3 p){ if(p.x<${f(XW+.6)}) return 0; if(abs(p.x)<6.9&&abs(p.z)<6.9) return 2; if(abs(p.z)>12.15&&p.x>-7.5&&p.x<13.5) return 3; if(abs(p.x)<5.4) return 3; return p.x<0.?1:4; }
vec3 zoneCol(int z){ return z==0?vec3(.80,.33,.20):z==1?vec3(.90,.64,.16):z==2?vec3(.62,.10,.22):z==3?vec3(.16,.50,.46):vec3(.13,.29,.62); }
vec3 volIrr(vec3 p, vec3 n){ vec3 q=(p+n*.55-uVMin)/uVSize; vec3 qc=clamp(q,0.,1.); 
  vec4 a=texture(uVolA,qc), b=texture(uVolB,qc); vec4 c=texture(uRuA,qc), d=texture(uRuB,qc); float k=smoothstep(.0,.06,uT-phaseAt(p)+.02); if(uT<.001) k=0.; if(uT>.999) k=1.;
  vec3 e1=a.rgb*a.rgb, e0=c.rgb*c.rgb; vec3 d1=b.rgb*2.-1., d0=d.rgb*2.-1.;
  return 8.*mix(e0*max(.12,1.+1.6*dot(n,d0)), e1*max(.12,1.+1.6*dot(n,d1)), k); }
vec3 glassTex(vec2 g,float lod){ float c=mod(floor(g.x),4.); vec2 uv=vec2((c+clamp(fract(g.x),.03,.97))/4.,g.y); vec3 t=textureLod(uGlass,uv,lod).rgb; return t*t; }
vec3 sunTint(vec3 p){ if(uT<.05||uCut<60.) return vec3(1.); float az=abs(p.z); if(!((az<11.4&&p.x>${f(XW-.15)}&&p.x<${f(XE+.15)})||(p.x>-5.4&&p.x<11.4&&az<21.9))) return vec3(1.); vec3 r=vec3(1.); float t,y,x;
  t=(${f(AW+.1)}-p.z)/uL.z; if(t>0.8){ vec3 q=p+uL*t; if(q.y>3.9&&q.y<9.&&q.x>${f(XW+.25)}&&q.x<${f(XE-.75)}&&!(q.x>-5.&&q.x<10.9)&&phaseAt(q)<uT) r=glassTex(vec2(q.x/1.1+20.,q.y/4.4),3.); }
  t=(${f(H+.15)}-p.z)/uL.z; if(t>0.8){ vec3 q=p+uL*t; if(q.y>13.5&&q.y<18.7&&abs(q.x)>5.2&&q.x>${f(XW+.25)}&&q.x<${f(XE-.75)}&&phaseAt(q)<uT) r=glassTex(vec2(q.x/.95+20.,q.y/3.8),3.); }
  t=(${f(ZT+1.05)}-p.z)/uL.z; if(t>0.8){ vec3 q=p+uL*t; if(q.y>5.6&&q.y<17.4&&abs(q.x)<3.4&&phaseAt(q)<uT) r=glassTex(vec2(q.x/1.6+20.,q.y/6.4),3.5); }
  t=(${f(XW-1.05)}-p.x)/uL.x; if(t>0.8){ vec3 q=p+uL*t; if(q.y>9.&&q.y<18.4&&abs(q.z)<3.4&&phaseAt(q)<uT) r=glassTex(vec2(q.z/1.+20.,q.y/4.),3.5); }
  return r*1.15; }
`;
const VERT_DECL = 'attribute float aP; varying vec3 vWP; varying vec3 vWN; varying float vPz;\n';
const VERT_BODY = /* glsl */`
  vec4 wp_ = vec4(position,1.); vec3 wn_ = normal;
  #ifdef USE_INSTANCING
    wp_ = instanceMatrix*wp_; wn_ = mat3(instanceMatrix)*wn_;
  #endif
  vWP=(modelMatrix*wp_).xyz; vWN=mat3(modelMatrix)*wn_; vPz=aP;`;
// MODE 0 ruin, 1 rebuilt, 2 scaffold, 3 always there
const CLIP = /* glsl */`
  #if MODE < 3
  { float ph=phaseAt(vWP), n=(texture2D(uNoise,(vWP.xz+vWP.yy*vec2(.7,1.3))*.09).g-.5)*.022; 
  #if MODE==0
    if(uT>0.&&uT>=ph+n) discard;
  #elif MODE==1
    if(uT<1.&&uT<ph+n) discard; 
  #else
    float a=uT-(ph+n); if(a<-.055||a>.02||uT<=0.||uT>=1.) discard;
  #endif
  }
  #endif
  if(vWP.y>uCut) discard;`;

function patch(mat, { mode = 3, kind = 'stone', tex, scale = 4, depth = false }) {
  mat.defines = { ...(mat.defines||{}), MODE: mode, ['K_' + kind.toUpperCase()]: 1 };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); if (tex) { s.uniforms.tC = { value: tex.c }; s.uniforms.tN = { value: tex.n }; } s.uniforms.tR = { value: patch.rub?.c }; s.uniforms.tRN = { value: patch.rub?.n };
    s.vertexShader = VERT_DECL + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    s.fragmentShader = 'varying vec3 vWP; varying vec3 vWN; varying float vPz; uniform sampler2D tC,tN,tR,tRN;\n' + COMMON + s.fragmentShader;
    if (depth) { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {' + CLIP); return; }
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'float gRough=.9, gMetal=0., gAO=1.; vec3 gN; float gGlow=0.; vec3 gEmit=vec3(0.);\nvoid main() {' + CLIP)
    .replace('#include <map_fragment>', /* glsl */`
      vec3 N0=normalize(vWN); if(!gl_FrontFacing) N0=-N0; gN=N0; vec3 a3=abs(N0); vec3 T,Bt; vec2 uvw;
      if(a3.y>.72){uvw=vWP.xz*vec2(1.,-1.);T=vec3(1,0,0);Bt=vec3(0,0,-1);} else if(a3.x>a3.z){uvw=vWP.zy;T=vec3(0,0,1);Bt=vec3(0,1,0);} else {uvw=vWP.xy;T=vec3(1,0,0);Bt=vec3(0,1,0);}
      vec4 nz=texture2D(uNoise,uvw*.045), nz2=texture2D(uNoise,uvw*.21+.3);
      #if defined(K_STONE)
        vec2 uv=uvw/${f(scale)}; vec3 c=texture2D(tC,uv).rgb; vec3 nn=texture2D(tN,uv).rgb; c*=c; float joint=nn.b; vec2 nt=(nn.xy*2.-1.)*vec2(1.,-1.); float ns=1.;
        #if MODE==0
          // eight centuries of York weather: soot crust, rain streaks, lichen, exposed core
          float streak=texture2D(uNoise,vec2(uvw.x*.35,uvw.y*.028)).g; float soot=smoothstep(.50,.78,nz.r*.6+streak*.5); 
          c=mix(vec3(dot(c,vec3(.33))),c,.82)*.86; c*=mix(1.,.40,soot*.75); c=mix(c,vec3(.30,.31,.19)*(.6+.8*nz2.g),smoothstep(.60,.82,nz2.r)*.40); c=mix(c,vec3(.52,.47,.30),smoothstep(.70,.9,nz2.b*.5+nz.g*.5)*.35);
          float topm=smoothstep(.45,.75,N0.y)*step(.35,vWP.y); vec3 rc=texture2D(tR,uvw*.42).rgb; rc*=rc; vec3 rn=texture2D(tRN,uvw*.42).rgb; float turf=topm*smoothstep(.46,.60,nz2.g*.6+nz.g*.4);
          rc=mix(rc,vec3(.075,.115,.03)*(.7+.9*nz2.g),turf*.85); float core=max(topm, (a3.x>a3.z&&vPz>2.98&&abs(vWP.z)>9.&&vWP.y>3.5&&vWP.x<-7.)?smoothstep(.35,.55,nz.g):0.); c=mix(c,rc,core); nt=mix(nt*1.35,(rn.xy*2.-1.)*vec2(1.6,-1.6),core); 
          float damp=smoothstep(1.4,0.,vWP.y)*.45; c*=1.-damp*.55; c=mix(c,c*vec3(.75,.95,.55),damp); gRough=.95;
        #else
          c=mix(c,vec3(dot(c,vec3(.33))),.12)*1.08; float inside=vPz<2.99?1.:0.; gRough=.86; 
          if(vPz>2.99){ c*=mix(1.,.86,smoothstep(.5,.8,nz.r)); }
          float P=uPaint*inside;
          if(P>.001){ vec3 lime=vec3(.80,.755,.655)*(.93+.14*nz2.g)*(.97+.06*nz.r); vec3 pc=lime; float rgh=.88;
            if(vPz<.5){ float j2=smoothstep(.55,.95,joint); pc=mix(lime,vec3(.46,.115,.06),j2*.62); ns=mix(1.,.35,P); }
            else if(vPz<1.5){ float g=smoothstep(.36,.62,nz2.r*.5+nz2.g*.5); pc=mix(vec3(.80,.52,.16),vec3(.66,.36,.09),g); gMetal=.72*P; rgh=.42; ns=mix(1.,.3,P);} 
            else { float k=vPz-2.; ns=mix(1.,.3,P); pc=k<.2?vec3(.50,.085,.055):k<.5?vec3(.80,.56,.20):k<.8?vec3(.055,.15,.36):lime; if(k>=.2&&k<.5){gMetal=.6*P;rgh=.45;} pc*=.9+.2*nz2.g; }
            c=mix(c,pc,P*.93); gRough=mix(gRough,rgh,P); }
          if(gMetal<.1) c*=1.-joint*.10;
        #endif
        gN=normalize(N0+(T*nt.x+Bt*nt.y)*ns*.9);
      #elif defined(K_TEX)
        vec2 uv=uvw/${f(scale)}; vec3 c=texture2D(tC,uv).rgb; vec3 nn=texture2D(tN,uv).rgb; c*=c; vec2 nt=(nn.xy*2.-1.)*vec2(1.,-1.); gN=normalize(N0+(T*nt.x+Bt*nt.y)*.8); c*=diffuse; gRough=roughness*(.85+.3*nz2.g);
        #ifdef GRASSY
          { vec3 c2=texture2D(tC,uvw*mat2(.8,.6,-.6,.8)*.093).rgb; c=mix(c,c2*c2,.5); }
          c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.22)*vec3(1.12,.98,.92)*(.62+.75*texture2D(uNoise,uvw*.012).r)*(.8+.4*nz2.g); c=mix(c,c*vec3(1.5,1.25,.8),smoothstep(.5,.75,nz.b)*.5);
        #endif
        gMetal=metalness;
        #ifdef PAINTY
          if(vPz<2.99&&vPz>.5){ float k=vPz-2.; vec3 pc=vPz<1.5||(k>.2&&k<.5)?vec3(.78,.52,.17):k<.2?vec3(.42,.07,.05):vec3(.05,.13,.32); c=mix(c,pc,uPaint*.85); if(vPz<1.5||(k>.2&&k<.5)){gMetal=.7*uPaint;gRough=.4;} }
        #endif
      #else
        vec3 c=diffuse; gRough=roughness; gMetal=metalness; 
        #ifdef K_GLASS
          c=vec3(.03,.035,.04)+.05*glassTex(vMapUv_,0.); 
        #endif
      #endif
      #if MODE==1
        { float a=uT-phaseAt(vWP); if(uT<.9995){ gGlow=smoothstep(.022,0.,a)*(1.-uPlan*.4); } }
      #endif
      #if MODE<=1
        { int z=zoneOf(vWP); vec3 zc=zoneCol(z); float hi=(uHi<-.5)?1.:(abs(uHi-float(z))<.5?1.35:.28); float k=uPlan*(MODE==1?.62:.22); if(vWP.z<23.6&&(vWP.z<14.5||vWP.x>-8.5)) c=mix(c,zc*hi*(.45+.9*dot(c,vec3(.4))),k); }
      #endif
      #if MODE<=1 && !defined(K_GLASS)
        if(!gl_FrontFacing&&uCut<60.&&abs(vWN.y)<.5){ int z=zoneOf(vWP); float hi=(uHi<-.5||abs(uHi-float(z))<.5)?1.:.3; bool cl=vWP.z>23.6||(vWP.z>14.5&&vWP.x<-8.5); c=vec3(0.); gRough=1.; gMetal=0.; gEmit=(cl?vec3(.10,.09,.08):zoneCol(z)*vec3(.62)*hi)*uPlan*1.5; }
      #endif
      #if MODE<=1
        // near the slice, stone fades to the flat colour of the cut, so ledges inside the walls do not flash as it passes them
        if(uCut<60.&&vWP.y>1.5){ float w=.92*smoothstep(4.2,.5,uCut-vWP.y)*uPlan; int z=zoneOf(vWP); float hi=(uHi<-.5||abs(uHi-float(z))<.5)?1.:.3; bool cl=vWP.z>23.6||(vWP.z>14.5&&vWP.x<-8.5); c*=1.-w; gMetal*=1.-w; gRough=mix(gRough,1.,w); gEmit=mix(gEmit,(cl?vec3(.10,.09,.08):zoneCol(z)*vec3(.62)*hi)*uPlan*1.5,w); }
      #endif
      diffuseColor.rgb=c;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
    .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#if MODE<3\n directLight.color*=sunTint(vWP);\n#endif\n'))
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + /* glsl */`
      #if defined(USE_ENVMAP)
      if(uHasVol>.5){ vec3 q=(vWP-uVMin)/uVSize; float m=min(min(min(q.x,1.-q.x),min(q.z,1.-q.z))*12.,(1.-q.y)*8.); m=clamp(m,0.,1.); vec3 irr=volIrr(vWP,gN); vec3 open=iblIrradiance; irr=mix(irr,open*.8,uPlan); iblIrradiance=mix(open,irr,m); float occ=clamp(dot(irr,vec3(.33))/max(.001,dot(open,vec3(.33))),0.,1.); radiance*=mix(1.,occ,m); }
      #endif`)
    .replace('#include <emissivemap_fragment>', /* glsl */`
      totalEmissiveRadiance+=vec3(1.,.62,.22)*gGlow*1.6+gEmit;
      #ifdef K_GLASS
        { vec3 V=normalize(vWP-cameraPosition); vec2 g=vMapUv_; vec2 gx=dFdx(g),gy=dFdy(g); float cc=mod(floor(g.x),4.); vec3 t=textureGrad(uGlass,vec2((cc+fract(g.x))/4.,g.y),gx*vec2(.25,1.),gy*vec2(.25,1.)).rgb; t*=t;
          if(dot(V,vWN)<0.){ float up=clamp(V.y*.5+.5,0.,1.); vec3 sky=mix(vec3(1.05,1.05,.98),vec3(.75,.95,1.25),up); float s=max(0.,dot(V,uL)); totalEmissiveRadiance+=t*sky*(1.15+1.6*pow(s,3.))*(1.-uPlan); } }
      #endif`);
    if (kind === 'glass') { s.vertexShader = 'attribute vec2 uv_; varying vec2 vMapUv_;\n' .replace('attribute vec2 uv_; ', '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMapUv_=uv;'); s.fragmentShader = 'varying vec2 vMapUv_;\n' + s.fragmentShader; }
  };
  mat.customProgramCacheKey = () => [kind, mode, scale, depth, JSON.stringify(mat.defines)].join('|');
  return mat;
}

export function loadTextures(aniso, base = 'assets/tex/') {
  const ld = new THREE.TextureLoader(), all = [];
  const t = (n, wrap = true) => { let r; all.push(new Promise((ok, no) => { r = ld.load(base + n + '.webp', ok, undefined, no); })); if (wrap) r.wrapS = r.wrapT = THREE.RepeatWrapping; r.anisotropy = aniso; return r; };
  const T = {}; for (const n of ['ashlar','rubble','grass','lead','timber','tiles']) T[n] = { c: t(n+'_c'), n: t(n+'_n') };
  T.glass = t('glass'); T.noise = t('noise'); T.leaves = t('leaves', false); U.uNoise.value = T.noise; U.uGlass.value = T.glass; patch.rub = T.rubble; T.ready = Promise.all(all); return T;
}
const MODE = { ruin: 0, rebuilt: 1, scaffold: 2, static: 3 };
export function makeMaterials(T) {
  const cache = {}, S = o => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, envMapIntensity: 1, ...o });
  return (name, group) => cache[name + group] ||= (() => { const mode = MODE[group];
    switch (name) {
      case 'stone': return patch(S({ roughness: .9 }), { mode, kind: 'stone', tex: T.ashlar, scale: 4 });
      case 'lead': return patch(S({ roughness: .55, metalness: .35 }), { mode, kind: 'tex', tex: T.lead, scale: 3 });
      case 'timber': return patch(S({ color: new THREE.Color(3.1,3.0,2.8), roughness: .62, defines: { PAINTY: 1 } }), { mode, kind: 'tex', tex: T.timber, scale: 1.6 });
      case 'tiles': return patch(S({ roughness: .38 }), { mode, kind: 'tex', tex: T.tiles, scale: 1.9 });
      case 'grass': return patch(S({ roughness: .95, defines: { GRASSY: 1 } }), { mode, kind: 'tex', tex: T.grass, scale: 2.6 });
      case 'gravel': return patch(S({ roughness: .95, color: 0xd9c8a8 }), { mode, kind: 'tex', tex: T.rubble, scale: 1.1 });
      case 'gold': return patch(S({ color: 0xd9a441, roughness: .3, metalness: .95 }), { mode, kind: 'plain' });
      case 'iron': return patch(S({ color: 0x1c1b1a, roughness: .6, metalness: .6 }), { mode, kind: 'plain' });
      case 'dark': return patch(S({ color: 0x0c0a08, roughness: 1 }), { mode, kind: 'plain' });
      case 'linen': return patch(S({ color: 0xe9e2d0, roughness: .95 }), { mode, kind: 'plain' });
      case 'cloth': return patch(S({ color: 0x5c0f16, roughness: .9 }), { mode, kind: 'plain' });
      case 'flame': return patch(S({ color: 0, emissive: 0xffb45a, emissiveIntensity: 14 }), { mode, kind: 'plain' });
      case 'glass': return patch(S({ roughness: .22, metalness: .2 }), { mode, kind: 'glass' });
      default: return patch(S({ color: name, roughness: .8 }), { mode, kind: 'plain' });
    } })();
}
const dcache = {};
export const depthMaterial = group => dcache[group] ||= patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), { mode: MODE[group], depth: true });

export const SKY_GLSL = /* glsl */`
vec3 skyBase(vec3 d,vec3 L){ float h=max(d.y,0.); vec3 zen=vec3(.13,.30,.68), hor=vec3(.72,.86,1.02); vec3 c=mix(hor,zen,pow(h,.52)); float s=max(dot(d,L),0.); c+=vec3(1.,.78,.5)*(.28*pow(s,6.)+.5*pow(s,60.)); return c; }`;
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uNoise: U.uNoise, uL: U.uL, uTime: U.uTime, uEnv: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: SKY_GLSL + /* glsl */`varying vec3 vD; uniform sampler2D uNoise; uniform vec3 uL; uniform float uTime,uEnv;
      float cl(vec2 p){ float a=texture2D(uNoise,p*.028).b, b=texture2D(uNoise,p*.09+.3).r, c=texture2D(uNoise,p*.35+.1).r; return a*.62+b*.28+c*.10; }
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d,uL); if(d.y>.0){ vec2 p=d.xz/(d.y+.16)*1.5+uTime*.0035; float n=cl(p), k=smoothstep(.50,.66,n)*smoothstep(.0,.16,d.y); float lit=smoothstep(-.06,.10,n-cl(p+uL.xz*.22)); vec3 cc=mix(vec3(1.05,1.15,1.32),vec3(3.0,2.9,2.7),.25+.75*lit); c=mix(c,cc,k*.92); }
        else c=mix(vec3(.72,.86,1.02),vec3(.13,.16,.08),smoothstep(0.,-.06,d.y)); if(uEnv<.5) c+=vec3(1.,.9,.7)*smoothstep(.99985,.99995,dot(d,uL))*30.; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
