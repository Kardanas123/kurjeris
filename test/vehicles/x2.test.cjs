const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const {garageCars} = require('../../public/game/vehicles/vehicle-data.js')
const {simulator} = require('../../scripts/vehicle.cjs')
const game = path.resolve(__dirname, '../../public/game')
const tune = garageCars[6][2]

test('X2 uses all seven gears and stays within the network speed limit', () => {
  assert.equal(tune.id, 'x2')
  assert.equal(tune.driveBiasFront, .3)
  const {step, keys, car} = simulator(tune)
  keys.KeyW = 1
  const gears = new Set()
  let launch
  for (let i = 1; i <= 120*45; i++) {
    step(1/120)
    gears.add(car.gear)
    assert.ok(car.rpm <= 8500 && car.v <= 350/3.6)
    if (!launch && car.v >= 100/3.6) launch = i/120
  }
  assert.deepEqual([...gears], [1,2,3,4,5,6,7])
  assert.ok(Math.abs(launch-2.7) < .05)
  assert.ok(car.v*3.6 > 348)
})

test('X2 WAV profile loads independent mono samples and continuous loop boundaries', () => {
  const source = fs.readFileSync(path.join(game, 'audio/silas.js'), 'utf8')
  const {x2Profile, engineSampleMix} = vm.runInNewContext(source+'\n;({x2Profile,engineSampleMix})',
    {garageCars, silasHandling:garageCars[5][2], clip:(x,l,h)=>Math.max(l,Math.min(x,h))})
  assert.equal(x2Profile.tune, tune)
  const {prefix, samples, rpms} = x2Profile
  assert.deepEqual([...samples], [...rpms,'turbo','bov','growl'])
  for (const name of samples) {
    const wav = fs.readFileSync(path.join(game, 'sounds', prefix+'-'+name+'.wav'))
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wav.readUInt16LE(20), 1)
    assert.equal(wav.readUInt16LE(22), 1)
    assert.equal(wav.readUInt32LE(24), 48000)
    assert.equal(wav.readUInt16LE(34), 16)
    assert.equal(wav.readUInt32LE(40), wav.length-44)
    assert.ok(wav.length > 24000)
    if (name === 'bov') continue
    const seam = Math.abs(wav.readInt16LE(44)-wav.readInt16LE(wav.length-2))
    assert.ok(seam < 1600, name+' rpm join: '+seam)
    if (name === 'turbo' || name === 'growl') continue
    assert.equal(engineSampleMix(name,rpms)[rpms.indexOf(name)], 1)
  }
})

test('X2 turbo spools under load, vents once on lift and stays shut at idle', () => {
  const source = fs.readFileSync(path.join(game, 'audio/silas.js'), 'utf8')
  const play = vm.runInNewContext(source+'\n;turboPlayback',
    {garageCars, silasHandling:garageCars[5][2], clip:(x,l,h)=>Math.max(l,Math.min(x,h))})
  const events = []
  const param = {setTargetAtTime() {}}
  const ac = {
    createBufferSource: () => ({playbackRate:{},connect:g=>g,start(){events.push(this.buffer)}}),
    createGain: () => ({gain:{},connect(){}})
  }
  const bov = {duration:.6}
  const voice = {bov,compressor:{src:{playbackRate:param},gain:{gain:param}}}
  let time = 0
  const tick = (gas, rpm, shift=false) => play(voice,ac,time+=1/30,1/30,gas,rpm,shift,1)
  tick(0,900)
  assert.deepEqual(events,[])
  for (let i=0;i<30;i++) tick(1,3700)
  tick(0,3700)
  for (let i=0;i<4;i++) tick(1,7000)
  tick(0,7000)
  assert.deepEqual(events,[bov],'quickly lifting twice does not overlap valve sounds')
  for (let i=0;i<45;i++) tick(1,7000)
  tick(1,5100,true)
  assert.deepEqual(events,[bov],'shifting at full throttle does not open the valve')
  tick(.4,5100)
  tick(.2,5100)
  tick(.1,5100)
  for (let i=0;i<30;i++) tick(0,5100)
  assert.deepEqual(events,[bov,bov],'gradual lift vents once')
})
