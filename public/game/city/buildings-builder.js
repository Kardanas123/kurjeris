// Kniaudiškių block: first survey vertex, oriented centre, heading, length, width (metres).
// Three street-side buildings, six rows (including stepped pairs), three south buildings.
const extraApartment75={number:4,street:'F. Vaitkaus g.',x:-1602.95,z:23.15,angle:Math.atan2(13.5,88.1),length:Math.hypot(88.1,13.5),width:Math.hypot(2,13)}
// House numbers from OpenStreetMap contributors (ODbL), matched by footprint.
const kniaudiskiai75=new Map([
 [-2659.9,475.1,-2644.8,483.45,0.14583,32.38,12.13,93],
 [-2551.8,488.8,-2536.38,496.3,0.12016,32.53,11.19,85],
 [-2445.9,516.6,-2428.41,513.41,0.1398,33.76,14.46,73],
 [-2681.4,492.1,-2681.15,535.08,1.68948,85.3,10.68,95],
 [-2617.6,534.5,-2620.95,517.36,1.70714,33.13,11.3,91],
 [-2624.8,533.5,-2622.9,559.31,1.70543,50.68,10.69,89],
 [-2570.6,507.4,-2571.05,550.26,1.69777,85.29,10.18,87],
 [-2518.4,566.4,-2513.9,541.44,1.69956,50.67,10.58,83],
 [-2511.9,567.2,-2515.55,583.54,1.69739,33.33,9.98,81],
 [-2476.1,606.6,-2465,564.75,1.70396,85.91,10.89,75],
 [-2405.7,529.8,-2401.95,546.49,1.69207,32.24,11.49,71],
 [-2398.3,563.1,-2404.25,588.13,1.69248,51.13,11.58,69],
 [-2685.6,605,-2659.4,603.2,0.13859,51.4,10.8,97],
 [-2575.3,620.3,-2549.75,617.8,0.11176,50.22,10.67,79],
 [-2468.8,622.4,-2443.94,631.4,0.13588,51.69,11.3,77]
].map(([a,b,x,z,angle,length,width,number])=>[a+','+b,{x,z,angle,length,width,number,original:number===75}]))
function isK75(o){
 if(o.k75Site)return o.k75Site
 if(o.id==='w188172612')return kniaudiskiai75.get('-2476.1,606.6')
 if(o.p?.length&&Math.abs((o.a+o.d)/2-extraApartment75.x)<2&&Math.abs((o.b+o.e)/2-extraApartment75.z)<2&&Math.abs(o.d-o.a-90.1)<3&&Math.abs(o.e-o.b-26.5)<3)return extraApartment75
 // Service yard meshes have bounds but no survey polygon.
 if(!o.p?.length||o.a> -2370||o.d< -2700||o.b>650||o.e<470)return
 const direct=kniaudiskiai75.get(o.p[0].join(','))
 if(direct)return direct
 // Updated survey polygons may start on a different corner or have rounded coordinates.
 for(const site of kniaudiskiai75.values()){
  if(Math.abs((o.a+o.d)/2-site.x)>2||Math.abs((o.b+o.e)/2-site.z)>2)continue
  const c=Math.abs(Math.cos(site.angle)),s=Math.abs(Math.sin(site.angle))
  if(Math.abs(o.d-o.a-site.length*c-site.width*s)<3&&
     Math.abs(o.e-o.b-site.length*s-site.width*c)<3)return site
 }
}
let cachedK75
function loadK75(T){
 return cachedK75??=readK75(T).catch(error=>{cachedK75=null;throw error})
}
async function readK75(T){
 async function request(fallback){
  const file=fallback?'data/kniaudiskiu75-model.js':'models/Kniaudiskiu75.glb'
  const response=await fetch('game/'+file+'?v=965e063e',{
   cache:'no-cache',signal:globalThis.AbortSignal?.timeout?.(fallback?20000:8000)
  })
  if(!response.ok)throw Error(file+' '+response.status)
  const data=fallback?Uint8Array.from(atob(await response.json()),c=>c.charCodeAt(0)).buffer:await response.arrayBuffer()
  const header=new DataView(data)
  if(data.byteLength<28||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==data.byteLength)throw Error('Invalid GLB: '+file)
  return {data,header}
 }
 const {data,header}=await request(false).catch(error=>{
  console.warn('K75 GLB fallback',error)
  return request(true)
 })
 const size=header.getUint32(12,true),offset=28+size
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
 const parts=doc.meshes[0].primitives
 const geometry=new T.BufferGeometry()
 // This export has twenty non-indexed triangle groups and packed float attributes.
 const count=parts.reduce((n,p)=>n+doc.accessors[p.attributes.POSITION].count,0)
 for(const [key,name,width] of [['POSITION','position',3],['NORMAL','normal',3],['TEXCOORD_0','uv',2]]){
  const values=new Float32Array(count*width)
  let start=0
  for(const p of parts){
   const a=doc.accessors[p.attributes[key]],view=doc.bufferViews[a.bufferView]
   if(p.indices!=null||view.byteStride||a.componentType!==5126)throw Error('Unexpected K75 layout')
   values.set(new Float32Array(data,offset+(view.byteOffset||0)+(a.byteOffset||0),width*a.count),start*width)
   if(key==='POSITION')geometry.addGroup(start,a.count,p.material)
   start+=a.count
  }
  geometry.setAttribute(name,new T.BufferAttribute(values,width))
 }
 const materials=await Promise.all(doc.materials.map(async m=>{
  const p=m.pbrMetallicRoughness,img=doc.images[doc.textures[p.baseColorTexture.index].source]
  const view=doc.bufferViews[img.bufferView]
  const bytes=new Uint8Array(data,offset+view.byteOffset,view.byteLength)
  const blob=new Blob([bytes],{type:img.mimeType})
  let image
  try{
   image=await createImageBitmap(blob,{colorSpaceConversion:'none'})
  }catch{
   const url=URL.createObjectURL(blob)
   try{
    image=new Image()
    await new Promise((resolve,reject)=>{
     image.onload=resolve;image.onerror=reject;image.src=url
    })
   }catch{
    console.warn('Kniaudiškių 75: JPEG',m.name)
    return new T.MeshStandardMaterial({name:m.name,color:0x986548,side:T.DoubleSide})
   }finally{URL.revokeObjectURL(url)}
  }
  const map=new T.Texture(image)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
  return new T.MeshStandardMaterial({name:m.name,map,roughness:p.roughnessFactor,metalness:p.metallicFactor,side:T.DoubleSide})
 }))
 return {geometry,materials}
}
// Keep both end walls and remove whole 18 m stairwell bays from the middle.
// Clip triangles spanning a seam, interpolating their normals and texture coordinates.
function blockGeometry75(T,asset,cut){
 const cache=asset.variants??=new Map()
 if(cache.has(cut))return cache.get(cut)
 const src=asset.geometry,out=new T.BufferGeometry(),pos=[],norm=[],uv=[]
 function emit(v,shift){
  pos.push(v[0]+shift,v[1],v[2]);norm.push(...v.slice(3,6));uv.push(v[6],v[7])
 }
 function half(tri,x,sign){
  const poly=[]
  for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],da=(a[0]-x)*sign,db=(b[0]-x)*sign
   if(da>=0)poly.push(a)
   if(da*db<0)poly.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)))
  }
  for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]])emit(p,-sign*cut/2)
 }
 const {position,normal,uv:tex}=src.attributes
 for(const g of src.groups){
  if(asset.materials[g.materialIndex].name==='num')continue
  const start=pos.length/3
  for(let j=g.start;j<g.start+g.count;j+=3){
   const tri=[j,j+1,j+2].map(i=>[position.getX(i),position.getY(i),position.getZ(i),
    normal.getX(i),normal.getY(i),normal.getZ(i),tex.getX(i),tex.getY(i)])
   if(!cut)tri.forEach(v=>emit(v,0))
   else{half(tri,-24,-1);half(tri,-24+cut,1)}
  }
  if(pos.length/3>start)out.addGroup(start,pos.length/3-start,g.materialIndex)
 }
 // Front faces of the entrance panels. The shortened variants remove whole 18 m bays.
 const labelStart=pos.length/3
 for(let i=0;i<5-cut/18;i++){
  const x=-38.775+cut/2+18*i
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   pos.push(x+(u-.5)*1.58,1.9+(v-.5)*1.1,7.63)
   norm.push(0,0,1);uv.push(u,v)
  }
 }
 out.addGroup(labelStart,pos.length/3-labelStart,asset.materials.findIndex(m=>m.name==='num'))
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 out.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 out.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 cache.set(cut,out)
 return out
}
function facade75(T,asset,number){
 const sets=asset.facades??=new Map()
 if(sets.has(number))return sets.get(number)
 const yellow=number%4===1
 const palettes=asset.palettes??=new Map()
 if(!palettes.has(yellow)){
  const colors=yellow?{plinth:0x947139,stair:0xe9b547,wedge:0xb78730,rail:0xd9a03b,grey:0xf0cd75}
                     :{plinth:0x555d64,stair:0x8e979d,wedge:0x59646c,rail:0x727d84,grey:0xb3babd}
  palettes.set(yellow,asset.materials.map(m=>{
   if(!Object.hasOwn(colors,m.name))return m
   const mat=m.clone(),image=m.map?.image
   if(!image){mat.color.setHex(colors[m.name]);return mat}
   const canvas=document.createElement('canvas')
   canvas.width=image.width;canvas.height=image.height
   const ctx=canvas.getContext('2d')
   ctx.drawImage(image,0,0)
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data
   let mean=0
   for(let i=0;i<p.length;i+=4)mean+=p[i]*.3+p[i+1]*.6+p[i+2]*.1
   mean/=p.length/4
   const rgb=colors[m.name]
   for(let i=0;i<p.length;i+=4){
    const shade=p[i]*.3+p[i+1]*.6+p[i+2]*.1-mean
    p[i]=(rgb>>16)+shade;p[i+1]=((rgb>>8)&255)+shade;p[i+2]=(rgb&255)+shade
   }
   ctx.putImageData(pixels,0,0)
   mat.map=new T.CanvasTexture(canvas)
   mat.map.flipY=false;mat.map.colorSpace=T.SRGBColorSpace
   mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
   return mat
  }))
 }
 const materials=palettes.get(yellow).slice()
 const sign=document.createElement('canvas')
 sign.width=256;sign.height=180
 const ctx=sign.getContext('2d')
 ctx.fillStyle='#192e43';ctx.fillRect(0,0,256,180)
 ctx.strokeStyle='#fffcf2';ctx.lineWidth=5;ctx.strokeRect(7,7,242,166)
 ctx.fillStyle='#fffcf2';ctx.font='bold 146px Arial';ctx.textAlign='center'
 ctx.fillText(String(number),128,141,222)
 const map=new T.CanvasTexture(sign)
 map.colorSpace=T.SRGBColorSpace
 materials[materials.findIndex(m=>m.name==='num')]=new T.MeshBasicMaterial({name:'num',map})
 sets.set(number,materials)
 return materials
}
// The model's entrances face local +Z. Choose the side facing the surveyed
// service lane (OpenStreetMap), keeping the footprint centred.
// North: both street-parallel rows and Vaitkaus 4. East: three stepped pairs.
// 95, 87 and 75 already face their access lanes on the west.
const reverseEntrance75=new Set([93,85,73,97,79,77,4,91,89,83,81,71,69])
function windowSet75(asset,base,number){
 const sets=asset.windowSets??=new Map()
 if(sets.has(number))return sets.get(number)
 const materials=base.map(m=>{
  if(!/^win[0-3]_[23]$/.test(m.name)||!m.map)return m
  // Each exported texture covers several scattered apartments. Keep the
  // pattern stable when the building leaves and re-enters the visible area.
  const seed=Math.sin(number*127.1+Number(m.name[3])*311.7+Number(m.name[5])*74.7)*43758.5453
  const value=seed-Math.floor(seed)
  const first=(number*3+Number(m.name[5]))%4
  const second=(first+1+Math.floor(number/3)%3)%4
  if(Number(m.name[3])!==first&&Number(m.name[3])!==second)return m
  const lit=m.clone()
  lit.emissiveMap=m.map
  lit.emissive.setHex(value>.85?0xffe6be:0xffb565)
  lit.emissiveIntensity=0
  lit.userData.power=.95+value*.95
  return lit
 })
 materials.windows=materials.filter(m=>m.userData.power)
 sets.set(number,materials)
 return materials
}
function placeK75(T,o,asset){
 const {x,z,angle,length,width,original,number,street='Kniaudiškių g.'}=isK75(o)
 const cut=length<42?54:length<70?36:0
 const surfaces=windowSet75(asset,original?asset.materials:facade75(T,asset,number),number)
 const mesh=new T.Mesh(original?asset.geometry:blockGeometry75(T,asset,cut),surfaces)
 mesh.isK75=true
 mesh.rotation.y=-angle+(reverseEntrance75.has(number)?Math.PI:0)
 mesh.scale.set(length/(84-cut),1,width/12)
 mesh.position.set(x,0,z)
 mesh.name=street+' '+number
 mesh.userData={id:original?'w188172612':o.id||o.p[0].join(','),type:'apartments',
  address:mesh.name,levels:5,height:15.22,model:'Kniaudiskiu75.glb'}
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
const BuildingsBuilder=(()=>{
 function info(t={}){
  const type=t.shop==='yes'?'shop':t.shop||t.amenity||t.building||'yes'
  const levels=parseInt(t['building:levels'])
  const height=parseFloat(t.height)>0?parseFloat(t.height):levels>0?levels*3:
   ({apartments:15,house:6,detached:6,garage:3,garages:3})[type]||5
  return {type,name:t.name||t.brand||'',height,levels:levels>0?levels:Math.max(1,Math.round(height/3)),
   address:t['addr:full']||[t['addr:street'],t['addr:housenumber'],t['addr:city']].filter(Boolean).join(' ')}
 }
 function build(T,o,material,line){
  const t=o.t||{},data=info(t),h=data.height
  const p=o.p,shape=TerrainBuilder.shape(T,p,o.holes)
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
  geo.rotateX(-Math.PI/2)
  const mesh=new T.Mesh(geo,material)
  mesh.userData={...data,id:o.id}
  mesh.castShadow=mesh.receiveShadow=true
  const border=new T.LineSegments(new T.EdgesGeometry(geo,25),line)
  mesh.add(border)
  if(data.type==='apartments'){
   const verts=[]
   for(const ring of [p,...(o.holes||[])])ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length]
    verts.push(x,h,z,u,h,v,x,h+.34,z,u,h,v,u,h+.34,v,x,h+.34,z)
   })
   const parapet=new T.BufferGeometry()
   parapet.setAttribute('position',new T.Float32BufferAttribute(verts,3));parapet.computeVertexNormals()
   mesh.add(new T.Mesh(parapet,material))
  }else if(t['roof:shape']&&t['roof:shape']!=='flat'&&!o.holes?.length){
   let angle=0,longest=0
   p.forEach(([x,z],i)=>{
    const [a,b]=p[(i+1)%p.length],d=Math.hypot(a-x,b-z)
    if(d>longest){angle=Math.atan2(b-z,a-x);longest=d}
   })
   const c=Math.cos(angle),s=Math.sin(angle)
   const across=p.map(([x,z])=>z*c-x*s),lo=Math.min(...across),hi=Math.max(...across)
   if(!(hi-lo>.01))return mesh
   const rise=Math.min(h*.42,parseFloat(t['roof:height'])||(hi-lo)*.25)
   const pos=geo.attributes.position
   // Deform the top and matching wall vertices together, retaining concave boundaries.
   const faces=[]
   for(let i=0;i<pos.count;i+=3){
    const tri=[i,i+1,i+2].map(j=>[pos.getX(j),pos.getY(j),pos.getZ(j)])
    const side=([x,y,z])=>z*c-x*s-(lo+hi)/2
    for(const sign of [-1,1]){
     const poly=[]
     tri.forEach((a,j)=>{
      const b=tri[(j+1)%3],u=side(a)*sign,v=side(b)*sign
      if(u>=0)poly.push(a)
      if(u*v<0)poly.push(a.map((x,k)=>x+(b[k]-x)*u/(u-v)))
     })
     for(let j=2;j<poly.length;j++)for(const a of [poly[0],poly[j-1],poly[j]])
      faces.push(a[0],a[1]/h*(h-rise*Math.abs(side(a))*2/(hi-lo)),a[2])
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(faces,3));geo.deleteAttribute('normal');geo.deleteAttribute('uv');geo.clearGroups();geo.computeVertexNormals()
   border.geometry.dispose();border.geometry=new T.EdgesGeometry(geo,15)
  }
  return mesh
 }
 function mount(T,scene,height){
  const mat=new T.MeshStandardMaterial({color:0xeaeae7,roughness:.93,side:T.DoubleSide})
  const faded=mat.clone();faded.transparent=true;faded.opacity=.18;faded.depthWrite=false
  const line=new T.LineBasicMaterial({color:0xbabbb9})

  const group=new T.Group(),active=new Map(),cells=new Map()
  scene.add(group)
  let k75=null,pending75=false,retry75=0
  let revision=0,lastX=Infinity,lastZ=Infinity,lastScale,loaded=false
  const pnvz=typeof pnvzBuildings==="function"?pnvzBuildings(T,()=>{lastX=Infinity}):null
  const sites=new WeakMap(),styles=new WeakMap()
  const makeHouse=typeof pnvzHouses==='function'?pnvzHouses(T):null
  if(makeHouse)fetch('data/pnvz/houses.gz').then(r=>{
   if(!r.ok)throw Error('PNVZ '+r.status)
   return r.json()
  }).then(rows=>{
   if(rows.length!==types.h.length)throw Error('PNVZ footprint count')
   rows.forEach((row,i)=>{if(row)styles.set(types.h[i],row)})
   revision++;lastX=Infinity
  }).catch(err=>console.warn('PNVZ houses',err))

  function add(o){
   const site=pnvz?.match(o)
   if(site)sites.set(o,site)
   const key=Math.floor(o.a/100)*10000+Math.floor(o.b/100)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(o)
  }
  for(const o of types.h)add(o)

  fetch('data/panevezys_city.json').then(r=>r.json()).then(data=>{
   const [lat,lon]=data.center
   const convert=([x,z])=>TerrainBuilder.register(TerrainBuilder.project(lon+x/(111570*Math.cos(lat*Math.PI/180)),lat-z/111336))
   for(const rec of data.buildings){
    const p=rec.p.map(convert),xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
    const a=Math.min(...xs),b=Math.min(...zs),d=Math.max(...xs),e=Math.max(...zs)
    let best=5,match
    for(let i=Math.floor((a-5)/100);i<=Math.floor((a+5)/100);i++)for(let j=Math.floor((b-5)/100);j<=Math.floor((b+5)/100);j++)
    for(const o of cells.get(i*10000+j)||[]){
     const delta=Math.abs(o.a-a)+Math.abs(o.b-b)+Math.abs(o.d-d)+Math.abs(o.e-e)
     if(delta<best){best=delta;match=o}
    }
    const holes=(rec.holes||[]).map(r=>r.map(convert))
    const path=new Path2D()
    for(const ring of [p,...holes]){path.moveTo(...ring[0]);for(const pt of ring)path.lineTo(...pt);path.closePath()}
    const item={p,holes,path,a,b,d,e,id:rec.id,t:{...match?.t,...rec.t}}
    if(match){
     match.k75Site=isK75(match)
     Object.assign(match,item)
     if(holes.length)match.collisionPath=path
    }
    else add(item)
   }
   loaded=true;revision++;lastX=Infinity
  }).catch(err=>console.warn('OSM detail',err))
  function drop(o,m){group.remove(m);if(!m.isK75&&!m.isPNVZ)m.traverse(c=>c.geometry?.dispose());active.delete(o)}
  function show(camera,focus,dist,mult){
   if(!camera){for(const [o,m] of active)drop(o,m);lastX=Infinity;return}
   group.visible=!!buildingsOn&&(tour||dist<260)
   if(!group.visible)return
   const {x,y:z}=focus
   if(retry75&&performance.now()>=retry75){retry75=0;lastX=Infinity}
   if(Math.hypot(lastX-x,lastZ-z)>12||lastScale!==mult){
    lastX=x;lastZ=z;lastScale=mult
    const radius=245,keep=new Set()
    for(let i=Math.floor((x-radius-300)/100);i<=Math.floor((x+radius)/100);i++)
    for(let j=Math.floor((z-radius-300)/100);j<=Math.floor((z+radius)/100);j++)
    for(const o of cells.get(i*10000+j)||[]){
     if(o.d<x-radius||o.a>x+radius||o.e<z-radius||o.b>z+radius||o.p?.length<3)continue
     keep.add(o)
     const model=pnvz?.get(sites.get(o))
     const custom=!model&&isK75(o)
     if(custom&&!k75&&!pending75&&performance.now()>=retry75){
      pending75=true
      loadK75(T).then(asset=>{
       k75=asset;retry75=0
       lastX=Infinity
      }).catch(error=>{
       retry75=performance.now()+8000
       console.warn('Kniaudiškių g. 75',error)
      }).finally(()=>{pending75=false})
     }
     let m=active.get(o)
     if(m&&((model&&m!==model)||(custom&&k75&&!m.isK75))){drop(o,m);m=null}
     if(m&&m.rev!==revision){drop(o,m);m=null}
     if(!m){
      m=model||(custom&&k75?placeK75(T,o,k75):makeHouse?.(o,styles.get(o))||build(T,o,mat,line))
      m.rev=revision;m.base=m.material
      active.set(o,m);group.add(m)
     }
     m.position.y=m.isPNVZ?height(m.position.x,m.position.z):height((o.a+o.d)/2,(o.b+o.e)/2)
    }
    for(const [o,m] of active)if(!keep.has(o))drop(o,m)
    pnvz?.sweep()
   }
   const darkness=typeof env==='undefined'?0:(env.night||0)
   const dusk=T.MathUtils.smoothstep(darkness,.15,.85)
   for(const [o,m] of active){
    let hide=false
    const dx=camera.position.x-x,dz=camera.position.z-z
    if(o.path&&!tour&&dist<95&&o.a<=Math.max(x,x+dx)&&o.d>=Math.min(x,x+dx)&&o.b<=Math.max(z,z+dz)&&o.e>=Math.min(z,z+dz))
     for(let t=.05;t<1&&!hide;t+=.05)hide=detector.isPointInPath(o.path,x+dx*t,z+dz*t,'evenodd')
    // Preserve the GLB's per-group textures when the camera crosses the building.
    if(m.isPNVZ){m.visible=!hide;continue}
    if(k75&&m.isK75&&hide){
     m.base.faded??=m.base.map(base=>{
      const transparent=base.clone()
      transparent.transparent=true;transparent.opacity=.25;transparent.depthWrite=false
      return transparent
     })
     m.material=m.base.faded
    }else m.material=hide?faded:m.base
    if(m.isK75){
     const windows=m.material.windows??=m.material.filter(mat=>mat.userData.power)
     for(const mat of windows)mat.emissiveIntensity=dusk*mat.userData.power
    }
    for(const child of m.children)child.visible=!hide
   }
  }
  return {show,update:()=>loaded,stats:()=>({loaded,visible:group.visible,buildings:active.size,k75:!!k75,k75Placed:k75?[...active.values()].filter(m=>m.isK75).length:0})}
 }
 return {info,build,mount}
})()
