const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {resolve} = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const data = readFileSync(resolve(__dirname, '../../public/game/vehicles/vehicle-data.js'), 'utf8')
const physics = readFileSync(resolve(__dirname, '../../public/game/vehicles/physics.js'), 'utf8')
const silas = readFileSync(resolve(__dirname, '../../public/game/audio/silas.js'), 'utf8')
const garage = readFileSync(resolve(__dirname, '../../public/game/vehicles/garage.js'), 'utf8')

function simulation({wet = 0, road = true, speed = 0, layout = 'fwd', useSilas = false, useVetra = false,
  surface = () => road ? 1 : 0} = {}) {
  const car = {x: 0, y: 0, a: 0, v: speed / 3.6, side: 0, steer: 0, throttle: 0, dist: 0}
  const context = vm.createContext({
    car,
    keys: {},
    env: {wet, water: 0},
    clip: (value, min, max) => Math.max(min, Math.min(max, value)),
    elev: () => 0,
    surface,
    addEventListener() {},
    glass301: {bump() {}},
    roadImpact46: {contact: () => null}
  })
  vm.runInContext(data + '\n' + silas + '\n' + physics + '\n' + garage, context)
  if (useVetra) car.handling = vm.runInContext('garageCars[4][2]', context)
  else if (useSilas) car.handling = vm.runInContext('silasHandling', context)
  else car.handling = vm.runInContext("vehicleConfig({...vehicleDefinitions[0],drivetrain:'" + layout.toUpperCase() + "'})", context)
  const step = vm.runInContext('step', context)
  const smoke = vm.runInContext('tireSmokeAxles', context)
  return {
    car,
    keys: context.keys,
    tick(frames = 1) { for (let i = 0; i < frames; i++) step(1 / 120) },
    stop: () => vm.runInContext('stopVehicle(car)', context),
    blockedHere: () => vm.runInContext('vehiclePoseBlocked(car.x,car.y,1,0,car.handling)', context),
    smoke: () => Array.from(smoke(car))
  }
}

function stoppingDistance(options) {
  const {car, keys, tick} = simulation({...options, speed: 50})
  keys.KeyS = 1
  for (let i = 0; i < 600 && car.v !== 0; i++) tick()
  assert.equal(car.v, 0, 'car should come to a complete stop')
  return car.dist
}

test('service brake stops promptly from 50 km/h', () => {
  assert.ok(stoppingDistance() < 7, 'dry asphalt stopping distance should be under 7 m')
  assert.ok(stoppingDistance({wet: 1}) < 11, 'wet asphalt stopping distance should be under 11 m')
  assert.ok(stoppingDistance({road: false}) < 13, 'loose-surface stopping distance should be under 13 m')
})

test('a configured longer car detects an obstruction beyond the shorter car nose', () => {
  const surface = (x, y, collision) => collision && x > 2.2 ? -1 : 1
  assert.equal(simulation({useSilas: true, surface}).blockedHere(), false)
  assert.equal(simulation({useVetra: true, surface}).blockedHere(), true)
})

test('stopping for a teleport clears the previous handling state', () => {
  const {car, keys, tick, stop, smoke} = simulation({useVetra: true, speed: 80})
  keys.Space = keys.KeyD = 1
  tick(30)
  assert.ok(car.handBrakePressure > .65 && car.drift > 0)
  const travelled = car.dist
  stop()
  assert.equal(car.v, 0)
  assert.equal(car.ax, 0)
  assert.equal(car.handBrakePressure, 0)
  assert.equal(car.drift, 0)
  assert.equal(car.telemetry, undefined)
  assert.equal(car.dist, travelled)
  assert.deepEqual(smoke(), [false, false])
})

test('handbrake smoke comes from the rear on every drivetrain, in either direction', () => {
  for (const layout of ['fwd', 'rwd', 'awd']) for (const speed of [0, 40, -20]) {
    const {keys, tick, smoke} = simulation({layout, speed})
    keys.Space = 1
    tick()
    assert.deepEqual(smoke(), [false, speed !== 0], `${layout}, ${speed} km/h`)
    keys.Space = 0
    tick()
    assert.deepEqual(smoke(), [false, false], 'straight coasting should end emission')
  }
})

test('power smoke follows the driven axle and the handbrake does not force a burnout', () => {
  for (const [layout, axles] of [['fwd', [true, false]], ['rwd', [false, true]], ['awd', [true, true]]]) {
    const {car, keys, tick, smoke} = simulation({layout})
    keys.KeyW = keys.KeyS = 1
    tick()
    assert.deepEqual(smoke(), axles, layout)
    keys.Space = 1
    tick()
    assert.deepEqual(smoke(), [false, false], layout)
    assert.equal(car.v, 0)
  }
  const {keys, tick, smoke} = simulation({useSilas: true})
  keys.KeyW = 1
  tick()
  assert.deepEqual(smoke(), [true, false], 'front tyres spin at launch in the Šilas')
  keys.KeyW = 0
  tick()
  assert.deepEqual(smoke(), [false, false], 'releasing the accelerator clears power smoke')
  const combined = simulation({useSilas: true, speed: 6})
  combined.keys.KeyW = combined.keys.Space = 1
  combined.tick()
  assert.deepEqual(combined.smoke(), [true, true], 'front wheelspin and rear drag can happen together')
})

test('handbrake allows FWD traction in both directions and keeps the stop before reverse', () => {
  for (const setup of [{}, {useSilas: true}, {useSilas: true, wet: 1}, {useSilas: true, road: false}, {layout: 'rwd'}, {layout: 'awd'}]) {
    const fwd = setup.layout === undefined
    for (const direction of ['KeyW', 'KeyS']) {
      const {car, keys, tick} = simulation(setup)
      keys.Space = keys[direction] = 1
      tick(120)
      assert.equal(car.rearWheelTravel, 0)
      if (fwd && direction === 'KeyS') {
        assert.ok(car.v < 0 && car.wheelTravel < 0 && car.dist > 0)
        keys.Space = 0
        tick()
        assert.ok(car.rearWheelTravel < 0)
      } else if (fwd) assert.ok(car.v > 0 && car.wheelTravel > 0)
      else assert.equal(car.v, 0)
    }
  }
  const {car, keys, tick} = simulation({useSilas: true, speed: 30})
  keys.Space = keys.KeyS = 1
  let stopped = false
  for (let i = 0; i < 240 && car.v >= 0; i++) {
    tick()
    if (car.v === 0) stopped = true
  }
  assert.ok(stopped && car.v < 0)
})

test('Vėtra builds and releases the rear slide progressively and retains partial drive', () => {
  const hand = simulation({useVetra: true, speed: 80})
  const both = simulation({useVetra: true, speed: 80})
  const power = simulation({useVetra: true, speed: 80})
  hand.keys.Space = both.keys.Space = 1
  both.keys.KeyW = power.keys.KeyW = 1
  both.tick()
  assert.ok(both.car.drift > 0 && both.car.drift < .15)
  assert.deepEqual(both.smoke(), [false, false])
  hand.tick(59)
  both.tick(58)
  power.tick(59)
  assert.ok(both.car.drift > .95)
  assert.ok(hand.car.v < both.car.v && both.car.v < power.car.v)
  assert.deepEqual(both.smoke(), [false, true])
  both.keys.Space = 0
  both.tick(12)
  assert.ok(both.car.drift > .4 && both.car.drift < .8)
  both.tick(84)
  assert.ok(both.car.drift < .02)
  assert.deepEqual(both.smoke(), [false, false])
})
