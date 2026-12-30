// Wheel-side force is in newtons. The quoted torque is at the crankshaft.
const silasHandling={
 mass:980,power:230*735.49875,torque:210,maxSpeed:240/3.6,wheelbase:2.5,
 wheelRadius:.285,finalDrive:4.65,ratios:[3.25,2.13,1.56,1.23,1,.78],
 redline:8400,vtecRpm:5700,brakeScale:1.13,steerRate:1.42,steerAngle:.68
}

function silasDrivetrain(state,speed,throttle,grip){
 const tune=silasHandling
 const wheelRpm=Math.abs(speed)*60/(2*Math.PI*tune.wheelRadius)
 const inputRpm=wheelRpm*tune.finalDrive
 let gear=state.gear||1
 while(gear<tune.ratios.length&&inputRpm*tune.ratios[gear-1]>8100)gear++
 while(gear>1&&inputRpm*tune.ratios[gear-1]<3600)gear--
 const ratio=tune.finalDrive*tune.ratios[gear-1]
 const launch=Math.max(0,1-Math.abs(speed)/6)
 const rpm=Math.min(tune.redline,Math.max(950+2250*throttle*launch,inputRpm*tune.ratios[gear-1]))
 const torqueFraction=.80+.20*Math.min(1,rpm/6000)
 const wheelForce=tune.torque*torqueFraction*ratio*.94/tune.wheelRadius
 state.gear=gear
 state.rpm=rpm
 const adhesion=grip*8.9
 const demand=Math.min(wheelForce/tune.mass,tune.power*.94/tune.mass/Math.max(1,Math.abs(speed)))
 state.wheelspin=throttle*launch*Math.max(0,demand-adhesion)
 return Math.min(adhesion,demand)
}

// Both perspectives use the same Honda B18C exhaust take, see
// assets/vehicles/silas/audio. Distance and cabin filtering change how it
// is heard without changing the engine's exhaust timbre. The reference rpms
// are the measured firing frequencies (rpm = 30 * f0) of the loops.
const silasSamples=['idle','low','vtec','pop']
const silasSampleRpm=[940,4260,6280]
const silasBanks=new WeakMap()
function silasSoundBank(ac,t){
 let bank=silasBanks.get(ac)
 if(!bank){bank={retry:0};silasBanks.set(ac,bank)}
 if(!bank.buffers&&!bank.loading&&t>=bank.retry){
  bank.loading=true
  Promise.all(silasSamples.map(async name=>{
   const url='game/Silas-'+name+'.wav'
   const response=await fetch(url,{signal:AbortSignal.timeout(10000)})
   if(!response.ok)throw Error(url+' '+response.status)
   return ac.decodeAudioData(await response.arrayBuffer())
  })).then(buffers=>{bank.buffers=buffers}).catch(error=>{
   bank.retry=ac.currentTime+5
   console.warn('Šilas R audio failed to load',error)
  }).finally(()=>{bank.loading=false})
 }
 return bank.buffers
}

function silasSampleVoice(ac,bus,buffers){
 const out=ac.createGain(),pan=ac.createStereoPanner(),filter=ac.createBiquadFilter()
 out.gain.value=0
 filter.type='lowpass';filter.Q.value=.4
 filter.connect(out).connect(pan).connect(bus)
 const loops=buffers.slice(0,3).map(buffer=>{
  const src=ac.createBufferSource(),gain=ac.createGain()
  src.buffer=buffer;src.loop=true
  gain.gain.value=0
  src.connect(gain).connect(filter)
  src.start()
  return {src,gain}
 })
 loops[2].src.onended=()=>{
  for(const {src,gain} of loops){src.disconnect();gain.disconnect()}
  filter.disconnect();out.disconnect();pan.disconnect()
 }
 return {out,pan,filter,loops,pop:buffers[3]}
}

function silasAudio(local=false){
 const remote={}
 let voice,load=0,previousThrottle=0,lastTime=-Infinity,lastPop=-Infinity,lastShift=-Infinity,lastUp=-Infinity,lastDown=-Infinity
 let lastId,lastSpeed=0,lastDistance=0,lastGear,radial=0,onCam=false,cam=0,soundRpm=950
 return function update(ac,bus,t,vehicle,listener){
  const x=vehicle&&!local?vehicle.x-listener.x:0
  const z=vehicle&&!local?vehicle.z-listener.y:0
  const distance=Math.hypot(x,z)
  if(!vehicle||distance>=120){
   if(voice){
    voice.out.gain.setTargetAtTime(0,t,.024)
    for(const {src} of voice.loops)src.stop(t+.15)
    voice=null
   }
   lastTime=-Infinity
   return
  }
  if(!voice){
   const buffers=silasSoundBank(ac,t)
   if(!buffers)return
   voice=silasSampleVoice(ac,bus,buffers)
  }
  const elapsed=t-lastTime,fresh=elapsed>.35||lastId!==vehicle.id
  const speed=Math.abs(vehicle.v)
  const acceleration=fresh?0:(speed-lastSpeed)/Math.max(.025,elapsed)
  const throttle=local?clip(Math.abs(vehicle.throttle||0),0,1):
   clip(.25+.28*Math.min(1,speed/28)+acceleration*.17,.05,1)
  if(fresh){
   remote.gear=1;onCam=false;cam=0;lastGear=undefined
   load=throttle;previousThrottle=throttle;radial=0
   lastShift=lastPop=lastUp=lastDown=-Infinity
  }else{
   load+=(throttle-load)*(1-Math.exp(-elapsed/(local?.058:.18)))
   const relativeSpeed=local?0:(distance-lastDistance)/Math.max(.025,elapsed)
   radial+=(relativeSpeed-radial)*(1-Math.exp(-elapsed/.09))
  }
  if(!local)silasDrivetrain(remote,speed,load,.9)
  const {rpm=950,gear=1}=local?vehicle:remote
  const revs=Math.max(950,rpm)
  const shifted=lastGear!==undefined&&lastGear!==gear
  const change=shifted?Math.sign(gear-lastGear):0
  if(shifted&&load>.45)lastShift=t
  if(change>0)lastUp=t
  if(change<0)lastDown=t
  onCam=revs>=(onCam?silasHandling.vtecRpm-120:silasHandling.vtecRpm)

  // The physics uses extra RPM at zero speed for launch and wheelspin.
  // Fade that into the actual wheel-driven RPM for the sound of clutch take-up.
  const launch=gear===1&&speed<5
  const launchRpm=950+650*load+Math.max(0,speed-2.1)*475
  const targetRpm=launch?Math.min(revs,launchRpm):revs
  soundRpm=fresh?targetRpm:soundRpm+(targetRpm-soundRpm)*(1-Math.exp(-elapsed/(shifted?.047:.082)))
  // Quick blend into the high cam: the crossover stays crisp, without a
  // hard step in level or brightness.
  cam=fresh?+onCam:cam+((onCam?1:0)-cam)*(1-Math.exp(-elapsed/.045))
  const idle=1-clip((soundRpm-1500)/920,0,1)
  const blend=Math.sqrt(1-idle)
  const mix=[Math.sqrt(idle),blend*(1-cam),blend*cam*1.16]
  const doppler=343/(343+clip(radial,-58,58))
  // A downshift gets a short overrun blip, an upshift a brief exhaust cut.
  const blip=Math.exp(-(t-lastDown)/.16)
  const overrun=clip((soundRpm-2800)/3500,0,1)*(1-load)
  const exhaust=(.22+.58*load+.14*overrun)*(1-.30*Math.exp(-(t-lastUp)/.12))*(1+.22*blip)
  voice.loops.forEach(({src,gain},i)=>{
   // The idle take sits at 940 rpm and is faded out by 2420 rpm, so its
   // playback rate needs to reach 2.57 before the low cam takes over.
   src.playbackRate.setTargetAtTime(clip(soundRpm/silasSampleRpm[i],.33,2.6)*doppler,t,.028)
   gain.gain.setTargetAtTime(exhaust*mix[i],t,i===0?.063:.028)
  })
  const resonance=load*(cam*650)
  const cutoff=local?1500+soundRpm*.24+load*850+resonance+600*blip:
   (1900+soundRpm*.29+load*2100+resonance+600*blip)/(1+distance/34)
  voice.filter.frequency.setTargetAtTime(cutoff,t,.055)
  const rear=vehicle.a==null?0:(x*Math.cos(vehicle.a)+z*Math.sin(vehicle.a))/Math.max(3,distance)
  const direction=local?1:.86+.14*clip(rear,-1,1)
  const level=local?.91:(1-distance/120)/(1+(distance/19)**1.45)*direction
  voice.out.gain.setTargetAtTime(level,t,.036)
  const side=z*Math.cos(listener.a)-x*Math.sin(listener.a)
  voice.pan.pan.setTargetAtTime(clip(side/Math.max(5,distance),-.95,.95),t,.06)
  const lifted=local?previousThrottle>.60&&throttle<.18:load>.63&&acceleration<-2.5
  if(!fresh&&t-lastPop>.34){
   const downshiftPop=change<0&&revs>3000
   const burble=revs>2900&&load<.22&&acceleration<-1&&t-lastPop>.85&&Math.random()<.16
   let popLevel=0,rate=1,delay=.024
   if(lifted&&revs>3450&&t-lastShift>.16&&t-lastPop>.55)popLevel=local?.27:.34
   else if(downshiftPop){popLevel=local?.19:.23;rate=.9+Math.random()*.18;delay=.012}
   else if(burble){popLevel=local?.11:.14;rate=.82+Math.random()*.32;delay=.02}
   if(popLevel){
    const src=ac.createBufferSource(),gain=ac.createGain()
    src.buffer=voice.pop;src.playbackRate.value=doppler*rate
    gain.gain.value=popLevel
    src.connect(gain).connect(voice.out)
    src.onended=()=>{src.disconnect();gain.disconnect()}
    src.start(t+delay)
    lastPop=t
   }
  }
  previousThrottle=throttle;lastTime=t;lastId=vehicle.id
  lastDistance=distance;lastSpeed=speed;lastGear=gear
 }
}
