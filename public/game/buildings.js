function cityObjects(T,scene,height,osmCity){
 let osmActive=false
 const model92=maxima92(T,height)
 const skins34=new Map()
 const signMaterial=buildingSigns(T)
 const structures=types.h.filter(o=>!(o.p[0][0]==90.1&&o.p[0][1]==139.9))
 for(let [p,t] of [[[[91.8, 93.4], [105.3, 99.0], [103.3, 107.4], [104.3, 130.1], [105.0, 139.0], [90.1, 139.9], [88.6, 105.7], [91.8, 93.4]], {"building:levels": "14"}], [[[78.3, 70.1], [66.1, 95.8], [88.6, 105.7], [91.8, 93.4], [105.3, 99.0], [103.3, 107.4], [104.3, 130.1], [115.0, 129.2], [113.4, 88.2], [78.3, 70.1]], {"building:levels": "2"}]]){
 const path=new Path2D();for(let point of p)path.lineTo(...point);path.closePath()
 structures.push({p,t,path,a:66,b:70,d:115,e:140})
 }
 structures.push(...autoservisasScenery())
 const block=new T.Group();scene.add(block)
 const byZone=new Map(),residents=new Map()
 for(let o of structures){
 for(let i=Math.floor(o.a/60);i<=Math.floor(o.d/60);i++)for(let j=Math.floor(o.b/60);j<=Math.floor(o.e/60);j++){
 let id=i*10000+j;if(!byZone.has(id))byZone.set(id,[]);byZone.get(id).push(o)
 }}
 let prevAngle=Infinity,wasTour=null
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384
 const c=canvas.getContext('2d'),rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 rect(0,0,384,384,'#fffdf7')
 if(photos.concrete_wall_004){c.globalAlpha=.21;c.drawImage(photos.concrete_wall_004,0,0,384,384);c.globalAlpha=1}
 for(let y of [0,11,363,378])rect(0,y,384,5,y%2?'#fffefa':'#c6bfb2')
 rect(69,62,256,266,'#53423340');rect(73,48,238,262,'#fffdf4')
 rect(80,57,224,248,'#998c78');rect(85,62,214,238,'#eee9df')
 const ref=c.createLinearGradient(0,70,0,292)
 ref.addColorStop(0,'#8a9ba5');ref.addColorStop(.4,'#526575');ref.addColorStop(1,'#293746')
 rect(94,71,196,217,ref)
 rect(94,71,196,14,'#18262f66');rect(94,71,9,217,'#14293352')
 rect(106,84,38,195,'#d7e3dd22');rect(150,84,9,195,'#fcebd920')
 for(let x of [154,222])rect(x,70,7,220,'#e7e5df')
 rect(91,132,203,8,'#f6efe0');rect(62,305,260,15,'#beb6a8');rect(59,300,266,10,'#fffef3')
 rect(61,41,262,12,'#c7bfad');rect(58,36,268,9,'#fffef8')
 const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping
 let prevX=Infinity,prevY=Infinity,oldAmp,mode
 const seams=document.createElement('canvas');seams.width=seams.height=256
 const pen=seams.getContext('2d');pen.fillStyle='#faf9f8';pen.fillRect(0,0,256,256)
 if(photos.concrete_wall_004){pen.globalAlpha=.13;pen.drawImage(photos.concrete_wall_004,0,0,256,256);pen.globalAlpha=1}
 for(let k=0;k<256;k+=32){pen.fillStyle='#23171439';pen.fillRect(k,0,2,256);pen.fillStyle='#ffffff';pen.fillRect(k+2,0,1,256)}
 const metal=new T.CanvasTexture(seams);metal.wrapS=metal.wrapT=T.RepeatWrapping;metal.colorSpace=T.SRGBColorSpace
 const roofMat=new T.MeshStandardMaterial({map:metal,vertexColors:true,side:T.DoubleSide,roughness:.82})
 const wallMat=new T.MeshLambertMaterial({map:tx,vertexColors:true,side:T.DoubleSide})
 const windowPower={value:0},elevation=elevationLibrary(T,windowPower)
 wallMat.onBeforeCompile=shader=>{
 shader.uniforms.windowPower=windowPower
 shader.fragmentShader='uniform float windowPower;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat litPane=step(.49,fract(sin(dot(floor(vMapUv)+floor(vColor.rg*37.),vec2(23.8,11.67)))*1823.23)); totalEmissiveRadiance+=vec3(.85,.51,.19)*litPane*windowPower*(1.0-smoothstep(.15,.43,diffuseColor.r));')
 }
 const see=[wallMat.clone(),roofMat.clone()]
 see.forEach(m=>{m.transparent=true;m.opacity=.14;m.depthWrite=false})
 const ramygalosSolid=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
 const ramygalosFaded=ramygalosSolid.clone()
 ramygalosFaded.transparent=true;ramygalosFaded.opacity=.14;ramygalosFaded.depthWrite=false
 const autoservisasSolid=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82})
 const autoservisasFaded=autoservisasSolid.clone()
 autoservisasFaded.transparent=true;autoservisasFaded.opacity=.14;autoservisasFaded.depthWrite=false
 function rebuild(cx,cy,mult){
 const heightChanged=oldAmp!==mult
 prevX=cx;prevY=cy;oldAmp=mult;mode=buildingsOn
 let needed=new Set(),radius=tour?228:Math.max(87,range*W/H*1.14+26),lead=tour?0:clip(20+car.v*.88,-10,52)
 const angle=-Math.PI/2-azimuth,fx=cx+Math.cos(angle)*lead,fy=cy+Math.sin(angle)*lead
 if(car)for(let i=Math.floor((fx-radius)/60);i<=Math.floor((fx+radius)/60);i++)for(let j=Math.floor((fy-radius)/60);j<=Math.floor((fy+radius)/60);j++){
 for(let o of byZone.get(i*10000+j)||[])if(o.a<fx+radius&&o.d>fx-radius&&o.b<fy+radius&&o.e>fy-radius&&!behind39((o.a+o.d)/2,(o.b+o.e)/2,48+Math.hypot(o.d-o.a,o.e-o.b)/2))if(!osmActive||!osmCity.contains((o.a+o.d)/2,(o.b+o.e)/2))needed.add(o)
 }
 for(let [o,child] of residents)if(!needed.has(o)||heightChanged&&child.userData.terrainModel){block.remove(child);child.geometry.dispose();residents.delete(o)}
 prevAngle=azimuth;wasTour=tour
 for(let o of needed){
 if(residents.has(o))continue
 let t=o.t||{},level=parseInt(t['building:levels']),high=parseFloat(t.height)
 if(o.site92){
  const obj=model92(o)
  obj.userData={o,solid:obj.material}
  residents.set(o,obj);block.add(obj)
  continue
 }
 const site=autoservisasData[o.autoservisas||o.p[0].join(',')]
 if(site){
  const obj=autoservisasModel(T,site,height,autoservisasSolid)
  obj.userData={o,solid:autoservisasSolid,faded:autoservisasFaded,terrainModel:true}
  residents.set(o,obj);block.add(obj)
  continue
 }
 let p=o.p.slice(0,-1).filter(([x,y],i)=>!i||x!=o.p[i-1][0]||y!=o.p[i-1][1])
 if(p.length<3)continue
 const footprint=p[0].join(',')
 if(footprint===ramygalos65Footprint||o.apartment){
  const obj=ramygalos65Model(T,o.p,height,ramygalosSolid,o.apartment)
  if(obj){
   obj.userData={o,solid:ramygalosSolid,faded:ramygalosFaded}
   residents.set(o,obj);block.add(obj)
   continue
  }
 }
 const neighbour=ramygalos65Neighbours.has(footprint)
 if(mode==2&&!high&&!level&&!neighbour)continue
 const profile=neighbour?['block',5,15.2]:profile34(o,p,t),kind=profile?.[0]
 const seed=Math.abs(Math.floor(o.a*12+o.e*32)),ap=t.building=='apartments'||kind==='block'||kind==='tower',garage=/garage|shed|roof/.test(t.building),north=o.a>104&&o.a<215&&o.b>43&&o.b<58,west=o.a>103&&o.a<108&&o.b>138&&o.b<202,pitch=kind==='house'||north||west||/gabled|hipped/.test(t['roof:shape']||'')
 level=clip(north?3:level||Math.round(high/3.3)||(garage?1:ap?5:Math.min(o.d-o.a,o.e-o.b)<9?1:2),1,22)
 if(profile){
  level=profile[1];high=profile[2]
  if(!skins34.has(kind))skins34.set(kind,facade34(T,kind))
 }
 const ref=!profile&&elevations18.get(o.a+','+o.b),style=ref?.[0]
 if(ref)high=ref[1]+ref[2]
 const rise=ref?ref[2]:pitch?parseFloat(t['roof:height'])||2.4:0
 const base=p.map(([x,y])=>height(x,y)),bottom=Math.min(...base)-.6
 const top=base.reduce((a,b)=>a+b)/base.length+clip(high||level*3.22+rise,2.4,88)-rise
 const facade=new T.Color(north?(o.a>155&&o.a<177?0x9b8270:o.a>177&&o.a<201?0xf9e0bc:0xf1dfc7):west?0xf9ebe0:[0xe5d6b8,0xe6ded0,0xd4c7b3,0xe5c09f,0xcacdd0][seed%5])
 let roof=new T.Color(north?(o.a>138&&o.a<159?0x606572:0xb35051):west?0xbc5056:pitch?[0xac5140,0xaf6251,0x865047][seed%3]:[0x778389,0x6a737c,0x8c8981][seed%3])
 if(ref)roof.setHex(ref[3])
 const reverse=p.reduce((q,[x,z],i)=>{let [u,v]=p[(i+1)%p.length];return q+x*v-z*u},0)>0
 const positions=[],colors=[],uv=[]
 const vertex=(x,y,z,u,v,col)=>{positions.push(x,y,z);uv.push(u,v);colors.push(col.r,col.g,col.b)}
 let longest=0,dx=1,dy=0
 for(let j=0;j<p.length;j++){
 let [x,y]=p[j],[u,v]=p[(j+1)%p.length],length=Math.hypot(x-u,y-v),rep=Math.max(1,Math.round(length/3))
 if(length>longest){longest=length;dx=(u-x)/length;dy=(v-y)/length}
 if(kind==='fuel')continue
 if(kind){
  const repeats=['shop','market'].includes(kind)?1:Math.max(1,Math.round(length/(kind==='garage'?13:12)))
  for(let i of [0,1,2,2,1,3])vertex(i%2?u:x,i>1?top:bottom,i%2?v:y,(reverse?1-i%2:i%2)*repeats,i>1?level:0,facade)
 }else if(ref){
 let repeats=cityStyles[style]?Math.max(.055,length/cityStyles[style][1]):style==='mall'&&length<24?.12:style.endsWith('flats')?Math.max(.18,Math.round(length/34)||length/34):style==='bank'?Math.max(.15,length/23):1
 for(let i of [0,1,2,2,1,3])vertex(i%2?u:x,i>1?top:bottom,i%2?v:y,(reverse?1-i%2:i%2)*repeats,i>1?1:0,facade)
 }else for(let i of [0,1,2,2,1,3])vertex(i%2?u:x,i>1?top:bottom,i%2?v:y,i%2?rep:0,i>1?level:(bottom-Math.min(...base))/3,facade)
 }
 const count=positions.length/3,poly=p.map(([x,y])=>new T.Vector2(x,y)),tr=T.ShapeUtils.triangulateShape(poly,[])
 if(ap&&!ref&&longest>=17&&level>=3){
 // Projecting balconies on the long sides, sharing roof material and buffers.
 for(let j=0;j<p.length;j++){
  const [x,z]=p[j],[u,v]=p[(j+1)%p.length],len=Math.hypot(u-x,v-z)
  if(len<longest*.8)continue
  const dx=(u-x)/len,dz=(v-z)/len,sign=reverse?1:-1
  const floors=Math.min(level,16),col=new T.Color(seed%2?0xa38c73:0x9ca7a9)
  for(let d=5;d<len-2;d+=9)for(let k=1;k<floors;k++){
   const h=bottom+.5+(top-bottom-.5)*k/level
   const pt=(a,b,c)=>[x+dx*(d+a)+dz*b*sign,h+c,z+dz*(d+a)-dx*b*sign]
   for(const quad of [[pt(-1.48,0,0),pt(1.48,0,0),pt(1.48,1,0),pt(-1.48,1,0)],[pt(-1.48,1,0),pt(1.48,1,0),pt(1.48,1,1),pt(-1.48,1,1)]]){
    for(const i of [0,1,2,0,2,3])vertex(...quad[i],.1,.1,col)
   }
  }
 }
}
if(ref){dx=Math.cos(ref[4]);dy=Math.sin(ref[4])}
 let perp=p.map(([x,y])=>dx*y-dy*x),lo=Math.min(...perp),hi=Math.max(...perp),mid=(lo+hi)/2
 for(let tri of tr){
 let points=tri.map(i=>[...p[i],perp[i]-mid])
 for(let dir of rise?[-1,1]:[1]){
 let a=[]
 if(!rise)a=points
 else for(let j=0;j<3;j++){
 let v=points[j],w=points[(j+1)%3]
 if(v[2]*dir>=0)a.push(v)
 if(v[2]*w[2]<0){let s=v[2]/(v[2]-w[2]);a.push([v[0]+s*(w[0]-v[0]),v[1]+s*(w[1]-v[1]),0])}
 }
 for(let j=2;j<a.length;j++)for(let [x,y,q] of [a[0],a[j-1],a[j]])vertex(x,top+rise*(1-Math.abs(q)/Math.max(.1,hi-mid)),y,(x*dx+y*dy)/5,q/5,roof)
 }}
 if(rise)for(let j=0;j<p.length;j++){
 let i=(j+1)%p.length,s1=perp[j]-mid,s2=perp[i]-mid
 let a=p[j],b=p[i],at=s=>top+rise*(1-Math.abs(s)/Math.max(.1,hi-mid))
 let seq=[[...a,s1]];if(s1*s2<0)seq.push([a[0]+(b[0]-a[0])*s1/(s1-s2),a[1]+(b[1]-a[1])*s1/(s1-s2),0]);seq.push([...b,s2])
 for(let j=1;j<seq.length;j++)for(let i of [0,1,2,2,1,3]){let [x,y,s]=seq[j-1+i%2];vertex(x,i>1?at(s):top,y,0,0,facade)}
 }
 // Elektros g. Keep the dormer faces and glazing in the existing roof draw call.
 if(style==='brick'||style==='twins'){
  const [a,b]=p.map((a,i)=>[a,p[(i+1)%p.length]]).find(([a,b])=>Math.min(a[1],b[1])>62&&Math.abs(a[0]-b[0])>8)
  const point=(t,inset,h)=>[a[0]+(b[0]-a[0])*t-dy*inset,top+h,a[1]+(b[1]-a[1])*t+dx*inset]
  function face(color,...pts){
   const tint=new T.Color(color)
   for(const i of pts.length===3?[0,1,2]:[0,1,2,0,2,3])vertex(...pts[i],.06,.5,tint)
  }
  if(style==='brick'){
   // Follow the same oblique roof plane as the main building.
   for(let j=0;j<8;j++){
    const pane=(w,d,lift,c)=>{
     const pts=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>{
      let [x,,z]=point((j+1)/9+u/Math.hypot(b[0]-a[0],b[1]-a[1]),-3.8+v,0)
      return [x,top+rise*(1-Math.abs(dx*z-dy*x-mid)/(hi-mid))+lift,z]
     })
     face(c,...pts)
    }
    pane(.61,1.15,.06,0x353c47)
    pane(.51,1.04,.09,0xb7c7d2)
    pane(.51,.045,.12,0x555d68)
   }
  }else{
   for(const t of [.26,.74]){
    const pt=(u,h,d=.65)=>point(t+u/Math.hypot(b[0]-a[0],b[1]-a[1]),d,h)
    face(0xeee1c5,pt(-2.65,.4),pt(2.65,.4),pt(0,2.95))
    for(const side of [-1,1]){
     face(0x535661,pt(0,3,.8),pt(2.85*side,.35,.8),pt(2.85*side,.35,-8),pt(0,3,-8))
     face(0xeee1c5,pt(2.65*side,.46),pt(2.65*side,.46,-2),pt(2.65*side,-.2,-2),pt(2.65*side,-.2))
    }
   }
  }
 }
 const signs=[]
 if(kind==='fuel'||kind==='tower'||kind==='market'){
  const box=(x,z,y,w,d,h,c)=>{
   const col=new T.Color(c)
   for(const f of [[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6],[4,5,7,6]])
   for(const i of [0,1,2,0,2,3]){
    const n=f[i];vertex(x+((n&1)-.5)*w,y+(n>>2)*h,z+(((n>>1)&1)-.5)*d,.1,.1,col)
   }
  }
  const cx=(o.a+o.d)/2,cz=(o.b+o.e)/2
  if(kind==='fuel'){
   box(cx,cz,top-.62,o.d-o.a,o.e-o.b,.48,0xb73230)
   box(cx,cz,top-.15,o.d-o.a,o.e-o.b,.17,0xeae2cd)
   for(const i of [-1,1])for(const j of [-1,1]){
    const x=cx+i*2.7,z=cz+j*5
    box(x,z,bottom,.46,.46,top-bottom,0xbcbab1)
    box(x,z+1,bottom,1,1,2.4,0xba3432)
    box(x,z+1,bottom+1.6,1.04,1.04,.5,0x354046)
   }
  }else if(kind==='tower')box(cx,cz,top,7,6,2.6,0xb3ab97)
  else for(let i=-3;i<=3;i++)box(cx+i*3,cz,top,2.6,14,.15,0x374658)
 }
 if(ref)landmarkDetails(T,style,p,top,reverse,vertex,o,signs)
 const geo=new T.BufferGeometry()
 const end=positions.length/3,materials=[kind?skins34.get(kind):ref?elevation(style):wallMat,roofMat]
 geo.addGroup(0,count,0);geo.addGroup(count,end-count,1)
 for(let [text,f,y,w,h] of signs){
  geo.addGroup(positions.length/3,6,materials.length);materials.push(signMaterial(text))
  for(let i of [0,1,2,2,1,3]){
   let u=i%2,v=Number(i>1),[x,z]=f((u-.5)*w,0)
   vertex(x,y+(v-.5)*h,z,u,v,new T.Color(0xffffff))
  }
 }
 for(let [name,v,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(v,n))
 geo.computeVertexNormals()
 let obj=new T.Mesh(geo,materials);obj.castShadow=true;obj.receiveShadow=true;obj.userData={o,solid:obj.material};residents.set(o,obj);block.add(obj)
 }}
 return function(camera,car,dist,mult,active=false){
 if(active!==osmActive){osmActive=active;prevX=Infinity}
 if(!camera){for(let child of block.children)child.geometry.dispose();block.clear();residents.clear();prevX=Infinity;return}
 windowPower.value=tour?0:env.night
 block.visible=!!buildingsOn&&(tour||dist<260)
 if(!block.visible)return
 if(!Number.isFinite(prevX)||wasTour!==tour||Math.abs(azimuth-prevAngle)>.24||Math.hypot(prevX-car.x,prevY-car.y)>12||mult!=oldAmp||mode!=buildingsOn)rebuild(car.x,car.y,mult)
 let dx=camera.position.x-car.x,dy=camera.position.z-car.y
 for(let child of block.children){
 let {o,solid,faded}=child.userData,hide=false
 if(o.path&&!tour&&dist<95&&o.a<Math.max(car.x,camera.position.x)+2&&o.d>Math.min(car.x,camera.position.x)-2&&o.b<Math.max(car.y,camera.position.z)+2&&o.e>Math.min(car.y,camera.position.z)-2)
 for(let s=.04;s<1&&!hide;s+=.055)hide=detector.isPointInPath(o.path,car.x+dx*s,car.y+dy*s)
 child.material=hide?(faded||(o.site92?model92.faded:see)):solid
 }
 }
}
