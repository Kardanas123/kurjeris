function pnvzBuildings(T3, refresh) {
const SHM = {}; async function readGLB(buf) { const d = new DataView(buf); if (d.getUint32(0, true) !== 0x46546C67) throw Error('Tai ne GLB failas'); const n = d.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), bo = 28 + n; if ((J.extensionsRequired || []).length) throw Error('GLB naudoja nepalaikomą plėtinį: ' + J.extensionsRequired.join(', ') + '. Eksportuok be suspaudimo.');
  const sz = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, tp = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = tp[a.componentType], s = sz[a.type], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || 0, B = A.BYTES_PER_ELEMENT; if (!st || st === s * B) return new T3.BufferAttribute(new A(buf.slice(o, o + a.count * s * B)), s, a.normalized); const r = new A(a.count * s); for (let q = 0; q < a.count; q++) r.set(new A(buf.slice(o + q * st, o + q * st + s * B)), q * s); return new T3.BufferAttribute(r, s, a.normalized) };
  const img = await Promise.all((J.images || []).map(async m => { const v = J.bufferViews[m.bufferView]; if (!v || (J.asset.generator === 'PNVZ' && SHM[m.name])) return null; const t = new T3.Texture(await createImageBitmap(new Blob([new Uint8Array(buf, bo + (v.byteOffset || 0), v.byteLength)], { type: m.mimeType }))); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.needsUpdate = true; return t }));
  const mats = (J.materials || []).map(m => { const sh = (J.asset || {}).generator === 'PNVZ'; if (sh && SHM[m.name]) return SHM[m.name]; const r = MK(m); if (sh) SHM[m.name] = r; return r }); function MK(m) { const p = m.pbrMetallicRoughness || {}, f = p.baseColorFactor || [1, 1, 1, 1]; return new T3.MeshLambertMaterial({ color: new T3.Color(f[0], f[1], f[2]), map: p.baseColorTexture ? img[J.textures[p.baseColorTexture.index].source] : null, side: m.doubleSided ? T3.DoubleSide : T3.FrontSide, transparent: m.alphaMode === 'BLEND', opacity: f[3], alphaTest: m.alphaMode === 'MASK' ? m.alphaCutoff || .5 : 0 }) } const dm = new T3.MeshLambertMaterial({ color: '#d8d2c6' });
  const node = i => { const N = J.nodes[i], o = new T3.Group(); if (N.matrix) { o.matrix.fromArray(N.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale) } else { if (N.translation) o.position.fromArray(N.translation); if (N.rotation) o.quaternion.fromArray(N.rotation); if (N.scale) o.scale.fromArray(N.scale) } if (N.mesh !== undefined) for (const p of J.meshes[N.mesh].primitives) { const g = new T3.BufferGeometry(); g.setAttribute('position', acc(p.attributes.POSITION)); if (p.attributes.COLOR_0 !== undefined) g.setAttribute('color', acc(p.attributes.COLOR_0)); if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', acc(p.attributes.TEXCOORD_0)); if (p.indices !== undefined) g.setIndex(acc(p.indices)); if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', acc(p.attributes.NORMAL)); else g.computeVertexNormals(); let mm = mats[p.material] || dm; if (g.attributes.color && !mm.vertexColors) mm.vertexColors = true; const m = new T3.Mesh(g, mm); m.castShadow = m.receiveShadow = true; o.add(m) } for (const c of N.children || []) o.add(node(c)); return o }, R = new T3.Group(); for (const i of (J.scenes[J.scene || 0]).nodes) R.add(node(i)); return R }

 // Pack order matches the concatenated GLB records. Keep only nearby geometry.
 const byBounds=new Map(), byId=new Map(), packs=new Map()
 for(const [id,key,x,z,...bounds] of pnvzSites){
   if(!packs.has(key))packs.set(key,{key,sites:[],last:0})
   const pack=packs.get(key), site={id,x,z,pack}
   pack.sites.push(site)
   if(bounds.length===4)byBounds.set(bounds.join(','),site)
   byId.set(id,site)
 }
 let shared,epoch=0
 async function request(key){
   const r=await fetch('data/pnvz/'+key+'.gz')
   if(!r.ok)throw Error(key+' '+r.status)
   return r.arrayBuffer()
 }
 async function loadShared(){
   shared??=request('shared').then(readGLB).catch(e=>{shared=null;throw e})
   return shared
 }
 async function props(){
   const [buf]=await Promise.all([request('props'),loadShared()])
   const view=new DataView(buf),records=[]
   for(let offset=0;offset<buf.byteLength;){
     const n=view.getUint32(offset+8,true)
     if(n<28||offset+n>buf.byteLength)throw Error('Invalid prop length')
     records.push(readGLB(buf.slice(offset,offset+n)).then(group=>{
       const m=[]
       group.traverse(mesh=>{if(mesh.isMesh)m.push(mesh)})
       return {m}
     }))
     offset+=n
   }
   return Promise.all(records)
 }
 async function load(pack){
   const [buf]=await Promise.all([request(pack.key),loadShared()])
   const view=new DataView(buf)
   let offset=0
   for(const site of pack.sites){
     const n=view.getUint32(offset+8,true)
     if(n<28||offset+n>buf.byteLength)throw Error('Invalid GLB length')
     site.range=[offset,offset+n]
     offset+=n
   }
   if(offset!==buf.byteLength)throw Error('Invalid pack size')
   pack.buf=buf
 }
 function get(site){
   if(!site)return
   const pack=site.pack
   pack.last=epoch
   if(site.mesh)return site.mesh
   if(!site.pending&&performance.now()>=(pack.retry||0)){
     site.pending=true
     pack.pending??=load(pack).catch(e=>{pack.pending=null;throw e})
     pack.pending.then(()=>readGLB(pack.buf.slice(...site.range))).then(mesh=>{
       mesh.position.set(site.x,0,site.z)
       mesh.userData.id=site.id
       mesh.isPNVZ=true
       site.mesh=mesh
       refresh()
     }).catch(e=>{
       if(!pack.retry||performance.now()>=pack.retry)console.warn('PNVZ',pack.key,e)
       pack.retry=performance.now()+15000
     }).finally(()=>{site.pending=false})
   }
 }
 function sweep(){
   for(const pack of packs.values()){
     if(!pack.buf||pack.last>=epoch-1||pack.sites.some(s=>s.pending))continue
     for(const site of pack.sites){
       site.mesh?.traverse(m=>m.geometry?.dispose())
       site.mesh=null
     }
     pack.buf=pack.pending=null
   }
   epoch++
 }
 return {get,sweep,props,match:o=>byId.get(o.id)||byBounds.get([o.a,o.b,o.d,o.e].join(','))}
}
