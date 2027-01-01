const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const game=path.join(__dirname,'../../public/game/vehicles')
const clip=(v,l,h)=>Math.max(l,Math.min(v,h))
const {vehicleConfig,garageCars,vehicleDefinitions}=require('../../public/game/vehicles/vehicle-data.js')
const physics=fs.readFileSync(path.join(game,'physics.js'),'utf8')

// Run the real physics step in the same minimal context the game and the
// other physics tests use. Only the globals step() actually reads are supplied.
function load(car,keys={}){
 const context=vm.createContext({car,keys,env:{wet:0,water:0},clip,elev:()=>0,surface:()=>1,
  glass301:{bump(){}},console,Math,WeakMap,Map,performance:{now:()=>0}})
 vm.runInContext(physics,context)
 return {step:vm.runInContext('step',context),headingAssist:vm.runInContext('headingAssist',context)}
}
// Hold the pedals for `seconds` and report the final state of the car, plus
// the largest slide and drift it reached along the way.
function drive(handling,{throttle=1,steer=0,space=false,seconds=1.5,start=14}={}){
 handling=vehicleConfig({...vehicleDefinitions[0],massKg:handling.mass,powerKW:handling.power/1000,
  wheelbaseM:handling.wheelbase,launchForce:handling.force,drivetrain:handling.layout.toUpperCase(),
  assists:handling.gripAssist!==0,steerSpeed:handling.steerSpeed??.008,
  topSpeedKmh:(handling.maxSpeed??220/3.6)*3.6,steeringLockDeg:(handling.steerAngle??.61)*180/Math.PI})
 const keys={}
 if(throttle)keys.KeyW=1
 if(steer<0)keys.KeyA=1
 else if(steer>0)keys.KeyD=1
 if(space)keys.Space=1
 const car={x:0,y:0,a:0,v:start,side:0,steer:0,yaw:0,dist:0,handling}
 const {step}=load(car,keys)
 car.maxSide=0;car.maxDrift=0
 for(let i=0;i<Math.round(seconds*120);i++){
  step(1/120)
  car.maxSide=Math.max(car.maxSide,Math.abs(car.side))
  car.maxDrift=Math.max(car.maxDrift,car.drift||0)
 }
 return car
}

test('combined tyre forces stay inside the load-dependent grip circle',()=>{
 for(const layout of ['fwd','rwd','awd']){
  const car=drive({mass:1200,power:150000,force:6000,wheelbase:2.5,layout},{steer:1})
  const {front,rear}=car.telemetry
  assert.ok(Math.abs(front.fz+rear.fz-1200*9.81)<1e-6)
  for(const axle of [front,rear])assert.ok(Math.hypot(axle.fx,axle.fy)<=axle.limit+1e-6)
  if(layout==='fwd')assert.equal(rear.fx,0)
  if(layout==='rwd')assert.equal(front.fx,0)
 }
})

test('throttle steers a front-drive car into understeer and a rear-drive car into oversteer',()=>{
 const base={mass:1200,power:150000,force:6000,maxSpeed:240/3.6,wheelbase:2.5}
 const fwd=drive({...base,layout:'fwd'},{throttle:1,steer:1})
 const rwd=drive({...base,layout:'rwd'},{throttle:1,steer:1})
 assert.ok(fwd.yaw<.9,'a front-drive car stays controllable on the power')
 assert.ok(rwd.yaw>fwd.yaw+.4,'the rear-drive car rotates far more than the front-drive car')
})

test('a front-drive car drifts on the handbrake and on a lift, not on throttle',()=>{
 const base={mass:1200,power:150000,force:6000,maxSpeed:240/3.6,wheelbase:2.5,layout:'fwd'}
 const turn=drive(base,{throttle:1,steer:1,start:14})
 const drift=drive(base,{throttle:0,steer:1,space:true,start:18})
 const lift=drive(base,{throttle:0,steer:1,start:18})
 assert.ok(drift.maxSide>1,'the handbrake breaks the rear loose')
 assert.ok(drift.maxDrift>.9,'the handbrake slide is exposed as a drift value for the effects')
 assert.ok(drift.a>turn.a,'the handbrake rotates the car more over the whole maneuver')
 assert.ok(lift.yaw>turn.yaw,'lifting off mid-corner rotates the car more than the throttle')
})

test('every car declares a drivetrain layout',()=>{
 const cars=garageCars,handling297=cars[0][2]
 const layouts=new Set(['fwd','rwd','awd'])
 for(const [name,,handling] of cars)assert.ok(layouts.has(handling.layout),name+' needs a drivetrain layout')
 const vetra=cars.find(c=>c[0]==='Vėtra GT')[2]
 const silas=cars.find(c=>c[0]==='Šilas R')[2]
 assert.equal(vetra.layout,'awd','Vėtra GT is the all-wheel-drive coupe')
 assert.equal(silas.layout,'fwd','Šilas R is the front-wheel-drive hatch')
 assert.equal(handling297.layout,'fwd','the Prius handling is front-wheel drive')
})

test('the arcade heading assist is planted, layout-aware and lets a drift through',()=>{
 const {headingAssist}=load({})
 // Turning the wheel adds a little direct yaw, so the nose bites where it is
 // pointed instead of losing all of the turn-in to the speed-sensitive steering.
 const straight=headingAssist({layout:'fwd'},0,0,1,.4)
 assert.ok(straight.kick>0,'turning the wheel adds a bite of direct yaw')
 assert.ok(headingAssist({layout:'fwd'},0,0,1,0).kick===0,'a centred wheel adds nothing')
 // A handbrake slide or a lift-off fades the pull so the driver can rotate the car.
 const grip=headingAssist({layout:'fwd'},0,0,1,0).rate
 assert.ok(headingAssist({layout:'fwd'},1,0,1,0).rate<grip,'a handbrake drift fades the assist')
 assert.ok(headingAssist({layout:'fwd'},0,1,1,0).rate<grip,'a lift-off fades the assist')
 // The drivetrain decides how planted the car is: front-drive keeps the most,
 // rear-drive the least, so a power slide still rotates the car.
 assert.ok(grip>headingAssist({layout:'rwd'},0,0,1,0).rate,'front-drive is more planted than rear-drive')
 assert.ok(grip>headingAssist({layout:'awd'},0,0,1,0).rate,'front-drive is more planted than all-wheel drive')
 // A car may override or switch the pull off completely.
 assert.equal(headingAssist({layout:'fwd',gripAssist:0},0,0,1,0).rate,0)
 assert.equal(headingAssist({layout:'fwd',gripAssist:5},0,0,1,0).rate,5)
})

test('the arcade assist keeps a full-lock corner taut and carries speed',()=>{
 const base={mass:1200,power:150000,force:6000,maxSpeed:240/3.6,wheelbase:2.5,layout:'fwd'}
 const arcade=drive(base,{throttle:0,steer:1,start:20,seconds:3})
 const plain=drive({...base,gripAssist:0,steerKick:0},{throttle:0,steer:1,start:20,seconds:3})
 assert.ok(arcade.maxSide<plain.maxSide,'the assist stops the tail sliding all the way out')
 assert.ok(arcade.v>plain.v,'and the car carries its speed through the corner')
})

test('the two arcade cars are tuned apart and hold their speed in a drift',()=>{
 const cars=garageCars,handling297=cars[0][2]
 const vetra=cars.find(c=>c[0]==='Vėtra GT')[2]
 const silas=cars.find(c=>c[0]==='Šilas R')[2]
 for(const [name,car] of [['Vėtra GT',vetra],['Šilas R',silas]]){
  assert.ok(Number.isFinite(car.gripAssist),name+' needs a gripAssist')
  assert.ok(Number.isFinite(car.handBrake),name+' needs a handBrake')
 }
 // The hatch is the most planted, the coupe keeps a little more slide to play with.
 assert.ok(silas.gripAssist>vetra.gripAssist,'Šilas R is more planted than Vėtra GT')
 // The handbrake is a drift tool, not a brake: it should not scrub speed away.
 assert.ok(vetra.handBrake<5.2&&silas.handBrake<5.2,'the handbrake keeps momentum')
 // Both keep a usable lock at motorway speed instead of the near-locked feel
 // the old speed-sensitive steering left at 90 km/h and above.
 assert.ok(vetra.steerSpeed<.008&&silas.steerSpeed<.008,'both arcade cars keep more lock at speed')
})

test('a lower steerSpeed keeps a usable lock at motorway speed',()=>{
 const base={mass:1200,power:150000,force:6000,maxSpeed:240/3.6,wheelbase:2.5,layout:'fwd',steerAngle:.6}
 const lock=handling=>Math.abs(drive({...base,...handling},{throttle:1,steer:1,start:25,seconds:1.2}).steer)
 const sharp=lock({steerSpeed:.0035})
 const stock=lock({steerSpeed:.008})
 assert.ok(sharp>stock*1.4,'the sharper lock keeps over 40% more steering angle at 90+ km/h')
})
