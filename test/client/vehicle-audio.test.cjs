const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const audio = readFileSync(join(__dirname, '../../public/game/audio/drive-audio.js'), 'utf8')
const mix = vm.runInNewContext(audio + '\ntireSoundMix', {
  vetraAudio() {}, sampledProfiles: [], addEventListener() {},
  clip: (n, min, max) => Math.max(min, Math.min(n, max))
})

test('a moving car rolls on every surface, with a different level and cutoff', () => {
  const moving = surface => mix({v: 20, telemetry: {front: {surface}, rear: {surface}}})
  const dry = moving('dry')
  assert.ok(dry.rolling > 0)
  assert.ok(moving('grass').rolling > dry.rolling)
  assert.ok(moving('gravel').cutoff > dry.cutoff)
  assert.equal(dry.squeal, 0)
  assert.equal(mix({v: 0}).rolling, 0)
})

test('lockup and wheelspin sound different on asphalt and grass', () => {
  const locked = surface => mix({v: 20, rearTireSlide: true,
    telemetry: {front: {surface}, rear: {surface}}})
  assert.ok(locked('dry').squeal > locked('grass').squeal)
  assert.ok(locked('grass').scrub > 0)
  assert.equal(mix({v: 1, rearTireSlide: true}).squeal, 0)
  assert.ok(mix({v: 0, burnout: true}).squeal > 0)
})
