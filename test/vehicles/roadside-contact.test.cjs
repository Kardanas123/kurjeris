const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../public/game/vehicles/physics.js'),'utf8')
function make(){return vm.runInNewContext(src+';roadImpact46',{performance})}
for(const [kind,speed] of [['sign',5],['lamp',15],['tree',32]]){
 test(kind+' resists slow contact, falls at speed and resets outside the area',()=>{
  const props=make()
  props.register(kind,2.25,0)
  assert.equal(props.contact(0,0,.1,0,1,0,1,0).down,false)
  assert.equal(props.contact(.1,0,0,0,1,0,-1,0),undefined)
  assert.equal(props.contact(0,0,.1,0,1,0,speed,0).down,true)
  assert.equal(props.contact(0,0,.1,0,1,0,speed,0),undefined)
  assert.ok(props.register(kind,2.25,0))
  props.begin('props',180,0)
  assert.equal(props.register(kind,2.25,0),undefined)
 })
}
