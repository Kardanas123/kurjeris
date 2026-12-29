const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/game/hud296.js'),'utf8')
function load(settings={},mobile=false){
 return vm.runInNewContext(src.slice(0,src.indexOf('const hud296='))+';({graphics34,fx36})',{
  matchMedia:()=>({matches:mobile}),localStorage:{getItem:k=>settings[k]??null}
 })
}
test('graphics presets and previous user settings',()=>{
 for(const mobile of [false,true]){
  const defaults=load({},mobile)
  assert.equal(defaults.graphics34,2)
  assert.ok(Object.values(defaults.fx36).every(Boolean))
 }
 assert.ok(Object.values(load({graphics34:'0'}).fx36).every(v=>!v))
 for(const level of ['1']){
  const preset=load({graphics34:level}).fx36
  assert.ok(preset.shadows&&preset.wind)
  for(const key of ['reflections','bloom','grade','ao','film','blur','mist'])assert.equal(preset[key],false)
 }
})
test('custom effects load independently of resolution, invalid data falls back',()=>{
 const {fx36,graphics34}=load({graphics34:'0',features36:'{"volume":true,"reflections":true,"grade":"false"}'})
 assert.equal(graphics34,0)
 assert.equal(fx36.volume,true)
 assert.equal(fx36.reflections,true)
 assert.equal(fx36.grade,false)
 assert.equal(fx36.road,false)
 assert.equal(load({features36:'bad'}).fx36.curbs,true)
})

test('additional effects are optional and preserved on low resolution',()=>{
 const keys=['mist','film','rim','caustics','grade','wind','noise','normals','rough','ao','shadows','spray','blur']

 for(const key of keys){
  const custom=load({graphics34:'0',features36:JSON.stringify({[key]:true})})
  assert.deepEqual(Object.keys(custom.fx36).filter(k=>custom.fx36[k]),[key])
 }
})
test('old high preset migrates once, deliberate custom configuration is preserved',()=>{
 const features36=JSON.stringify(Object.fromEntries(Object.keys(load().fx36).map(k=>[k,['curbs','shadows','wind','rim','spray','volume'].includes(k)])))
 assert.equal(load({graphics34:'2',features36,preset41:'1'}).fx36.reflections,true)
 assert.equal(load({graphics34:'2',features36,preset44:'1'}).fx36.reflections,false)
})
test('retired options are ignored in saved settings',()=>{
 const settings=load({features36:'{"grass":true,"sky":true,"leaves":true,"paint":true,"detail":true,"stucco":true}'})
 for(const key of ['grass','sky','leaves','paint','detail','stucco'])assert.equal(settings.fx36[key],undefined)
})

test('meadow relief leaves water, seams and road neighbours untouched',()=>{
 const terrain=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/game/streaming.js'),'utf8')
 const lift=vm.runInNewContext(terrain+';meadowHeight42')
 const mask=new Uint8Array(169).fill(1)
 for(const i of [0,6,12,13,25,160,168])assert.equal(lift(mask,i,13,0,0),0)
 assert.equal(lift(null,84,13,0,0),0)
 assert.notEqual(lift(mask,84,13,10,5),lift(mask,84,13,15,5))
 mask[70]=0
 assert.equal(lift(mask,84,13,10,5),0)
})
