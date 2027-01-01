const test=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
function start(){
 const handlers={},listen=(k,fn)=>handlers[k]=fn
 const body={requestPointerLock(){doc.pointerLockElement=body;handlers.pointerlockchange()}}
 const doc={body,addEventListener:listen,exitPointerLock(){doc.pointerLockElement=null;handlers.pointerlockchange()}}
 const phone={hidden:true}
 const ctx={window:{addEventListener:listen},document:doc,onFoot:{person:null},
  driving:true,tour:false,entry:{active:true},panels:{},car:{v:0,x:0,y:0},follow:0,loadShift:0,
  $:id=>id==='phone'?phone:null,clip:(x,a,b)=>Math.max(a,Math.min(x,b))}
 const code=fs.readFileSync(path.join(__dirname,'../../public/game/camera/vehicle-view.js'),'utf8')
 const camera=vm.runInNewContext(code+';mouseCamera',ctx)
 const tick=()=>{camera.update();ctx.azimuth=0;ctx.look(1/60,1-Math.exp(-ctx.car.v/15))}
 ctx.look=vm.runInNewContext('look295',ctx)
 const click=(button,target=body)=>handlers.mousedown({button,target,preventDefault(){}})
 const move=(movementX,movementY=0)=>handlers.mousemove({target:body,movementX,movementY,buttons:0})
 return {handlers,phone,ctx,doc,move,click,tick,camera}
}
test('driving follows mouse motion without holding a button, and right click frees the cursor',()=>{
 const {handlers,ctx,doc,move,click,tick}=start()
 handlers.keydown({code:'KeyW'})
 assert.equal(doc.pointerLockElement,doc.body)
 move(100,30);tick()
 assert.ok(ctx.azimuth<0&&ctx.tilt>42)
 const angle=ctx.azimuth
 click(2)
 assert.equal(doc.pointerLockElement,null)
 handlers.keydown({code:'KeyW'})
 click(0,{id:'phone-button'})
 move(90);tick()
 assert.equal(ctx.azimuth,angle)
 assert.equal(doc.pointerLockElement,null)
 click(0);move(-100);tick()
 assert.equal(ctx.azimuth,0)
 assert.equal(handlers.wheel,undefined)
})
test('walking, passenger camera, menus and escape share the cursor state',()=>{
 const {handlers,ctx,doc,phone,move,click,tick,camera}=start()
 let walk=0
 ctx.onFoot={person:{},turn:x=>walk+=x}
 move(30);tick();assert.ok(walk>0&&walk<30)
 const held=walk
 click(2);move(55);tick();assert.equal(walk,held)
 click(0);move(10);tick();assert.ok(walk>held)
 ctx.onFoot.seated=true;move(30);tick();assert.ok(camera.yaw<0)
 phone.hidden=false;tick();assert.equal(doc.pointerLockElement,null)
 phone.hidden=true;click(0);handlers.keydown({code:'Escape'})
 assert.equal(doc.pointerLockElement,null)
 ctx.panels.paused=true;click(0);assert.equal(doc.pointerLockElement,null)
})
test('mouse pitch retains limits at rest and at speed',()=>{
 const {ctx,move,tick,camera}=start()
 move(0,150);for(let i=0;i<20;i++)tick()
 assert.equal(ctx.tilt,48.6)
 camera.reset();ctx.car.v=25
 for(let i=0;i<240;i++)tick()
 const normal=ctx.tilt
 move(0,150);for(let i=0;i<20;i++)tick()
 assert.ok(Math.abs(ctx.tilt-normal-(65-normal)*1.1)<.001)
})
