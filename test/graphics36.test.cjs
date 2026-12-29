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
 assert.ok(Object.values(load({},true).fx36).every(v=>!v))
 assert.equal(Object.values(load().fx36).filter(Boolean).length,3)
 for(const level of ['1','2']){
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
 const keys=['mist','film','rim','caustics','grade','wind','grass','noise','normals','rough','ao','shadows','spray','blur']

 for(const key of keys){
  const custom=load({graphics34:'0',features36:JSON.stringify({[key]:true})})
  assert.deepEqual(Object.keys(custom.fx36).filter(k=>custom.fx36[k]),[key])
 }
})
test('old high preset migrates once, deliberate all-on configuration is preserved',()=>{
 const features36=JSON.stringify(Object.fromEntries(Object.keys(load().fx36).map(k=>[k,true])))
 assert.equal(load({graphics34:'2',features36}).fx36.reflections,false)
 assert.equal(load({graphics34:'2',features36,preset41:'1'}).fx36.reflections,true)
})
test('retired options are ignored in saved settings',()=>{
 const settings=load({features36:'{"sky":true,"leaves":true,"paint":true,"detail":true,"stucco":true}'})
 for(const key of ['sky','leaves','paint','detail','stucco'])assert.equal(settings.fx36[key],undefined)
})
