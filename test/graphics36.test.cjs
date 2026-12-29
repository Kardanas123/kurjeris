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
 assert.equal(Object.values(load().fx36).filter(Boolean).length,5)
 assert.ok(Object.values(load({graphics34:'2'}).fx36).every(Boolean))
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
 const keys=['wind','grass','noise','normals','rough','detail','ao','shadows','leaves','sky','spray','blur']
 const high=load({graphics34:'2'}).fx36
 for(const key of keys){
  assert.equal(high[key],true)
  const custom=load({graphics34:'0',features36:JSON.stringify({[key]:true})})
  assert.deepEqual(Object.keys(custom.fx36).filter(k=>custom.fx36[k]),[key])
 }
})
test('sky retains HDR values and fades at night',()=>{
 const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/game/visual36.js'),'utf8')
 const sky=vm.runInNewContext('('+code.slice(code.indexOf('function sky37'),code.indexOf('function lighting37'))+')')
 const T={DataTexture:class {constructor(data){this.data=data}}}
 const peak=day=>sky(T,day,0).data.reduce((max,x,i)=>i%4===3?max:Math.max(max,x),0)
 assert.ok(peak(1)>1)
 assert.ok(peak(0)<1)
})
