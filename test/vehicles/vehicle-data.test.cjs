const test = require('node:test')
const assert = require('node:assert/strict')
const {vehicleConfig, vehicleDefinitions, garageCars} = require('../../public/game/vehicles/vehicle-data.js')
const {resolveVehicle, simulator} = require('../../scripts/vehicle.cjs')

const sample = {id:'sample',modelRef:'Vetra.glb',massKg:1450,powerKW:250,class:'sports',drivetrain:'RWD'}

test('actual GLB hubs match garage data and can supply missing geometry', () => {
  for (const definition of vehicleDefinitions) assert.deepEqual(resolveVehicle(definition), vehicleConfig(definition))
  const config = resolveVehicle(sample)
  assert.ok(Math.abs(config.wheelbase-2.58)<.001)
  assert.equal(config.provenance.wheelbaseM,'derived')
  assert.equal(config.provenance.frontWeightFraction,'preset')
  assert.throws(()=>resolveVehicle({...sample,wheelbaseM:3}))
})

test('regeneration is deterministic and overrides recompute dependent fields', () => {
  const definition = {...sample,wheelbaseM:2.6,overrides:{massKg:1350,frontWeightFraction:.4}}
  const config = vehicleConfig(definition)
  assert.deepEqual(vehicleConfig(JSON.parse(JSON.stringify(definition))),config)
  assert.deepEqual(JSON.parse(JSON.stringify(config)),config)
  assert.equal(config.provenance.massKg,'override')
  assert.equal(config.frontLoad,1350*9.81*.4)
  assert.equal(config.driveBiasFront,0)
  assert.equal(config.frontArm+config.rearArm,2.6)
  assert.equal(config.force,1350*6)
  for(const bad of [{version:2},{wheelRadiusM:0},{drivetrain:'4x4'},{massKg:NaN},{powerKW:-1},
    {gearRatios:[0]},{gearRatios:[1],torqueNm:5},{overrides:{bogus:1}},{overrides:{massKg:0}},
    {overrides:{peakMu:.1}},{overrides:{driveBiasFront:1}}]){
    assert.throws(()=>vehicleConfig({...definition,...bad}))
  }
})

test('fixed steps replay identical input at 30, 60 and 144 frames per second', () => {
  function replay(handling,fps){
    const {advanceVehicle,keys,car}=simulator(handling)
    let remainder=0
    keys.KeyW=1
    for(const turn of [0,0,.35,-.35,0]){
      for(let frame=0;frame<fps;frame++) remainder=advanceVehicle(remainder,1/fps,turn)
    }
    return [car.x,car.y,car.a,car.v,car.side,car.yaw]
  }
  for(const [, , handling] of garageCars){
    const result=replay(handling,30)
    assert.ok(result.every(Number.isFinite))
    assert.deepEqual(replay(handling,60),result)
    assert.deepEqual(replay(handling,144),result)
  }
})

test('split surfaces, acceleration and braking change each axle load and capacity', () => {
  for(const drivetrain of ['FWD','RWD','AWD']){
    const handling=resolveVehicle({...sample,drivetrain})
    const {car,keys,step}=simulator(handling,x=>x>0?'ice':1)
    car.v=15
    keys.KeyW=1
    step(1/120)
    const {front,rear}=car.telemetry
    assert.ok(front.grip<rear.grip)
    for(let i=0;i<60;i++)step(1/120)
    assert.ok(front.fz<handling.frontLoad)
    keys.KeyW=0
    keys.KeyS=1
    for(let i=0;i<60;i++){
      const before=car.v
      step(1/120)
      assert.ok(car.v<=before && car.v>=0)
      for(const axle of [front,rear]) assert.ok(Math.hypot(axle.fx,axle.fy)<=axle.limit+1e-6)
    }
    assert.ok(front.fz>handling.frontLoad)
  }
})

test('all garage cars stop near zero without reversing, and coast without engine power', () => {
  for(const [, , handling] of garageCars){
    const {car,step,keys}=simulator(handling)
    car.v=.2
    keys.KeyS=1
    step(1/120)
    step(1/120)
    assert.equal(car.v,0)
    keys.KeyS=0
    for(let i=0;i<60;i++)step(1/120)
    assert.equal(car.v,0)
    assert.equal(car.side,0)
    assert.equal(car.yaw,0)
  }
  const {car,step,keys}=simulator(resolveVehicle({...sample,powerKW:0}))
  keys.KeyW=1
  for(let i=0;i<120;i++)step(1/120)
  assert.equal(car.v,0)
})

test('custom geared car drives without Šilas data and responds to a moving surface boundary', () => {
  const definition={...sample,gearRatios:[3.1,2.1,1.3,1,.75],redlineRPM:6500,assists:false}
  const handling=resolveVehicle(definition)
  let ground=1
  const {car,step,keys}=simulator(handling,()=>ground)
  keys.KeyW=1
  for(let i=0;i<600;i++)step(1/120)
  assert.ok(car.gear>1 && car.rpm<=6500)
  assert.equal(car.telemetry.assistYaw,0)
  ground='ice'
  step(1/120)
  assert.ok(car.telemetry.front.grip<1 && car.telemetry.front.grip>.18)
  for(let i=0;i<120;i++)step(1/120)
  assert.ok(Math.abs(car.telemetry.front.grip-.18)<1e-6)
})
