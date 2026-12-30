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

// Reference speeds measured from the exhaust pulse rates in the source clips.
const silasSamples=[
 ['idle',1470],['low',4320],['vtec',6320],['pop',0]
]
const silasBanks=new WeakMap()
function silasSoundBank(ac,t){
 let bank=silasBanks.get(ac)
 if(!bank){bank={retry:0};silasBanks.set(ac,bank)}
 if(!bank.buffers&&!bank.loading&&t>=bank.retry){
  bank.loading=true
  Promise.all(silasSamples.map(async([name])=>{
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

function silasAudio(){
 let voice,previousLoad=0,lastTime=-Infinity,lastPop=-Infinity,lastId,lastDistance=0,onCam=false
 const remote={}
 return function update(ac,bus,t,vehicle,listener,local=false){
  const distance=vehicle&&!local?Math.hypot(vehicle.x-listener.x,vehicle.z-listener.y):0
  if(!vehicle||distance>90){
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
  if(fresh){remote.gear=1;previousLoad=0;lastPop=-Infinity;onCam=false}
  const speed=Math.abs(vehicle.v)
  const load=local?clip(Math.abs(vehicle.throttle||0),0,1):
   fresh?.25:clip(.24+(speed-remote.speed)/Math.max(.025,elapsed)*.22,0,1)
  if(!local)silasDrivetrain(remote,speed,load,.9)
  const rpm=(local?vehicle.rpm:remote.rpm)||950
  onCam=rpm>=(onCam?silasHandling.vtecRpm-120:silasHandling.vtecRpm)
  const idle=1-clip((rpm-1550)/1550,0,1)
  const mix=[Math.sqrt(idle),onCam?0:Math.sqrt(1-idle),onCam?1.26:0]
  const relativeSpeed=local||fresh?0:(distance-lastDistance)/Math.max(.025,elapsed)
  const doppler=343/(343+clip(relativeSpeed,-56,56))
  const exhaust=.21+.57*load
  voice.loops.forEach(({src,gain},i)=>{
   src.playbackRate.setTargetAtTime(clip(rpm/silasSamples[i][1],.46,2.2)*doppler,t,.043)
   gain.gain.setTargetAtTime(mix[i]*exhaust,t,i===0?.065:.032)
  })
  const cutoff=(1350+rpm*.28+load*1950+(onCam?load*1600:0))/(1+distance/48)
  voice.filter.frequency.setTargetAtTime(cutoff,t,.055)
  const level=local?.86:(1-distance/90)/(1+distance/14)*.76
  voice.out.gain.setTargetAtTime(level,t,.035)
  const side=local?0:((vehicle.z-listener.y)*Math.cos(listener.a)-(vehicle.x-listener.x)*Math.sin(listener.a))
  voice.pan.pan.setTargetAtTime(clip(side/Math.max(5,distance),-.95,.95),t,.06)
  if(!fresh&&previousLoad>.60&&load<.18&&rpm>3300&&t-lastPop>.48){
   for(const [delay,gain,rate] of [[.027,.34,1.08],[.106,.23,1.22]]){
    const src=ac.createBufferSource(),level=ac.createGain()
    src.buffer=voice.pop;src.playbackRate.value=rate*doppler
    level.gain.value=gain
    src.connect(level).connect(voice.out)
    src.onended=()=>{src.disconnect();level.disconnect()}
    src.start(t+delay)
   }
   lastPop=t
  }
  previousLoad=load;lastTime=t;lastId=vehicle.id;lastDistance=distance;remote.speed=speed
 }
}
