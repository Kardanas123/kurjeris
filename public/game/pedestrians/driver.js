// Split both panels in vehicle space, so rotating one hinge never edits the other.
function driverDoor(T,carNode,tune){
 const w=tune.widthM/2,front=Math.min(.71,tune.lengthM*.155),back=-.39
 const top=tune.id==='x2'?1.08:tune.class==='SUV'?1.44:1.28
 const parts=[],materials=[],open=new T.Vector2()
 const trim=new T.MeshStandardMaterial({color:0x171d24,roughness:.85})
 const lining=new T.BoxGeometry(front-back-.04,.48,.055)
 const hinges=[-1,1].map(side=>{
  const pivot=new T.Group(),panel=new T.Group()
  pivot.position.set(front,0,side*w*.95);panel.position.copy(pivot.position).negate()
  pivot.add(panel)
  const inner=new T.Mesh(lining,trim)
  inner.position.set((back+front)/2,.59,side*w*.86);panel.add(inner)
  return {pivot,panel,side}
 })
 // A sloping window edge excludes the A-pillar, bonnet and roof.
 function cut(mat,transform,side){
  const copy=mat.clone()
  materials.push(copy)
  copy.customProgramCacheKey=()=> 'door-'+side
  copy.onBeforeCompile=shader=>{
   shader.uniforms.toCar={value:transform}
   shader.uniforms.doorSize={value:new T.Vector3(front,w,top)}
   shader.uniforms.openSides={value:open}
   shader.vertexShader='uniform mat4 toCar; varying vec3 panelPoint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n panelPoint=(toCar*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 panelPoint; uniform vec3 doorSize; uniform vec2 openSides;\n'+shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec3 dp=panelPoint;
    float inset=max(0.,dp.y-.84);
    bool panelArea=dp.x>-.39 && dp.x<doorSize.x-inset*.82 && dp.y>.3 && dp.y<doorSize.z
      && abs(dp.z)>doorSize.y*.77-inset*.19;
    ${side===0?'if(panelArea && (dp.z<0.?openSides.x:openSides.y)>.5)discard;':
      side<0?'if(!panelArea || dp.z>=0.)discard;':'if(!panelArea || dp.z<=0.)discard;'}`)
  }
  return copy
 }
 carNode.updateWorldMatrix(true,true)
 const inverse=carNode.matrixWorld.clone().invert()
 carNode.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return
  const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
  const geometry=mesh.geometry
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const box=geometry.boundingBox.clone().applyMatrix4(transform)
  if(box.max.x<back||box.min.x>front||box.max.y<.3||box.min.y>top)return
  const original=mesh.material
  const select=side=>Array.isArray(original)?original.map(m=>cut(m,transform,side)):cut(original,transform,side)
  let used=false
  for(const {panel,side} of hinges){
   if((side<0?-box.min.z:box.max.z)<w*.65)continue
   const part=new T.Mesh(geometry,select(side))
   part.matrixAutoUpdate=false;part.matrix.copy(transform);part.receiveShadow=true
   panel.add(part);used=true
  }
  if(used){parts.push({mesh,original});mesh.material=select(0)}
 })
 for(const {pivot} of hinges)carNode.add(pivot)
 return {
  open(left,right=0){
   open.set(Number(left>0),Number(right>0))
   for(const {pivot,side} of hinges){
    const angle=side<0?left:right
    pivot.visible=angle>0;pivot.rotation.y=side*angle
   }
  },
  dispose(){
   for(const {pivot} of hinges)pivot.removeFromParent()
   for(const {mesh,original} of parts)mesh.material=original
   for(const mat of materials)mat.dispose()
   lining.dispose();trim.dispose()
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
 function update(p,vehicle,id,now,rider,guest){
  const dt=Math.min(.1,(now-last)/1000);last=now
  const t=p?.progress??0
  const swing=t=>1.18*smooth(t/.25)*smooth((1-t)/.26)
  const left=swing(guest?.progress??(p?.seat==null?t:0)),right=swing(rider?.progress??0)
  if(door&&(!(left||right)||id!==skin)){door.dispose();door=null}
  if(left||right){
   skin=id
   door??=driverDoor(T,vehicle,garageCars[id][2])
   door.open(left,right)
  }
  root.visible=!!p&&t>.13
  if(!root.visible||!model)return
  const sit=1-smooth((t-.35)/.37)
  root.position.set(p.x,height(p.x,p.y)+.035-.29*sit,p.y)
  root.rotation.y=Math.PI/2-p.a
  const rolling=p.roll||0
  root.rotation.order='YXZ'
  root.rotation.x=0;root.rotation.z=0
  if(rolling){
   const curl=Math.sin(Math.PI*smooth(rolling/.85))
   const angle=Math.PI*2*smooth((rolling-.05)/.75)
   root.rotation.x=angle
   root.rotation.z=.36*curl
   root.position.y+=.8*(1-Math.cos(angle))-.37*curl+.26*Math.sin(Math.PI*clip(rolling/.32,0,1))
   model.pose(0,rig=>{
    rig.torso.rotation.x=.88*curl
    rig.head.rotation.x=.7*curl
    for(const side of ['L','R']){
     rig['leg'+side].rotation.x=-1.85*curl
     rig['shin'+side].rotation.x=2.1*curl
     rig['arm'+side].rotation.x=-1.4*curl
     rig['fore'+side].rotation.x=-1.2*curl
    }
   })
   previousPose='roll';return
  }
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
    const leading=side===(p.seat==null||p.seat<0?'L':'R')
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
