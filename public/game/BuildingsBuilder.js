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
  const siteMaterial=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82})
  const group=new T.Group(),active=new Map(),cells=new Map()
  scene.add(group)
  let revision=0,lastX=Infinity,lastZ=Infinity,lastScale,loaded=false
  function add(o){
   const key=Math.floor(o.a/100)*10000+Math.floor(o.b/100)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(o)
  }
  for(const o of types.h)add(o)
  for(const o of autoservisasScenery())add(o)
  fetch('/data/panevezys_city.json').then(r=>r.json()).then(data=>{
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
     if(!match.t?.building&&match.apartment)item.t.building='apartments'
     Object.assign(match,item)
     if(holes.length)match.collisionPath=path
    }
    else add(item)
   }
   loaded=true;revision++;lastX=Infinity
  }).catch(err=>console.warn('OSM detail',err))
  function drop(o,m){group.remove(m);m.traverse(c=>c.geometry?.dispose());active.delete(o)}
  function show(camera,focus,dist,mult){
   if(!camera){for(const [o,m] of active)drop(o,m);lastX=Infinity;return}
   group.visible=!!buildingsOn&&(tour||dist<260)
   if(!group.visible)return
   const {x,y:z}=focus
   if(Math.hypot(lastX-x,lastZ-z)>12||lastScale!==mult){
    lastX=x;lastZ=z;lastScale=mult
    const radius=245,keep=new Set()
    for(let i=Math.floor((x-radius-300)/100);i<=Math.floor((x+radius)/100);i++)
    for(let j=Math.floor((z-radius-300)/100);j<=Math.floor((z+radius)/100);j++)
    for(const o of cells.get(i*10000+j)||[]){
     if(o.d<x-radius||o.a>x+radius||o.e<z-radius||o.b>z+radius||o.p?.length<3)continue
     keep.add(o)
     let m=active.get(o)
     if(m&&m.rev!==revision){drop(o,m);m=null}
     const site=autoservisasData[o.autoservisas||o.p[0].join(',')]
     if(m&&site&&m.amp!==mult){drop(o,m);m=null}
     if(!m){
      m=site?autoservisasModel(T,site,height,siteMaterial):build(T,o,mat,line)
      if(site)m.userData=info(o.t)
      m.rev=revision;m.amp=mult;m.base=m.material
      active.set(o,m);group.add(m)
     }
     if(!site)m.position.y=height((o.a+o.d)/2,(o.b+o.e)/2)
    }
    for(const [o,m] of active)if(!keep.has(o))drop(o,m)
   }
   for(const [o,m] of active){
    let hide=false
    const dx=camera.position.x-x,dz=camera.position.z-z
    if(o.path&&!tour&&dist<95&&o.a<=Math.max(x,x+dx)&&o.d>=Math.min(x,x+dx)&&o.b<=Math.max(z,z+dz)&&o.e>=Math.min(z,z+dz))
     for(let t=.05;t<1&&!hide;t+=.05)hide=detector.isPointInPath(o.path,x+dx*t,z+dz*t,'evenodd')
    m.material=hide?faded:m.base
    for(const child of m.children)child.visible=!hide
   }
  }
  return {show,update:()=>loaded,stats:()=>({loaded,visible:group.visible,buildings:active.size})}
 }
 return {info,build,mount}
})()
