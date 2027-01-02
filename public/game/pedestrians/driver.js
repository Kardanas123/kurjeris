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
function playerRig(T,buffer,root){
 const size=new DataView(buffer).getUint32(12,true)
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)))
 function read(i){
  const a=j.accessors[i],v=j.bufferViews[a.bufferView]
  const Type={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
  const n={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type]
  return new Type(buffer,28+size+(v.byteOffset||0)+(a.byteOffset||0),n*a.count)
 }
 const nodes=j.nodes.map(n=>{
  const bone=new T.Bone()
  bone.name=n.name
  if(n.translation)bone.position.fromArray(n.translation)
  return bone
 })
 j.nodes.forEach((n,i)=>{for(const child of n.children||[])nodes[i].add(nodes[child])})
 root.add(nodes[j.scenes[0].nodes[0]])
 const skin=j.skins[0],inverse=read(skin.inverseBindMatrices)
 const skeleton=new T.Skeleton(skin.joints.map(i=>nodes[i]),skin.joints.map((_,i)=>new T.Matrix4().fromArray(inverse,i*16)))
 const parts=[]
 for(const m of j.meshes)for(const p of m.primitives){
  const geo=new T.BufferGeometry(),mat=j.materials[p.material],base=mat.pbrMetallicRoughness
  for(const [key,name,n] of [['POSITION','position',3],['NORMAL','normal',3],['COLOR_0','color',4],['JOINTS_0','skinIndex',4],['WEIGHTS_0','skinWeight',4]]){
   const i=p.attributes[key]
   if(i!=null)geo.setAttribute(name,new T.BufferAttribute(read(i),n,!!j.accessors[i].normalized))
  }
  geo.setIndex(new T.BufferAttribute(read(p.indices),1))
  const options={color:new T.Color(...base.baseColorFactor),vertexColors:!!geo.attributes.color}
  const material=mat.extensions?.KHR_materials_unlit?new T.MeshBasicMaterial(options):new T.MeshStandardMaterial({...options,roughness:base.roughnessFactor,metalness:base.metallicFactor})
  const mesh=new T.SkinnedMesh(geo,material)
  mesh.bind(skeleton,new T.Matrix4())
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh);parts.push(mesh)
 }
 const clips={}
 for(const a of j.animations){
  const tracks=a.channels.map(c=>{
   const s=a.samplers[c.sampler],rot=c.target.path==='rotation'
   const Track=rot?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   const track=new Track(c.target.path,read(s.input),read(s.output))
   return {target:rot?nodes[c.target.node].quaternion:nodes[c.target.node].position,sample:track.createInterpolant(),duration:track.times.at(-1)}
  })
  clips[a.name]=tracks
 }
 const rig=Object.fromEntries(nodes.map(n=>[n.name,n]))
 let clock=0
 function pose(dt,speed,sit,curl){
  const name=speed>2?'Sprint':speed>.05?'Walk':'Idle'
  clock+=dt
  for(const track of clips[name])track.target.fromArray(track.sample.evaluate(clock%track.duration))
  if(!sit&&!curl)return
  rig.Spine.rotateX(.55*sit+.85*curl)
  rig.Head.rotateX(-.22*sit+.62*curl)
  for(const side of ['Left','Right']){
   rig[side+'UpLeg'].rotation.set(-1.45*sit-1.85*curl,0,0)
   rig[side+'Leg'].rotation.set(1.5*sit+2.1*curl,0,0)
   rig[side+'Arm'].rotateX(-.8*sit-1.3*curl)
   rig[side+'ForeArm'].rotateX(-.65*sit-1.1*curl)
  }
 }
 return {pose,dispose(){skeleton.dispose();for(const m of parts){m.geometry.dispose();m.material.dispose()}}}
}

let driverAsset
function walkingDriver(T,scene,height){
 let door,model,closed=false,last=0,skin
 const root=new T.Group()
 root.visible=false;scene.add(root)
 const smooth=t=>{t=clip(t,0,1);return t*t*(3-2*t)}
 function load(){
  driverAsset??=fetch('game/models/zaidejas.glb').then(r=>{
   if(!r.ok)throw Error('Driver '+r.status)
   return r.arrayBuffer()
  })
  driverAsset.then(buffer=>{
   if(closed)return
   model=playerRig(T,buffer,root)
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
   model.pose(dt,0,0,curl);return
  }
  model.pose(dt,p.v,sit,0)
 }
 function dispose(){
  closed=true;door?.dispose();root.removeFromParent()
  model?.dispose()
 }
 return {update,dispose}
}
