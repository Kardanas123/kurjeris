const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {resolve} = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const physics = readFileSync(resolve(__dirname, '../public/game/physics.js'), 'utf8')

function stoppingDistance({wet = 0, road = true} = {}) {
  const car = {x: 0, y: 0, a: 0, v: 50 / 3.6, side: 0, steer: 0, dist: 0}
  const context = vm.createContext({
    car,
    keys: {KeyS: 1},
    env: {wet, water: 0},
    clip: (value, min, max) => Math.max(min, Math.min(max, value)),
    elev: () => 0,
    surface: () => road ? 1 : 0,
    glass301: {bump() {}},
    console,
    Math,
    WeakMap,
    Map
  })
  vm.runInContext(physics, context)
  const step = vm.runInContext('step', context)
  for (let i = 0; i < 600 && car.v !== 0; i++) step(1 / 120)
  assert.equal(car.v, 0, 'car should come to a complete stop')
  return car.dist
}

test('service brake stops promptly from 50 km/h', () => {
  assert.ok(stoppingDistance() < 7, 'dry asphalt stopping distance should be under 7 m')
  assert.ok(stoppingDistance({wet: 1}) < 11, 'wet asphalt stopping distance should be under 11 m')
  assert.ok(stoppingDistance({road: false}) < 13, 'loose-surface stopping distance should be under 13 m')
})
