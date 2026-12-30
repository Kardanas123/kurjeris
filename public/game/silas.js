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

// Both perspectives use the same engine take. Distance and cabin filtering
// change how it is heard without changing the engine's exhaust timbre.
const silasSamples=['idle','low','vtec','pop']
const silasSampleRpm=[1470,4320,6320]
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
 let voice,load=0,previousThrottle=0,lastTime=-Infinity,lastPop=-Infinity,lastShift=-Infinity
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
   lastShift=lastPop=-Infinity
  }else{
   load+=(throttle-load)*(1-Math.exp(-elapsed/(local?.058:.18)))
   const relativeSpeed=local?0:(distance-lastDistance)/Math.max(.025,elapsed)
   radial+=(relativeSpeed-radial)*(1-Math.exp(-elapsed/.09))
  }
  if(!local)silasDrivetrain(remote,speed,load,.9)
  const {rpm=950,gear=1}=local?vehicle:remote
  const revs=Math.max(950,rpm)
  const shifted=lastGear!==undefined&&lastGear!==gear
  if(shifted&&load>.45)lastShift=t
  onCam=revs>=(onCam?silasHandling.vtecRpm-120:silasHandling.vtecRpm)

  // The physics uses extra RPM at zero speed for launch and wheelspin.
  // Fade that into the actual wheel-driven RPM for the sound of clutch take-up.
  const launch=gear===1&&speed<5
  const launchRpm=950+650*load+Math.max(0,speed-2.1)*475
  const targetRpm=launch?Math.min(revs,launchRpm):revs
  soundRpm=fresh?targetRpm:soundRpm+(targetRpm-soundRpm)*(1-Math.exp(-elapsed/(shifted?.047:.082)))
  // Blend into the high cam instead of switching: the change should be heard
  // as the engine coming alive, not as a hard step in level or brightness.
  cam=fresh?+onCam:cam+((onCam?1:0)-cam)*(1-Math.exp(-elapsed/.11))
  const idle=1-clip((soundRpm-1500)/920,0,1)
  const blend=Math.sqrt(1-idle)
  const mix=[Math.sqrt(idle),blend*(1-cam),blend*cam*1.1]
  const doppler=343/(343+clip(radial,-58,58))
  const exhaust=(.22+.58*load)*(1-.20*Math.exp(-(t-lastShift)/.10))
  voice.loops.forEach(({src,gain},i)=>{
   src.playbackRate.setTargetAtTime(clip(soundRpm/silasSampleRpm[i],.33,2.25)*doppler,t,.028)
   gain.gain.setTargetAtTime(exhaust*mix[i],t,i===0?.063:.028)
  })
  const resonance=load*(cam*420)
  const cutoff=local?1500+soundRpm*.24+load*850+resonance:
   (1900+soundRpm*.29+load*2100+resonance)/(1+distance/34)
  voice.filter.frequency.setTargetAtTime(cutoff,t,.055)
  const rear=vehicle.a==null?0:(x*Math.cos(vehicle.a)+z*Math.sin(vehicle.a))/Math.max(3,distance)
  const direction=local?1:.86+.14*clip(rear,-1,1)
  const level=local?.91:(1-distance/120)/(1+(distance/19)**1.45)*direction
  voice.out.gain.setTargetAtTime(level,t,.036)
  const side=z*Math.cos(listener.a)-x*Math.sin(listener.a)
  voice.pan.pan.setTargetAtTime(clip(side/Math.max(5,distance),-.95,.95),t,.06)
  const lifted=local?previousThrottle>.60&&throttle<.18:load>.63&&acceleration<-2.5
  if(!fresh&&lifted&&revs>3450&&t-lastShift>.18&&t-lastPop>.55){
   const src=ac.createBufferSource(),gain=ac.createGain()
   src.buffer=voice.pop;src.playbackRate.value=doppler
   gain.gain.value=local?.25:.32
   src.connect(gain).connect(voice.out)
   src.onended=()=>{src.disconnect();gain.disconnect()}
   src.start(t+.024)
   lastPop=t
  }
  previousThrottle=throttle;lastTime=t;lastId=vehicle.id
  lastDistance=distance;lastSpeed=speed;lastGear=gear
 }
}
