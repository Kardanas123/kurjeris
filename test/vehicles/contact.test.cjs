const test=require('node:test'),assert=require('node:assert/strict')
const contacts=require('../../server/physics/contact.cjs')
const {garageCars}=require('../../public/game/vehicles/vehicle-data.js')
const player=(id,x,z,v,a=0)=>({id,pos:[x,z,a,v,0],contacts:true,last:0,readyState:1,messages:[],send(data){this.messages.push(JSON.parse(data))}})
test('stationary player gets equal opposite impact and no double hit',()=>{
 const a=player(1,0,0,9),b=player(2,4,0,0),tick=contacts()
 a.last=810;tick([a,b],810);tick([a,b],880)
 assert.equal(a.messages.length,1);assert.equal(b.messages.length,1)
 assert.equal(a.messages[0].contact[0],-1);assert.equal(b.messages[0].contact[0],1)
 assert.equal(a.messages[0].contact[3],b.messages[0].contact[3])
})
test('swept head-on impact triggers one shared roll',()=>{
 const a=player(1,-4,0,60),b=player(2,4,0,60,Math.PI),tick=contacts()
 tick([a,b],0);assert.equal(a.messages.length,0)
 a.pos[0]=3;b.pos[0]=-3;tick([a,b],120)
 assert.ok(a.messages[0].contact[3]>60)
 assert.deepEqual(a.messages[1].flip,b.messages[1].flip)
})
test('parallel lanes, stale and legacy clients stay clear',()=>{
 const a=player(1,0,0,20),b=player(2,0,2,1),tick=contacts()
 tick([a,b],0);b.pos[1]=0;b.contacts=false;tick([a,b],60)
 b.contacts=true;tick([a,b],2000);assert.equal(a.messages.length,0)
})
test('side impact causes spin',()=>{
 const a=player(1,1,-2.9,14,Math.PI/2),b=player(2,0,0,0)
 contacts()([a,b],0)
 assert.ok(Math.abs(b.messages[0].contact[4])>0)
})
test('roll finishes upright without residual height or angle',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../public/game/network/network.js'),'utf8')
 let now=0
 const roll=require('node:vm').runInNewContext('('+source.slice(source.indexOf('function roll('),source.indexOf('function world('))+')',{performance:{now:()=>now}})
 const car={flip:{start:0,duration:1500,dir:1,power:.6,forward:.5}}
 const frame=()=>{const obj={position:{y:0},angle:0,rotateX(a){this.angle=a},rotateZ(a){this.pitch=a},translateY(d){this.position.y+=d*Math.cos(this.angle)*Math.cos(this.pitch)}};roll(obj,car);return obj}
 now=585;assert.ok(frame().angle>Math.PI);assert.ok(frame().position.y>1.5)
 for(now=0;now<1500;now+=10)assert.ok(frame().position.y>=0)
 now=1501;assert.equal(frame().angle,0);assert.equal(frame().position.y,0);assert.ok(!car.flip)
})
test('side impact can roll only the struck car',()=>{
 const a=player(1,0,-2.9,25,Math.PI/2),b=player(2,0,0,0)
 contacts()([a,b],0)
 const packet=a.messages[1].flip
 assert.equal(packet[3],null)
 assert.ok(packet[4][3]>1)
 assert.deepEqual(packet,b.messages[1].flip)
})

test('garage mass determines impulse and garage width determines overlap',()=>{
 const vetra=player(1,0,0,9),silas=player(2,4,0,0)
 vetra.vehicle=4;silas.vehicle=5
 contacts()([vetra,silas],0)
 const impulseRatio=silas.messages[0].contact[3]/vetra.messages[0].contact[3]
 assert.ok(Math.abs(impulseRatio-garageCars[4][2].mass/garageCars[5][2].mass)<1e-12)

 for(const [vehicle,overlap] of [[5,false],[2,true]]){
  const first=player(1,0,0,8),second=player(2,0,1.86,8)
  first.vehicle=second.vehicle=vehicle
  contacts()([first,second],0)
  assert.equal(first.messages.length,Number(overlap))
 }
})
