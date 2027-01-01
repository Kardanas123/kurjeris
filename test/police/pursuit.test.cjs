const test=require('node:test')
const assert=require('node:assert/strict')
const pursuit=require('../../server/police/pursuit.cjs')

function setup(n=1,map={}){
 let time=10000
 const chase=pursuit(map)
 const drivers=Array.from({length:n},(_,i)=>({readyState:1,last:time,player:{id:i+1},
  pos:[0,i*300,0,0,0],send(data){this.reply=JSON.parse(data)}}))
 chase.begin(drivers,time)
 function run(seconds){
  for(let j=0;j<Math.round(seconds/.06);j++){
   time+=60
   for(const s of drivers){
    s.last=time
    const [x,z,a,v]=s.pos
    const pos=[x+.06*v*Math.cos(a),z+.06*v*Math.sin(a),a,v,0]
    if(chase.accept(s,pos,time))s.pos=pos
   }
   chase.tick(drivers,time,.06)
  }
 }
 function packet(i=0){
  const out={patrols:[]}
  chase.packet(drivers[i],out)
  return out
 }
 return {drivers,run,packet,accept:pos=>chase.accept(drivers[0],pos,time)}
}
test('An approaching patrol must hold a stationary player for one second',()=>{
 const {run,packet,accept}=setup()
 run(2.94)
 assert.equal(packet().pursuit.result,undefined)
 assert.ok(packet().pursuit.hold>0)
 run(.54)
 assert.equal(packet().pursuit.result,'caught')
 assert.equal(packet().patrols.length,0)
 assert.equal(accept([500,0,0,0,0]),false)
 assert.equal(accept([1814,832,2.5,0,0]),true)
 run(5.5)
 assert.equal(packet().pursuit,null)
})
test('Escaping and capture resolve separately in multiplayer',()=>{
 const {drivers,run,packet}=setup(2)
 drivers[1].pos[3]=100
 run(5.5)
 assert.ok(packet(1).pursuit.away>0)
 assert.equal(packet(1).pursuit.result,undefined)
 assert.equal(packet(0).pursuit.result,'caught')
 run(8)
 assert.equal(packet(1).pursuit.result,'escaped')
 assert.equal(packet(1).patrols.length,0)
})
test('Sustained moving pursuit adds units up to six without arresting on contact',()=>{
 const {drivers,run,packet}=setup()
 drivers[0].pos[3]=16
 run(5)
 assert.equal(packet().pursuit.count,1)
 run(6)
 assert.equal(packet().pursuit.count,2)
 run(52)
 assert.equal(packet().pursuit.count,6)
 assert.equal(packet().pursuit.result,undefined)
 assert.equal(new Set(packet().patrols.map(p=>p[0])).size,6)
})
test('Reject reset and teleport while allowing normal motion',()=>{
 const {drivers,accept,run}=setup()
 run(.24)
 assert.equal(accept(null),false)
 assert.deepEqual(drivers[0].reply.pursuitFix,[0,0])
 assert.equal(accept([1814,832,0,0,0]),false)
 assert.equal(accept([1,0,0,12,0]),true)
})
test('Police choose an unobstructed road approach',()=>{
 const {run,packet}=setup(1,{roads:[{p:[[-60,0],[60,0]]}],
  buildings:[{a:-22,b:-9,d:-12,e:9,p:[[-22,-9],[-12,-9],[-12,9],[-22,9]]}]})
 run(.12)
 assert.ok(packet().patrols[0][1]>0)
})

test('Driving out of a pin cancels the arrest clock',()=>{
 const {drivers,run,packet}=setup()
 run(2.94)
 assert.ok(packet().pursuit.hold>0)
 drivers[0].pos[3]=9
 run(2)
 assert.equal(packet().pursuit.hold,0)
 assert.equal(packet().pursuit.result,undefined)
})

test('HUD locks reset, handles a result once and ignores a previous map destination',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
 const read=name=>fs.readFileSync(path.join(__dirname,'../../public/game/'+name+'.js'),'utf8')
 const node=()=>({style:{},querySelector:node})
 let spawns=0
 const ctx=vm.createContext({document:{createElement:node,body:{append(){}}},performance,
  panels:{exitViews(){}},clip:(x,l,h)=>Math.max(l,Math.min(x,h)),world:null,resetCam(){},
  targetSpot:[99,99],H:850,liveDrivers:{spawn(x,y){spawns++;return [x,y]}}})
 const streets=read('city/streets')
 vm.runInContext(streets.slice(streets.indexOf('let driving=false'))+'\n'+read('police/pursuit'),ctx)
 const hud=vm.runInContext('pursuitHUD',ctx)
 const hit={round:1,count:1,seconds:0,hold:0,away:0,distance:4,ram:{id:1,retain:.5,push:2}}
 vm.runInContext('car={v:20,side:0}',ctx)
 hud.receive(hit);hud.receive(hit)
 assert.equal(vm.runInContext('car.v===10 && car.side===2',ctx),true)
 vm.runInContext("spawn('')",ctx)
 assert.equal(spawns,0)
 const result={round:1,result:'caught',seconds:6}
 hud.receive(result);hud.receive(result)
 assert.equal(spawns,1)
 assert.equal(vm.runInContext('car.x===1814 && car.y===832 && car.v===0',ctx),true)
 assert.equal(hud.blocked(),false)
 hud.receive(null)
})

test('Grass increases rolling resistance and reduces grip without capping speed at 17 m/s',()=>{
 const fs=require('node:fs'),path=require('node:path')
 const code=fs.readFileSync(path.join(__dirname,'../../public/game/vehicles/vehicle-data.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../../public/game/vehicles/physics.js'),'utf8').split('const terrainIndex')[0]
 const simulate=new Function('ground','gas','start',code+`
  const clip=(v,l,h)=>Math.max(l,Math.min(v,h)),surface=()=>ground,elev=()=>0
  const roadImpact46={contact:()=>null},env={wet:0,water:0},keys={KeyW:gas}
  const car={x:0,y:0,a:0,v:start,side:0,steer:0,dist:0}
  for(let i=0;i<120;i++)step(1/120)
  return car.v`)
 const grass=simulate(0,false,25)
 assert.ok(grass>23.7&&grass<simulate(1,false,25))
 assert.ok(simulate(0,true,0)<simulate(1,true,0))
 assert.ok(simulate(0,true,17)>17)
 assert.ok(simulate(0,true,25)>25)
})


test('Patrol rams on open grass and backup passes then cuts in',()=>{
 const {drivers,run,packet}=setup()
 drivers[0].pos[3]=17
 run(5)
 assert.ok(packet().pursuit.ram.retain<1)
 let passed=false,blocked=false
 for(let j=0;j<225;j++){
  run(.06)
  const unit=packet().patrols.find(u=>u[0]===-2)
  if(!unit)continue
  const gap=unit[1]-drivers[0].pos[0]
  if(gap>5&&Math.abs(unit[2])>2.25)passed=true
  if(!passed)assert.ok(gap<0||Math.abs(unit[2])>2.25)
  if(passed&&gap>0&&Math.abs(unit[2])<2&&unit[6]<17)blocked=true
 }
 assert.ok(blocked)
})
test('Crawling across grass cannot prevent capture',()=>{
 const {drivers,run,packet}=setup()
 drivers[0].pos[3]=3
 run(5.5)
 assert.equal(packet().pursuit.result,'caught')
})

test('High closing speed launches the patrol, then it lands and recovers',()=>{
 const {drivers,run,packet}=setup()
 drivers[0].pos[3]=30
 run(.36)
 drivers[0].pos[2]=Math.PI
 let airborne=false,landed=false
 for(let j=0;j<52;j++){
  run(.06)
  const unit=packet().patrols[0]
  if(!unit)continue
  if(unit[10]>.3&&Math.abs(unit[9])>.4){
   airborne=true
   assert.equal(packet().pursuit.hold,0)
  }
  if(airborne&&unit[10]===0&&unit[9]===0)landed=true
 }
 assert.ok(airborne&&landed)
})
test('No passing on a sustained bend or at motorway speed',()=>{
 for(const [speed,turn] of [[17,.02],[45,0]]){
  const {drivers,run,packet}=setup()
  drivers[0].pos[3]=speed
  for(let j=0;j<295;j++){
   drivers[0].pos[2]+=turn
   run(.06)
   const [x,z,a]=drivers[0].pos
   const backup=packet().patrols.find(u=>u[0]===-2)
   if(backup)assert.ok((backup[1]-x)*Math.cos(a)+(backup[2]-z)*Math.sin(a)<0)
  }
 }
})

test('Two flankers wait for sustained low speed and approach on opposite sides',()=>{
 const {drivers,run,packet}=setup()
 drivers[0].pos[3]=7
 run(23)
 drivers[0].pos[3]=6.2
 run(1.2)
 assert.ok(packet().patrols.every(u=>u[1]<drivers[0].pos[0]-4))
 run(8.8)
 const sides=packet().patrols.filter(u=>Math.abs(u[1]-drivers[0].pos[0])<2)
 assert.equal(sides.length,2)
 assert.ok(sides[0][2]*sides[1][2]<-9)
})
