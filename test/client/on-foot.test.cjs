const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../../public/game/'+name+'.js','utf8')
function start(){
 const events={},car={x:10,y:15,a:0,v:0,handling:{lengthM:4.22,widthM:1.76}}
 const ctx={car,keys:{},entry:{},driving:true,panels:{},performance,window:{addEventListener:(k,f)=>events[k]=f},
  document:{body:{append(){}},createElement:()=>({style:{}})},$:()=>({hidden:true}),
  clip:(x,a,b)=>Math.max(a,Math.min(x,b)),surface:()=>1,resetCam(){foot.reset()}}
 const foot=vm.runInNewContext(read('vehicles/physics')+'\n'+read('controls/on-foot')+'\n;onFoot',ctx)
 const tick=(n=120)=>{for(let i=0;i<n;i++)foot.update(1/60)}
 return {ctx,foot,car,events,tick}
}
test('F exits only when stopped and clear, then returns through the driver door',()=>{
 const {ctx,foot,car,tick}=start()
 car.v=5;foot.toggle();assert.equal(foot.person,null)
 car.v=0;ctx.surface=()=>-1;foot.toggle();assert.equal(foot.person,null)
 ctx.surface=()=>1;foot.toggle();tick(48)
 assert.ok(foot.person.progress>.4&&foot.person.progress<.6)
 foot.toggle();tick()
 assert.equal(foot.person.progress,1)
 assert.ok(foot.person.y<car.y-car.handling.widthM/2)
 foot.camera();assert.equal(ctx.tilt,42);assert.equal(ctx.range,36)
 ctx.keys.KeyW=1;tick();foot.toggle();tick(3)
 assert.equal(foot.person.progress,1)
 ctx.keys={KeyS:1};tick(123);ctx.keys={}
 foot.toggle();tick(48);assert.ok(foot.person.progress<.6)
 tick();assert.equal(foot.person,null);assert.equal(foot.packet().length,0)
 assert.deepEqual([car.x,car.y,car.v],[10,15,0])
})
test('mouse directs W, diagonal speed is normalized, the parked car and walls block movement',()=>{
 const {ctx,foot,tick,events}=start()
 foot.toggle();tick()
 const p=foot.person,x=p.x,y=p.y
 ctx.keys={KeyD:1};tick()
 assert.ok(p.y<14&&p.y>y)
 ctx.keys={KeyA:1};tick()
 ctx.keys={KeyW:1,KeyA:1}
 const startY=p.y
 tick(60)
 assert.ok(Math.abs(Math.hypot(p.x-x,p.y-startY)-1.85)<1e-6)
 assert.ok(p.x>x&&p.y<startY)
 events.mousemove({movementX:100});ctx.keys={KeyW:1}
 const before=p.y;tick(30);assert.ok(p.y>before)
 ctx.surface=()=>-1
 const frozen=[p.x,p.y];tick();assert.deepEqual([p.x,p.y],frozen)
 ctx.surface=()=>1;ctx.panels.paused=true;tick();assert.deepEqual([p.x,p.y],frozen)
})
test('door rotates original body geometry and restores the vehicle materials',()=>{
 const T=require('../../public/game/vendor/three.min.js')
 const create=vm.runInNewContext(read('pedestrians/driver')+';driverDoor')
 const car=new T.Group(),panel=new T.Mesh(new T.BoxGeometry(4,1.3,1.8),new T.MeshStandardMaterial())
 const original=panel.material
 car.add(panel);car.position.set(130,3,-250);car.rotation.y=.82
 const door=create(T,car,{widthM:1.8,lengthM:4.2})
 door.open(1.1)
 assert.equal(panel.material.clippingPlanes.length,5)
 const hinge=car.children[1]
 assert.equal(hinge.rotation.y,-1.1)
 assert.equal(hinge.children[0].children[0].geometry,panel.geometry)
 door.dispose();assert.equal(panel.material,original);assert.equal(car.children.length,1)
})
