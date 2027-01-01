// Fixed layout from assets/vehicles/vetra/export_game.py: shared wheel mesh,
// one material, tightly packed positions, normals, UVs and embedded PNG swatches.
async function loadStreetCar(T,file){
 const res=await fetch('game/models/'+file,{signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error(file+' '+res.status)
 const data=await res.arrayBuffer()
 const header=new DataView(data)
 if(data.byteLength<28||header.getUint32(0,true)!==0x46546c67)throw Error('Invalid '+file)
 const size=header.getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
 const offset=28+size
 function attribute(id,n){
  const a=doc.accessors[id],view=doc.bufferViews[a.bufferView]
  const ArrayType={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
  return new T.BufferAttribute(new ArrayType(data,offset+(view.byteOffset||0)+(a.byteOffset||0),n*a.count),n)
 }
 async function texture(slot,color){
  const img=doc.images[doc.textures[slot.index].source],view=doc.bufferViews[img.bufferView]
  const bytes=new Uint8Array(data,offset+view.byteOffset,view.byteLength)
  const bitmap=await createImageBitmap(new Blob([bytes],{type:img.mimeType}),{colorSpaceConversion:'none'})
  const tex=new T.Texture(bitmap)
  tex.flipY=false;tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false
  if(color)tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
 }
 const mat=doc.materials[0],pbr=mat.pbrMetallicRoughness
 const [map,surface,emissiveMap]=await Promise.all([texture(pbr.baseColorTexture,true),texture(pbr.metallicRoughnessTexture),texture(mat.emissiveTexture,true)])
 const finish=new T.MeshStandardMaterial({map,metalnessMap:surface,roughnessMap:surface,
  metalness:1,roughness:1,emissiveMap,emissive:0xffffff,side:T.DoubleSide})
 const geometries=doc.meshes.map(m=>{
  const p=m.primitives[0],a=p.attributes,g=new T.BufferGeometry()
  g.setAttribute('position',attribute(a.POSITION,3))
  g.setAttribute('normal',attribute(a.NORMAL,3))
  g.setAttribute('uv',attribute(a.TEXCOORD_0,2))
  g.setIndex(attribute(p.indices,1))
  return g
 })
 const model=new T.Group(),wheels=[]
 model.rotation.y=-Math.PI/2
 for(const node of doc.nodes)if(node.mesh!=null){
  const mesh=new T.Mesh(geometries[node.mesh],finish)
  mesh.name=node.name;mesh.castShadow=mesh.receiveShadow=true
  if(node.translation)mesh.position.fromArray(node.translation)
  if(node.rotation)mesh.quaternion.fromArray(node.rotation)
  if(node.name.startsWith('Wheel_'))wheels.push(mesh)
  model.add(mesh)
 }
 return {model,wheels}
}

let vetraExhaustRequest
function prepareVetraExhaust(){
 vetraExhaustRequest??=fetch('game/sounds/Vetra-loop.wav',{signal:AbortSignal.timeout(10000)}).then(response=>{
  if(!response.ok)throw Error('Vetra-loop.wav '+response.status)
  return response.arrayBuffer()
 }).catch(error=>{
  vetraExhaustRequest=null
  throw error
 })
 return vetraExhaustRequest
}

const garageModels=new Map()
function prepareGarageModel(T,index){
 const tune=garageCars[index][2]
 if(!garageModels.has(index)){
  const entry={}
  entry.request=loadStreetCar(T,tune.modelRef).then(asset=>{
   checkWheelMarkers(tune,asset.wheels.map(w=>({name:w.name,translation:w.position.toArray()})))
   entry.asset=asset
   return asset
  }).catch(error=>{
   garageModels.delete(index)
   throw error
  })
  garageModels.set(index,entry)
 }
 return garageModels.get(index).request
}
function prepareVetraModel(T){return prepareGarageModel(T,4)}

function vetraView(T,scene){
 const root=new T.Group()
 root.matrixAutoUpdate=false;root.visible=false;scene.add(root)
 let loaded,loading=false,retry=0
 function begin(){
  root.visible=false
  if(!loaded&&!loading&&performance.now()>retry){
   loading=true
   prepareVetraExhaust().catch(()=>{})
   prepareVetraModel(T).then(asset=>{
    loaded=asset;root.add(asset.model)
   }).catch(error=>{
    console.warn('Vetra model failed to load',error)
    retry=performance.now()+5000
   }).finally(()=>{loading=false})
  }
 }
 function show(matrix,speed,dt){
  if(!loaded)return false
  root.visible=true;root.matrix.copy(matrix);root.matrixWorldNeedsUpdate=true
  for(const wheel of loaded.wheels)wheel.rotateZ(-Math.sign(wheel.position.z)*speed*dt/.33)
  return true
 }
 return {begin,show}
}

// Eclipse GSX-inspired ratios for the sound. The driving physics keep their
// existing power curve, while engine speed follows the wheels and gear.
const vetraRatios=[3.083,1.684,1.115,.833,.666]
const vetraRpmPerSpeed=60*4.87/(2*Math.PI*.323)
function vetraRpm(gear,speed){
 return vetraRpmPerSpeed*speed*vetraRatios[gear-1]
}
function vetraGear(gear,speed,load,acceleration){
 const upRpm=3300+3400*load
 if(!gear){
  gear=1
  while(gear<vetraRatios.length&&vetraRpm(gear,speed)>=upRpm)gear++
  return gear
 }
 const rpm=vetraRpm(gear,speed)
 const downRpm=load>.76?2700:acceleration< -1.15?2150:1500
 if(gear>1&&rpm<downRpm&&vetraRpm(gear-1,speed)<5900)return gear-1
 if(gear<vetraRatios.length&&acceleration>=-.82&&rpm>=upRpm&&vetraRpm(gear+1,speed)>downRpm+260)return gear+1
 return gear
}

const vetraPops=new WeakMap()
function playVetraPop(ac,filter,t,level,doppler){
 let buffer=vetraPops.get(ac)
 if(!buffer){
  buffer=ac.createBuffer(1,Math.round(ac.sampleRate*.13),ac.sampleRate)
  const samples=buffer.getChannelData(0)
  let body=0,crack=0
  for(let i=0;i<samples.length;i++){
   const time=i/ac.sampleRate,noise=Math.random()*2-1
   body+=.04*(noise-body)
   crack+=.28*(noise-crack)
   const attack=Math.min(1,time/.0018)
   const fade=Math.min(1,(samples.length-i)/120)
   const thump=Math.sin(2*Math.PI*(116*time-290*time*time))
   samples[i]=attack*fade*(.61*(crack-body)*Math.exp(-time*52)+
    (.48*thump+1.25*body)*Math.exp(-time*40))
  }
  vetraPops.set(ac,buffer)
 }
 const source=ac.createBufferSource(),gain=ac.createGain()
 source.buffer=buffer
 source.playbackRate.value=doppler*(.86+Math.random()*.32)
 gain.gain.value=level*(.82+Math.random()*.26)
 source.connect(gain).connect(filter)
 source.onended=()=>{source.disconnect();gain.disconnect()}
 source.start(t)
}

// Use a continuous source so the exhaust follows the simulated car, even
// if it slows down, stops or changes direction during a pass.
function vetraAudio(){
 let voice,buffer,loading=false,retry=0
 let id,gear=0,lastSpeed,lastTime,shiftAt=-Infinity,shift=0,lastPop=-Infinity,load=0
 let gasHeld=0,holdGearUntil=0
 return function update(ac,output,t,c,listener,throttle){
  const x=c?c.x-listener.x:0,z=c?c.z-listener.y:0,d=Math.hypot(x,z)
  if(!c||c.wreck||d>126){
   if(voice){voice.gain.gain.setTargetAtTime(0,t,.045);voice.src.stop(t+.24);voice=null}
   id=undefined;lastTime=undefined
   return
  }
  if(!buffer){
   if(!loading&&t>=retry){
    loading=true
    prepareVetraExhaust().then(raw=>ac.decodeAudioData(raw.slice(0))).then(b=>{buffer=b}).catch(error=>{
     console.warn('Vetra exhaust failed to load',error)
     retry=t+5
    }).finally(()=>{loading=false})
   }
   return
  }
  if(!voice){
   const src=ac.createBufferSource(),gain=ac.createGain(),pan=motorPanner(ac,c.id==='local'),filter=ac.createBiquadFilter()
   src.buffer=buffer;src.loop=true;gain.gain.value=0;filter.type='lowpass'
   src.connect(filter).connect(gain).connect(pan).connect(output);src.start()
   voice={src,gain,pan,filter}
  }
  const {src,gain,pan,filter}=voice,v=Math.abs(c.v)
  if(id!==c.id||lastTime===undefined||t-lastTime>.5){
   id=c.id;gear=0;lastSpeed=v;lastTime=t;shiftAt=-Infinity;shift=0;lastPop=-Infinity;load=throttle??0
   gasHeld=0;holdGearUntil=0
  }
  const elapsed=t-lastTime
  const acceleration=(v-lastSpeed)/Math.max(elapsed,.025)
  const requestedLoad=throttle??clip(.16+acceleration/3.15,0,1)
  load+=(requestedLoad-load)*(1-Math.exp(-elapsed/(requestedLoad>load?.17:.44)))
  const lifted=gasHeld>=.24&&throttle<=.1&&!listener.brake56
  const overrunPop=lifted&&gear>0&&vetraRpm(gear,v)>=5200&&t-shiftAt>.3
  if(lifted)holdGearUntil=t+.64
  if(throttle>=.72)gasHeld+=elapsed
  else if(throttle<=.1||throttle===undefined)gasHeld=0
  let nextGear=t-shiftAt<.64?gear:vetraGear(gear,v,load,acceleration)
  if(gear&&nextGear>gear&&t<holdGearUntil&&throttle<=.1)nextGear=gear
  const change=gear?Math.sign(nextGear-gear):0
  if(change){shift=change;shiftAt=t}
  gear=nextGear
  lastSpeed=v;lastTime=t
  const dx=Math.cos(listener.a),dz=Math.sin(listener.a)
  const radial=((Math.sin(c.angle)*c.v-dx*listener.v)*x+(Math.cos(c.angle)*c.v-dz*listener.v)*z)/Math.max(d,1)
  const doppler=343/(343+clip(radial,-75,75))
  const sinceShift=t-shiftAt
  const blip=shift<0?.15*Math.exp(-sinceShift/.19):0
  const launch=gear===1?850*load*Math.max(0,1-v/7):0
  const rpm=Math.min(7100,Math.max(880+launch,vetraRpm(gear,v)))
  const pitch=.27+.73*rpm/3600+blip
  src.playbackRate.setTargetAtTime(pitch*doppler,t,sinceShift<.19?.065:.135)
  const distanceGain=(1-d/127)/(1+(d/20)**1.5)
  const lift=shift>0&&sinceShift<.18?.8:1
  const exhaust=(.21+.69*Math.min(1,v/18)+.05*load+.22*blip)*lift
  gain.gain.setTargetAtTime(exhaust*distanceGain,t,.065)
  const popChance=change>0&&load>=.66?.35:change<0&&acceleration< -1.15&&(throttle??0)<.4?.28:0
  if(overrunPop&&d<70&&t-lastPop>.55){
   playVetraPop(ac,filter,t+.11,.57*distanceGain,doppler*.90)
   lastPop=t
  }else if(popChance&&d<70&&t-lastPop>1.1&&Math.random()<popChance){
   playVetraPop(ac,filter,t+.045,.29*distanceGain,doppler)
   lastPop=t
  }
  filter.frequency.setTargetAtTime((390+(740+v*116)/(1+d/18))*motorSpace(x,z,d).cutoff,t,.08)
  placeMotor(pan,motorSpace(x,z,d),t)
 }
}
