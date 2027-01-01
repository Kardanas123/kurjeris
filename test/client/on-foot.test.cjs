const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../../public/game/'+name+'.js','utf8')
function start(){
 const events={},car={x:10,y:15,a:0,v:0,handling:{lengthM:4.22,widthM:1.76}}
 const ctx={car,mouseCamera:{yaw:0,pitch:0,reset(){}},liveDrivers:{id:0,players:()=>[]},keys:{},entry:{},driving:true,panels:{},performance,window:{addEventListener:(k,f)=>events[k]=f},
  document:{body:{append(){}},createElement:()=>({style:{}})},$:()=>({hidden:true}),
  clip:(x,a,b)=>Math.max(a,Math.min(x,b)),surface:()=>1,resetCam(){foot.reset()}}
 const foot=vm.runInNewContext(read('vehicles/physics')+'\n'+read('controls/on-foot')+'\n;onFoot',ctx)
 const tick=(n=120)=>{for(let i=0;i<n;i++)foot.update(1/60)}
 return {ctx,foot,car,events,tick}
}
test('F exits when the door is clear, then returns through the driver door',()=>{
 const {ctx,foot,car,tick}=start()
 car.v=5;foot.toggle();assert.ok(foot.person.roll);tick();foot.reset()
 car.v=0;ctx.surface=()=>-1;foot.toggle();assert.equal(foot.person,null)
 ctx.surface=()=>1;foot.toggle();tick(48)
 assert.ok(foot.person.progress>.4&&foot.person.progress<.6)
 foot.toggle();tick()
 assert.equal(foot.person.progress,1)
 assert.ok(foot.person.y<car.y-car.handling.widthM/2)
 foot.camera();assert.equal(ctx.tilt,42);assert.equal(ctx.range,17)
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
 foot.turn(100);ctx.keys={KeyW:1}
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
 door.open(1.1,.64)
 assert.equal(car.children[2].rotation.y,.64)
 door.open(0,.84)
 assert.equal(car.children[1].visible,false)
 assert.equal(car.children[2].rotation.y,.84)
 door.open(1.1,.84)
 assert.notEqual(panel.material,original)
 const hinge=car.children[1]
 assert.equal(hinge.rotation.y,-1.1)
 assert.ok(hinge.children[0].children.some(mesh=>mesh.geometry===panel.geometry))
 door.dispose();assert.equal(panel.material,original);assert.equal(car.children.length,1)
})

test('both shift keys sprint diagonally, lowering the close camera only while moving',()=>{
 const {ctx,foot,tick}=start()
 foot.toggle();tick()
 for(const shift of ['ShiftLeft','ShiftRight']){
  ctx.keys={KeyW:1,KeyA:1,[shift]:1}
  const {x,y}=foot.person
  tick(60);foot.camera()
  assert.ok(Math.abs(Math.hypot(foot.person.x-x,foot.person.y-y)-4.8)<.001)
  assert.ok(ctx.tilt>47&&ctx.tilt<=48)
  assert.equal(ctx.range,17)
  ctx.keys={[shift]:1};tick();foot.camera()
  assert.ok(Math.abs(ctx.tilt-42)<.01)
 }
})
test('right door seats a passenger without driving, F exits on the same side',()=>{
 const {ctx,car,foot,tick}=start()
 foot.toggle();tick()
 Object.assign(foot.person,{x:10,y:16.7})
 foot.toggle();tick()
 assert.ok(foot.seated)
 ctx.keys={KeyW:1,ShiftRight:1};tick()
 assert.equal(foot.person.progress,0)
 assert.equal(car.v,0)
 assert.equal(car.x,10)
 foot.toggle();tick()
 assert.equal(foot.person.progress,1)
 assert.ok(foot.person.y>16.5)
 assert.equal(foot.person.seat,undefined)
})
test('passenger follows a peer, can jump out at speed and recover',()=>{
 const {ctx,foot,tick,car}=start()
 const peer={id:2,x:23,z:14,a:0,v:0,vehicle:0}
 const sent=[]
 ctx.garageCars=[[null,null,car.handling]]
 ctx.liveDrivers={id:1,players:()=>[peer],send:m=>{sent.push(m.passenger);return true}}
 foot.toggle();tick()
 Object.assign(foot.person,{x:23,y:15.72})
 foot.toggle();assert.deepEqual(sent,[2])
 foot.confirm(2);tick()
 assert.ok(foot.seated)
 peer.x=43;peer.v=15;tick();foot.camera()
 assert.ok(ctx.X>43&&foot.person.x>43)
 assert.equal(car.x,10)
 foot.toggle();tick(20)
 assert.ok(!foot.seated&&foot.person.roll>0&&foot.person.x>43)
 assert.equal(sent.at(-1),0)
 assert.equal(peer.v,15)
 ctx.liveDrivers.players=()=>[]
 tick()
 assert.equal(foot.person.progress,1)
 assert.equal(foot.seated,false)
})
