const test=require('node:test')
const assert=require('node:assert/strict')
const rescue=require('../../server/emergency/rescue.cjs')
function simulate(power,minor=false,z=0){
 const e={a:[-250,0],b:[400,0],dx:1,dz:0,len:650,limit:14,dir:1,offsets:[2,2],o:{sets:{1:{count:1},'-1':{count:1,offsets:[2]}}}}
 const tick=rescue([e],(edge,s)=>[s-250,0])
 const c={id:1,i:0,e,s:250,x:0,z,v:0,angle:Math.PI/2,wreck:{power,born:0,roll:0,minor,parked:1}}
 const cars=[c],events={}
 for(let n=0;n<2000;n++){
  const t=n*.05
  tick(cars,[{x:0,y:48,v:0}],t,.05,p=>Math.hypot(p.x,p.z))
  if(cars.patrols.length)events.police??=t
  for(const q of cars.tows){
   if(q[8]){events.fire??=t;if(q[8]===2)events.spray??=t}
   else{events.tow??=t;if(q[5])events.loaded??=t}
  }
 }
 return events
}
test('serious crashes use only police then recovery, including off-road',()=>{
 for(const z of [0,33]){
  const e=simulate(31,false,z)
  assert.ok(e.police<e.tow&&e.tow<e.loaded&&!e.fire,JSON.stringify(e))
 }
})
test('minor crash needs just recovery',()=>{
 const e=simulate(12,true)
 assert.ok(!e.fire&&!e.police&&e.loaded>e.tow)
})
