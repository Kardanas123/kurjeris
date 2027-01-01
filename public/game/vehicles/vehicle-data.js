// Stable array indices are also the multiplayer vehicle IDs. Append new entries.
const vehicleDefinitions = [
  {id:'prius', name:'Prius', description:'Hibridas', modelRef:'builtin:prius', class:'sedan',
    massKg:1390, powerKW:153, wheelbaseM:2.7, drivetrain:'FWD', topSpeedKmh:220,
    launchForce:6030, wheelRadiusM:.317, lengthM:4.22, widthM:1.76},
  {id:'sprint', name:'Sprint', description:'Kompaktiškas', modelRef:'builtin:sprint', class:'compact',
    massKg:1140, powerKW:134, wheelbaseM:2.45, drivetrain:'FWD', topSpeedKmh:203, launchForce:5620},
  {id:'atlas', name:'Atlas', description:'Visureigis', modelRef:'builtin:atlas', class:'SUV',
    massKg:1910, powerKW:166, wheelbaseM:2.94, drivetrain:'AWD', topSpeedKmh:188, launchForce:6570, gripMultiplier:.97},
  {id:'a3', name:'Audi A3', description:'Sportback', modelRef:'builtin:a3', class:'compact',
    massKg:1435, powerKW:185, wheelbaseM:2.63, wheelRadiusM:.324, drivetrain:'FWD', topSpeedKmh:240,
    launchForce:7320, gripMultiplier:1.03},
  {id:'vetra', name:'Vėtra GT', description:'Sportinis kupė', modelRef:'Vetra.glb', class:'sports',
    massKg:1260, powerKW:205, drivetrain:'AWD', topSpeedKmh:238, launchForce:7690,
    markers:{front:1.295,rear:-1.285,track:1.602,radius:.33}, lengthM:4.51, widthM:1.85,
    overrides:{frontWeightFraction:.55, gripMultiplier:1.06, peakSlipDeg:13, dryRearGrip:1.28,
      steerRate:1.12, steeringLockDeg:34.38, brakeDecelG:1.86, gripAssist:5, steerKick:1.4,
      handBrake:2.8, handBrakeDrive:.5, handBrakeRamp:.12, steerSpeed:.0035, steerSpeedHigh:.001}},
  {id:'silas', name:'Šilas R', description:'K20 hečbekas', modelRef:'Silas.glb', class:'compact',
    massKg:980, powerKW:230*.73549875, drivetrain:'FWD', topSpeedKmh:240,
    markers:{front:1.185,rear:-1.315,track:1.47,radius:.285}, lengthM:4.125, widthM:1.76,
    torqueNm:210, finalDrive:4.65, gearRatios:[3.25,2.13,1.56,1.23,1,.78], efficiency:.94,
    idleRPM:950, redlineRPM:8400, shiftUp:8100, shiftDown:3600, vtecRpm:5700,
    overrides:{gripMultiplier:1.04, dryLateralGrip:1.10, dryRearGrip:1.32, powerSlipDamping:1.1,
      brakeDecelG:1.94, steerRate:.8, steeringLockDeg:38.96, gripAssist:9, steerKick:.7,
      handBrake:3.8, steerSpeed:.0035, steerSpeedHigh:.001}},
  {id:'x2', name:'X2', description:'V8 Twin Turbo', modelRef:'X2.glb', class:'sports',
    massKg:1450, powerKW:1000*.73549875, drivetrain:'AWD', driveBiasFront:.3, topSpeedKmh:350,
    markers:{front:1.41,rear:-1.62,track:1.812,radius:.364}, lengthM:4.89, widthM:2.2,
    frontWeightFraction:.43, torqueNm:1100, finalDrive:3.55, gearRatios:[3.45,2.38,1.8,1.44,1.2,1.04,.9],
    idleRPM:900, redlineRPM:8500, shiftUp:8200, shiftDown:3800, shiftDelay:.06, efficiency:.92,
    maxDriveForce:15450, steerSpeed:.004, steerSpeedHigh:.0016, dryRearGrip:1.16, brakeDecelG:1.85}
]

// Version 1 defaults are part of saved handling. Add a new version for retuning.
const vehiclePresets = {
  // front weight, CoM height, peak/sliding friction, peak angle, lock, brake bias, length, width, radius, CdA, launch m/s²
  compact:[.60,.52,1.05,.82,10,35,.65,4.1,1.75,.30,.62,4.6],
  sedan:  [.55,.52,1.10,.85,10,35,.62,4.6,1.80,.32,.60,4.4],
  sports: [.48,.38,1.35,1.05,9,34,.60,4.5,1.85,.33,.58,6],
  muscle: [.55,.50,1.12,.88,12,35,.63,4.8,1.92,.34,.72,5.5],
  drift:  [.52,.45,1.15,1.02,15,55,.60,4.4,1.8,.32,.65,5],
  SUV:    [.56,.75,.98,.75,11,32,.68,4.8,1.95,.38,.85,3.5],
  van:    [.57,.78,.95,.72,11,32,.68,5.2,2,.36,.95,3],
  truck:  [.48,1.05,.90,.70,12,30,.65,7,2.4,.48,2.5,2]
}

function vehicleConfig(definition) {
  const {id,modelRef,drivetrain,markers,overrides={},version=1}=definition
  if(!overrides||typeof overrides!=='object'||Array.isArray(overrides))throw Error('Invalid overrides')
  for(const [key,value] of Object.entries(definition)){
    if(typeof value==='number'&&!Number.isFinite(value))throw Error(id+' invalid '+key)
  }
  const preset=vehiclePresets[definition.class]
  if(version!==1 || !Array.isArray(preset) || !['FWD','RWD','AWD'].includes(drivetrain) ||
     typeof id!=='string' || !id.trim() || typeof modelRef!=='string' || !modelRef.trim())
    throw Error('Invalid vehicle identity, class, drivetrain or version')
  const [frontWeightFraction,comHeightM,peakMu,slidingMu,peakSlipDeg,steeringLockDeg,
    brakeBiasFront,lengthM,widthM,wheelRadiusM,CdA,launchAcceleration]=preset
  const defaults={frontWeightFraction,comHeightM,peakMu,slidingMu,peakSlipDeg,steeringLockDeg,
    brakeBiasFront,lengthM,widthM,wheelRadiusM,CdA,launchAcceleration,
    massKg:undefined,powerKW:undefined,wheelbaseM:undefined,
    driveBiasFront:drivetrain==='FWD'?1:drivetrain==='RWD'?0:.5,
    gripMultiplier:1,dryLateralGrip:1,dryRearGrip:1,brakeDecelG:1.67,efficiency:1,
    steerRate:1,steerSpeed:.008,gripAssist:7,steerKick:1,handBrake:3.2,
    handBrakeDrive:drivetrain==='FWD'?1:0,handBrakeRamp:0,powerSlipDamping:0,
    Crr:.015,inertiaMultiplier:.8,falloffDeg:18,idleRPM:900,redlineRPM:7000,
    shiftDown:2600,finalDrive:4,reverseRatio:3.1,shiftDelay:.09,assists:true}
  const provenance={}, config={id,modelRef,version,class:definition.class,layout:drivetrain.toLowerCase(),provenance}
  function resolve(key,fallback,origin='preset'){
    const source=Object.hasOwn(overrides,key)?'override':Object.hasOwn(definition,key)?'input':origin
    provenance[key]=source
    config[key]=source==='override'?overrides[key]:source==='input'?definition[key]:fallback
  }
  for(const [key,value] of Object.entries(defaults))resolve(key,value)
  resolve('trackWidthM',config.widthM*.84,'derived')
  if(markers){
    const {front,rear,track,radius}=markers
    if(![front,rear,track,radius].every(Number.isFinite)||front<=0||rear>=0||track<=0||radius<=0)throw Error(id+' invalid markers')
    for(const [key,value] of Object.entries({wheelbaseM:front-rear,trackWidthM:track,wheelRadiusM:radius})){
      resolve(key,value,'derived')
      if(Math.abs(config[key]-value)>.02)throw Error(id+' marker mismatch: '+key)
    }
  }
  resolve('launchForce',config.massKg*config.launchAcceleration,'derived')
  resolve('shiftUp',config.redlineRPM*.95,'derived')
  resolve('steerSpeedHigh',config.steerSpeed,'derived')
  resolve('rearPeakMu',config.peakMu,'derived')
  resolve('rearSlidingMu',definition.class==='drift'?config.rearPeakMu*.96:config.slidingMu,'derived')
  for(const key of ['topSpeedKmh','gearRatios','torqueNm','vtecRpm','maxDriveForce'])
    if(Object.hasOwn(definition,key)||Object.hasOwn(overrides,key))resolve(key)
  if(config.gearRatios&&!Object.hasOwn(config,'torqueNm'))
    resolve('torqueNm',config.powerKW*1000*30/(Math.PI*config.redlineRPM*.85),'derived')
  const metadata=['id','name','description','version','modelRef','class','drivetrain','markers','overrides']
  for(const key of Object.keys(definition)){
    if(!metadata.includes(key)&&!Object.hasOwn(provenance,key))throw Error(id+' unknown field '+key)
  }
  for(const key of Object.keys(overrides))if(!Object.hasOwn(provenance,key))throw Error(id+' unknown override '+key)
  const allowZero=['powerKW','launchForce','driveBiasFront','brakeBiasFront','handBrakeDrive','handBrakeRamp',
    'powerSlipDamping','steerSpeed','steerSpeedHigh','gripAssist','steerKick','shiftDelay','Crr','CdA','handBrake']
  for(const key of Object.keys(provenance)){
    const value=config[key]
    if(key==='assists'&&typeof value==='boolean')continue
    if(key==='gearRatios'&&Array.isArray(value)&&value.length&&value.every(n=>Number.isFinite(n)&&n>0))continue
    if(!Number.isFinite(value)||value<0||(!allowZero.includes(key)&&!value)||key==='gearRatios'||key==='assists')
      throw Error(id+' invalid '+key)
  }
  const c=config
  if(c.frontWeightFraction>=1||c.driveBiasFront>1||c.brakeBiasFront>1||c.handBrakeDrive>1||c.efficiency>1||
     (drivetrain!=='AWD'&&c.driveBiasFront!==defaults.driveBiasFront)||c.steeringLockDeg>=90||c.peakSlipDeg>=90||
     c.slidingMu>c.peakMu||c.rearSlidingMu>c.rearPeakMu||c.lengthM<c.wheelbaseM||c.widthM<c.trackWidthM||
     c.wheelbaseM<1||c.wheelbaseM>12||c.wheelRadiusM>1.5||c.wheelRadiusM<.1||
     !(c.idleRPM<c.shiftDown&&c.shiftDown<c.shiftUp&&c.shiftUp<=c.redlineRPM))
    throw Error(id+' inconsistent geometry, grip, ratios or limits')
  const power=c.powerKW*1000
  if(c.gearRatios?.some((ratio,index)=>index>0&&ratio>=c.gearRatios[index-1]))
    throw Error(id+' gear ratios must decrease')
  if(c.gearRatios&&(!c.torqueNm||power>c.torqueNm*c.redlineRPM*Math.PI/30))
    throw Error(id+' geared drivetrain needs sufficient torque at redline')
  const derived={mass:c.massKg,power,wheelbase:c.wheelbaseM,wheelRadius:c.wheelRadiusM,
    force:c.launchForce,maxSpeed:(c.topSpeedKmh??324)/3.6,grip:c.gripMultiplier,
    steerAngle:c.steeringLockDeg*Math.PI/180,peakSlip:c.peakSlipDeg*Math.PI/180,falloff:c.falloffDeg*Math.PI/180,
    frontArm:c.wheelbaseM*(1-c.frontWeightFraction),rearArm:c.wheelbaseM*c.frontWeightFraction,
    inertia:c.massKg*(c.lengthM**2+c.widthM**2)/12*c.inertiaMultiplier,
    frontLoad:c.massKg*9.81*c.frontWeightFraction,rearLoad:c.massKg*9.81*(1-c.frontWeightFraction),
    frontMarker:markers?.front??c.wheelbaseM/2,rearMarker:markers?.rear??-c.wheelbaseM/2,
    redline:c.redlineRPM}
  if(c.gearRatios){
    c.gearRatios=[...c.gearRatios]
    derived.ratios=c.gearRatios
  }
  for(const [key,value] of Object.entries(derived)){
    if(key!=='ratios'&&!Number.isFinite(value))throw Error(id+' invalid derived '+key)
    provenance[key]='derived'
  }
  Object.assign(provenance,{id:'input',modelRef:'input',layout:'input',class:'input'})
  return Object.assign(c,derived)
}
function readWheelMarkers(nodes){
  const wheels=nodes.filter(n=>n.name?.startsWith('Wheel_'))
  if(wheels.length!==4)throw Error('Expected four wheels')
  const positions=['FL','FR','RL','RR'].map(suffix=>{
    const wheel=wheels.find(w=>w.name==='Wheel_'+suffix)
    const p=wheel?.translation
    if(!p||p.length!==3||!p.every(Number.isFinite)||wheel.scale?.some(n=>n!==1))
      throw Error('Invalid wheel marker '+suffix)
    return p
  })
  const [fl,fr,rl,rr]=positions
  if(fl[0]<=0||rl[0]>=0||fl[2]>=0||fr[2]<=0||rl[2]>=0||rr[2]<=0||
     Math.abs(fl[0]-fr[0])>.02||Math.abs(rl[0]-rr[0])>.02||
     positions.some(p=>Math.abs(p[1]-fl[1])>.02))throw Error('Unexpected wheel orientation or scale')
  return {front:fl[0],rear:rl[0],radius:fl[1],track:(fr[2]-fl[2]+rr[2]-rl[2])/2}
}

function checkWheelMarkers(tune,nodes){
  const actual=readWheelMarkers(nodes)
  for(const [key,value] of Object.entries({front:tune.frontMarker,rear:tune.rearMarker,
    track:tune.trackWidthM,radius:tune.wheelRadius})){
    if(Math.abs(actual[key]-value)>.02)throw Error(tune.id+' GLB mismatch: '+key)
  }
}
const garageCars=vehicleDefinitions.map((d,index)=>{
  if(vehicleDefinitions.findIndex(entry=>entry.id===d.id)!==index)throw Error('Duplicate vehicle '+d.id)
  if(index>=4&&!d.markers)throw Error(d.id+' missing GLB markers')
  if(index>=4&&!/^[a-zA-Z0-9_-]+[.]glb$/.test(d.modelRef))throw Error('Invalid garage GLB')
  return [d.name||d.id,d.description||d.class,vehicleConfig(d)]
})
const handling297=garageCars[0][2]
const silasHandling=garageCars[5][2]
if(typeof module!=='undefined')module.exports={vehicleConfig,vehicleDefinitions,garageCars,readWheelMarkers,checkWheelMarkers}
