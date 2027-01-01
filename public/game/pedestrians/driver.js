// Cut a hinged panel from the active skin, retaining its glass, paint and trim.
function driverDoor(T,carNode,tune,side=-1){
 const w=tune.widthM/2,front=Math.min(.92,tune.lengthM*.20),back=-.39
 const bounds=[
  new T.Plane(new T.Vector3(1,0,0),-front),
  new T.Plane(new T.Vector3(-1,0,0),back),
  new T.Plane(new T.Vector3(0,1,0),-1.36),
  new T.Plane(new T.Vector3(0,-1,0),.29),
  new T.Plane(new T.Vector3(0,0,-side),w*.65)
 ]
 const outside=bounds.map(p=>p.clone()),inside=bounds.map(p=>p.clone())
 const pivot=new T.Group(),panel=new T.Group(),parts=[],materials=new Map()
 pivot.position.set(front,0,side*w*.96);panel.position.copy(pivot.position).negate()
 pivot.add(panel)
 function pair(mat){
  if(!materials.has(mat)){
   const shell=mat.clone(),door=mat.clone()
   shell.clippingPlanes=outside;shell.clipIntersection=true
   door.clippingPlanes=inside
   shell.clipShadows=door.clipShadows=true
   materials.set(mat,{shell,door})
  }
  return materials.get(mat)
 }
 carNode.updateWorldMatrix(true,true)
 const inverse=carNode.matrixWorld.clone().invert()
 carNode.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return
  const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
  const geometry=mesh.geometry
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const box=geometry.boundingBox.clone().applyMatrix4(transform)
  if((side<0? -box.min.z:box.max.z)<w*.65||box.max.x<back||box.min.x>front||box.max.y<.29||box.min.y>1.36)return
  const original=mesh.material
  const select=key=>Array.isArray(original)?original.map(m=>pair(m)[key]):pair(original)[key]
  const part=new T.Mesh(geometry,select('door'))
  part.matrixAutoUpdate=false;part.matrix.copy(transform)
  part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
  panel.add(part);mesh.material=select('shell')
  parts.push({mesh,original})
 })
 const trim=new T.MeshStandardMaterial({color:0x171d24,roughness:.85})
 const lining=new T.Mesh(new T.BoxGeometry(front-back-.04,.51,.055),trim)
 lining.position.set((back+front)/2,.59,side*w*.87);panel.add(lining)
 carNode.add(pivot)
 return {
  open(angle){
   pivot.rotation.y=side*angle
   panel.updateWorldMatrix(true,false)
   bounds.forEach((plane,i)=>{
    outside[i].copy(plane).applyMatrix4(carNode.matrixWorld)
    inside[i].copy(plane).negate().applyMatrix4(panel.matrixWorld)
   })
  },
  dispose(){
   pivot.removeFromParent()
   for(const {mesh,original} of parts)mesh.material=original
   for(const {shell,door} of materials.values()){shell.dispose();door.dispose()}
   lining.geometry.dispose();trim.dispose()
  }
 }
}

let driverAsset
function walkingDriver(T,scene,height){
 let door,model,closed=false,phase=0,last=0,previousPose='',skin
 const root=new T.Group()
 root.visible=false;scene.add(root)
 const smooth=t=>{t=clip(t,0,1);return t*t*(3-2*t)}
 function load(){
  driverAsset??=fetch('game/models/pedestrians/ped11_m_walk.glb').then(r=>{
   if(!r.ok)throw Error('Driver '+r.status)
   return r.arrayBuffer()
  }).catch(()=>unpackPedestrians().then(models=>models[10]))
  driverAsset.then(buffer=>{
   if(closed)return
   model=pedestrianGLB(T,buffer,(geo,material)=>new T.Mesh(geo,material))
   const body=model.walk
   body.castShadow=body.receiveShadow=true
   body.frustumCulled=false
   body.scale.setScalar(1.16)
   root.add(body)
  }).catch(error=>{driverAsset=null;console.warn('Driver model',error)})
 }
 load()
 function update(p,vehicle,id,now,rider){
  const dt=Math.min(.1,(now-last)/1000);last=now
  const t=p?.progress??0
  const left=p&&p.seat==null&&t>0&&t<1
  const side=left?-1:1,opening=left?t:rider?.progress??0
  const angle=1.18*smooth(opening/.25)*smooth((1-opening)/.26)
  const keyDoor=id*2+side/2
  if(door&&(!angle||keyDoor!==skin)){door.dispose();door=null}
  if(angle){
   skin=keyDoor
   door??=driverDoor(T,vehicle,garageCars[id][2],side)
   door.open(angle)
  }
  root.visible=!!p&&t>.13
  if(!root.visible||!model)return
  const sit=1-smooth((t-.35)/.37)
  root.position.set(p.x,height(p.x,p.y)+.035-.29*sit,p.y)
  root.rotation.y=Math.PI/2-p.a
  const walking=p.v>.05
  if(walking)phase+=dt*Math.min(2.05,p.v/1.65)
  const key=walking?phase:'pose'+t
  if(key===previousPose)return
  previousPose=key
  model.pose(walking?phase:0,walking?rig=>{
   if(p.v<=2)return
   rig.torso.rotateX(.21)
   for(const side of ['L','R']){
    rig['fore'+side].rotateX(-.82)
    rig['leg'+side].rotation.x*=1.32
    rig['shin'+side].rotation.x*=1.4
   }
  }:rig=>{
   // Driver rig faces +Z. Unfold the leading leg before the trailing leg.
   const reach=Math.sin(Math.PI*smooth((t-.15)/.82))
   rig.body.position.set(0,0,0)
   rig.body.rotation.set(0,0,0)
   rig.torso.rotation.set(.58*sit+.13*reach,0,-.08*reach)
   rig.head.rotation.set(-.26*sit,0,0)
   for(const side of ['L','R']){
    const leading=side===(p.seat==null?'L':'R')
    const bend=1-smooth((t-(leading?.25:.43))/.34)
    rig['leg'+side].rotation.set(-1.45*bend,0,0)
    rig['shin'+side].rotation.set(1.5*bend,0,0)
    rig['arm'+side].rotation.set(-.5*sit-(leading?.9:.15)*reach,0,(side==='L'?-1:1)*(.1+.22*reach))
    rig['fore'+side].rotation.set(-.14-.65*sit,0,0)
   }
  })
 }
 function dispose(){
  closed=true;door?.dispose();root.removeFromParent()
  if(model){model.walk.geometry.dispose();model.idle.geometry.dispose();model.walk.material.dispose()}
 }
 return {update,dispose}
}
