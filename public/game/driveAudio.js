// Engine samples by domasx2, RichieMcMullen and Pól (CC0), see motors.js.
const sportMotor=vetraAudio(),playerSportMotor=vetraAudio()
const localSilasMotor=silasAudio(true),remoteSilasMotor=silasAudio()
let voices=null,nextMotorUpdate=0
function motorSound(cars){
 if(!soundBus||!volume||tour||env.muted)return
 const ac=soundBus,t=ac.currentTime
 if(ac.state!=='running'||t<nextMotorUpdate)return
 nextMotorUpdate=t+1/30
 const nearbyVetra=cars.filter(c=>(c.vetra||c.vehicle===4)&&!c.wreck).reduce((nearest,c)=>{
  const distance=(c.x-car.x)**2+(c.z-car.y)**2
  return distance<(nearest?.distance??Infinity)?{c,distance}:nearest
 },null)
 sportMotor(ac,volume,t,nearbyVetra?.c,car)
 const drivingVetra=garage33.id===4
 const throttle=clip(car.throttle||0,0,1)
 playerSportMotor(ac,volume,t,drivingVetra?{id:'local',x:car.x,z:car.y,v:car.v,angle:Math.PI/2-car.a}:null,car,throttle)
 const drivingSilas=garage33.id===5
 localSilasMotor(ac,volume,t,drivingSilas?car:null,car)
 let nearestSilas=null,nearestDistance=120
 for(const c of cars)if(c.vehicle===5&&!c.wreck){
  const d=Math.hypot(c.x-car.x,c.z-car.y)
  if(d<nearestDistance){nearestSilas=c;nearestDistance=d}
 }
 remoteSilasMotor(ac,volume,t,nearestSilas,car)
 if(!hybridVoice&&!drivingSilas)hybridVoice=hybridDrive(ac,volume)
 hybridVoice?.(drivingVetra||drivingSilas,drivingSilas?.32:1)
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
    const pan=ac.createStereoPanner(),filter=ac.createBiquadFilter()
    filter.type='lowpass';filter.connect(pan).connect(volume)
    let loops=buffers.map(({buffer,trim})=>{
     let src=ac.createBufferSource(),gain=ac.createGain()
     src.buffer=buffer;src.loop=true;gain.gain.value=0;src.connect(gain).connect(filter);src.start(0,buffer.duration*Math.random())
     return {src,gain,trim}
    })
    voices.push({loops,pan,filter})
   }
  }).catch(()=>{voices=[]})
 }
 if(!voices.length)return
 const near=[]
 for(const c of cars){
  if(c.vetra||c.vehicle===5||c.name||c.parking===2)continue
  const d2=(c.x-car.x)**2+(c.z-car.y)**2
  if(d2>=46**2||near.length===4&&d2>=near[3].d2)continue
  let i=near.length
  while(i&&near[i-1].d2>d2)i--
  near.splice(i,0,{c,d2,d:Math.sqrt(d2)})
  if(near.length>4)near.pop()
 }
 voices.forEach(({loops,pan,filter},i)=>{
  const entry=near[i]
  if(!entry){
   for(let {gain} of loops)gain.gain.setTargetAtTime(0,t,.09)
   return
  }
  const {c,d}=entry,v=Math.abs(c.v),model=[.98,.83,1.14,.72,.92,.79,.55,.59][c.i]
  const rpm=clip(v*.14+Math.min(1,v/5)*(v%9)*.14,0,5)
  const gain=.36*(1-d/46)**2
  filter.frequency.setTargetAtTime(1100*model+rpm*365,t,.12)
  pan.pan.setTargetAtTime(clip(((c.z-car.y)*Math.cos(car.a)-(c.x-car.x)*Math.sin(car.a))/18,-1,1),t,.09)
  const idle=[6,7,0,6,7,6,7,7][c.i]
  loops.forEach(({src,gain:g,trim},j)=>{
   let blend=j===idle?Math.max(0,1-rpm):j>0&&j<6?Math.max(0,1-Math.abs(rpm-j)):0
   g.gain.setTargetAtTime(gain*trim*Math.sqrt(blend),t,.085)
   src.playbackRate.setTargetAtTime(model*(1+.11*clip(rpm-j,-1,1)),t,.09)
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
