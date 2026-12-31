function sidewalkLife(T,scene,height){
 const anchor=new T.Vector3(),tmp=new T.Object3D(),color=new T.Color(),groups=[]
 function batch(geometry,material,n){
  const m=new T.InstancedMesh(geometry,material,n)
  m.count=0;m.frustumCulled=false;groups.push(m);scene.add(m);return m
 }
 const cube=new T.BoxGeometry(),lenses=batch(cube,new T.MeshBasicMaterial(),360)
 const poles=batch(new T.CylinderGeometry(.39,.55,1,10),new T.MeshLambertMaterial(),600)
 const glass=batch(new T.SphereGeometry(.5,12,8),new T.MeshBasicMaterial(),520)
 const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=96
 const pen=haloCanvas.getContext('2d'),shine=pen.createRadialGradient(48,48,0,48,48,48)
 for(let [r,c] of [[0,'#fffbd9'],[.11,'#ffb729fa'],[.27,'#ff7902aa'],[.55,'#ff740038'],[1,'#ff600000']])shine.addColorStop(r,c)
 pen.fillStyle=shine;pen.fillRect(0,0,96,96)
 const halo=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),200)
 const clock={value:0}
 const people=peopleData.map(([data,ids])=>{
  let geo=new T.BufferGeometry(),pts=[],rgb=[]
  for(let i=0;i<data.length;i+=5){
   let x=data[i]/1000,y=data[i+1]/1000,z=data[i+2]/1000
   if(Math.abs(x)>.3&&y<1.17){y-=(Math.abs(x)-.3)*.84;x=Math.sign(x)*(.3+(Math.abs(x)-.3)*.12)}
   pts.push(x*.84,y,z*.81)
   color.setHex(peoplePalette[(data[i+4]>>9)*16+(data[i+3]>>12)])
   rgb.push(color.r,color.g,color.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ids);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   s.uniforms.walkTime=clock
   s.vertexShader='attribute float stride33; uniform float walkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float swing=stride33*sin(walkTime*6.8+float(gl_InstanceID)*2.34)*sign(position.x)*smoothstep(.65,.98,abs(instanceMatrix[1].y));
    transformed.z+=swing*max(0.,.49-position.y)*.45;
    transformed.y+=.023*abs(swing)*smoothstep(.6,1.0,position.y);transformed.y+=max(0.,swing)*max(0.,.44-position.y)*.13;
    if(abs(position.x)>.23 && position.y<1.07)transformed.z-=swing*.13;`)
  }
  geo.setAttribute('stride33',new T.InstancedBufferAttribute(new Float32Array(64).fill(1),1));return batch(geo,mat,64)
 })
 const cycle=cyclists303(T,batch,put,height)
 const stains=[],stain=batch(new T.CircleGeometry(1,21),new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),96)
 const fade=new T.InstancedBufferAttribute(new Float32Array(96),1)
 stain.geometry.setAttribute('fade303',fade)
 stain.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float fade303; varying float opacity303;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nopacity303=fade303;')
  shader.fragmentShader='varying float opacity303;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=opacity303;\n#include <opaque_fragment>')
 }
 const falls=falls299(put,height,(x,z,t,f)=>{
  if(stains.length>=32)stains.shift()
  stains.push({x,z,t,f})
 })
 const variants=[],files=["ped01_m_smoke.glb","ped02_f_hips.glb","ped03_m_swag.glb","ped04_f_walk.glb","ped05_m_pocket.glb","ped06_f_old.glb","ped07_m_old.glb","ped08_m_brisk.glb","ped09_f_look.glb","ped10_m_smoke.glb","ped11_m_walk.glb","ped12_f_pocket.glb","ped13_m_swag.glb","ped14_f_smoke.glb","ped15_m_drunk.glb","ped16_f_phone.glb","ped17_m_look.glb","ped18_f_hips.glb","ped19_m_phone.glb","ped20_f_old.glb"]
 files.forEach(async(file,i)=>{
  try{
   const res=await fetch('/game/peds/'+file)
   if(!res.ok)throw Error(res.status)
   variants[i]=pedestrianGLB(T,await res.arrayBuffer(),batch)
  }catch(e){console.warn('Pedestrian fallback',file,e)}
 })
 function choose(seed,waiting=false){
  const m=variants[seed%files.length]
  return m?(waiting?m.idle:m.walk):people[seed%3]
 }
 const signsAndPeople=roadside(T,batch,put,height,poles,people,lenses,falls,choose)
 function glow(beam){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const g=canvas.getContext('2d')
  for(let i=0;i<128;i++){
   let f=i/128,w=beam?9+f*54:64
   let grad=g.createLinearGradient(64-w,0,64+w,0)
   for(let p of [0,.5,1])grad.addColorStop(p,p===.5?'white':'transparent')
   g.fillStyle=grad;g.globalAlpha=beam?Math.pow(1-f,1.4):Math.sin(f*Math.PI)**1.4;g.fillRect(0,i,128,1)
  }
  let geo=new T.PlaneGeometry();geo.rotateX(-Math.PI/2)
  return batch(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),180)
 }
 const beams=glow(true)
 function put(m,x,y,z,w,h,d,a,c,pitch=0){
  if(m.count>=m.instanceMatrix.count)return
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(-pitch,a,0,'YXZ');tmp.updateMatrix()
  m.setMatrixAt(m.count,tmp.matrix)
  if(c!==undefined)m.setColorAt(m.count,color.setHex(c))
  m.count++
 }
 let ox=Infinity,oz=Infinity,walks=[]
 function populate(x,z){
  ox=x;oz=z;walks=[]
  for(let o of routes){
   if(o.k==='s'||o.a>x+140||o.d<x-140||o.b>z+140||o.e<z-140||o.t.junction==='roundabout'||o.t.sidewalk==='no'||/_link$/.test(o.t.highway))continue
   for(let side of o.direction&&o.k==='m'?[o.direction]:[-1,1]){
    let offset=sidewalkOffset(o)*side
    function point(t){
     let s=o.segs.find(q=>q.start+q.l>=t)||o.segs.at(-1),d=t-s.start
     let u=s.x+s.dx*d-s.dy*offset,v=s.y+s.dy*d+s.dx*offset
     if(side===1&&o.bays?.some(p=>Math.hypot(p.x-u,p.z-v)<3.8)){u-=s.dy*2.35;v+=s.dx*2.35}
     return [u,v,s]
    }
    function clear(u,v){
     if(surface(u,v,true)<0)return false
     for(let q of cells.get(cell(u,v))||[])if(q.segs){
      detector.lineWidth=q.width+(q===o?.25:1.6)
      if(detector.isPointInStroke(q.path,u,v))return false
     }
     return true
    }
    for(let d=9;d<o.length-6;d+=o.k==='m'?26:36){
     let [u,v,s]=point(d)
     if(Math.hypot(u-x,v-z)>138)continue
     let a=Math.max(5,d-9),b=Math.min(o.length-5,d+14)
     for(let k=a;k<=b;k+=1.75){
      let [px,pz]=point(k)
      if(!clear(px,pz)){if(k<d)a=k+2;else{b=k-2;break}}
     }
     if(b-a>7&&clear(u,v))walks.push({point,a,b,key:u+','+v,seed:Math.abs(Math.floor(u*17+v*11))})
    }
   }
  }
 }
 return (focus,cars)=>{
  const x=focus.x,z=focus.y,night=tour?0:Math.min(1,env.night+.3*env.wet)
  if(Math.hypot(x-ox,z-oz)>25){populate(x,z)
  }
  glass.material.color.setScalar(fx36.bloom?1+night*1.65:1)
  clock.value=env.elapsed
  for(let m of groups)m.count=0
  const stats=hud296.data;stats.props=stats.lamps=stats.signs=0
  falls.begin(cars)
  roadImpact46.begin("props",car.x,car.y)
  signsAndPeople(focus,cars)
  beams.material.opacity=.07+.27*night
  for(let {point,a,b,key,seed} of walks){
   const age=env.elapsed+seed,wait=seed%4===0?2.4:0
   let len=b-a,t=(Math.floor(age/19)*(19-wait)+Math.min(age%19,19-wait))*(.94+seed%7*.105)%(2*len)
   const [u,v,s]=point(a+(t<len?t:2*len-t))
   if(Math.hypot(u-x,v-z)>78)continue
   if(seed%6===0&&len>13){
    const phase=(env.elapsed*3.65+seed)%(2*len)
    const [cx,cz,seg]=point(a+(phase<len?phase:2*len-phase))
    cycle(cx,cz,Math.atan2(seg.dx,seg.dy)+(phase<len?0:Math.PI),env.elapsed*8+seed)
    continue
   }
   let scale=.93+.025*(seed%6)
   const model=choose(seed,wait&&age%19>17),stride=model.geometry.attributes.stride33
   if(stride&&model.count<64){stride.setX(model.count,wait&&age%19>17?0:1);stride.needsUpdate=true}
   falls.walk(key,model,u,v,scale,Math.atan2(s.dx,s.dy)+(t<len?0:Math.PI))
  }
  falls.finish()
  for(let i=stains.length-1;i>=0;i--){
   const {x:u,z:v,t,f}=stains[i],age=env.elapsed-t
   if(age>18||age<0){stains.splice(i,1);continue}
   const r=(.36+.39*f)*Math.min(1,age*1.6)
   fade.array.fill(Math.min(1,(18-age)/3),stain.count,stain.count+3)
   fade.needsUpdate=true
   for(const j of [0,.45,-.48])put(stain,u+j*r,height(u,v)+.048,v+j*j*r,r*(j?.57:1),r*(j?.45:.74),1,t,0x821f2a,Math.PI/2)
  }
  if(!tour&&car.indicator&&car.clickPhase%2===0){
   const dx=Math.cos(car.a),dz=Math.sin(car.a)
   for(const end of [-1,1])put(halo,car.x+dx*end*2-dz*car.indicator*.7,height(car.x,car.y)+.79,car.y+dz*end*2+dx*car.indicator*.7,1.15,1.15,1,0,undefined,Math.PI/2)
  }
  function dipped(x,z,a){
   const dx=Math.cos(a),dz=Math.sin(a),u=x+dx*6,v=z+dz*6
   put(beams,u,height(u,v)+.08,v,5,1,9,Math.PI/2-a,0xffedd0,Math.atan((height(u+dx*4.5,v+dz*4.5)-height(u-dx*4.5,v-dz*4.5))/9))
  }
  if(!tour&&vehicle56.lit()&&!car.flip)dipped(car.x,car.y,car.a)
  for(const c of cars){
   if(c.flags56!==undefined){
    if(c.flags56&1)dipped(c.x,c.z,c.a)
    if(!c.indicator)continue
   }
   if(c.parking===2||Math.hypot(c.x-x,c.z-z)>85)continue
   const lit=c.flags56===undefined&&(night>.03||c.parking===3||c.parking===4)
   const signal=c.wreck?env.elapsed%.8<.4:!!c.indicator&&env.elapsed%.7<.35
   if(!signal&&!lit)continue
   const a=c.angle,dx=Math.sin(a),dz=Math.cos(a)
   const front=[2.01,2.12,1.85,2.31,2.08,2.42,2.56,5.27][c.i]??2.04,rear=[2.04,1.95,1.78,1.86,2.16,2.46,2.65,5.27][c.i]??2.05
   for(const side of [-1,1])for(const end of [-1,1]){
    const amber=signal&&(c.wreck||side===-c.indicator)
    if(!amber&&!lit)continue
    const l=end>0?front:-rear
    anchor.set(side*.59,.66,l)
    if(c.body299)anchor.applyMatrix4(c.body299)
    else anchor.set(c.x+dx*l+dz*side*.59,height(c.x,c.z)+.73,c.z+dz*l-dx*side*.59)
    const {x:u,y:h,z:v}=anchor
    if(amber)put(halo,u,h+.04,v,1.25,1.25,1,0,undefined,Math.PI/2)
    if(c.body299){
     tmp.position.set(side*.59,.66,l);tmp.scale.set(.31,.123,.115);tmp.rotation.set(0,0,0);tmp.updateMatrix()
     tmp.matrix.premultiply(c.body299)
     if(glass.count<glass.instanceMatrix.count){
      glass.setMatrixAt(glass.count,tmp.matrix)
      glass.setColorAt(glass.count++,color.setHex(amber?0xff940a:end>0?0xfff5dc:0xff3218))
     }
    }
    if(end<0||!lit||c.air>.12||Math.abs(c.roll||0)>.45)continue
    const p=u+dx*6,q=v+dz*6
    put(beams,p,height(p,q)+.09,q,5.6,1,12,a,0xffe6a8,Math.atan((height(p+dx*6,q+dz*6)-height(p-dx*6,q-dz*6))/12))
   }
  }
  stats.people=people.reduce((n,m)=>n+m.count,0)
  variants.forEach((m,i)=>{
   stats.people+=m.walk.count+m.idle.count
   if(m.walk.count)m.pose(clock.value+i*.137)
  })
  for(let m of groups){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}

// These GLBs contain rigid parts, vertex colours and linear rotation/translation tracks.
// Merge parts into one instanced draw per visible model, sharing its pose across walkers.
function pedestrianGLB(T,buffer,batch){
 const bytes=new DataView(buffer),size=bytes.getUint32(12,true)
 if(bytes.getUint32(0,true)!==0x46546c67)throw Error('Invalid pedestrian GLB')
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)))
 function read(i){
  const a=g.accessors[i],b=g.bufferViews[a.bufferView]
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new Type(buffer,28+size+(b.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
 }
 const nodes=g.nodes.map(n=>{
  const o=new T.Object3D()
  if(n.translation)o.position.fromArray(n.translation)
  if(n.rotation)o.quaternion.fromArray(n.rotation)
  if(n.scale)o.scale.fromArray(n.scale)
  return o
 })
 const parts=[],indices=[],colors=[]
 g.nodes.forEach((n,i)=>{
  for(const child of n.children||[])nodes[i].add(nodes[child])
  if(n.mesh==null)return
  for(const p of g.meshes[n.mesh].primitives){
   const start=colors.length/3
   for(const k of read(p.indices))indices.push(start+k)
   colors.push(...read(p.attributes.COLOR_0))
   parts.push({node:nodes[i],pos:read(p.attributes.POSITION),normal:read(p.attributes.NORMAL)})
  }
 })
 const clip=g.animations[0],root=nodes[g.scenes[g.scene||0].nodes[0]]
 const tracks=clip.channels.map(c=>{
  const s=clip.samplers[c.sampler],rot=c.target.path==='rotation'
  const Track=rot?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
  const frames=new Track(c.target.path,read(s.input),read(s.output))
  return {target:rot?nodes[c.target.node].quaternion:nodes[c.target.node].position,sample:frames.createInterpolant(),end:frames.times[frames.times.length-1]}
 })
 const duration=Math.max(...tracks.map(t=>t.end))
 const geo=new T.BufferGeometry(),v=new T.Vector3(),normalMatrix=new T.Matrix3()
 const xyz=new Float32Array(colors.length),normals=new Float32Array(colors.length)
 geo.setIndex(indices)
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 function pose(time){
  for(const t of tracks)t.target.fromArray(t.sample.evaluate(time%duration))
  root.updateMatrixWorld(true)
  let k=0
  for(const {node,pos,normal} of parts){
   normalMatrix.getNormalMatrix(node.matrixWorld)
   for(let j=0;j<pos.length;j+=3,k+=3){
    v.fromArray(pos,j).applyMatrix4(node.matrixWorld).toArray(xyz,k)
    v.fromArray(normal,j).applyMatrix3(normalMatrix).normalize().toArray(normals,k)
   }
  }
  geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true
 }
 pose(0)
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const walk=batch(geo,mat,64),idle=batch(geo.clone(),mat,64)
 return {walk,idle,pose}
}
