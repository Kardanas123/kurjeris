// Šilas R uses the same Honda B18C exhaust pull for both perspectives, see
// assets/vehicles/silas/audio: one loop per reference rpm, cut from the
// recording at that rpm, so the timbre follows the revs like the pull does.
// Names are the measured firing frequencies (rpm = 30 * f0); the last sample
// is the rev limiter pop.
const silasSamples=['940','2610','3480','4270','5120','6320','7190','pop']
const silasSampleRpm=[940,2610,3480,4270,5120,6320,7190]
const silasProfile={prefix:'Silas',tune:silasHandling,rpms:silasSampleRpm,samples:silasSamples,banks:new WeakMap()}
// The X2's exhaust layers, compressor and blow-off valve are recorded WAVs.
const x2SampleRpm=[950,1800,2850,3750,4800,6300]
const x2Profile={prefix:'X2',tune:garageCars[6][2],rpms:x2SampleRpm,
 samples:[...x2SampleRpm,'turbo','bov','growl'],banks:new WeakMap(),turbo:true}
const exhaustPopBank={prefix:'Exhaust',samples:['lift','upshift','downshift','burble'],banks:new WeakMap()}

function silasMix(rpm){return engineSampleMix(rpm,silasSampleRpm)}
const sampledProfiles=[silasProfile,x2Profile]

// Equal-power crossfade between the two loops around `rpm`, spaced on a log
// scale: both play the same note and only the timbre slides. Below the first
// reference the idle loop plays alone, above the last the top loop is pitched
// up to the redline.
function engineSampleMix(rpm,rpms){
 const mix=new Array(rpms.length).fill(0)
 if(rpm<=rpms[0]){mix[0]=1;return mix}
 let i=1
 while(i<rpms.length-1&&rpm>rpms[i])i++
 const lo=rpms[i-1],hi=rpms[i]
 const u=clip(Math.log(rpm/lo)/Math.log(hi/lo),0,1)
 mix[i-1]=Math.cos(u*Math.PI/2);mix[i]=Math.sin(u*Math.PI/2)
 return mix
}
function motorSoundBank(ac,t,{banks,prefix,samples}){
 let bank=banks.get(ac)
 if(!bank){bank={retry:0};banks.set(ac,bank)}
 if(!bank.buffers&&!bank.loading&&t>=bank.retry){
  bank.loading=true
  Promise.all(samples.map(async name=>{
   const url='game/sounds/'+prefix+'-'+name+'.wav'
   const response=await fetch(url,{signal:AbortSignal.timeout(10000)})
   if(!response.ok)throw Error(url+' '+response.status)
   return ac.decodeAudioData(await response.arrayBuffer())
  })).then(buffers=>{bank.buffers=buffers}).catch(error=>{
   bank.retry=ac.currentTime+5
   console.warn(prefix+' audio failed to load',error)
  }).finally(()=>{bank.loading=false})
 }
 return bank.buffers
}

function motorSampleVoice(ac,bus,buffers,local,{rpms,turbo}){
 const out=ac.createGain(),pan=motorPanner(ac,local),filter=ac.createBiquadFilter()
 out.gain.value=0
 filter.type='lowpass';filter.Q.value=.4
 let exhaustOutput=filter
 if(turbo){
  const bass=ac.createBiquadFilter()
  bass.type='lowshelf'
  bass.frequency.value=240
  bass.gain.value=2.5
  exhaustOutput=filter.connect(bass)
 }
 exhaustOutput.connect(out).connect(pan).connect(bus)
 function loop(buffer,destination){
  const src=ac.createBufferSource(),gain=ac.createGain()
  src.buffer=buffer;src.loop=true
  gain.gain.value=0
  src.connect(gain).connect(destination)
  src.start()
  return {src,gain}
 }
 const loops=buffers.slice(0,rpms.length).map(buffer=>loop(buffer,filter))
 const [compressorSample,bov,growlSample]=buffers.slice(rpms.length)
 const compressor=turbo?loop(compressorSample,out):null
 const growlFilter=turbo?ac.createBiquadFilter():null
 if(growlFilter){
  growlFilter.type='lowpass'
  growlFilter.frequency.value=620
  growlFilter.Q.value=.5
  growlFilter.connect(filter)
 }
 const growl=turbo?loop(growlSample,growlFilter):null
 const running=turbo?[...loops,compressor,growl]:loops
 loops[loops.length-1].src.onended=()=>{
  for(const {src,gain} of running){src.disconnect();gain.disconnect()}
  if(growlFilter)growlFilter.disconnect()
  filter.disconnect()
  if(exhaustOutput!==filter)exhaustOutput.disconnect()
  out.disconnect();pan.disconnect()
 }
 return {out,pan,filter,loops,compressor,growl,running,pop:turbo?null:compressorSample,bov}
}

function motorOneShot(ac,out,buffer,level,rate,time){
 const src=ac.createBufferSource(),gain=ac.createGain()
 src.buffer=buffer;src.playbackRate.value=rate
 gain.gain.value=level
 src.connect(gain).connect(out)
 src.onended=()=>{src.disconnect();gain.disconnect()}
 src.start(time)
}

function playExhaustPop(ac,output,samples,cue,time,level,rate){
 const buffer=samples?.[exhaustPopBank.samples.indexOf(cue)]
 if(!buffer)return false
 motorOneShot(ac,output,buffer,level,rate,time)
 return true
}

// Estimate boost to control the two turbo WAV samples.
function turboPlayback(voice,ac,t,dt,throttle,rpm,upshift,doppler){
 const target=throttle*clip((rpm-1550)/3250,0,1)
 const pressure=voice.pressure||0
 const release=throttle<.18&&pressure>.26
 if(release&&t>=(voice.bovUntil??0)){
  const rate=doppler*(1.09-.14*pressure)
  motorOneShot(ac,voice.out,voice.bov,.22+.37*pressure,rate,t)
  voice.bovUntil=t+voice.bov.duration/rate
 }
 const start=release?0:upshift?pressure*.8:pressure
 const boost=start+(target-start)*(1-Math.exp(-dt/(target>start?.36:.19)))
 voice.pressure=boost
 const {src,gain}=voice.compressor
 src.playbackRate.setTargetAtTime((.31+.52*boost+.21*rpm/8500)*doppler,t,.11)
 gain.gain.setTargetAtTime(.18*boost,t,release?.028:.08)
 return release
}

function sampledMotor(profile,local){
 const {tune,rpms,turbo}=profile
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
    for(const {src} of voice.running)src.stop(t+.15)
    voice=null
   }
   lastTime=-Infinity
   return
  }
  if(!voice){
   const buffers=motorSoundBank(ac,t,profile)
   if(!buffers)return
   voice=motorSampleVoice(ac,bus,buffers,local,profile)
  }
  const elapsed=t-lastTime,fresh=elapsed>.35||lastId!==vehicle.id
  const speed=Math.abs(vehicle.v)
  const acceleration=fresh?0:(speed-lastSpeed)/Math.max(.025,elapsed)
  const throttle=local?clip(Math.abs(vehicle.throttle||0),0,1):
   clip(.25+.28*Math.min(1,speed/28)+acceleration*.17,.05,1)
  if(fresh){
   voice.pressure=0
   remote.gear=1;remote.shiftTime=0;onCam=false;cam=0;lastGear=undefined
   load=throttle;previousThrottle=throttle;radial=0
   lastShift=lastPop=lastUp=lastDown=-Infinity
  }else{
   load+=(throttle-load)*(1-Math.exp(-elapsed/(local?.058:.18)))
   const relativeSpeed=local?0:(distance-lastDistance)/Math.max(.025,elapsed)
   radial+=(relativeSpeed-radial)*(1-Math.exp(-elapsed/.09))
  }
  if(!local)gearedForce(tune,remote,speed,load,elapsed)
  const {rpm=tune.idleRPM,gear=1}=local?vehicle:remote
  const revs=Math.max(tune.idleRPM,rpm)
  const shifted=lastGear!==undefined&&lastGear!==gear
  const change=shifted?Math.sign(gear-lastGear):0
  if(shifted&&load>.45)lastShift=t
  if(change>0)lastUp=t
  if(change<0)lastDown=t
  onCam=!!tune.vtecRpm&&revs>=(onCam?tune.vtecRpm-120:tune.vtecRpm)

  // The physics uses extra RPM at zero speed for launch and wheelspin.
  // Fade that into the actual wheel-driven RPM for the sound of clutch take-up.
  const launch=gear===1&&speed<5
  const launchRpm=tune.idleRPM+650*load+Math.max(0,speed-2.1)*475
  const targetRpm=launch?Math.min(revs,launchRpm):revs
  soundRpm=fresh?targetRpm:soundRpm+(targetRpm-soundRpm)*(1-Math.exp(-elapsed/(shifted?.047:.082)))
  // The cam timbre is already in the loops; this flag only keeps the filter
  // bite of the high cam above the crossover.
  cam=fresh?+onCam:cam+((onCam?1:0)-cam)*(1-Math.exp(-elapsed/.045))
  // Keep the V8's low rev tone and narrow the rise in pitch above 3500 RPM.
  const highRevs=turbo?Math.max(0,soundRpm-3500):0
  const exhaustRpm=soundRpm-.28*highRevs
  const mix=engineSampleMix(exhaustRpm,rpms)
  const doppler=343/(343+clip(radial,-58,58))
  // A downshift gets a short overrun blip, an upshift a brief exhaust cut.
  const blip=Math.exp(-(t-lastDown)/.16)
  const overrun=clip((soundRpm-2800)/3500,0,1)*(1-load)
  const exhaust=(.22+.58*load+.14*overrun)*(1-.30*Math.exp(-(t-lastUp)/.12))*(1+.22*blip)
  const exhaustLevel=exhaust*(turbo?1.22:1)
  voice.loops.forEach(({src,gain},i)=>{
   src.playbackRate.setTargetAtTime(clip(exhaustRpm/rpms[i],.33,2.6)*doppler,t,.028)
   gain.gain.setTargetAtTime(exhaustLevel*mix[i],t,i===0?.063:.028)
  })
  const resonance=load*(cam*650)
  const cutoff=local?1500+soundRpm*.24+load*850+resonance+600*blip:
   (1900+soundRpm*.29+load*2100+resonance+600*blip)/(1+distance/34)
  const space=motorSpace(x,z,distance)
  const exhaustCutoff=turbo?.9-.13*clip(highRevs/5000,0,1):1
  voice.filter.frequency.setTargetAtTime(cutoff*space.cutoff*exhaustCutoff,t,.055)
  const rear=vehicle.a==null?0:(x*Math.cos(vehicle.a)+z*Math.sin(vehicle.a))/Math.max(3,distance)
  const direction=local?1:.86+.14*clip(rear,-1,1)
  const level=local?.91:(1-distance/120)/(1+(distance/19)**1.45)*direction
  voice.out.gain.setTargetAtTime(level,t,.036)
  placeMotor(voice.pan,space,t)
  const lifted=local?previousThrottle>.60&&throttle<.18:load>.63&&acceleration<-2.5
  if(turbo){
   const {src,gain}=voice.growl
   const growlLoad=clip((soundRpm-1800)/2100,0,1)*load
   src.playbackRate.setTargetAtTime(exhaustRpm/3600*doppler,t,.055)
   gain.gain.setTargetAtTime(.54*growlLoad*exhaust,t,.085)
   const released=turboPlayback(voice,ac,t,fresh?0:elapsed,throttle,soundRpm,change>0,doppler)
   const pops=motorSoundBank(ac,t,exhaustPopBank)
   if(!fresh&&t-lastPop>.48&&revs>2800){
    let cue,delay=.045,level=.43
    if((released||lifted)&&revs>4100){
     cue='lift';delay=released?.29:.09;level=.63
    }else if(change>0&&throttle>.72){
     cue='upshift';level=.51
    }else if(change<0&&throttle<.4){
     cue='downshift'
    }else if(released||lifted){
     cue='burble';delay=released?.28:.06;level=.36
    }
    if(cue&&playExhaustPop(ac,voice.out,pops,cue,t+delay,level,.86*doppler))lastPop=t+delay
   }
  }else if(!fresh&&t-lastPop>.34){
   const downshiftPop=change<0&&revs>3000
   const burble=revs>2900&&load<.22&&acceleration<-1&&t-lastPop>.85&&Math.random()<.16
   let popLevel=0,rate=1,delay=.024
   if(lifted&&revs>3450&&t-lastShift>.16&&t-lastPop>.55)popLevel=local?.27:.34
   else if(downshiftPop){popLevel=local?.19:.23;rate=.9+Math.random()*.18;delay=.012}
   else if(burble){popLevel=local?.11:.14;rate=.82+Math.random()*.32;delay=.02}
   if(popLevel){
    motorOneShot(ac,voice.out,voice.pop,popLevel,doppler*rate,t+delay)
    lastPop=t
   }
  }
  previousThrottle=throttle;lastTime=t;lastId=vehicle.id
  lastDistance=distance;lastSpeed=speed;lastGear=gear
 }
}
