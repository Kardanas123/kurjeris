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

// Two firing pulses per revolution for a four-stroke inline four. The high
// cam opens a separate upper-harmonic voice without changing engine speed.
function silasAudio(){
 let voice,previousLoad=0,lastTime=-Infinity,lastPop=-Infinity,lastId
 const remote={}
 return function update(ac,bus,t,vehicle,listener,local=false){
  const distance=vehicle&&!local?Math.hypot(vehicle.x-listener.x,vehicle.z-listener.y):0
  if(!vehicle||distance>90){
   if(voice){
    voice.out.gain.setTargetAtTime(0,t,.02)
    for(const src of voice.sources)src.stop(t+.12)
    voice=null
   }
   lastTime=-Infinity
   return
  }
  const fresh=t-lastTime>.35||lastId!==vehicle.id
  if(fresh){remote.gear=1;previousLoad=0;lastPop=-Infinity}
  const speed=Math.abs(vehicle.v)
  const load=local?Math.max(0,Math.abs(vehicle.throttle||0)):
   fresh?.25:clip(.24+(speed-remote.speed)/Math.max(.025,t-lastTime)*.22,0,1)
  if(!local)silasDrivetrain(remote,speed,load,.9)
  const rpm=(local?vehicle.rpm:remote.rpm)||950
  const onCam=rpm>=silasHandling.vtecRpm
  if(!voice){
   const out=ac.createGain(),pan=ac.createStereoPanner()
   out.gain.value=0;out.connect(pan).connect(bus)
   const sources=[],gains=[]
   for(const harmonics of [[0,1,.41,.26,.12,.08,.04],[0,.28,.84,.42,.67,.40,.29,.32,.19,.16,.13]]){
    const src=ac.createOscillator(),gain=ac.createGain()
    src.setPeriodicWave(ac.createPeriodicWave(new Float32Array(harmonics.length),Float32Array.from(harmonics)))
    gain.gain.value=0;src.connect(gain).connect(out);src.start()
    sources.push(src);gains.push(gain)
   }
   const nodes=[...gains,out,pan]
   sources[1].onended=()=>{for(const n of [...sources,...nodes])n.disconnect()}
   voice={out,pan,sources,gains}
  }
  const firing=rpm/30
  voice.sources[0].frequency.setTargetAtTime(firing,t,.035)
  voice.sources[1].frequency.setTargetAtTime(firing*2,t,.035)
  voice.gains[0].gain.setTargetAtTime(.12+.15*load,t,.025)
  voice.gains[1].gain.setTargetAtTime((onCam?.69:.037)*(.25+.75*load),t,.022)
  const level=local?.76:(1-distance/90)/(1+distance/14)*.76
  voice.out.gain.setTargetAtTime(level,t,.035)
  const side=local?0:((vehicle.z-listener.y)*Math.cos(listener.a)-(vehicle.x-listener.x)*Math.sin(listener.a))
  voice.pan.pan.setTargetAtTime(clip(side/Math.max(5,distance),-.95,.95),t,.06)
  if(!fresh&&previousLoad>.60&&load<.18&&rpm>3300&&t-lastPop>.48){
   playVetraPop(ac,voice.out,t+.034,.56,1.7)
   playVetraPop(ac,voice.out,t+.113,.35,1.95)
   lastPop=t
  }
  previousLoad=load;lastTime=t;lastId=vehicle.id;remote.speed=speed
 }
}
