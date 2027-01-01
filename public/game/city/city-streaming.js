// PNVZ-gyvai, Panevėžys 1:1. © OpenStreetMap contributors (ODbL).
// Local metres east/south from 24.36 E, 55.73 N. Tile coordinates in centimetres.
let activePNVZ=null
function createPNVZ(scene){
const S = 192, G = 16, W = S / G, RG = 8, T3 = THREE, $ = i => document.getElementById(i);
let I, HG, kH = 1, regs = {}, asked = {}, glb = {}, tiles = new Map(), stand = new Map();
const HOME = { x: -1172, z: 207, h: 71, yaw: -.21, pitch: .84 };
/* ---------- reljefas: dalimis plokščias 16 m tinklelis, bendras VISIEMS paviršiams, todėl jie nesikerta ---------- */
function dem(x, z) { const u = Math.min(879.99, Math.max(0, (x + 8400) / 15)), v = Math.min(679.99, Math.max(0, (z + 5100) / 15)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (i, j) => HG[j * 881 + i] / 100 - 52;
  return ((1 - b) * ((1 - a) * q(i, j) + a * q(i + 1, j)) + b * ((1 - a) * q(i, j + 1) + a * q(i + 1, j + 1))) * kH }
const hc = new Map(); function hn(i, j) { const k = i * 4096 + j; let v = hc.get(k); if (v === undefined) hc.set(k, v = dem(i * G, j * G)); return v }
function H(x, z) { const i = Math.floor(x / G), j = Math.floor(z / G), u = x / G - i, v = z / G - j, a = hn(i + 1, j), b = hn(i, j + 1); if (u + v <= 1) { const o = hn(i, j); return o + u * (a - o) + v * (b - o) } const o = hn(i + 1, j + 1); return o + (1 - u) * (b - o) + (1 - v) * (a - o) }
function clip(P, ax, lim, sg) { const o = [], n = P.length; for (let k = 0; k < n; k += 2) { const m = (k + 2) % n, a = (ax < 2 ? P[k + ax] : P[k] + P[k + 1]) * sg - lim * sg, b = (ax < 2 ? P[m + ax] : P[m] + P[m + 1]) * sg - lim * sg; if (a >= 0) o.push(P[k], P[k + 1]); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push(P[k] + t * (P[m] - P[k]), P[k + 1] + t * (P[m + 1] - P[k + 1])) } } return o }
class Buf { constructor() { this.p = []; this.n = []; this.c = []; this.k = [] }
  v(x, y, z, nx, ny, nz, c, k) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.k.push(k) }
  fan(P, dy, c, k) { const m = P.length / 2; if (m < 3) return; const cx = (P[0] + P[2] + P[4]) / 3, cz = (P[1] + P[3] + P[5]) / 3, e = 1, nx = H(cx - e, cz) - H(cx + e, cz), nz = H(cx, cz - e) - H(cx, cz + e), l = Math.hypot(nx, 2, nz);
    for (let q = 1; q < m - 1; q++) { let a = 0, b = q * 2, d = b + 2; const ar = (P[b + 1] - P[1]) * (P[d] - P[0]) - (P[b] - P[0]) * (P[d + 1] - P[1]); if (Math.abs(ar) < 1e-7) continue; if (ar < 0) [b, d] = [d, b]; for (const i of [a, b, d]) this.v(P[i], H(P[i], P[i + 1]) + dy, P[i + 1], nx / l, 2 / l, nz / l, c, k) } }
  flat(P, dy, c, k) { /* karpoma pagal reljefo trikampius */
    let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < P.length; i += 2) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); d = Math.min(d, P[i + 1]); e = Math.max(e, P[i + 1]) }
    const i0 = Math.floor(a / G + 1e-7), i1 = Math.ceil(b / G - 1e-7), j0 = Math.floor(d / G + 1e-7), j1 = Math.ceil(e / G - 1e-7);
    for (let i = i0; i < Math.max(i1, i0 + 1); i++) { let Q = P; if (i1 - i0 > 1) { Q = clip(clip(P, 0, i * G, 1), 0, (i + 1) * G, -1); if (Q.length < 6) continue }
      for (let j = j0; j < Math.max(j1, j0 + 1); j++) { let R = Q; if (j1 - j0 > 1) { R = clip(clip(Q, 1, j * G, 1), 1, (j + 1) * G, -1); if (R.length < 6) continue }
        const s = (i + j + 1) * G; this.fan(clip(R, 2, s, -1), dy, c, k); this.fan(clip(R, 2, s, 1), dy, c, k) } } }
  poly(rings, ox, oz, dy, c, k) { const V = rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new T3.Vector2(r[i] / 100 + ox, r[i + 1] / 100 + oz)); return o }), all = V.flat(); for (const t of T3.ShapeUtils.triangulateShape(V[0], V.slice(1))) this.flat([all[t[0]].x, all[t[0]].y, all[t[1]].x, all[t[1]].y, all[t[2]].x, all[t[2]].y], dy, c, k) }
  quad(a, b, c, d, n, col, k) { for (const p of [a, b, c, a, c, d]) this.v(p[0], p[1], p[2], n[0], n[1], n[2], col, k) }
  box(x, y, z, sx, sy, sz, ry, c, k) { const co = Math.cos(ry), si = Math.sin(ry), q = (a, b, d) => [x + a * co - d * si, y + b, z + a * si + d * co], n = (a, b, d) => [a * co - d * si, b, a * si + d * co]; sx /= 2; sz /= 2;
    this.quad(q(-sx, sy, -sz), q(-sx, sy, sz), q(sx, sy, sz), q(sx, sy, -sz), [0, 1, 0], c, k); this.quad(q(-sx, 0, sz), q(sx, 0, sz), q(sx, sy, sz), q(-sx, sy, sz), n(0, 0, 1), c, k); this.quad(q(sx, 0, -sz), q(-sx, 0, -sz), q(-sx, sy, -sz), q(sx, sy, -sz), n(0, 0, -1), c, k); this.quad(q(sx, 0, sz), q(sx, 0, -sz), q(sx, sy, -sz), q(sx, sy, sz), n(1, 0, 0), c, k); this.quad(q(-sx, 0, -sz), q(-sx, 0, sz), q(-sx, sy, sz), q(-sx, sy, -sz), n(-1, 0, 0), c, k) }
  mesh(mat, extra) { if (!this.p.length) return null; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('k', new T3.Float32BufferAttribute(this.k, 1)); if (this.w) g.setAttribute('win', new T3.Float32BufferAttribute(this.w, 4)); return new T3.Mesh(g, mat) } }
const col = h => { const c = new T3.Color(h); return [c.r, c.g, c.b] };
const C = { soil: col('#715849'), base: col('#66853f'), lawn: col('#668b3e'), wood: col('#56763a'), farm: col('#b9b873'), dirt: col('#bba985'), yard: col('#8f8d86'), clay: col('#b98262'), turf: col('#5fa04c'), water: col('#5f7669'), bank: col('#7d8a55'), asph: col('#4b4e52'), walk: col('#a5a29a'), cyc: col('#9d614c'), cyca: col('#8f5f62'), walka: col('#8f8d87'), wood2: col('#9c7a55'), edge: col('#8d8b85'), yel: col('#b39a5e'), kerb: col('#aeaba2'), mark: [1.12, 1.12, 1.08], stall: col('#cfd3d3'), rail: col('#8b7f74'), steel: col('#59616a'), pole: col('#6d7779'), black: col('#22282b'), conc: col('#b9b7ae') };
/* ---------- medžiagos ---------- */
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const TX = {"asf":"data/pnvz/map/asf.webp","buk":"data/pnvz/map/buk.webp","gri":"data/pnvz/map/gri.png","itr":"data/pnvz/map/itr.webp","juo":"data/pnvz/map/juo.png","kra":"data/pnvz/map/kra.png","lap":"data/pnvz/map/lap.png","lip":"data/pnvz/map/lip.webp","zol":"data/pnvz/map/zol.webp"}, tex = (k, srgb, wrap = T3.RepeatWrapping) => { const t = TX[k] ? new T3.TextureLoader().load(TX[k]) : new T3.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); t.wrapS = t.wrapT = wrap; t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T3.SRGBColorSpace; if (!TX[k]) t.needsUpdate = true; return t };
const dMat = (map, k) => { const m = new T3.MeshLambertMaterial({ map, vertexColors: true, transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.z-=${k}*1.6e-6*gl_Position.w;`) }; m.customProgramCacheKey = () => 'd' + k; return m };
const juoMat = dMat(tex('juo', 1), 5.1), lipMat = dMat(tex('lip', 1, T3.ClampToEdgeWrapping), 5.3);   // vėžės; lopai, šulinėliai, įtrūkimai
const kraMat = dMat(tex('kra', 1), 8.6);
const gMat = new T3.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0});   // k: 1 žolė 2 veja 3 gruntas/kiemas 4 vanduo 5 asfaltas 6 ženklinimas 7 plytelės 8 bortelis
gMat.onBeforeCompile = s => { Object.assign(s.uniforms, { tm: U.tm, tA: U.tA, tK: U.tK, tC: U.tC, tZ: U.tZ, tG: U.tG }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float k;varying float vk;varying vec3 vw;').replace('#include <project_vertex>', '#include <project_vertex>\nvk=k;vw=(modelMatrix*vec4(transformed,1.)).xyz;gl_Position.z-=k*1.6e-6*gl_Position.w;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vk;varying vec3 vw;uniform float tm;uniform sampler2D tA,tK,tC,tZ,tG;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
  {vec2 p=vw.xz;float px=fwidth(p.x)+fwidth(p.y);float near=1.-smoothstep(.15,.7,px);float mid=1.-smoothstep(1.5,8.,px);
  if(vk<2.5){vec2 r=mat2(.8,.6,-.6,.8)*p;vec3 a=texture2D(tZ,p/8.).rgb*2.,b=texture2D(tZ,r/31.).rgb*2.;diffuseColor.rgb*=mix(vec3(1.),a,.92)*mix(vec3(1.),b,.40);
   float d=vn(p*.05)*.6+vn(p*.17+9.)*.4,s=vn(p*.11+40.)*.55+vn(p*.9)*.30+vn(p*4.)*.15;float dr=smoothstep(.58,.90,d)*.28;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,1.08,.95),dr);
   diffuseColor.rgb*=.86+.24*vn(p*.02+5.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.245,.145)*mix(1.,a.g,.6),smoothstep(.76,.83,s)*.6);}
  else if(vk<3.5){vec3 a=texture2D(tA,p/5.).rgb*2.,b=texture2D(tA,p.yx/19.).rgb*2.;diffuseColor.rgb*=mix(vec3(1.),a,.8)*mix(vec3(1.),b,1.)*(.9+.16*vn(p*.35));if(diffuseColor.r>diffuseColor.b*1.75){float g=vn(p*1.1)*.5+vn(p*3.7)*.34+vn(p*9.)*.16;diffuseColor.rgb*=.9+.2*vn(p*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.265,.085)*(.6+.8*vn(p*11.)),smoothstep(.57,.70,g)*.85);}}
  else if(vk<4.5){float w=vn(p*.22+tm*.12)*.6+vn(p*.6-tm*.17)*.4;diffuseColor.rgb*=.86+.3*w;diffuseColor.rgb+=mid*.035*smoothstep(.62,.86,w);}
  else if(vk<5.5){vec2 r=mat2(.8,.6,-.6,.8)*p;vec4 c=texture2D(tC,(p+vec2(8448.,5184.))/vec2(13248.,10368.));float wr=clamp(c.r+(vn(p*.031)-.5)*.75*smoothstep(.36,.58,c.r),0.,1.);if(diffuseColor.r<.1)diffuseColor.rgb*=1.+vec3(1.55,1.45,1.28)*smoothstep(.30,1.,wr);
   vec3 a=texture2D(tA,p/6.).rgb*2.,b=texture2D(tA,r/21.).rgb*2.,d=texture2D(tA,p.yx/67.).rgb*2.;diffuseColor.rgb*=mix(vec3(1.),a,.60)*mix(vec3(1.),b,.45)*mix(vec3(1.),d,.45)*(.90+.18*c.g);
   vec3 k=texture2D(tK,p/40.).rgb,k2=texture2D(tK,r/40.+.37).rgb;float e=max(k.r*smoothstep(.46,.64,wr),k2.r*smoothstep(.80,.95,wr))*.62;e=max(e,max(k.g*smoothstep(.64,.82,wr),k2.g*smoothstep(.88,1.,wr))*.60);e=max(e,k.b*smoothstep(.50,.62,wr)*(1.-smoothstep(.75,.9,wr))*.66);diffuseColor.rgb*=1.-e;}
  else if(vk>5.9&&vk<6.1){float w=vn(p*7.)*.55+vn(p*23.)*.45,z=vn(p*.09);diffuseColor.rgb*=.93+.09*vn(p*1.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.09,.095),smoothstep(.70,.90,w+z*.10)*.45*mid);}
  else if(vk>6.5&&vk<7.5){vec2 uv=(p+vec2(8448.,5184.))/vec2(13248.,10368.);vec4 G=texture2D(tG,uv);float an=G.b*1.5707963,co=cos(an),si=sin(an);vec2 q=vec2(p.x*co+p.y*si,p.y*co-p.x*si);bool red=diffuseColor.r>diffuseColor.g*1.8;
   float big=red?0.:step(.75,G.r),br=red?1.:step(.25,G.r)*(1.-big);vec2 sz=br>.5?vec2(.24,.12):big>.5?vec2(1.,.5):vec2(.5);vec2 c=q/sz;if(br+big>.5)c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),f=(fract(c)-.5)*sz;float old=(1.-br)*(1.-big)*smoothstep(.40,.75,G.g),r1=h2(id+3.),r2=h2(id+17.);f+=(vec2(r1,r2)-.5)*.075*old;float ed=min(sz.x*.5-abs(f.x),sz.y*.5-abs(f.y))-old*(.012+.035*r2*smoothstep(.45,.8,vn(p*9.)));
   float w=fwidth(q.x)+fwidth(q.y),v=1.-smoothstep(sz.y*.35,sz.y*1.1,w);float jw=br>.5?.009:.013;float jo=(1.-smoothstep(jw,jw+max(w*.6,.004),ed))*v;float rn=h2(id+7.),cf=red?.45:mix(.38,.9,smoothstep(.12,.6,G.g));
   diffuseColor.rgb*=1.+(rn-.5)*(big>.5?.10:br>.5?.20:.20)*v*cf;if(br+big<.5)diffuseColor.rgb*=vec3(.97,.965,.92)*(1.-.12*step(.93,rn)*v*cf);else if(br>.5&&!red)diffuseColor.rgb*=vec3(.90,.895,.90);
   vec3 a=texture2D(tA,p/6.).rgb*2.;diffuseColor.rgb*=mix(vec3(1.),a,.45)*(.88+.20*vn(p*.13))*(.95+.1*vn(p*.8));
   float o=red?G.g*.5:G.g;float ck=abs(f.x*(r1-.5)*2.+f.y*(r2-.3)*1.6+(vn(p*8.)-.5)*.07);diffuseColor.rgb*=1.-old*step(.80,h2(id+29.))*(1.-smoothstep(.004,.012+w*.5,ck))*.45*v;
   float mis=old*step(.988-.03*smoothstep(.6,.8,vn(q*.35)),h2(id+41.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.088,.062)*(.7+.6*vn(p*14.)),mis*smoothstep(-.01,.03,ed)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.085,.06),old*(1.-smoothstep(.0,.012,ed))*.55*v);float mw=smoothstep(1.12-o*.72,1.34-o*.62,vn(p*.33)*.62+vn(p*1.9)*.42+.12);diffuseColor.rgb*=1.-jo*(big>.5?.20:.34)*cf;float wj=(1.-smoothstep(.008,.034+w*.28,ed+.035*vn(p*13.)))*max(v,.35)*(.35+.65*smoothstep(.35,.65,vn(p*3.1)));
   vec3 gr=vec3(.17,.215,.065)*(.6+.8*vn(p*9.));diffuseColor.rgb=mix(diffuseColor.rgb,gr,clamp(mw*(wj*.95+.35*smoothstep(.62,.8,vn(p*5.))),0.,.92));}}`) };
const U = { tm: { value: 0 }, tA: { value: tex('asf') }, tK: { value: tex('itr') }, tC: { value: tex('buk', 0, T3.ClampToEdgeWrapping) }, tZ: { value: tex('zol') }, tG: { value: (() => { const t = tex('gri', 0, T3.ClampToEdgeWrapping); t.minFilter = t.magFilter = T3.NearestFilter; t.generateMipmaps = false; return t })() } };
const windowGlow={value:0}
const bMat = new T3.MeshLambertMaterial({ vertexColors: true });     // win: (u langų skaičius, v aukštai, langų rūšis + 10 × paviršius, sėkla). Paviršiai: 0 tinkas 1 plytos 2 plokštės 3 apšiltintas 4 skarda 5 medis 7 plokščias stogas 8 čerpės/skarda ant šlaito 9 sijos ant stogo
bMat.onBeforeCompile = s => { s.uniforms.windowGlow=windowGlow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 win;varying vec4 vq;varying vec3 vb,bn;').replace('#include <project_vertex>', '#include <project_vertex>\nvq=win;bn=normal;vb=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float windowGlow;varying vec4 vq;varying vec3 vb,bn;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
  {float ty=mod(vq.z+.01,10.),su=floor((vq.z+.01)/10.);vec2 q=vq.xy,f=fract(q),w=fwidth(q)*.7+1e-4;vec2 m2=vec2(vb.x*-bn.z+vb.z*bn.x,vb.y);float px=fwidth(m2.x)+fwidth(m2.y),nr=1.-smoothstep(.05,.22,px),md=1.-smoothstep(.25,1.4,px);
   if(su<6.5)diffuseColor.rgb*=(.95+.09*vn(m2*.35))*(1.-.16*smoothstep(.55,.0,vq.y+.25*vn(m2*.8))*step(.001,vq.y));
   if(su>.5&&su<1.5){vec2 c=vec2(m2.x/.26,m2.y/.085);c.x+=.5*mod(floor(c.y),2.);diffuseColor.rgb*=1.+(h2(floor(c))-.5)*.22*nr;c=fract(c);diffuseColor.rgb*=1.-.22*nr*max(step(.86,c.y),step(.95,c.x));diffuseColor.rgb*=.95+.1*vn(m2*vec2(1.2,3.));}
   else if(su<2.5&&su>1.5){diffuseColor.rgb*=1.+(h2(floor(q)+floor(vq.w+.5))-.5)*.10*md;vec2 e=min(f,1.-f)/max(w,vec2(.012));diffuseColor.rgb*=1.-.34*md*(1.-smoothstep(.6,1.6,min(e.x,e.y)));}
   else if(su<3.5&&su>2.5){diffuseColor.rgb*=.985+.03*vn(m2*2.);}
   else if(su<4.5&&su>3.5){float c=fract(m2.x/.32);diffuseColor.rgb*=1.-.16*nr*smoothstep(.72,.9,c);float g=fract(m2.x/6.);diffuseColor.rgb*=1.-.12*md*step(.985,g);}
   else if(su<5.5&&su>4.5){float c=fract(m2.y/.17);diffuseColor.rgb*=(1.-.25*nr*step(.86,c))*(.93+.14*h2(vec2(floor(m2.y/.17),vq.w)));}
   else if(su>6.5){vec2 r=vb.xz;if(su<7.5){float an=vq.w,c=fract((r.x*cos(an)+r.y*sin(an))/1.05);diffuseColor.rgb*=(.90+.20*vn(r*.22))*(.95+.1*vn(r*1.7))*(1.-.13*md*step(.94,c));}
    else if(su<8.5){float c=fract(vb.y/.30);diffuseColor.rgb*=(.93+.14*vn(r*.6))*(1.-.20*nr*smoothstep(.70,1.,c))*(1.+(h2(floor(vec2(r.x+r.y,vb.y)/.3))-.5)*.10*nr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.115,.05),smoothstep(.70,.86,vn(r*.45+vq.w))*.28);}
    else {float an=vq.w;vec2 t=vec2(r.x*cos(an)+r.y*sin(an),r.y*cos(an)-r.x*sin(an));diffuseColor.rgb*=.88+.2*vn(r*.2);float g=max(step(.965,fract(t.x/24.3+.12)),step(.975,fract(t.y/37.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),g*.8);}}
   if(ty>.5){float r=h2(floor(q)+floor(vq.w+.5));
    if(ty>3.5&&ty<4.5){vec2 a=smoothstep(vec2(.10,.0),vec2(.10,.0)+w,f)*(1.-smoothstep(vec2(.90,.80)-w,vec2(.90,.80),f));float m=a.x*a.y*step(q.y,1.);vec3 gc=mix(mix(vec3(.10,.15,.10),vec3(.16,.09,.05),step(.35,r)),vec3(.22),step(.72,r));gc*=1.-.3*nr*step(.9,fract(f.y*9.));diffuseColor.rgb=mix(diffuseColor.rgb,gc,m);}
    else{vec2 lo=ty>5.5?vec2(.0,.34):ty>4.5?vec2(.10,.28):ty>2.5?vec2(.05,.10):ty>1.5?vec2(.20,.30):vec2(.27,.32),hi=ty>5.5?vec2(1.,.74):ty>4.5?vec2(.90,.84):ty>2.5?vec2(.95,.82):ty>1.5?vec2(.80,.80):vec2(.73,.78);
    vec2 a=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f));float m=a.x*a.y;vec2 fr=vec2(.045,.05);vec2 b=smoothstep(lo-fr-w,lo-fr+w,f)*(1.-smoothstep(hi+fr-w,hi+fr+w,f));float o=b.x*b.y;
    float far=smoothstep(.35,.9,max(w.x,w.y)*1.4);float ar=(hi.x-lo.x)*(hi.y-lo.y);m=mix(m,ar,far);o=mix(o,ar*1.15,far);
    float mu=(ty>5.5?smoothstep(w.x*1.4,0.,min(f.x,1.-f.x)):smoothstep(w.x*1.2,0.,abs(f.x-(r>.5?.5:.42))))*(1.-far);vec3 gl=mix(vec3(.035,.055,.07),vec3(.13,.19,.23),.45*r+.45*(f.y-lo.y)/(hi.y-lo.y));if(ty<2.5&&r>.62)gl=mix(gl,vec3(.42,.38,.31),.55);
    gl=mix(gl,vec3(.55,.54,.50),mu*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.57,.53),clamp(o-m,0.,1.)*(ty<2.5?.75:.35));diffuseColor.rgb=mix(diffuseColor.rgb,gl,m);
    float occupied=step(.73,h2(floor(q)+vec2(vq.w,41.)));
    diffuseColor.rgb+=windowGlow*occupied*(1.-mu)*m*vec3(2.4,1.35,.59);
    float sh=smoothstep(hi.y-.10,hi.y,f.y)*m*(1.-far);diffuseColor.rgb*=1.-.35*sh;}}}`) };
const tMat = new T3.MeshLambertMaterial({ vertexColors: true }), lampMat = new T3.MeshBasicMaterial({ toneMapped: false }), confMat = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 });
/* ---------- blokas ---------- */
const rnd = s => { let t = s >>> 0; return () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296 } };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 };
const LAY = [['soil','soil',.11,3],['c', 'cyc', .034, 7], ['ca', 'cyca', .034, 5], ['wa', 'walka', .13, 5], ['cx', 'cyc', .043, 5], ['h', 'farm', .008, 1], ['y', 'yard', .012, 3], ['g', 'lawn', .016, 2], ['f', 'wood', .02, 2], ['p', 'clay', .026, 3], ['q', 'turf', .026, 2], ['d', 'dirt', .03, 3], ['a', 'asph', .035, 5], ['w', 'walk', .13, 7]];
const ZD = [['#b46a50', .15, 7.2], ['#cfcdc6', .15, 7.35], ['#8f9193', .145, 7.35], ['#54402d', .165, 8.65], ['#a98f72', .17, 9], ['#c9a277', .165, 8.2], ['#8d9399', .155, 8.2], ['#c3c0b8', .16, 8.2], ['#4c4f52', .155, 7.2], ['#8a5f58', .155, 9.3], ['#9d9a93', .152, 7.2], ['#668b3e', .16, 9.6]];   // centro dangos: [spalva, aukštis, piešinys] – žr. generatorius/centras.py
function ground(t, i, j) { const b = new Buf(), ox = i * S, oz = j * S; if (t.n) for (const p of t.n) b.poly(p, ox, oz, 0, C.base, 1); else if (!t.v) b.flat([ox, oz, ox, oz + S, ox + S, oz + S, ox + S, oz], 0, C.base, 1);
  if (t.v) for (const p of t.v) { b.poly(p, ox, oz, -1.5, C.water, 4); for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { const q = 1.6, n = [-(n1[0] + n2[0]) / 2 * .55, .83, -(n1[1] + n2[1]) / 2 * .55]; b.quad([x1, H(x1, z1), z1], [x2, H(x2, z2), z2], [x2 - n2[0] * q, H(x2, z2) - 1.55, z2 - n2[1] * q], [x1 - n1[0] * q, H(x1, z1) - 1.55, z1 - n1[1] * q], n, C.bank, 1); b.quad([x2, H(x2, z2), z2], [x1, H(x1, z1), z1], [x1 - n1[0] * q, H(x1, z1) - 1.55, z1 - n1[1] * q], [x2 - n2[0] * q, H(x2, z2) - 1.55, z2 - n2[1] * q], n, C.bank, 1) }) }
  if (t.z) for (const [k, ...p] of t.z) { const q = ZD[k]; b.poly(p, ox, oz, q[1], col(q[0]), q[2]) }
  for (const [k, c, y, id] of LAY) if (t[k]) for (const p of t[k]) b.poly(p, ox, oz, y, C[c], id); return b.mesh(gMat) }
/* kontūro kraštai: vidus kairėje, normalė rodo į išorę; bloko ribos praleidžiamos */
function ring(r, ox, oz, f) { const n = r.length / 2, P = [], N = [], sk = []; for (let i = 0; i < n; i++) P.push([r[2 * i], r[2 * i + 1]]);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); sk.push(a[0] === b[0] && (a[0] <= 0 || a[0] >= 19200) || a[1] === b[1] && (a[1] <= 0 || a[1] >= 19200)) }
  const vn = i => { const p = (i + n - 1) % n, a = N[p], b = N[i]; if (sk[p]) return b; if (sk[i]) return a; const x = a[0] + b[0], z = a[1] + b[1], d = Math.max(.35, (x * b[0] + z * b[1])); return [x / d, z / d] };
  for (let i = 0; i < n; i++) if (!sk[i]) { const a = P[i], b = P[(i + 1) % n], na = vn(i), nb = vn((i + 1) % n), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 100, m = Math.max(1, Math.ceil(l / 8)); for (let q = 0; q < m; q++) { const s = q / m, e = (q + 1) / m, L = (u, v, t) => u + (v - u) * t; f(L(a[0], b[0], s) / 100 + ox, L(a[1], b[1], s) / 100 + oz, L(a[0], b[0], e) / 100 + ox, L(a[1], b[1], e) / 100 + oz, [L(na[0], nb[0], s), L(na[1], nb[1], s)], [L(na[0], nb[0], e), L(na[1], nb[1], e)]) } } }
function strip(b, x1, z1, x2, z2, w, y, c, k) { const l = Math.hypot(x2 - x1, z2 - z1); if (l < .01) return; const nx = -(z2 - z1) / l * w / 2, nz = (x2 - x1) / l * w / 2; b.flat([x1 + nx, z1 + nz, x2 + nx, z2 + nz, x2 - nx, z2 - nz, x1 - nx, z1 - nz], y, c, k) }
const lw = w => w < .25 ? Math.max(.17, w * 1.45) : w; /* plonos linijos kiek platesnės, kad iš viršaus būtų ryškios */
function arrow(b, x, z, a, bits) { /* rodyklė iš iškilų dalių: kotas, lenktas posūkis, trikampė galvutė. +x pirmyn, +y dešinėn */
  const co = Math.cos(a), si = Math.sin(a), w = .13, q = (...P) => { const o = []; for (let i = 0; i < P.length; i += 2) o.push(x + P[i] * co - P[i + 1] * si, z + P[i] * si + P[i + 1] * co); b.flat(o, .046, C.mark, 6) };
  const st = bits & 2, uni = bits & 8 && !(bits & 7), end = st ? 1.25 : .35;
  q(-2.6, -w, end, -w, end, w, -2.6, w);
  if (st) q(1.15, -.46, 2.7, 0, 1.15, .46);
  for (const [bit, sd] of [[1, -1], [4, 1]]) if (bits & bit) { const x0 = st ? -1.35 : .3, r = .62, N = 6; let pi, po; /* lankas iš koto į šoną */
    for (let k = 0; k <= N; k++) { const t = k / N * Math.PI / 2, ci = r - w, ce = r + w, sn = Math.sin(t), cs = 1 - Math.cos(t), I = [x0 + sn * ci, sd * (w + cs * ci)], O = [x0 + sn * ce, sd * (cs * ce - w)]; if (k) q(pi[0], pi[1], I[0], I[1], O[0], O[1], po[0], po[1]); pi = I; po = O }
    const hx = x0 + r, hy = r - .04; q(hx - .44, sd * hy, hx, sd * (hy + 1.05), hx + .44, sd * hy) }
  if (uni) { const N = 8, r = .5; let p0; for (let k = 0; k <= N; k++) { const t = k / N * Math.PI, cs = Math.cos(t), sn = Math.sin(t), A = [.3 + sn * (r - w), -r + cs * (r - w), .3 + sn * (r + w), -r + cs * (r + w)]; if (p0) q(p0[0], p0[1], A[0], A[1], A[2], A[3], p0[2], p0[3]); p0 = A } q(.35, -2 * r - .42, -1, -2 * r, .35, -2 * r + .42) }
}
const W1 = [1, 1, 1], DIRT = [2.2, 1.75, 1.15];
class Dec extends Buf { constructor() { super(); this.u = []; this.f = null } v(x, y, z, nx, ny, nz) { const q = this.f(x, z); this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(q[0], q[1]); const c = q[3] || W1; this.c.push(c[0], c[1], c[2], q[2]) }
  mesh(mat, ro) { if (!this.p.length) return null; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 4)); const m = new T3.Mesh(g, mat); m.renderOrder = ro; m.receiveShadow = true; return m } }
function roadWear(t, ox, oz, g) { const A = new Dec(), B = new Dec(), L = t.lr || [], K = t.dk || [];
  for (let q = 0; q < L.length; q += 9) { const x1 = L[q] / 100 + ox, z1 = L[q + 1] / 100 + oz, x2 = L[q + 2] / 100 + ox, z2 = L[q + 3] / 100 + oz, w = L[q + 4] / 100, a1 = (L[q + 5] / 10 | 0) / 9, a2 = L[q + 5] % 10 / 9, n = L[q + 6], p1 = L[q + 7] / 100, p2 = L[q + 8] / 100, dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2), h = w / 2, s1 = -Math.sin(p1) * h, c1 = Math.cos(p1) * h, s2 = -Math.sin(p2) * h, c2 = Math.cos(p2) * h;
    A.f = (x, z) => { const u = ((x - x1) * dx + (z - z1) * dz) / l2; return [((z - z1) * dx - (x - x1) * dz) / l / w + .5, (n + u) * .375, Math.min(1, Math.max(0, a1 + (a2 - a1) * u))] }; A.flat([x1 + s1, z1 + c1, x2 + s2, z2 + c2, x2 - s2, z2 - c2, x1 - s1, z1 - c1], .037) }
  if (t.a) for (const p of t.a) for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { const w = .55, q = (x, z, a) => { B.f = () => [.125, .125, a]; B.v(x, H(x, z) + .038, z, 0, 1, 0) }, X1 = x1 - n1[0] * w, Z1 = z1 - n1[1] * w, X2 = x2 - n2[0] * w, Z2 = z2 - n2[1] * w, e = .3; q(x1, z1, e); q(X2, Z2, 0); q(x2, z2, e); q(x1, z1, e); q(X1, Z1, 0); q(X2, Z2, 0) });   // purvas prie bortelio
  if (t.d) for (const p of t.d) for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { const w = .35 + .55 * Math.abs(Math.sin(x1 * 1.7 + z1 * 2.3)), v = .35 + .55 * Math.abs(Math.sin(x2 * 1.7 + z2 * 2.3)), q = (x, z, a) => { B.f = () => [.875, .125, a, DIRT]; B.v(x, H(x, z) + .034, z, 0, 1, 0) }, X1 = x1 + n1[0] * w, Z1 = z1 + n1[1] * w, X2 = x2 + n2[0] * v, Z2 = z2 + n2[1] * v; q(x1, z1, .85); q(x2, z2, .85); q(X2, Z2, 0); q(x1, z1, .85); q(X2, Z2, 0); q(X1, Z1, 0) });   // išminto tako kraštas pereina į žolę
  for (let q = 0; q < K.length; q += 6) { const x = K[q] / 100 + ox, z = K[q + 1] / 100 + oz, a = K[q + 2] / 100, l = K[q + 3] / 100, w = K[q + 4] / 100, ty = K[q + 5], co = Math.cos(a), si = Math.sin(a), h = l / 2, v = w / 2, cu = ty % 4, cv = ty >> 2;
    B.f = (X, Z) => { const f = (X - x) * co + (Z - z) * si, r = (Z - z) * co - (X - x) * si; return [(cu + .5 + r / w * .985) / 4, (cv + .5 - f / l * .985) / 4, 1] };
    const P = []; for (const [f, r] of [[-h, -v], [h, -v], [h, v], [-h, v]]) P.push(x + f * co - r * si, z + f * si + r * co); B.flat(P, .04) }
  const HP = ['w', 'wa', 'c', 'ca', 'a'].flatMap(k => t[k] || []).map(p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const r = p[0]; for (let q = 0; q < r.length; q += 2) { a = Math.min(a, r[q]); b = Math.max(b, r[q]); c = Math.min(c, r[q + 1]); d = Math.max(d, r[q + 1]) } return [a, b, c, d, p] }), hard = (x, z) => { x = (x - ox) * 100; z = (z - oz) * 100; return HP.some(h => x > h[0] && x < h[1] && z > h[2] && z < h[3] && inside(h[4], x, z)) };
  const ZP = (x, z) => { x = (x - ox) * 100; z = (z - oz) * 100; return t.z.some(q => inside(q.slice(1), x, z)) };
  const E = new Dec(), GC = [.80, .92, .74]; if (t.g) for (const p of t.g) for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { const w = .30, q = .06, v = (x, z, u, V) => { E.f = () => [u, V, 1, GC]; E.v(x, H(x, z) + .165, z, 0, 1, 0) }, l = Math.hypot(x2 - x1, z2 - z1), dx = x2 - x1, dz = z2 - z1, u1 = ((x1 * dx + z1 * dz) / (l || 1)) / 2, u2 = u1 + l / 2, a = [x1 - n1[0] * q, z1 - n1[1] * q, u1, .98], b = [x2 - n2[0] * q, z2 - n2[1] * q, u2, .98], c = [x2 + n2[0] * w, z2 + n2[1] * w, u2, .02], d = [x1 + n1[0] * w, z1 + n1[1] * w, u1, .02]; if (!(t.z && ZP(x1 + dx / 2, z1 + dz / 2)) && hard(x1 + dx / 2 + (n1[0] + n2[0]) * .4, z1 + dz / 2 + (n1[1] + n2[1]) * .4)) for (const P of [a, b, c, a, c, d]) v(...P) });   // žolė užlinksta ant bortelio ir tako
  const e = E.mesh(kraMat, 3); if (e) { e.material.side = T3.DoubleSide; g.add(e) }
  const m = A.mesh(juoMat, 1), n = B.mesh(lipMat, 2); if (m) g.add(m); if (n) g.add(n) }
/* minkštas šešėlis prie pastatų pamatų */
const aoMat = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 });
function ao(t, ox, oz) { const p = [], c = []; for (const h of t.b || []) { if (h.yb || h.h < 2) continue; const D = dims(h, ox, oz), E = edges(D), n = E.length, w = Math.min(1.7, .5 + h.h * .12), O = E.map((e, i) => { const a = E[(i + n - 1) % n].n, b = e.n, x = a[0] + b[0], z = a[1] + b[1], d = Math.max(.5, x * b[0] + z * b[1]); return [e.p[0] + x / d * w, e.p[1] + z / d * w] }), V = (q, a) => { p.push(q[0], H(q[0], q[1]) + .185, q[1]); c.push(.05, .05, .04, a) }; for (let i = 0; i < n; i++) { const e = E[i], o1 = O[i], o2 = O[(i + 1) % n]; V(e.p, .42); V(e.q, .42); V(o2, 0); V(e.p, .42); V(o2, 0); V(o1, 0) } }
  if (!p.length) return null; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 4)); for (let i = 0; i < p.length; i += 9) { const ar = (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]); if (ar < 0) { const A = g.attributes.position.array, B = g.attributes.color.array, k = i / 9 * 12; for (let q = 0; q < 3; q++) [A[i + 3 + q], A[i + 6 + q]] = [A[i + 6 + q], A[i + 3 + q]]; for (let q = 0; q < 4; q++) [B[k + 4 + q], B[k + 8 + q]] = [B[k + 8 + q], B[k + 4 + q]] } } const m = new T3.Mesh(g, aoMat); m.renderOrder = 4; return m }
/* iškilūs langų rėmai, palangės, karnizai, latakai, lietvamzdžiai */
const RMC = ['#e9e6dd', '#e9e6dd', '#d8d2c4', '#6a4a36', '#e9e6dd', '#4b4f52', '#8a6a4a'].map(col), LAT = ['#8d9294', '#5a3f34', '#6f7578', '#4a4d50'].map(col);
class Fb extends Buf { v(...a) { if (this.on) super.v(...a) } }
function detales(b, ...a) { if (b instanceof Fb) { b.on = 1; detales0(b, ...a); b.on = 0 } }
function fine(t, i, j) { const b = new Fb(); for (const h of t.b || []) if (!glb[h.i]) facade(b, h, i * S, j * S); const m = b.mesh(gMat); if (m) { m.castShadow = m.receiveShadow = true } return m || new T3.Group() }
function detales0(b, D, h, E, bx, face, sk) { const { m, y0, fl, fh, ap, top, ax, cx, cz } = D, wt = WIN[m], h0 = hash(h.i); if (wt && wt !== 4 && wt !== 6 && h.h > 2.4) { const [lx, ly, ux, uy] = wt > 4.5 ? [.10, .28, .90, .84] : wt > 2.5 ? [.05, .10, .95, .82] : wt > 1.5 ? [.20, .30, .80, .80] : [.27, .32, .73, .78], rc = RMC[h0 % RMC.length], bw = BAY[m], vt = Math.min((h.h - .25) / fh, fl), px = Math.round(1 / Math.max(.34, .25));
    for (const e of E) { const n = Math.floor(e.l / bw + .35), end = ap && e.along < .5 && h.d[0] / h.d[1] > 1.6; if (e.l < 2 || !n || end && e.l > 6) continue; const cw = e.l / n, w = (ux - lx) * cw, hh = (uy - ly) * fh; for (let f = 0; f < fl; f++) { if (f + uy > vt) continue; const y = y0 + .25 + (f + ly) * fh; for (let k = 0; k < n; k++) { const s = (k + .5) * cw; if (f === 0 && sk.some(q => q[0] === e.p && Math.abs(q[1] - s) < (q[2] + w) / 2)) continue; bx(e, s, .07, y - .09, w + .26, .07, .22, wt > 1.5 ? LAT[0] : rc); if (m < 3 || m === F.sen) { bx(e, s, .03, y + hh, w + .2, .1, .1, rc); for (const q of [-1, 1]) bx(e, s + q * (w / 2 + .05), .03, y - .02, .1, hh + .04, .1, rc) } if (w > .8) face(e, s + (h0 >> 4 & 1 ? 0 : w * .14), .045, y, .055, hh, rc); if (m < 3 && (h0 >> 6) % 3 === 0) face(e, s, .045, y + hh * .68, w, .05, rc) } } } }
  if (h.r && m < 16 && h.d[2] > 30) { const lc = LAT[(h0 >>> 7) % 4], u = ax, w = [-u[1], u[0]], sof = wcS(h, m).map(v => v * .8); if (h.r === 1 && m !== F.bazn) { const [L, Dd] = h.d, o = .42, rh = h.rh || 2.6, e = top - o * rh / (Dd / 2), a = D.a; for (const s of [-1, 1]) { const X = cx + w[0] * s * (Dd / 2 + o), Z = cz + w[1] * s * (Dd / 2 + o); b.box(X + w[0] * s * .05, e - .1, Z + w[1] * s * .05, L + 2 * o, .11, .13, a, lc, 8); b.box(X - w[0] * s * .03, e - .2, Z - w[1] * s * .03, L + 2 * o, .2, .04, a, sof, 8); for (const t of [-1, 1]) { const x = cx + u[0] * t * (L / 2 - .15) + w[0] * s * (Dd / 2 + .08), z = cz + u[1] * t * (L / 2 - .15) + w[1] * s * (Dd / 2 + .08), yb = H(x, z); b.box(x, yb + .1, z, .09, e - yb - .1, .09, a, lc, 8) } } }
    else if (h.r === 2 && !h.rh) for (const e of E) { if (e.l < 1.5) continue; bx(e, e.l / 2, .28, top - .28, e.l + .5, .13, .14, lc); bx(e, e.l / 2, .14, top - .2, e.l + .3, .05, .28, sof); if (e.l > 4) { const x = e.p[0] + e.u[0] * .2 + e.n[0] * .07, z = e.p[1] + e.u[1] * .2 + e.n[1] * .07, yb = H(x, z); b.box(x, yb + .1, z, .09, top - .2 - yb, .09, Math.atan2(e.u[1], e.u[0]), lc, 8) } } } }
const wcS = (h, m) => h.co ? hx(h.co) : PC[m][hash(h.i) % PC[m].length];
/* balkonai, laiptinės, durys, stogeliai – tik arti kameros */
const GLS = [.09, .13, .16], CON = col('#8f8c84'), DOOR = ['#4a3a30', '#5a5f60', '#3f5245', '#6a4334'].map(col);
function puosmena(b, h, D, E, bx) { const { m, y0, fl, fh } = D, h0 = hash(h.i); if (h.h < 2.8 || h.d[2] < 45 || ![F.namas, F.plyt, F.medis, F.sen, F.mokykla, F.vies, F.silik].includes(m)) return; const W = m === F.medis ? [LAT[(h0 >>> 7) % 4], LAT[(h0 >>> 7) % 4]][0] : m === F.plyt ? col(['#e6dcc4', '#e9e4d8', '#8f4a36', '#d9c69a'][h0 % 4]) : col(['#f2eee2', '#efe9d8', '#e7e2d6'][h0 % 3]), old = m === F.sen || m === F.plyt && h0 % 3 > 0, lo = y0 + .38;
  for (const e of E) { if (e.l < 2.2) continue; bx(e, e.l / 2, .05, y0 - .3, e.l + .12, .7, .12, h0 % 4 ? CON : col('#7d6a5c')); if (m === F.medis) { for (const s of [.08, e.l - .08]) bx(e, s, .03, lo, .17, h.h - .45, .09, W); continue } if (m === F.namas && h0 % 3 === 0) { for (const s of [.16, e.l - .16]) bx(e, s, .03, lo, .34, h.h - .5, .08, W) }
    if (old) { for (const s of [.2, e.l - .2]) for (let y = lo, k = 0; y < y0 + h.h - .6; y += .46, k++) bx(e, s + (s < 1 ? 1 : -1) * (k % 2 ? .0 : .07), .035, y, k % 2 ? .4 : .55, .4, .09, W); for (let f = 1; f < fl; f++) bx(e, e.l / 2, .06, y0 + f * fh + .05, e.l + .1, .16, .14, W); bx(e, e.l / 2, .09, y0 + h.h - .34, e.l + .2, .16, .2, W); bx(e, e.l / 2, .14, y0 + h.h - .18, e.l + .3, .18, .32, W) } else if (m !== F.namas && fl > 1) bx(e, e.l / 2, .05, y0 + h.h - .3, e.l + .1, .28, .14, W) } }
function facade(b, h, ox, oz) { const D = dims(h, ox, oz), { m, y0, fl, fh, ap } = D; if (m === F.dalis || m === F.gar || m === F.nebaig || m === F.bazn || h.x) return; const E = edges(D), h0 = hash(h.i), R = rnd(h0 ^ 77), fa = (h.f || 0) * Math.PI / 180, fd = [Math.sin(fa), -Math.cos(fa)], pal = PC[m], wc = h.co ? hx(h.co) : pal[h0 % pal.length];
  const bx = (e, s, o, y, w, hh, d, c) => b.box(e.p[0] + e.u[0] * s + e.n[0] * o, y, e.p[1] + e.u[1] * s + e.n[1] * o, w, hh, d, Math.atan2(e.u[1], e.u[0]), c, 8), face = (e, s, o, y, w, hh, c) => { const x1 = e.p[0] + e.u[0] * (s - w / 2) + e.n[0] * o, z1 = e.p[1] + e.u[1] * (s - w / 2) + e.n[1] * o, x2 = x1 + e.u[0] * w, z2 = z1 + e.u[1] * w; b.quad([x2, y, z2], [x1, y, z1], [x1, y + hh, z1], [x2, y + hh, z2], [e.n[0], 0, e.n[1]], c, 8) };
  const door = (e, s, w = 1.5, c = DOOR[h0 % 4], big) => { face(e, s, .05, y0 + .15, w, 2.15, c); bx(e, s, .85, H(e.p[0] + e.u[0] * s + e.n[0], e.p[1] + e.u[1] * s + e.n[1]), w + .7, .16, 1.7, CON); bx(e, s, .8, y0 + 2.55, w + (big ? 1.6 : .9), .16, 1.7, big ? TIN : CON) };
  if (!h.yb) puosmena(b, h, D, E, bx);
  if (ap && h.h > 7) { const tw = fl > 7 && h.d[0] / h.d[1] < 1.6, L = E.filter(e => e.l > (tw ? 6 : 9) && (tw || e.along > .8)), acc = AKC[h0 % AKC.length], gz = m === F.renov ? 1 : m === F.naujas ? 0 : .42; let ent = false; const best = Math.max(...L.map(e => e.n[0] * fd[0] + e.n[1] * fd[1]));
    for (const e of L) { const fr = !tw ? e.n[0] * fd[0] + e.n[1] * fd[1] > .2 : e.n[0] * fd[0] + e.n[1] * fd[1] >= best - .01, n = Math.max(1, Math.round(e.l / (tw ? 13 : 15))), sl = e.l / n;
      for (let k = 0; k < n; k++) { const c0 = (k + .5) * sl, pc = m === F.renov ? (k + h0) % 3 ? wc.map(v => v * .8) : acc : PAR[(h0 + k) % PAR.length], pos = [];
        if (m === F.balt && !fr && k) bx(e, k * sl, .06, y0 + .6, .5, h.h - .8, .14, RED);
        if (m === F.renov && (k + h0) % 2 === 0) { for (const s of [-.17, .17]) face(e, c0 + s * sl, .02, y0 + .9, 1.1, h.h - 1.4, acc) }
        if (fr && (!tw || !ent)) { face(e, c0, .03, y0 + .4, 2.5, h.h - .9, m === F.balt ? RED : wc.map(v => v * .88)); for (let f = 1; f < fl; f++) face(e, c0, .06, y0 + f * fh - .35, 1.5, 1.15, GLS); door(e, c0); ent = true; pos.push(-.33, .33) } else pos.push(-.30, .30);
        for (const s of pos) { const c = c0 + s * sl; for (let f = 1; f < fl; f++) { const y = y0 + f * fh + .22, g = R() < gz, w = Math.min(3, sl * .24), dp = m === F.plokst ? .75 : 1.05; bx(e, c, dp / 2, y - .13, w, .15, dp, CON); const qf = (s, o, wd, hh, y2, cc) => { face(e, s, o, y2, wd, hh, cc) };
            qf(c, dp, w, 1, y, pc); for (const q of [-1, 1]) { const sx = e.p[0] + e.u[0] * (c + q * w / 2), sz = e.p[1] + e.u[1] * (c + q * w / 2), A = [sx, y, sz], Bq = [sx + e.n[0] * dp, y, sz + e.n[1] * dp], hh = g ? fh - .3 : 1, N = [e.u[0] * q, 0, e.u[1] * q], cc = g ? pc.map(v => v * .8) : pc, up = p => [p[0], y + hh, p[2]]; q > 0 ? b.quad(A, Bq, up(Bq), up(A), N, cc, 8) : b.quad(Bq, A, up(A), up(Bq), N, cc, 8) }
            if (g) { qf(c, dp, w, fh - 1.3, y + 1, GLS); for (const q of [-.5, 0, .5]) qf(c + q * (w - .1), dp + .02, .09, fh - 1.3, y + 1, m === F.renov ? CON : C.kerb) } else { face(e, c, .04, y, .95, 2.15, GLS); const x1 = e.p[0] + e.u[0] * (c - w / 2) + e.n[0] * (dp - .06), z1 = e.p[1] + e.u[1] * (c - w / 2) + e.n[1] * (dp - .06), x2 = x1 + e.u[0] * w, z2 = z1 + e.u[1] * w; b.quad([x1, y, z1], [x2, y, z2], [x2, y + 1, z2], [x1, y + 1, z1], [-e.n[0], 0, -e.n[1]], pc.map(v => v * .7), 8) }
            if (f === fl - 1) bx(e, c, dp / 2, y + fh - .28, w, .1, dp, CON) } } } } return }
  if (h.d[2] < 38 || h.h < 2.6) { if (h.h > 2.3) detales(b, D, h, E, bx, face, []); return } let F1 = null, bs = -9; for (const e of E) { if (e.l < 2.4) continue; const w = Math.min(e.l, 14) / 14 + 1.5 * (e.n[0] * fd[0] + e.n[1] * fd[1]); if (w > bs) { bs = w; F1 = e } } if (!F1) return; const SKP = [];
  if (m < 3 || m === F.sen) { const nb = Math.max(1, Math.floor(F1.l / BAY[m] + .35)), cw = F1.l / nb, ds = (Math.floor(nb * (.3 + .4 * R())) + .5) * cw, lc = LAT[(h0 >>> 7) % 4]; face(F1, ds, .03, y0 + .15, Math.min(cw * .5 + .2, 2), 2.55, wc); door(F1, ds, 1.05, DOOR[(h0 >> 3) % 4]); face(F1, ds, .07, y0 + 1.45, .5, .55, GLS); SKP.push([F1.p, ds, 1.1]); if ((h0 >>> 9) % 5 < 3) { for (const q of [-.95, .95]) bx(F1, ds + q, 1.55, y0 - .2, .12, 2.75, .12, lc); bx(F1, ds, .95, y0 + 2.5, 2.5, .1, 1.7, RF[(h0 >>> 5) % RF.length]); bx(F1, ds, 1.9, H(F1.p[0] + F1.u[0] * ds, F1.p[1] + F1.u[1] * ds), 1.9, .1, .5, CON) } if (m < 3 && h.d[2] > 90 && R() > .55 && F1.l > 9) { const s = R() > .5 ? 1.9 : F1.l - 1.9; face(F1, s, .05, y0 + .05, 2.6, 2.2, DOOR[1]) } if (m < 3 && h.d[2] > 80 && R() > .5) { const s = F1.l * .5; bx(F1, s, 1, y0 + fh + .1, 2.8, .14, 1.9, CON) } }
  else if (m === F.deze || m === F.vitr) { const w = Math.min(F1.l * .55, m === F.deze ? 9 : 5); face(F1, F1.l / 2, .06, y0 + .1, w, Math.min(3.2, h.h * .55), GLS); for (let q = -2; q <= 2; q++) face(F1, F1.l / 2 + q * w / 4.2, .08, y0 + .1, .1, Math.min(3.2, h.h * .55), CON); bx(F1, F1.l / 2, 1, y0 + Math.min(3.4, h.h * .58), w + 1.4, .25, 2.2, wc.map(v => v * .6)); if (m === F.deze) for (const e of E) if (e.l > 24 && e.n[0] * F1.n[0] + e.n[1] * F1.n[1] < -.7) for (let s = 8; s < e.l - 6; s += 14) face(e, s, .05, y0 + .1, 3.2, 3, CON) }
  else { door(F1, F1.l / 2, 2.2, GLS, 1); SKP.push([F1.p, F1.l / 2, 2.6]) } if (m !== F.deze && m !== F.vitr) detales(b, D, h, E, bx, face, SKP) }
/* iškabos: vienas bendras užrašų lapas */
let sMat = null; function signs(t, ox, oz) { if (!t.sg || !I.N) return null; const CW = 4, RH = 64, SW = 512, rows = Math.max(1, Math.ceil(I.N.length / CW)), HT = 2 ** Math.ceil(Math.log2(rows * RH)); if (!sMat) { const c = document.createElement('canvas'); c.width = CW * SW; c.height = HT; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; I.N.forEach(([s, k], i) => { const x = i % CW * SW, y = (i / CW | 0) * RH; if (k.length < 8) { g.fillStyle = k; g.fillRect(x, y, SW, RH) } let f = 50; do { g.font = `800 ${f}px "Trebuchet MS","Segoe UI",Arial,sans-serif`; f -= 2 } while (g.measureText(s).width > SW - 26 && f > 14); g.fillStyle = '#f4efe2'; g.fillText(s, x + SW / 2, y + RH / 2 + 2); I.N[i][2] = Math.min(SW, g.measureText(s).width + 34) }); const x = new T3.CanvasTexture(c); x.colorSpace = T3.SRGBColorSpace; x.anisotropy = 8; sMat = new T3.MeshLambertMaterial({ map: x, side: T3.DoubleSide, alphaTest: .35 }) }
  const p = [], n = [], u = []; for (let q = 0; q < t.sg.length; q += 7) { const x = t.sg[q] / 100 + ox, z = t.sg[q + 1] / 100 + oz, a = t.sg[q + 2] / 100, y0 = H(x, z) + t.sg[q + 3] / 100, w = t.sg[q + 4] / 100, h = t.sg[q + 5] / 100, i = t.sg[q + 6], N = [Math.cos(a), Math.sin(a)], T = [-N[1], N[0]], tw = I.N[i][2] / SW, u0 = (i % CW + .5 - tw / 2) / CW, u1 = u0 + tw / CW, v1 = 1 - (i / CW | 0) * RH / HT, v0 = v1 - RH / HT, W = Math.min(w, h * I.N[i][2] / RH), A = (s, y, U, V) => { p.push(x - T[0] * s * W / 2, y0 + y, z - T[1] * s * W / 2); n.push(N[0], 0, N[1]); u.push(U, V) }; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) A(s, y * h, s < 0 ? u0 : u1, y ? v1 : v0) }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); return new T3.Mesh(g, sMat) }
/* miesto daiktai: vienas GLB modelis, daug egzempliorių */
let propModels
function props(t,ox,oz,g){
  const D=t.pr
  if(!D?.length)return
  propModels??=assets.props().catch(error=>{
    propModels=null
    console.warn('PNVZ props',error)
  })
  propModels.then(DK=>{
    if(!DK||g.userData.off)return
    const B=new Map()

  for (let q = 0; q < D.length; q += 5) { const o = DK[D[q]]; if (!o || !o.m) continue; const X = D[q + 1] / 100 + ox, Z = D[q + 2] / 100 + oz, Y = H(X, Z) + .02, a = D[q + 3] / 100, s = D[q + 4] / 100, co = Math.cos(a), si = Math.sin(a);
    for (const x of o.m) { let b = B.get(x.material); if (!b) B.set(x.material, b = { p: [], n: [], u: [], c: [], i: [] }); const A = x.geometry.attributes, P = A.position, N = A.normal, U = A.uv, C = A.color, I0 = x.geometry.index, o0 = b.p.length / 3; for (let v = 0; v < P.count; v++) { const px = P.getX(v) * s, pz = P.getZ(v) * s, nx = N.getX(v), nz = N.getZ(v); b.p.push(X + px * co + pz * si, Y + P.getY(v) * s, Z - px * si + pz * co); b.n.push(nx * co + nz * si, N.getY(v), -nx * si + nz * co); if (U) b.u.push(U.getX(v), U.getY(v)); else b.u.push(0, 0); if (C) b.c.push(C.getX(v), C.getY(v), C.getZ(v)); else b.c.push(1, 1, 1) } for (let v = 0; v < I0.count; v++) b.i.push(I0.getX(v) + o0) } }
  for (const [mt, b] of B) { const G2 = new T3.BufferGeometry(); G2.setAttribute('position', new T3.Float32BufferAttribute(b.p, 3)); G2.setAttribute('normal', new T3.Float32BufferAttribute(b.n, 3)); G2.setAttribute('uv', new T3.Float32BufferAttribute(b.u, 2)); G2.setAttribute('color', new T3.Float32BufferAttribute(b.c, 3)); G2.setIndex(b.i); const m = new T3.Mesh(G2, mt); m.castShadow = m.receiveShadow = true; g.add(m) } }) }
/* privačių namų kiemai (kiemai.py): tvoros, įvažiavimai, lysvės, krūmai, šiltnamiai */
const TV = [['#7a5638', '#8a6f4a', '#5f7a58', '#9a8a70', '#6a4434', '#b0a68e'], ['#5f6f62', '#7f8584', '#4a5550', '#8a8f8c', '#6a7468', '#9a9c98'], ['#3f6b34', '#4d7a3c', '#35602f', '#567f3f', '#447036', '#3a6632'], ['#a8694e', '#b9a88c', '#8a8580', '#9a5a46', '#c4b8a2', '#77736c'], ['#4f6a55', '#6f7674', '#3f5a48', '#7f8785', '#56605c', '#8a918e'], ['#a9a69c', '#b5b0a4', '#9a978e', '#a39c90', '#b0aca2', '#8f8c84'], ['#d9a93a', '#4f8a5a', '#c9553f', '#4a78a8', '#e0e0da', '#c98a3a'], ['#8a5f3a', '#a5794a', '#7a4f32', '#b08a5c', '#6f5238', '#c8b89a'], ['#9a6a3e', '#7c5636', '#6b6f70', '#b58a58', '#5a4434', '#a67c4e'], ['#d6cdb8', '#c9bda2', '#b9b4a8', '#c2a98a', '#dcd6c8', '#a9a59a'], ['#4a4f50', '#6b4a32', '#3f4a42', '#8a5f3a', '#3a3c3e', '#7a5a3c'], ['#4a4f50', '#6b4a32', '#3f4a42', '#8a5f3a', '#3a3c3e', '#7a5a3c']].map(L => L.map(col)), DVC = ['#a59a86', '#8f8d88', '#55565a', '#b3aea2', '#9a7466'].map(col), SHC = ['#4a7a38', '#5a8a3f', '#3f6b3a', '#6f8f45', '#7a5a48', '#8aa050'].map(col), SOIL = col('#6a5038'), LYS = ['#5f8f3f', '#7aa04a', '#4f7f45', '#8a9a4a'].map(col);
const elMat = new T3.LineBasicMaterial({ color: 0x1d1f21 });
function laidai(t, ox, oz, g) { const E = t.el; if (!E) return; const P = []; for (let q = 0; q < E.length; q += 6) { const x1 = E[q] / 100 + ox, z1 = E[q + 1] / 100 + oz, x2 = E[q + 3] / 100 + ox, z2 = E[q + 4] / 100 + oz, y1 = H(x1, z1) + E[q + 2] / 100, y2 = H(x2, z2) + E[q + 5] / 100, L = Math.hypot(x2 - x1, z2 - z1), sg = L * L * .00042, K = 6; let o; for (let i = 0; i <= K; i++) { const f = i / K, c = [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f - 4 * sg * f * (1 - f), z1 + (z2 - z1) * f]; if (o) P.push(...o, ...c); o = c } } const G2 = new T3.BufferGeometry(); G2.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.add(new T3.LineSegments(G2, elMat)) }
function yards(t, b, ox, oz) { const k = 8, D = t.fe || [];
  for (let q = 0; q < D.length; q += 5) { const ty = D[q] / 10 | 0, c = TV[ty][D[q] % 10], x1 = D[q + 1] / 100 + ox, z1 = D[q + 2] / 100 + oz, x2 = D[q + 3] / 100 + ox, z2 = D[q + 4] / 100 + oz, L = Math.hypot(x2 - x1, z2 - z1); if (L < .2) continue; const n = Math.max(1, Math.round(L / 2.8)), dx = (x2 - x1) / L, dz = (z2 - z1) / L, N = [dz, 0, -dx], M = [-dz, 0, dx], a = Math.atan2(dz, dx);
    const pan = (p, r, lo, hi, cc) => { b.quad([r[0], r[1] + lo, r[2]], [p[0], p[1] + lo, p[2]], [p[0], p[1] + hi, p[2]], [r[0], r[1] + hi, r[2]], N, cc, k); b.quad([p[0], p[1] + lo, p[2]], [r[0], r[1] + lo, r[2]], [r[0], r[1] + hi, r[2]], [p[0], p[1] + hi, p[2]], M, cc, k) };
    for (let i = 0; i <= n; i++) { const X = x1 + (x2 - x1) * i / n, Z = z1 + (z2 - z1) * i / n, Y = H(X, Z); if (ty === 3) b.box(X, Y - .1, Z, .36, 1.75, .36, a, c, k); else if (ty === 9) b.box(X, Y - .1, Z, .3, 1.55, .3, a, c.map(v => v * .95), k); else if (ty === 7 || ty === 8) b.box(X, Y - .1, Z, .1, ty === 7 ? 1.3 : 1.65, .1, a, c.map(v => v * .7), k); else if (ty > 9) { if (!i || i === n) b.box(X, Y - .1, Z, .16, 1.6, .16, a, c.map(v => v * .8), k) } else if (ty > 3) b.box(X, Y - .1, Z, ty === 5 ? .2 : .07, ty === 4 ? 1.85 : ty === 5 ? 2.2 : 1.1, ty === 5 ? .2 : .07, a, c.map(v => v * .75), k); else if (ty < 2) b.box(X, Y - .1, Z, .09, ty ? 1.45 : 1.35, .09, a, c.map(v => v * .7), k); if (i === n) break; const U = x1 + (x2 - x1) * (i + 1) / n, V = z1 + (z2 - z1) * (i + 1) / n, p = [X, Y, Z], r = [U, H(U, V), V];
      const mm = f => [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, p[2] + (r[2] - p[2]) * f], sg = L / n;
      if (ty === 7) { for (const y of [.28, .95]) pan(p, r, y, y + .09, c.map(v => v * .72)); const q = Math.max(3, Math.round(sg / .15)); for (let f = 0; f < q; f++) { const g = (f + .5) / q, w = .052 / sg; const a0 = mm(g - w), a1 = mm(g + w), t = mm(g), cc = c.map(v => v * (.88 + .05 * ((f * 7 + i * 3) % 5))), up = 1.18, o = .02; for (const s of [1, -1]) { const e = [dz * o * s, -dx * o * s], A = [a0[0] + e[0], a0[1] + .08, a0[2] + e[1]], B1 = [a1[0] + e[0], a1[1] + .08, a1[2] + e[1]], C1 = [a1[0] + e[0], a1[1] + up, a1[2] + e[1]], D1 = [a0[0] + e[0], a0[1] + up, a0[2] + e[1]], T1 = [t[0] + e[0], t[1] + up + .08, t[2] + e[1]]; if (s > 0) { b.quad(B1, A, D1, C1, N, cc, k); b.quad(C1, D1, T1, T1, N, cc, k) } else { b.quad(A, B1, C1, D1, M, cc, k); b.quad(D1, C1, T1, T1, M, cc, k) } } } }
      else if (ty === 8) { for (let y = .1, j = 0; y < 1.5; y += .175, j++) pan(p, r, y, y + .15, c.map(v => v * (.9 + .05 * ((j * 3 + i) % 4)))) }
      else if (ty === 9) { b.box((X + U) / 2, Math.min(Y, r[1]) - .1, (Z + V) / 2, sg + .02, .55, .22, a, c, k); pan(p, r, .55, .6, TV[10][0]); pan(p, r, 1.2, 1.26, TV[10][0]); const q = Math.round(sg / .13); for (let f = 0; f < q; f++) { const g = (f + .5) / q; pan(mm(g - .011 / sg), mm(g + .011 / sg), .5, 1.34, TV[10][0]) } }
      else if (ty === 10 || ty === 11) { const q = Math.round(sg / .14); for (const y of [.14, 1.12]) pan(p, r, y, y + .06, c.map(v => v * .7)); for (let f = 0; f < q; f++) { const g = (f + .5) / q; pan(mm(g - .055 / sg), mm(g + .055 / sg), .1, 1.25 + .12 * Math.sin(Math.PI * (i + g) / n), c) } }
      else if (ty === 4) { for (const y of [.08, .45, .82, 1.19, 1.6]) pan(p, r, y, y + .04, c); const m = (f, y) => [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, p[2] + (r[2] - p[2]) * f]; for (let f = .1; f < .99; f += .1) pan(m(f - .008), m(f + .008), .08, 1.64, c) } else if (ty === 5) pan(p, r, -.05, 1.95, c); else if (ty === 6) { pan(p, r, .2, .26, c); pan(p, r, .88, .95, c); const m = f => [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, p[2] + (r[2] - p[2]) * f]; for (let f = .12; f < .95; f += .125) pan(m(f - .014), m(f + .014), .15, 1.0, c) } else if (ty === 0) for (const y of [.12, .48, .84]) pan(p, r, y, y + .29, c); else if (ty === 1) { pan(p, r, 0, .14, CON); for (const y of [.5, .85, 1.22]) pan(p, r, y, y + .035, c) } else if (ty === 3) { pan(p, r, 0, .42, c.map(v => v * .9)); pan(p, r, .55, 1.32, TV[1][2]) }
      else b.box((X + U) / 2, Math.min(Y, r[1]) - .05, (Z + V) / 2, L / n + .06, 1.15 + .12 * (i % 3), .78, a, i % 2 ? c : c.map(v => v * .9), k) } }
  for (const d of t.dv || []) { const P = d.slice(1).map((v, i) => v / 100 + (i % 2 ? oz : ox)); if (d[0] === 3) { const l = [0, 1, 2, 3].map(i => [P[2 * i], P[2 * i + 1]]), m = (a, q, f) => [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f]; for (const [f, g] of [[.08, .36], [.64, .92]]) b.flat([...m(l[0], l[1], f), ...m(l[3], l[2], f), ...m(l[3], l[2], g), ...m(l[0], l[1], g)], .06, DVC[3], k) } else b.flat(P, .055, DVC[d[0]], k) }
  const Q = t.bd || []; for (let q = 0; q < Q.length; q += 6) { const x = Q[q] / 100 + ox, z = Q[q + 1] / 100 + oz, a = Q[q + 2] / 100, w = Q[q + 3] / 10, d = Q[q + 4] / 10, co = Math.cos(a), si = Math.sin(a), rc = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => [x + u * co - v * si, z + u * si + v * co]); b.flat(rc(-w / 2, -d / 2, w / 2, d / 2), .05, SOIL, k); for (let v = -d / 2 + .45; v < d / 2 - .2; v += .8) { const X = x - v * si, Z = z + v * co; b.box(X, H(X, Z) + .02, Z, w - .5, .26 + .1 * (Q[q + 5] % 3), .34, a, LYS[(Q[q + 5] + (v * 3 | 0) + 8) % 4], k) } }
  const E = t.gh || []; for (let q = 0; q < E.length; q += 6) { const x = E[q] / 100 + ox, z = E[q + 1] / 100 + oz, a = E[q + 2] / 100, w = E[q + 3] / 10, d = E[q + 4] / 10, y = H(x, z); b.box(x, y, z, w, 1.45, d, a, [.62, .70, .68], k); b.box(x, y + 1.45, z, w, .4, d * .72, a, [.68, .76, .74], k); b.box(x, y + 1.85, z, w, .22, d * .36, a, [.72, .80, .78], k) }
  const K = t.sh || []; for (let q = 0; q < K.length; q += 4) { const x = K[q] / 100 + ox, z = K[q + 1] / 100 + oz, r = K[q + 2] / 20, y = H(x, z) - .05, c = SHC[K[q + 3]], h = r * 1.7; for (let i = 0; i < 6; i++) { const a0 = i * 1.0472, a1 = a0 + 1.0472, p = (A, R, Y) => [x + Math.cos(A) * R, y + Y, z + Math.sin(A) * R], n = [Math.cos(a0 + .52), .35, Math.sin(a0 + .52)], cc = c.map(v => v * (.86 + .07 * (i % 4))); b.quad(p(a1, r * .75, 0), p(a0, r * .75, 0), p(a0, r, h * .5), p(a1, r, h * .5), n, cc, k); b.quad(p(a1, r, h * .5), p(a0, r, h * .5), p(a0, r * .45, h), p(a1, r * .45, h), [n[0] * .6, .8, n[2] * .6], cc, k); b.quad(p(a1, r * .45, h), p(a0, r * .45, h), [x, y + h * 1.06, z], [x, y + h * 1.06, z], [0, 1, 0], c, k) } } }
function detail(t, i, j) { const b = new Buf(), ox = i * S, oz = j * S, g = new T3.Group();
  const ends = I.B.flatMap(w => [[w.l[0], w.r[0]], [w.l.at(-1), w.r.at(-1)]]).filter(e => Math.abs(e[0][0] - ox - 96) < 130 && Math.abs(e[0][1] - oz - 96) < 130), atEnd = (x, z) => ends.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); return q > -.12 && q < 1.12 && Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.hypot(dx, dz) < 1.3 });
  const decks = I.B.filter(w => !w.p && w.l.some(q => Math.abs(q[0] - ox - 96) < 120 && Math.abs(q[1] - oz - 96) < 120)), onDeck = (x, z) => decks.some(w => { for (let i = 0; i + 1 < w.l.length; i++) { const a = w.l[i], b = w.l[i + 1], c = w.r[i], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, u = ((x - mx) * dx + (z - mz) * dz) / l, v = Math.abs((x - mx) * dz - (z - mz) * dx) / l; if (u > -.6 && u < l + .6 && v < Math.hypot(a[0] - c[0], a[1] - c[1]) / 2 + (w.g ? 3 : .8)) return true } return false });
  if (t.a) for (const p of t.a) for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { if (t.z && t.z.some(q => q[0] !== 2 && inside(q.slice(1), ((x1 + x2) / 2 - ox) * 100, ((z1 + z2) / 2 - oz) * 100))) return; if (ends.length && atEnd((x1 + x2) / 2, (z1 + z2) / 2) || decks.length && onDeck((x1 + x2) / 2, (z1 + z2) / 2)) return; const y1 = H(x1, z1), y2 = H(x2, z2), w = .2, h = .15, X1 = x1 + n1[0] * w, Z1 = z1 + n1[1] * w, X2 = x2 + n2[0] * w, Z2 = z2 + n2[1] * w, m = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
    b.quad([x1, y1 + h, z1], [x2, y2 + h, z2], [X2, y2 + h, Z2], [X1, y1 + h, Z1], [0, 1, 0], C.kerb, 8); b.quad([x2, y2 + h, z2], [x1, y1 + h, z1], [X1, y1 + h, Z1], [X2, y2 + h, Z2], [0, 1, 0], C.kerb, 8);
    b.quad([x1, y1, z1], [x2, y2, z2], [x2, y2 + h, z2], [x1, y1 + h, z1], [-m[0], 0, -m[1]], C.kerb, 5.6); b.quad([x2, y2, z2], [x1, y1, z1], [x1, y1 + h, z1], [x2, y2 + h, z2], [-m[0], 0, -m[1]], C.kerb, 5.6);
    b.quad([X2, y2, Z2], [X1, y1, Z1], [X1, y1 + h, Z1], [X2, y2 + h, Z2], [m[0], 0, m[1]], C.kerb, 5.6); b.quad([X1, y1, Z1], [X2, y2, Z2], [X2, y2 + h, Z2], [X1, y1 + h, Z1], [m[0], 0, m[1]], C.kerb, 5.6) });
  for (const k of ['w', 'wa']) if (t[k]) for (const p of t[k]) for (const r of p) ring(r, ox, oz, (x1, z1, x2, z2, n1, n2) => { const y1 = H(x1, z1) + .15, y2 = H(x2, z2) + .15, w = .09; b.quad([x1, y1, z1], [x2, y2, z2], [x2 - n2[0] * w, y2, z2 - n2[1] * w], [x1 - n1[0] * w, y1, z1 - n1[1] * w], [0, 1, 0], C.edge, 8); b.quad([x2, y2, z2], [x1, y1, z1], [x1 - n1[0] * w, y1, z1 - n1[1] * w], [x2 - n2[0] * w, y2, z2 - n2[1] * w], [0, 1, 0], C.edge, 8) });   // vejos bortelis
  if (t.ye) for (let q = 0; q < t.ye.length; q += 4) strip(b, t.ye[q] / 100 + ox, t.ye[q + 1] / 100 + oz, t.ye[q + 2] / 100 + ox, t.ye[q + 3] / 100 + oz, .3, .139, C.yel, 8);
  // Turbožiedo skirtuvai ir duokite kelią trikampiai
  for (const q of t.tri || []) b.flat(q.map((v,i)=>v/100+(i%2?oz:ox)),.048,C.mark,6);
  for (const q of t.nos || []) b.flat(q.map((v,i)=>v/100+(i%2?oz:ox)),.102,C.conc,8);
  for (const q of t.sk || []) {
    const x=ox+q[0]/100,z=oz+q[1]/100,u=ox+q[2]/100,v=oz+q[3]/100;
    strip(b,x,z,u,v,.95,.046,C.mark,6);
    b.box((x+u)/2,(H(x,z)+H(u,v))/2+.034,(z+v)/2,Math.hypot(u-x,v-z)+.012,.09,.5,Math.atan2(v-z,u-x),C.conc,8);
  }
  if (t.m) for (let q = 0; q < t.m.length; q += 5) strip(b, t.m[q] / 100 + ox, t.m[q + 1] / 100 + oz, t.m[q + 2] / 100 + ox, t.m[q + 3] / 100 + oz, lw(t.m[q + 4] / 100), .046, C.mark, 6);
  if (t.st) for (const s of t.st) strip(b, s[0] / 100 + ox, s[1] / 100 + oz, s[2] / 100 + ox, s[3] / 100 + oz, .1, .044, C.stall, 6);
  if (t.r) for (const a of t.r) arrow(b, a[0] / 100 + ox, a[1] / 100 + oz, a[2] / 1000, a[3]);
  if (t.g2) for (const s of t.g2) { const x1 = s[0] / 100 + ox, z1 = s[1] / 100 + oz, x2 = s[2] / 100 + ox, z2 = s[3] / 100 + oz, l = Math.hypot(x2 - x1, z2 - z1), nx = -(z2 - z1) / l * .76, nz = (x2 - x1) / l * .76; strip(b, x1, z1, x2, z2, 3.2, .06, C.rail, 5.7); for (let q = .4; q < l; q += .8) { const x = x1 + (x2 - x1) * q / l, z = z1 + (z2 - z1) * q / l; strip(b, x - nx * 1.6, z - nz * 1.6, x + nx * 1.6, z + nz * 1.6, .22, .09, C.kerb, 6) } for (const s of [1, -1]) strip(b, x1 + nx * s, z1 + nz * s, x2 + nx * s, z2 + nz * s, .09, .16, C.steel, 7.6) }
  if (t.gr) for (const s of t.gr) { const x1 = s[0] / 100 + ox, z1 = s[1] / 100 + oz, x2 = s[2] / 100 + ox, z2 = s[3] / 100 + oz, y1 = H(x1, z1), y2 = H(x2, z2), l = Math.hypot(x2 - x1, z2 - z1) || 1, wall = (lo, hi, c) => { b.quad([x1, y1 + lo, z1], [x2, y2 + lo, z2], [x2, y2 + hi, z2], [x1, y1 + hi, z1], [(z2 - z1) / l, 0, -(x2 - x1) / l], c, 8); b.quad([x2, y2 + lo, z2], [x1, y1 + lo, z1], [x1, y1 + hi, z1], [x2, y2 + hi, z2], [-(z2 - z1) / l, 0, (x2 - x1) / l], c, 8) };
    if (s[4]) { wall(1, 1.07, C.pole); wall(.2, .25, C.pole); for (let q = 0; q < l; q += .5) { const x = x1 + (x2 - x1) * q / l, z = z1 + (z2 - z1) * q / l, y = H(x, z), d = q % 2 < .1 ? .05 : .018, dx = (x2 - x1) / l * d, dz = (z2 - z1) / l * d; b.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + 1.05, z + dz], [x - dx, y + 1.05, z - dz], [dz / d, 0, -dx / d], C.pole, 8); b.quad([x + dx, y, z + dz], [x - dx, y, z - dz], [x - dx, y + 1.05, z - dz], [x + dx, y + 1.05, z + dz], [-dz / d, 0, dx / d], C.pole, 8) } }
    else { wall(.45, .78, C.conc); for (let q = 0; q < 2; q++) { const x = x1 + (x2 - x1) * q / 2, z = z1 + (z2 - z1) * q / 2; b.quad([x, H(x, z), z], [x + (x2 - x1) / l * .12, H(x, z), z + (z2 - z1) / l * .12], [x + (x2 - x1) / l * .12, H(x, z) + .6, z + (z2 - z1) / l * .12], [x, H(x, z) + .6, z], [(z2 - z1) / l, 0, -(x2 - x1) / l], C.steel, 8) } } }
  yards(t, b, ox, oz); laidai(t, ox, oz, g); { const q = ao(t, ox, oz); if (q) g.add(q) } props(t, ox, oz, g); roadWear(t, ox, oz, g); for (const h of t.b || []) if (!glb[h.i]) facade(b, h, ox, oz); const sg = signs(t, ox, oz); if (sg) g.add(sg); if (t.s) lights(b, t.s, ox, oz, g); const m = b.mesh(gMat); if (m) { m.receiveShadow = m.castShadow = true; g.add(m) } if (t.md || t.f) g.userData.tr = () => trees(t, i, j, g); if (true && g.userData.tr) { g.userData.tr(); g.userData.tr = null } return g }
/* ---------- šviesoforai (fazės – simuliacija) ---------- */
const lampG = new T3.CircleGeometry(.124, 18), LC = [col('#ff3b2e'), col('#ffc22e'), col('#3be07a')].map(c => new T3.Color(...c)), OFF = [new T3.Color('#4a1512'), new T3.Color('#4a3a10'), new T3.Color('#123d22')], lampSet = new Set();
function lights(b, L, ox, oz, g) { const im = new T3.InstancedMesh(lampG, lampMat, L.length * 3), M = new T3.Matrix4(), Q = new T3.Quaternion(), Y = new T3.Vector3(0, 1, 0), one = new T3.Vector3(1, 1, 1); im.userData.s = [];
  L.forEach((s, n) => { const x = s[0] / 100 + ox, z = s[1] / 100 + oz, a = s[2] / 1000, arm = s[3] / 10, y = H(x, z) + .1, co = Math.cos(a), si = Math.sin(a), hx = x + si * arm, hz = z - co * arm, hy = arm ? 5.25 : 2.42;
    // Atskiras šoninis ir virš juostų kabantis signalas.
    if (!arm || arm<0) {
      b.box(x,y,z,.22,.33,.22,a,C.steel,8);
      b.box(x,y+.3,z,.125,arm?5.6:3.26,.125,a,C.pole,8);
    }
    if (arm) {
      if(arm>0)b.box(x,y+3.46,z,.125,2.38,.125,a,C.pole,8);
      b.box((x+hx)/2,y+5.73,(z+hz)/2,.115,.115,Math.abs(arm)+.25,a,C.pole,8);
    }
    b.box(hx,y+hy-.075,hz,.18,1.15,.49,a,C.mark,8);
    b.box(hx-co*.032,y+hy-.045,hz-si*.032,.21,1.09,.425,a,C.black,8);
    for(let i=0;i<3;i++){
      const by=y+hy+.82-i*.31;
      b.box(hx-co*.216,by+.132,hz-si*.216,.18,.022,.298,a,C.black,8);
      for(const side of [-.14,.14]) b.box(hx-co*.18-si*side,by-.008,hz-si*.18+co*side,.10,.15,.018,a,C.black,8);
    }
    Q.setFromAxisAngle(Y, -a - Math.PI / 2); for (let q = 0; q < 3; q++) { M.compose(new T3.Vector3(hx - co * .147, y + hy + .82 - q * .31, hz - si * .147), Q, one); im.setMatrixAt(n * 3 + q, M); im.setColorAt(n * 3 + q, OFF[q]) } im.userData.s.push([s[4], s[5], x,z,co,si]) });
  im.computeBoundingSphere(); lampSet.add(im); g.add(im) }
function phase(j, gr, t) { const c = 56, u = (t + j * 13 + gr * c / 2) % c; return u < 19 ? 4 : u < 22 ? (u % 1 < .5 ? 4 : 0) : u < 25 ? 2 : u < 54 ? 1 : 3 }
function lamps(t) { for (const m of lampSet) { m.userData.s.forEach(([j, g,x,z,dx,dz], n) => {
    const linked=typeof controller56!=='undefined'&&controller56.at(x,z)
    const p=linked?[1,2,4,3,0][controller56.aspect(env.elapsed,x,z,dx,dz,false)]:phase(j,g,t); for (let q = 0; q < 3; q++) m.setColorAt(n * 3 + q, p >> q & 1 ? LC[q] : OFF[q]) }); m.instanceColor.needsUpdate = true } }
/* ---------- medžiai ---------- */
/* laja iš lapų kuokštų plokštelių; rūšys: 0 lapuotis, 1 beržas, 2 pušis, 3 eglė, 4 miško (lengvesnis) */
const lMat = (() => { const m = new T3.MeshLambertMaterial({ map: tex('lap', 1, T3.ClampToEdgeWrapping), vertexColors: true, alphaTest: .42, side: T3.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')) }; return m })();
const TREE = (() => { const mk = (sp, seed) => { const R = rnd(seed), p = [], n = [], u = [], c = [], V = (P, N, U, C) => { p.push(...P); n.push(...N); u.push(...U); c.push(...C) }, BR = sp === 1 ? col('#d9d6cb') : sp === 2 ? col('#8a5f41') : col('#5b4a3a');
  const limb = (a, b, r0, r1) => { const d = new T3.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new T3.Vector3(d.y, -d.x, .01).normalize(), t = d.clone().cross(s), N = 5; for (let k = 0; k < N; k++) { const g = q => { const w = q / N * 6.2832, x = Math.cos(w), y = Math.sin(w); return [s.x * x + t.x * y, s.y * x + t.y * y, s.z * x + t.z * y] }, A = g(k), B = g(k + 1), P = (o, m, r) => [o[0] + m[0] * r, o[1] + m[1] * r, o[2] + m[2] * r], m = sp === 1 && k % 2 ? BR.map(v => v * .72) : BR; for (const [o, q, r] of [[a, A, r0], [b, A, r1], [b, B, r1], [a, A, r0], [b, B, r1], [a, B, r0]]) V(P(o, q, r), q, [.01, .01], m) } };
  const top = sp === 3 ? 11 : sp === 2 ? 9 : sp === 1 ? 9.5 : 6.2; limb([0, 0, 0], [0, top, 0], sp === 1 ? .15 : .24, .06); if (sp < 3) for (let k = 0; k < 5; k++) { const a = k * 1.257 + R(), y = top * (.42 + .09 * k), l = sp === 1 ? 1.2 : 2.1; limb([0, y, 0], [Math.cos(a) * l, y + 1.5, Math.sin(a) * l], .09, .03) }
  const cnt = [74, 54, 44, 58, 30][sp], G1 = [['#527a38', '#6a8e42'], ['#7a9a4a', '#94ad58'], ['#4c6439', '#5d7443'], ['#3f5a38', '#4d6a40'], ['#4c7235', '#65883e']][sp].map(col), cell = sp === 1 ? [0, 1] : sp === 2 || sp === 3 ? [1, 1] : null;
  for (let k = 0; k < cnt; k++) { const f = (k + .5) / cnt, a = k * 2.39996 + R() * .5; let r, y, h, cy; if (sp === 3) { y = 1.6 + f * 10.4; r = (1 - f) * 2.35 + .1; h = 1.5 - f * .7; cy = 3 } else { const e = Math.acos(1 - 1.72 * f), rr = .62 + .30 * R(), RX = [3, 2.3, 2.5, 0, 3][sp], RY = [3, 4.1, 2.1, 0, 3][sp]; cy = [5.6, 7.4, 9.4, 0, 6][sp]; r = Math.sin(e) * RX * rr; y = cy + Math.cos(e) * RY * rr; h = [1.35, 1.0, 1.25, 0, 2][sp] * (.8 + .45 * R()) }
    const x = Math.cos(a) * r, z = Math.sin(a) * r, o = new T3.Vector3(x, (y - cy) * .8 + 1.2, z).normalize(), t = (k % 5 < 3 && sp !== 3 ? new T3.Vector3(o.x * 1.3 + R() - .5, .25 + .5 * R(), o.z * 1.3 + R() - .5) : new T3.Vector3(o.x * .5 + R() - .5, 1.25, o.z * .5 + R() - .5)).normalize(), s = new T3.Vector3(Math.cos(a * 3.1), 0, Math.sin(a * 3.1)), b = t.clone().cross(s).normalize(), g = b.clone().cross(t), C = cell || [k & 1, 0], sh = (.62 + .48 * Math.max(0, Math.min(1, (y - cy) / 3 + .5))) * (.88 + .24 * R()), m = G1[0].map((v, q) => (v + (G1[1][q] - v) * R()) * sh), Q = (i, j) => [[x + (b.x * i + g.x * j) * h, y + (b.y * i + g.y * j) * h - (sp === 1 ? .12 * Math.abs(i) : 0), z + (b.z * i + g.z * j) * h], [o.x, o.y, o.z], [(C[0] + .5 + i * .485) / 2, (C[1] + .5 + j * .485) / 2], m];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) V(...Q(i, j)) }
  const G2 = new T3.BufferGeometry(); G2.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); G2.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); G2.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return G2 }; const V9 = (k, seed, sx, sy, y0, tint) => { const g = mk(k, seed), p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 2.2) { p.setXYZ(i, p.getX(i) * sx, 2.2 + (y - 2.2) * sy + y0, p.getZ(i) * sx); c.setXYZ(i, c.getX(i) * tint[0], c.getY(i) * tint[1], c.getZ(i) * tint[2]) } } return g }; return [...[0, 1, 2, 3, 4].map(k => mk(k, 71 + k * 13)), V9(0, 311, .86, .66, -.25, [.92, 1.12, .8]), V9(0, 407, .88, 1.32, 0, [.82, .95, .78]), V9(0, 503, 1.12, 1.02, 0, [1.18, 1.1, .82]), V9(0, 611, .92, .72, -1.1, [1.05, 1.15, .95]), V9(0, 701, .5, 1.9, 0, [.9, 1, .8])] })();
function inside(p, x, z) { let c = false; for (const r of p) for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c }
function trees(t, i, j, g) { const L = TREE.map(() => []), R = rnd(i * 7919 + j * 104729), ox = i * S, oz = j * S, D = t.md || []; for (let q = 0; q < D.length; q += 4) { const k = D[q + 3], r = D[q + 2] / 10 || 2.6 + R() * 1.6; L[k].push([D[q] / 100, D[q + 1] / 100, r / (k === 1 ? 2.3 : k === 3 ? 2.35 : 3), .92 + R() * .2]) }
  if (t.f) { const s = 7.5; for (let a = s / 2; a < S; a += s) for (let b = s / 2; b < S; b += s) { const x = a + (R() - .5) * 5, z = b + (R() - .5) * 5, k = 1 + R() * .5; if (t.f.some(p => inside(p, x * 100, z * 100)) && !(t.b || []).some(h => Math.hypot(h.c[0] / 100 - x, h.c[1] / 100 - z) < h.d[0] / 2 + 2) && !D.some((_, q) => q % 4 === 0 && Math.hypot(D[q] / 100 - x, D[q + 1] / 100 - z) < 6) && ![t.a, t.w, t.wa, t.c, t.ca, t.d, t.v].some(Q => Q && Q.some(p => inside(p, x * 100, z * 100) || inside(p, x * 100 + 150, z * 100) || inside(p, x * 100 - 150, z * 100) || inside(p, x * 100, z * 100 + 150) || inside(p, x * 100, z * 100 - 150)))) { const q = Math.sin((x + ox) * .021) * Math.cos((z + oz) * .017) * .25 + R(); L[q < .55 ? 4 : q < .78 ? 1 : q < .95 ? 3 : 2].push([x, z, k, 1]) } } }
  L.forEach((l, sp) => { if (!l.length) return; const m = new T3.InstancedMesh(TREE[sp], lMat, l.length), M = new T3.Matrix4(), Q = new T3.Quaternion(), Y = new T3.Vector3(0, 1, 0), c = new T3.Color(); l.forEach(([x, z, k, e], n) => { x += ox; z += oz; Q.setFromAxisAngle(Y, R() * 6.28); const hk = sp === 1 ? .55 + .45 * k : .45 + .55 * k; M.compose(new T3.Vector3(x, H(x, z), z), Q, new T3.Vector3(k, hk * e, k)); m.setMatrixAt(n, M); const v = .86 + R() * .26; m.setColorAt(n, c.setRGB(v * (.92 + R() * .2), v, v * .95)) }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.userData.tree = 1; m.visible = true; g.add(m) }) }
/* ---------- pastatai ---------- */
const F = { namas: 0, plyt: 1, medis: 2, balt: 3, plokst: 4, renov: 5, silik: 6, bokst: 7, naujas: 8, deze: 9, pram: 10, mokykla: 11, vies: 12, gar: 13, bazn: 14, sen: 15, vitr: 16, viesb: 17, dalis: 18, nebaig: 19 };
const PC = [['#ece2c8', '#e3cf9c', '#dcd8cc', '#dba882', '#f0ece0', '#c4cdb2', '#e6cb86', '#cfc0a4'], ['#a9573c', '#d2b67c', '#94452f', '#dcc596', '#b0694c', '#c9bda4'], ['#b98d4a', '#6f8a5c', '#8f6338', '#cda552', '#7892a2', '#a4582f'], ['#cbc5b4', '#c6c0ae', '#d0cab9'], ['#b9b4a8', '#b3afa6', '#bdb5a2', '#aeb0ac'], ['#d5d2c8', '#cfc8b6', '#c9ccca', '#d8cfb8'], ['#b7ad9b', '#bdb6a6', '#aea793', '#b9a58a'], ['#bdb7aa', '#b2aea6', '#c3b9a4'], ['#d2cdc2', '#b8a693', '#c5c8c6'], ['#8f979b', '#a3a29b', '#7f878c', '#b3ada0', '#6f777c'], ['#a9a79f', '#9ba0a0', '#b3a996', '#a3907c', '#b0b2ae'], ['#c0b9a8', '#c9bd9f', '#b8b7af'], ['#bdb5a4', '#b7a48c', '#c4c0b4', '#a9aba6'], ['#9c968a', '#a59a88', '#8f8f8a', '#9a8573'], ['#e6e0d0'], ['#cbbb98', '#c4ad98', '#b9bdae', '#d0cab9', '#b39583', '#bcc1c1', '#c9b8a6'], ['#8b8c88', '#a59c8c', '#77807f', '#b0a48e'], ['#cfcbc0'], ['#999999'], ['#a8a59c', '#9d8468']].map(L => L.map(col));
const AKC = ['#b9772f', '#7f9460', '#a4543c', '#5f7f8f', '#c0a04a', '#8a6a7a'].map(col), PAR = ['#a9a18c', '#7f9296', '#b59a62', '#8d9a7a', '#96604a', '#bdb7a8'].map(col), RF = ['#8d4334', '#7a3d31', '#5f473e', '#4b5156', '#6d352c', '#80503f', '#43494b', '#5d6b57', '#87857f', '#a5523c', '#6f7478', '#39393c', '#4f6b52', '#9a8f84'].map(col), FR = ['#75767a', '#6a6b6d', '#807d78', '#5f6266'].map(col), RED = col('#94513f'), TIN = col('#8f9496'), RCOL = {}, hx = c => RCOL[c] || (RCOL[c] = col(c));
const SURF = [0, 1, 5, 1, 2, 3, 1, 2, 3, 4, 2, 1, 0, 0, 0, 0, 4, 0, 0, 1], WIN = [1, 1, 1, 2, 2, 2, 2, 2, 5, 0, 6, 5, 2, 4, 1, 1, 3, 6, 0, 0], BAY = [3.1, 3.1, 2.9, 3, 3, 3, 3, 3, 3.4, 6, 4.5, 3, 3.1, 3.3, 5, 2.7, 3.2, 1.6, 6, 3.2];
/* bendri pastato matmenys: naudoja ir kūnas, ir balkonai */
function dims(b, ox, oz) { let P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i] / 100 + ox, b.p[i + 1] / 100 + oz]); let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; ar += p[0] * q[1] - q[0] * p[1] }); if (ar < 0) P.reverse();
  const cx = b.c[0] / 100 + ox, cz = b.c[1] / 100 + oz, y0 = H(cx, cz), top = y0 + b.h, fl = Math.max(1, b.l), m = b.m || 0, ap = m > 2 && m < 9, fh = Math.max(2.5, (b.h - (ap ? 1.2 : .3)) / fl), a = b.d[3] * Math.PI / 180; return { P, cx, cz, y0, top, fl, fh, m, ap, ax: [Math.cos(a), Math.sin(a)], a } }
const edges = D => D.P.map((p, i) => { const q = D.P[(i + 1) % D.P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-3, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { p, q, l, u, n: [u[1], -u[0]], along: Math.abs(u[0] * D.ax[0] + u[1] * D.ax[1]) } });
function house(B, b, ox, oz) { const D = dims(b, ox, oz), { P, cx, cz, y0, top, fl, fh, m, ap, a } = D, h0 = hash(b.i), R = rnd(h0), lo = b.yb ? y0 + b.yb : Math.min(...P.map(p => H(...p))) - .4, pal = PC[m], wc = b.co ? hx(b.co) : pal[h0 % pal.length], su = SURF[m] * 10, sd = h0 % 97;
  const V = (x, y, z, n, c, w) => { B.v(x, y, z, n[0], n[1], n[2], c, 0); B.w.push(w[0], w[1], w[2], w[3]); B.id.push(b.i) }, tri = (a, q, d, c, Z) => { const u = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); if (n[1] < 0) { [q, d] = [d, q]; n = n.map(v => -v) } for (const p of [a, q, d]) V(p[0], p[1], p[2], n, c, Z) };
  const wall = (E, flip) => E.forEach(e => { const { p, q, l } = e; if (l < .02) return; const s = flip ? -1 : 1, n = [e.n[0] * s, 0, e.n[1] * s], bw = BAY[m], bays = Math.floor(l / bw + .35), end = ap && e.along < .5 && b.d[0] / b.d[1] > 1.6;
    let c = wc, wt = WIN[m]; if (m === F.balt && end) c = RED; if (m === F.renov && end) c = AKC[h0 % AKC.length]; if (end && l > 6) wt = 0; if (l < 2 || !bays || b.h < 2.4) wt = 0; if (m === F.gar && (e.along < .5 || l < 2.6)) wt = 0; if (m === F.nebaig) wt = 0; if (m === F.pram && b.h < 5) wt = R() > .5 ? 6 : 0;
    const u = Math.max(1, bays), v1 = (b.h - .25) / fh, vt = Math.min(v1, fl), yt = Math.min(top, y0 + vt * fh + .25), dk = c.map(c => c * .62), ys = b.yb ? lo : y0 + (m === F.deze || m === F.dalis ? .1 : ap ? .75 : .4);
    const pl = (ya, yb, c, wa, wb, tt) => { const A = [p[0], ya, p[1], [0, wa, tt, sd]], Bq = [q[0], ya, q[1], [u, wa, tt, sd]], Cq = [q[0], yb, q[1], [u, wb, tt, sd]], Dq = [p[0], yb, p[1], [0, wb, tt, sd]]; for (const e of flip ? [A, Bq, Cq, A, Cq, Dq] : [Bq, A, Dq, Bq, Dq, Cq]) V(e[0], e[1], e[2], n, c, e[3]) };
    pl(lo, ys, dk, 0, 0, 0); pl(ys, yt, c, (ys - y0 - .25) / fh, vt, su + wt); if (top - yt > .05) pl(yt, top, c.map(v => v * (ap ? .82 : 1.02)), 0, 0, m === F.deze ? su : 0) });
  wall(edges(D), false); const HL = (b.H || []).map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 100 + ox, r[i + 1] / 100 + oz]); return o }); HL.forEach(q => { let a = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; a += p[0] * r[1] - r[0] * p[1] }); if (a < 0) q.reverse(); wall(edges({ P: q, ax: D.ax }), true) });
  const rc = b.rc !== undefined ? RF[b.rc % RF.length] : m === F.bazn ? RF[(h0 & 1) ? 0 : 3] : m === F.dalis ? col('#4f6b5f') : m === F.sen ? RF[[0, 4, 3, 6, 8][h0 % 5]] : RF[(h0 >>> 5) % RF.length], fc = m === F.dalis ? wc.map(v => v * .85) : FR[(h0 >>> 5) % FR.length], v2 = Q => Q.map(p => new T3.Vector2(...p)), T = [0, 0, 80, sd], FZ = [0, 0, b.i === 'w142985361' ? 90 : 70, a + (b.i === 'w142985361' ? 0 : 0)], Z0 = [0, 0, 0, sd];
  const box = (p, y, h, w, d, a, c) => { const t = new Buf(); t.box(p[0], y, p[2], w, h, d, a, c, 0); for (let i = 0; i < t.k.length; i++) V(t.p[3 * i], t.p[3 * i + 1], t.p[3 * i + 2], [t.n[3 * i], t.n[3 * i + 1], t.n[3 * i + 2]], c, Z0) };
  if (b.r === 1) { const [L, Dd] = b.d, u = D.ax, w = [-u[1], u[0]], o = .42, rh = b.rh || Math.min(3.6, Dd * (.30 + .12 * R())), q = (s, t, y) => [cx + u[0] * s + w[0] * t, y, cz + u[1] * s + w[1] * t], l = L / 2, d = Dd / 2, e = top - o * rh / d; const A = q(-l - o, -d - o, e), B1 = q(l + o, -d - o, e), C1 = q(l + o, d + o, e), D1 = q(-l - o, d + o, e), E = q(-l - o, 0, top + rh), F1 = q(l + o, 0, top + rh); tri(A, B1, F1, rc, T); tri(A, F1, E, rc, T); tri(D1, C1, F1, rc, T); tri(D1, F1, E, rc, T);
    for (const s of [-1, 1]) { const a1 = q(s * l, -d, top), b1 = q(s * l, d, top), c1 = q(s * l, 0, top + rh - .06), n = [u[0] * s, 0, u[1] * s]; for (const p of s > 0 ? [a1, c1, b1] : [a1, b1, c1]) V(p[0], p[1], p[2], n, b.c2 ? hx(b.c2) : m === F.plyt ? wc : wc.map(v => v * .93), [0, 0, b.c2 && m !== F.medis ? 50 : su, sd]); if (rh > 1.9 && m < 3) { const y = top + .35, z = Math.min(1.1, d * .3), hh = Math.min(1.2, rh * .42), g = .04 * s, W = [q(s * l + g, -z / 2, y), q(s * l + g, z / 2, y), q(s * l + g, z / 2, y + hh), q(s * l + g, -z / 2, y + hh)]; for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) V(...W[k], n, [.07, .09, .10], Z0) } }
    if (b.t === 1 && m < 3 && rh > 2.4 && L > 7.5) { const nd = L > 12 && R() > .5 ? 2 : 1; for (const sd of R() > .45 ? [1, -1] : [1]) for (let k = 0; k < nd; k++) { const s0 = nd > 1 ? (k ? .25 : -.25) * L : (R() - .5) * L * .25, t1 = sd * d * .78, t2 = sd * d * .12, y = top + rh * .2, hh = Math.min(1.5, rh * .44), ww = 1.9, c0 = q(s0, (t1 + t2) / 2, 0); box([c0[0], 0, c0[2]], y, hh, ww, Math.abs(t1 - t2), a, wc); const e = .2, yt = y + hh, pk = yt + .75, A = q(s0 - ww / 2 - e, t1 + sd * e, yt - .05), B2 = q(s0 - ww / 2 - e, t2, yt - .05), C2 = q(s0 + ww / 2 + e, t1 + sd * e, yt - .05), D2 = q(s0 + ww / 2 + e, t2, yt - .05), P1 = q(s0, t1 + sd * e, pk), P2 = q(s0, t2, pk); tri(A, B2, P2, rc, T); tri(A, P2, P1, rc, T); tri(C2, D2, P2, rc, T); tri(C2, P2, P1, rc, T); const n = [w[0] * sd, 0, w[1] * sd], F0 = q(s0 - ww / 2, t1, yt), F2 = q(s0 + ww / 2, t1, yt), F3 = q(s0, t1, pk - .05), g = .04 * sd, X = [q(s0 - .6, t1 + g, y + .25), q(s0 + .6, t1 + g, y + .25), q(s0 + .6, t1 + g, yt - .12), q(s0 - .6, t1 + g, yt - .12)]; for (const p of sd > 0 ? [F0, F2, F3] : [F2, F0, F3]) V(...p, n, wc, Z0); for (const k of sd > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]) V(...X[k], n, [.08, .1, .12], Z0) } }
    if (L > 7 && m !== F.bazn && R() > .25) box(q(l * (R() - .5), d * .3, 0), top + .3, rh * .75 + .9, .62, .5, a, R() > .5 ? RED : FR[2]) }
  else if (b.r === 2) { const k = b.rh ? .02 : .38, rh = b.rh || Math.min(2.8, b.d[1] * .28), o = b.rh ? 1.06 : 1.05, eP = P.map(p => [cx + (p[0] - cx) * o, cz + (p[1] - cz) * o]), mm = P.map(p => [cx + (p[0] - cx) * k, cz + (p[1] - cz) * k]), ye = top - (b.rh ? 0 : .12); P.forEach((p, i) => { const j = (i + 1) % P.length, a = [eP[i][0], ye, eP[i][1]], q = [eP[j][0], ye, eP[j][1]], c = [mm[j][0], top + rh, mm[j][1]], d = [mm[i][0], top + rh, mm[i][1]]; tri(a, q, c, rc, T); tri(a, c, d, rc, T) }); for (const t of T3.ShapeUtils.triangulateShape(v2(mm), [])) tri(...t.map(i => [mm[i][0], top + rh, mm[i][1]]), rc, T); if (!b.rh && b.d[0] > 7 && R() > .3) box([cx + (R() - .5) * 2, 0, cz + (R() - .5) * 2], top + .4, rh + .5, .62, .5, a, RED) }
  else { const all = P.concat(...HL), par = b.h > 4 && m !== F.dalis && m !== F.gar, y = top - (par ? .4 : 0); for (const t of T3.ShapeUtils.triangulateShape(v2(P), HL.map(v2))) tri(...t.map(i => [all[i][0], y, all[i][1]]), fc, FZ);
    if (par) edges(D).forEach(({ p, q, n, l }) => { if (l < .05) return; const w = .32, N = [-n[0], 0, -n[1]], i1 = [p[0] - n[0] * w, p[1] - n[1] * w], i2 = [q[0] - n[0] * w, q[1] - n[1] * w]; for (const e of [[i1, y], [i2, y], [i2, top], [i1, y], [i2, top], [i1, top]]) V(e[0][0], e[1], e[0][1], N, fc, Z0); for (const e of [[p, top], [i1, top], [i2, top], [p, top], [i2, top], [q, top]]) V(e[0][0], e[1] + .02, e[0][1], [0, 1, 0], TIN, Z0) });
    const [L, W] = b.d, u = D.ax, w = [-u[1], u[0]], at = (s, t) => [cx + u[0] * s + w[0] * t, 0, cz + u[1] * s + w[1] * t];
    if (ap && b.h > 8) { const n = Math.max(1, Math.round(L / 15)); for (let k = 0; k < n; k++) { const s = (k + .5) / n * L - L / 2; if (fl > 7) box(at(s, 0), y, 2.6, 5.2, 3.6, a, wc.map(v => v * .8)); else if (k % 2 === 0) box(at(s, 0), y, 1.3, 2.2, 1.7, a, wc.map(v => v * .75)); for (const [e, g] of [[-.30, .17], [.30, -.17]]) box(at(s + e * L / n, g * W), y, 1.15, 1.5, .62, a, m === F.renov ? TIN : RED.map(v => v * .85)) } if (m === F.renov) for (let k = 0; k < n; k++) box(at((k + .5) / n * L - L / 2 + 3.4, -W * .22), y + .1, .28, 4.2, 1.7, a, [.03, .045, .09]) }
    else if ((m === F.deze || m === F.pram || m === F.vies || m === F.mokykla) && b.d[2] > 260 && !b.H) { const n = Math.min(9, 1 + Math.floor(b.d[2] / 700)); for (let k = 0; k < n; k++) { const s = (R() - .5) * L * .72, t = (R() - .5) * W * .6, big = R() > .6; box(at(s, t), y, big ? 1.9 : 1, big ? 3.4 : 1.5, big ? 2.2 : 1.3, a, TIN) } } } }
function houses(t, i, j) { const B = new Buf(); B.w = []; B.id = []; const g = new T3.Group(); for (const b of t.b || []) { if (glb[b.i]) { g.userData.models??=[]; g.userData.models.push(b) } else house(B, b, i * S, j * S) } const m = B.mesh(bMat); if (m) { m.castShadow = m.receiveShadow = true; m.userData.id = B.id.filter((_, q) => q % 3 === 0); g.add(m) } return g }
/* ---------- GLB (mažas vietinis skaitytuvas: tinkleliai, spalvos, tekstūros, mazgų transformacijos) ---------- */
function edgeHeight(w,i,p) {
  const d=w.y[i]*kH, t=w.blend?.[i]||0;
  if(!t)return d;
  // A wide bridge spans several terrain triangles. Clear the ridge between the kerbs.
  const a=w.l[i],b=w.r[i]
  let h=H(...p)
  for(let k=1;k<8;k++)h=Math.max(h,H(a[0]+(b[0]-a[0])*k/8,a[1]+(b[1]-a[1])*k/8))
  return Math.max(d+(h-d)*t,h);
}
function deckY(w,x,z){
  let best=Infinity, h=0;
  for(let i=0;i<w.l.length-1;i++){
    const a=w.l[i],b=w.r[i],c=w.l[i+1],d=w.r[i+1];
    const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,dx=(c[0]+d[0])/2-mx,dz=(c[1]+d[1])/2-mz;
    const t=Math.max(0,Math.min(1,((x-mx)*dx+(z-mz)*dz)/(dx*dx+dz*dz||1)));
    const dist=(x-mx-t*dx)**2+(z-mz-t*dz)**2;
    if(dist<best){best=dist;const vx=(b[0]-a[0])*(1-t)+(d[0]-c[0])*t,vz=(b[1]-a[1])*(1-t)+(d[1]-c[1])*t;
      const r=Math.max(0,Math.min(1,.5+((x-mx-t*dx)*vx+(z-mz-t*dz)*vz)/(vx*vx+vz*vz||1)));
      h=(1-t)*((1-r)*edgeHeight(w,i,a)+r*edgeHeight(w,i,b))+t*((1-r)*edgeHeight(w,i+1,c)+r*edgeHeight(w,i+1,d));}
  }
  return h
}
function bridges(sc) { const b = new Buf(), D = (q, d) => q * kH + d; for (const w of I.B) { const n = w.l.length; for (let i = 0; i < n - 1; i++) { const [a, c] = [w.l[i], w.l[i + 1]], [d, e] = [w.r[i], w.r[i + 1]], y1 = D(w.y[i], .05), y2 = D(w.y[i + 1], .05), t = w.p ? .3 : 1, dk = w.p === 2 ? C.wood2 : w.p ? C.walk : C.asph, bw = w.p ? .22 : .9; const A=[a[0],edgeHeight(w,i,a)+.05,a[1]], B1=[c[0],edgeHeight(w,i+1,c)+.05,c[1]], E=[e[0],edgeHeight(w,i+1,e)+.05,e[1]], F=[d[0],edgeHeight(w,i,d)+.05,d[1]]; b.quad(A, F, E, B1, [0, 1, 0], dk, w.p ? 7 : 5); b.quad(A, B1, E, F, [0, 1, 0], dk, w.p ? 7 : 5);
    if (w.g) { const m1 = [(a[0] + w.g[i][0]) / 2, (a[1] + w.g[i][1]) / 2], m2 = [(c[0] + w.g[i + 1][0]) / 2, (c[1] + w.g[i + 1][1]) / 2], h = .16; const A2 = [a[0], y1 + h, a[1]], B2 = [c[0], y2 + h, c[1]], C2 = [m2[0], y2 + h, m2[1]], D2 = [m1[0], y1 + h, m1[1]]; b.quad(A2, B2, C2, D2, [0, 1, 0], C.conc, 8); b.quad(A2, D2, C2, B2, [0, 1, 0], C.conc, 8); b.quad([a[0], y1, a[1]], [c[0], y2, c[1]], B2, A2, [0, 0, 1], C.kerb, 8); b.quad([c[0], y2, c[1]], [a[0], y1, a[1]], A2, B2, [0, 0, 1], C.kerb, 8) }
    for (const [p, q, s] of w.g ? [[d, e, 1]] : [[a, c, -1], [d, e, 1]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n1 = [-(q[1] - p[1]) / l * s, (q[0] - p[0]) / l * s], an = Math.atan2(q[1] - p[1], q[0] - p[0]), mx = (p[0] + q[0]) / 2 + n1[0] * bw / 2, mz = (p[1] + q[1]) / 2 + n1[1] * bw / 2, y = Math.min(y1, y2); b.box(mx, y - t, mz, l + .1, t + .16, bw, an, C.conc, 8); b.box(mx + n1[0] * bw * .38, y + 1.05, mz + n1[1] * bw * .38, l + .05, .07, .07, an, C.pole, 8); b.box(mx + n1[0] * bw * .38, y + .1, mz + n1[1] * bw * .38, .07, 1, .07, an, C.pole, 8) } }
    for (const [x,z,r,bits] of w.arrows||[]){
      arrow({flat(P){
        for(let j=2;j+3<P.length;j+=2){
          const order=(P[j]-P[0])*(P[j+3]-P[1])-(P[j+1]-P[1])*(P[j+2]-P[0])<0?[0,j,j+2]:[0,j+2,j];
          for(let k of order)b.v(P[k],deckY(w,P[k],P[k+1])+.074,P[k+1],0,1,0,C.mark,9);
        }
      }},x,z,r/1000,bits);
    }
    for (const s of w.m) { const l = Math.hypot(s[2]-s[0],s[3]-s[1])||1,nx=-(s[3]-s[1])/l*lw(s[4])/2,nz=(s[2]-s[0])/l*lw(s[4])/2,y=p=>deckY(w,...p)+.082, y1 = y([s[0], s[1]]), y2 = y([s[2], s[3]]); b.quad([s[0] + nx, y1, s[1] + nz], [s[2] + nx, y2, s[3] + nz], [s[2] - nx, y2, s[3] - nz], [s[0] - nx, y1, s[1] - nz], [0, 1, 0], C.mark, 9); b.quad([s[0] - nx, y1, s[1] - nz], [s[2] - nx, y2, s[3] - nz], [s[2] + nx, y2, s[3] + nz], [s[0] + nx, y1, s[1] + nz], [0, 1, 0], C.mark, 9) } } const m = b.mesh(gMat); if (m) { m.castShadow = m.receiveShadow = true; m.name = 'tiltai'; sc.add(m) } }
/* ---------- scena ---------- */
const drop = o => { if (!o) return; o.userData.off=true; sc.remove(o); o.traverse(m => { if (m.isMesh || m.isLine) { lampSet.delete(m); if (!TREE.includes(m.geometry) && m.geometry !== lampG && !m.userData.bid) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose() } }) };
// Stable world-space patches, one small mesh per nearby tile.
const grassMat=new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide})
function scatter(o){
 const rand=rnd(hash(o.i+','+o.j)),v=[],c=[],t=o.t
 const has=(k,u,v)=>t[k]?.some(poly=>inside(poly,u,v))
 for(let i=0;i<320;i++){
   const u=rand()*S*100,z=rand()*S*100
   if(!has('g',u,z)&&!has('f',u,z))continue
   if(['a','w','v','c','ca','wa','y'].some(k=>has(k,u,z)))continue
   const x=o.i*S+u/100,y=o.j*S+z/100
   for(let j=0;j<12;j++){
     const a=x+rand()*.65,b=y+rand()*.65,h=H(a,b)+.018
     const angle=rand()*6.283,dx=.026*Math.cos(angle),dz=.026*Math.sin(angle)
     v.push(a-dx,h,b-dz,a+dx,h,b+dz,a+.06,h+.07+rand()*.17,b+.035)
     c.push(.046,.079,.014,.046,.079,.014,.25,.38,.07)
   }
 }
 if(!v.length)return null
 const geo=new T3.BufferGeometry()
 geo.setAttribute('position',new T3.Float32BufferAttribute(v,3))
 geo.setAttribute('color',new T3.Float32BufferAttribute(c,3))
 geo.computeVertexNormals()
 const mesh=new T3.Mesh(geo,grassMat)
 mesh.receiveShadow=true
 return mesh
}
const sc=new T3.Group()
scene.add(sc)
sc.visible=false
const assets=pnvzBuildings(T3,()=>{})
for(const [id] of pnvzSites)glb[id]=assets.match({id})
const decks=[],loads=new Map(),retry=new Map()
let lastSweep=0,lastLight=0,waiting=0,built=0,elapsed=0
function request(name){
 if(!name||loads.has(name)||performance.now()<(retry.get(name)||0))return
 const job=fetch('data/pnvz/map/'+name+'.gz').then(r=>{
   if(!r.ok)throw Error(name+' '+r.status)
   return r.json()
 }).then(data=>{
   if(name!=='index'){Object.assign(regs,data); for(const o of tiles.values())o.blocks=obstacles(o.i,o.j);return}
   HG=new Uint16Array(Uint8Array.from(atob(data.H),c=>c.charCodeAt(0)).buffer)
   delete data.H
   I=data
   for(const w of I.B){
     const outline=w.l.concat([...w.r].reverse())
     const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
     decks.push({w,a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs),poly:[outline.flat()]})
   }
   bridges(sc)
 }).catch(error=>{
   console.warn('PNVZ map',error)
   loads.delete(name);retry.set(name,performance.now()+5000)
 })
 loads.set(name,job)
}
request('index')
function bridgeAt(x,z){
 for(const d of decks)if(x>=d.a&&x<=d.d&&z>=d.b&&z<=d.e&&inside(d.poly,x,z))return d.w
}
function height(x,z){
 const w=bridgeAt(x,z)
 return w?deckY(w,x,z)+.055:H(x,z)+.035
}
function region(i,j){return Math.floor(i/RG)+'_'+Math.floor(j/RG)}
function surface(x,z,collision){
 if(!sc.visible)return
 const i=Math.floor(x/S),j=Math.floor(z/S),tile=tiles.get(i+'_'+j)
 if(!tile)return
 const t=tile.t,u=(x-i*S)*100,v=(z-j*S)*100
 if(bridgeAt(x,z))return 1
 for(const block of tile.blocks){
   if(x>=block.a&&x<=block.d&&z>=block.b&&z<=block.e&&inside(block.rings,x-block.x,z-block.z))return -1
 }
 if(t.v?.some(poly=>inside(poly,u,v)))return -1
 if(collision)return 1
 return t.a?.some(poly=>inside(poly,u,v))||t.wa?.some(poly=>inside(poly,u,v))?1:0
}
function obstacles(i,j){
 const result=[]
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const t=regs[region(a,b)]?.t[a+'_'+b]
   for(const house of t?.b||[]){
     if(house.yb>2.2)continue
     const x=a*S,z=b*S,p=house.p
     let lo=Infinity,hi=-Infinity,min=Infinity,max=-Infinity
     for(let q=0;q<p.length;q+=2){
       lo=Math.min(lo,p[q]);hi=Math.max(hi,p[q]);min=Math.min(min,p[q+1]);max=Math.max(max,p[q+1])
     }
     if(x+hi/100<i*S||x+lo/100>(i+1)*S||z+max/100<j*S||z+min/100>(j+1)*S)continue
     result.push({a:x+lo/100,d:x+hi/100,b:z+min/100,e:z+max/100,x,z,rings:[p,...(house.H||[])].map(r=>r.map(n=>n/100))})
   }
 }
 return result
}
function models(o){
 for(const b of o.h?.userData.models||[]){
   const site=glb[b.i],m=assets.get(site)
   if(!m||m.parent===o.h)continue
   const x=o.i*S+b.c[0]/100,z=o.j*S+b.c[1]/100
   m.position.set(x,H(x,z),z)
   m.traverse(n=>n.userData.bid=b.i)
   o.h.add(m)
 }
}
function release(o){drop(o.g);drop(o.h);drop(o.d);drop(o.f)}
function update(x,z){
 if(!I){request('index');return false}
 const start=performance.now(),i=Math.floor(x/S),j=Math.floor(z/S)
 const radius=compact32?335:480,queue=[]
 for(let a=i-4;a<=i+4;a++)for(let b=j-4;b<=j+4;b++){
   const dist=Math.hypot((a+.5)*S-x,(b+.5)*S-z)
   if(dist<radius+140)queue.push([dist,a,b])
 }
 queue.sort((a,b)=>a[0]-b[0])
 waiting=0
 for(const [dist,a,b] of queue){
   const key=a+'_'+b,r=region(a,b)
   if(I.packs[r]&&!regs[r]){request(I.packs[r]);waiting++;continue}
   let o=tiles.get(key)
   if(!o?.g||!o.h||(!o.d&&dist<radius)||(!o.f&&dist<250&&!compact32)){
     if(performance.now()-start>9){waiting++;continue}
     if(!o){
       const t=regs[r]?.t[key]||{},g=ground(t,a,b)||new T3.Group()
       g.receiveShadow=true;sc.add(g)
       o={i:a,j:b,t,g,blocks:obstacles(a,b)}
       tiles.set(key,o);built++;waiting++
     }else if(!o.h){
       o.h=houses(o.t,a,b);sc.add(o.h);waiting++
     }else if(o.d){
       o.f=fine(o.t,a,b);sc.add(o.f)
     }else{
       o.d=detail(o.t,a,b);sc.add(o.d)
     }
   }
 }
 for(const [key,o] of tiles){
   const dist=Math.hypot((o.i+.5)*S-x,(o.j+.5)*S-z)
   if(dist>radius+250){release(o);tiles.delete(key);continue}
   if(o.f&&dist>300){drop(o.f);o.f=null}
   if(o.d&&dist<190&&fx36.layers&&o.grass===undefined){
     o.grass=scatter(o)
     if(o.grass)o.d.add(o.grass)
   }
   if(o.grass)o.grass.visible=fx36.layers&&dist<200
   models(o)
 }
 if(start-lastSweep>2000){assets.sweep();lastSweep=start}
 if(start-lastLight>250){lamps(start/1000);lastLight=start}
 windowGlow.value=typeof env==='undefined'?0:env.night*env.night
 U.tm.value=start/1000
 elapsed=performance.now()-start
 sc.visible=tiles.has(i+'_'+j)
 activePNVZ=sc.visible?api:null
 return sc.visible
}
function clear(){
 for(const o of tiles.values())release(o)
 tiles.clear();sc.visible=false;activePNVZ=null
}
function radar(ctx,x,z){
 ctx.save()
 ctx.setTransform(1,0,0,1,300-x,300-z)
 const layers=[['v','#8cb8c9'],['f','#659655'],['g','#92b773'],['p','#c7b597'],['d','#ae977c'],['a','#505359'],['wa','#bfc4c3'],['c','#c68c80'],['w','#d3cfc5']]
 function polygon(rings,ox,oz){
   ctx.beginPath()
   for(const ring of rings){
     ctx.moveTo(ox+ring[0]/100,oz+ring[1]/100)
     for(let q=2;q<ring.length;q+=2)ctx.lineTo(ox+ring[q]/100,oz+ring[q+1]/100)
     ctx.closePath()
   }
   ctx.fill('evenodd')
 }
 const nearby=[]
 for(let i=Math.floor((x-300)/S);i<=Math.floor((x+300)/S);i++)
 for(let j=Math.floor((z-300)/S);j<=Math.floor((z+300)/S);j++){
   const t=regs[region(i,j)]?.t[i+'_'+j]
   if(!t)continue
   const ox=i*S,oz=j*S
   nearby.push([t,ox,oz])
   ctx.fillStyle='#98b781';ctx.fillRect(ox,oz,S,S)
   for(const [key,color] of layers){
     ctx.fillStyle=color
     for(const rings of t[key]||[])polygon(rings,ox,oz)
   }
 }
 for(const d of decks){
   if(d.d<x-300||d.a>x+300||d.e<z-300||d.b>z+300)continue
   ctx.fillStyle=d.w.p?'#c6c3bc':'#505359'
   polygon([d.poly[0].map(n=>n*100)],0,0)
 }
 ctx.fillStyle='#d7dada'
 for(const [t,ox,oz] of nearby)for(const b of t.b||[])polygon([b.p,...(b.H||[])],ox,oz)
 ctx.restore()
}

const materials=cityMaterials(T3,gMat,lMat)
function waterLevel(x,z){
 let distance=65*65,level
 for(const o of tiles.values()){
   if(!o.t.v||Math.abs((o.i+.5)*S-x)>165||Math.abs((o.j+.5)*S-z)>165)continue
   for(const poly of o.t.v){
     if(inside(poly,(x-o.i*S)*100,(z-o.j*S)*100))return H(x,z)-1.5
     const ring=poly[0]
     for(let q=0;q<ring.length;q+=2){
       const a=o.i*S+ring[q]/100,b=o.j*S+ring[q+1]/100,d=(x-a)**2+(z-b)**2
       if(d<distance){distance=d;level=H(a,b)-1.5}
     }
   }
 }
 return level
}
const api={materials,waterLevel,update,height,surface,clear,radar,stats:()=>[tiles.size,built,waiting,+elapsed.toFixed(2)]}
return api
}
