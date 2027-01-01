// Engine samples by domasx2, RichieMcMullen and Pól (CC0), see motors.js.
const sportMotor=vetraAudio(),playerSportMotor=vetraAudio()
const sampledMotors=sampledProfiles.map(profile=>({
 index:garageCars.findIndex(([, ,tune])=>tune===profile.tune),
 local:sampledMotor(profile,true),remote:sampledMotor(profile,false)
}))
// Keep the listener at the driver's position even when zooming out.
function motorSpace(x,z,d){
 const side=x*Math.cos(azimuth)-z*Math.sin(azimuth)
 const back=x*Math.sin(azimuth)+z*Math.cos(azimuth)
 const rear=Math.max(0,back/Math.max(3,d))
 const far=Math.min(1,d/46)
 return {
  side,back,pan:clip(side/Math.max(5,d),-.95,.95),
  cutoff:(1-.24*rear)*(1-far*(.18+.10*env.wet+.12*env.storm))
 }
}

// Web Audio faces -Z. Distance gain is already handled by each motor.
function motorPanner(ac,local=false){
 if(local||!ac.createPanner)return ac.createStereoPanner()
 const node=ac.createPanner()
 if(!node.positionX)return ac.createStereoPanner()
 node.panningModel='HRTF'
 node.rolloffFactor=0
 node.positionY.value=-.6
 return node
}
function placeMotor(node,space,t){
 if(node.pan)return node.pan.setTargetAtTime(space.pan,t,.05)
 node.positionX.setTargetAtTime(space.side,t,.04)
 node.positionZ.setTargetAtTime(space.back,t,.04)
}

const vehicleNoiseBuffers=new WeakMap()
function vehicleNoise(ac){
 let buffer=vehicleNoiseBuffers.get(ac)
 if(!buffer){
  buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  vehicleNoiseBuffers.set(ac,buffer)
 }
 return buffer
}
function tireSpray(ac,output){
 const src=ac.createBufferSource(),band=ac.createBiquadFilter(),level=ac.createGain()
 src.buffer=vehicleNoise(ac);src.loop=true
 band.type='bandpass';band.Q.value=.72;level.gain.value=0
 src.connect(band).connect(level).connect(output)
 src.start(0,Math.random()*2)
 return (t,speed,d=0)=>{
  const roll=clip((Math.abs(speed)-1)/22,0,1)
  band.frequency.setTargetAtTime(900+1700*roll,t,.15)
  level.gain.setTargetAtTime((.052*env.wet+.018*env.storm)*roll*(1-d/46)**2,t,.12)
 }
}

// Gain, cutoff and the share of the slip sound that has a pitched squeal.
const tireSurfaces={dry:[.12,560,1],wet:[.1,670,.65],grass:[.21,390,.07],gravel:[.25,850,.12],ice:[.06,500,.18]}
function tireSoundMix(car){
 const speed=Math.abs(car.v),wheelspin=clip(car.wheelspin||0,0,1)
 const spin=car.burnout?1:wheelspin
 const roll=clip((speed-.4)/25,0,1)
 const axles=car.telemetry?[car.telemetry.front,car.telemetry.rear]:[{},{}]
 let rolling=0,cutoff=0,squeal=0,scrub=0
 for(const [index,axle] of axles.entries()){
  const surface=Object.hasOwn(tireSurfaces,axle.surface)?axle.surface:car.road===false?'grass':'dry'
  const [level,frequency,pitched]=tireSurfaces[surface]
  const cornerSlip=clip((Math.abs(axle.slip||0)-.12)/.28,0,1)*clip(((axle.usage||0)-.65)/.35,0,1)
  const locked=index===1&&car.rearTireSlide ? .8 : 0
  const movingSlip=Math.max(cornerSlip,locked)*clip((speed-2)/11,0,1)
  const bias=car.handling?.driveBiasFront??1
  const driven=index===0?bias>0:bias<1
  const slip=Math.max(movingSlip,driven?spin:0)
  rolling+=level*roll/2
  cutoff+=(frequency+speed*18)/2
  squeal=Math.max(squeal,.038*pitched*slip)
  scrub=Math.max(scrub,(.055+.045*(1-pitched))*slip)
 }
 return {rolling,cutoff,squeal,scrub,speed}
}

function driverTireSound(ac,output){
 const noise=ac.createBufferSource()
 noise.buffer=vehicleNoise(ac);noise.loop=true
 function layer(source,type,q){
  const filter=ac.createBiquadFilter(),level=ac.createGain()
  filter.type=type;filter.Q.value=q;level.gain.value=0
  source.connect(filter).connect(level).connect(output)
  return {filter,level}
 }
 const rolling=layer(noise,'lowpass',.6),scrub=layer(noise,'bandpass',1.2)
 let squeal,loading=false,retryAt=0
 function loadSqueal(){
  loading=true
  const url='game/sounds/Tire-squeal.wav'
  fetch(url,{signal:AbortSignal.timeout(10000)}).then(response=>{
   if(!response.ok)throw Error(url+' '+response.status)
   return response.arrayBuffer()
  }).then(data=>ac.decodeAudioData(data)).then(buffer=>{
   const source=ac.createBufferSource()
   source.buffer=buffer;source.loop=true
   const {filter,level}=layer(source,'lowpass',.65)
   filter.frequency.value=3200
   source.start()
   squeal={source,level}
  }).catch(error=>{
   retryAt=ac.currentTime+10
   console.warn('Tire squeal audio failed to load',error)
  }).finally(()=>{loading=false})
 }
 noise.start(0,Math.random()*2)
 return (t,car)=>{
  const mix=tireSoundMix(car)
  rolling.filter.frequency.setTargetAtTime(mix.cutoff,t,.14)
  rolling.level.gain.setTargetAtTime(mix.rolling,t,.12)
  scrub.filter.frequency.setTargetAtTime(930+13*mix.speed,t,.09)
  scrub.level.gain.setTargetAtTime(mix.scrub,t,.065)
  if(squeal){
   squeal.source.playbackRate.setTargetAtTime(.88+.3*clip(mix.speed/40,0,1),t,.07)
   squeal.level.gain.setTargetAtTime(2.1*mix.squeal,t,.055)
  }else if(!loading&&t>=retryAt)loadSqueal()
 }
}

function impactNoise(ac,output,t,level,surface){
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
 const duration=surface==='wall'?.18:surface==='prop'?.1:.14
 src.buffer=vehicleNoise(ac)
 filter.type='lowpass';filter.frequency.value=surface==='prop'?2150:1250
 filter.frequency.exponentialRampToValueAtTime(240,t+duration)
 gain.gain.setValueAtTime(.17*level,t)
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 src.connect(filter).connect(gain).connect(output)
 src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()}
 src.start(t,Math.random(),duration)
}

let driverSpray,driverTires
let voices=null,nextMotorUpdate=0
function motorSound(traffic){
 if(!soundBus||!volume||tour||env.muted)return
 const ac=soundBus,t=ac.currentTime
 if(ac.state!=='running'||t<nextMotorUpdate)return
 nextMotorUpdate=t+1/30
 if(!driverSpray)driverSpray=tireSpray(ac,volume)
 if(!driverTires)driverTires=driverTireSound(ac,volume)
 driverSpray(t,car.v)
 driverTires(t,car)
 // Network positions remain valid even when their meshes are culled.
 const cars=traffic.slice()
 for(const p of liveDrivers.players()){
  if((p.x-car.x)**2+(p.z-car.y)**2<127**2)cars.push(p)
 }
 const nearbyVetra=cars.filter(c=>(c.vetra||c.vehicle===4)&&!c.wreck).reduce((nearest,c)=>{
  const distance=(c.x-car.x)**2+(c.z-car.y)**2
  return distance<(nearest?.distance??Infinity)?{c,distance}:nearest
 },null)
 sportMotor(ac,volume,t,nearbyVetra?.c,car)
 const drivingVetra=garage33.id===4
 const throttle=clip(car.throttle||0,0,1)
 playerSportMotor(ac,volume,t,drivingVetra?{id:'local',x:car.x,z:car.y,v:car.v,angle:Math.PI/2-car.a}:null,car,throttle)
 let customMotor=drivingVetra
 for(const motor of sampledMotors){
  const active=garage33.id===motor.index
  customMotor||=active
  motor.local(ac,volume,t,active?car:null,car)
  let nearest=null,nearestDistance=120
  for(const c of cars)if(c.vehicle===motor.index&&!c.wreck){
   const d=Math.hypot(c.x-car.x,c.z-car.y)
   if(d<nearestDistance){nearest=c;nearestDistance=d}
  }
  motor.remote(ac,volume,t,nearest,car)
 }
 if(!hybridVoice&&!customMotor)hybridVoice=hybridDrive(ac,volume)
 hybridVoice?.(customMotor)
 if(!voices){
  voices=[]
  Promise.all(engineSamples.map(async data=>{
   const raw=atob(data),bytes=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   const buffer=await ac.decodeAudioData(bytes.buffer),samples=buffer.getChannelData(0)
   let peak=.001
   for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]))
   return {buffer,trim:Math.min(3,.61/peak)}
  })).then(buffers=>{
   for(let i=0;i<4;i++){
    const pan=motorPanner(ac),filter=ac.createBiquadFilter()
    filter.type='lowpass';filter.connect(pan).connect(volume)
    let loops=buffers.map(({buffer,trim})=>{
     let src=ac.createBufferSource(),gain=ac.createGain()
     src.buffer=buffer;src.loop=true;gain.gain.value=0;src.connect(gain).connect(filter);src.start(0,buffer.duration*Math.random())
     return {src,gain,trim}
    })
    voices.push({loops,pan,filter,spray:tireSpray(ac,pan)})
   }
  }).catch(()=>{voices=[]})
 }
 if(!voices.length)return
 const near=[]
 for(const c of cars){
  if(c.vetra||c.vehicle===4||sampledMotors.some(m=>m.index===c.vehicle)||c.parking===2)continue
  const d2=(c.x-car.x)**2+(c.z-car.y)**2
  const peer=c.vehicle!=null,range=peer?110:46
  // Keep racing opponents audible in dense traffic.
  const score=peer?d2-range**2:d2
  if(d2>=range**2||near.length===4&&score>=near[3].score)continue
  let i=near.length
  while(i&&near[i-1].score>score)i--
  near.splice(i,0,{c,range,score,d:Math.sqrt(d2)})
  if(near.length>4)near.pop()
 }
 // Retain a vehicle's voice when two cars swap distance order.
 for(const entry of near){
  entry.key=entry.c.vehicle!=null?'peer:'+entry.c.id:(entry.c.id??entry.c)
  entry.voice=voices.find(v=>v.key===entry.key&&!v.entry)
  if(entry.voice)entry.voice.entry=entry
 }
 for(const entry of near)if(!entry.voice)voices.find(v=>!v.entry).entry=entry
 voices.forEach(voice=>{
  const {loops,pan,filter,entry,spray}=voice
  voice.entry=null
  if(!entry){
   voice.key=null;spray(t,0)
   for(let {gain} of loops)gain.gain.setTargetAtTime(0,t,.09)
   return
  }
  const {c,d}=entry,v=Math.abs(c.v),model=[.98,.83,1.14,.72,.92,.79,.55,.59][c.i]
  const rpm=clip(v*.14+Math.min(1,v/5)*(v%9)*.14,0,5)
  const gain=.36*(1-d/entry.range)**2
  const space=motorSpace(c.x-car.x,c.z-car.y,d)
  const dt=t-voice.time
  const radial=voice.key===entry.key&&dt>0&&dt<.2?clip((d-voice.distance)/dt,-42,42):0
  const doppler=343/(343+radial)
  voice.key=entry.key;voice.distance=d;voice.time=t
  spray(t,v,Math.min(d,46))
  filter.frequency.setTargetAtTime((1100*model+rpm*365)*space.cutoff,t,.12)
  placeMotor(pan,space,t)
  const idle=[6,7,0,6,7,6,7,7][c.i]
  loops.forEach(({src,gain:g,trim},j)=>{
   let blend=j===idle?Math.max(0,1-rpm):j>0&&j<6?Math.max(0,1-Math.abs(rpm-j)):0
   g.gain.setTargetAtTime(gain*trim*Math.sqrt(blend),t,.085)
   src.playbackRate.setTargetAtTime(doppler*model*(1+.11*clip(rpm-j,-1,1)),t,.09)
  })
 })
}
let hornEnd=null
function horn(held=false,level=1){
 if(!soundBus||env.muted||!volume||tour)return
 const ac=soundBus,t=ac.currentTime
 const out=ac.createGain()
 out.connect(volume);out.gain.setValueAtTime(.001,t);out.gain.linearRampToValueAtTime(.12*level,t+.022)
 const pipes=[395,502].map(f=>{
  const osc=ac.createOscillator()
  osc.setPeriodicWave(ac.createPeriodicWave(new Float32Array(8),new Float32Array([0,1,.48,.58,.23,.17,.1,.07])))
  osc.frequency.setValueAtTime(f*.95,t);osc.frequency.exponentialRampToValueAtTime(f,t+.035)
  osc.connect(out);osc.start();return osc
 })
 let stopped=false
 function end(){
  if(stopped)return
  stopped=true
  let at=Math.max(t+.11,ac.currentTime)
  out.gain.setTargetAtTime(.0001,at,.026)
  pipes.forEach(o=>o.stop(at+.17))
 }
 if(held){hornEnd?.();hornEnd=end}
 setTimeout(end,held?4000:345)
}
addEventListener('keyup',e=>{if(e.code==='KeyH')hornEnd?.()})
addEventListener('blur',()=>hornEnd?.())
