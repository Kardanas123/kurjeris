const test=require('node:test')
const assert=require('node:assert/strict')
const {visitor,pace}=require('../../server/traffic/vetra.cjs')
const pass=require('../../server/traffic/moving-pass.cjs')
const simulation=require('../../server/traffic/index.cjs')

function road(){
 return {a:[10000,10000],b:[10500,10000],dx:1,dz:0,len:500,dir:1,offsets:[4.875,1.625],
  o:{k:'m',sets:{1:{count:2,list:['through','through'],offsets:[4.875,1.625]}}},limit:14}
}
function coupe(){
 return {x:10008,z:10004.875,angle:Math.PI/2,e:road(),id:10,track:0,s:8,v:18,i:0,indicator:0,vetra:{fast:true}}
}
const driver={x:10030,y:10004.875,v:11,a:0,id:'p'}

test('one visitor outside view, cooldown starts on departure',()=>{
 const visit=visitor(()=>0),player={...driver,x:10200}
 const spawn=(dt,cars=[],players=[player])=>visit(dt,cars,players,[road()],c=>{
  c.x=c.e.a[0]+c.s;c.z=c.e.a[1]+c.e.offsets[c.track]
 })
 assert.equal(spawn(44),undefined)
 const c=spawn(1)
 assert.ok(c.vetra&&player.x-c.x>145)
 assert.equal(spawn(500,[c]),undefined)
 assert.equal(spawn(179),undefined)
 assert.equal(spawn(1,[],[player,{...driver,x:c.x}]),undefined)
 assert.ok(spawn(5))
})
test('a straight road stays fast across segment seams and green-light approaches',()=>{
 const c=coupe()
 const next={...road(),next:road(),len:19}
 c.e.next=next
 c.s=c.e.len-10
 next.stop=5
 assert.equal(pace(c,false),14*1.78)
 c.turn={bend:.6,d:90}
 c.e.planned=true
 assert.equal(pace(c,false),14*1.78)
 assert.ok(pace(c,true)<14)
 assert.equal(c.vetra.fast,true)
 c.vetra.fast=false
 assert.ok(pace(c,false)<14)
})

test('the coupe eases into a tight turn and accelerates as it straightens',()=>{
 const c=coupe()
 c.e.next={...road(),dx:0,dz:1,next:{...road(),dx:0,dz:1}}
 c.s=c.e.len-75
 const approach=pace(c,false)
 c.s=c.e.len-10
 const entry=pace(c,false)
 assert.ok(approach>entry)
 assert.ok(entry<9)
 c.e=c.e.next
 c.s=12
 assert.ok(pace(c,false)>23)
 c.e.o={...c.e.o,ring:true}
 assert.ok(pace(c,false)<=6.6)
})

test('sport speed is sustained on an empty straight after the first acceleration',()=>{
 const tick=simulation(),c=coupe()
 const next=road()
 c.e.next={...next,a:c.e.b,b:[11000,10000],next:{...road(),a:[11000,10000],b:[11500,10000]}}
 const observer={...driver,y:c.z+25}
 tick([],0,.06,()=>{}).push(c)
 let previous=c.v
 for(let i=0;i<560;i++){
  observer.x=c.x
  const cars=tick([observer],i*.06,.06,()=>{})
  assert.ok(cars.includes(c))
  assert.ok(c.v>=previous-.1,`Speed dropped at ${i*.06} s`)
  previous=c.v
 }
 assert.ok(c.x>c.e.a[0])
 assert.ok(c.v>24)
})

test('a red light still stops the coupe on a clear straight',()=>{
 const tick=simulation(),c=coupe()
 const next=road()
 c.e.next={...next,a:c.e.b,b:[11000,10000]}
 c.e.stop=9
 c.s=415
 c.x=c.e.a[0]+c.s
 c.v=24
 const observer={...driver,x:c.x,y:c.z+25}
 tick([],0,.06,()=>{}).push(c)
 for(let i=0;i<200;i++){
  observer.x=c.x
  tick([observer],i*.06,.06,()=>{})
 }
 assert.ok(c.s>480)
 assert.ok(c.s<c.e.len-c.e.stop)
 assert.equal(c.v,0)
})

test('sport coupe overtakes moving player and only returns after clearing them',()=>{
 const tick=simulation(),c=coupe(),p={...driver}
 const cars=tick([],0,.06,()=>{})
 cars.push(c)
 let passed=false,signalled=false
 for(let i=0;i<155;i++){
  p.x+=p.v*.06
  tick([p],i*.06,.06,()=>{})
  if(c.indicator===-1&&!c.merge)signalled=true
  if(Math.abs(c.x-p.x)<5){
   assert.ok(p.y-c.z>2.6)
   passed=true
  }
  if(c.merge&&c.track===0)assert.ok(c.x-p.x>13)
 }
 assert.ok(signalled&&passed)
 assert.equal(c.track,0)
 assert.equal(c.z,p.y)
})
test('no merge into occupied lane, fast rear traffic, crossing, turn or opposite lane',()=>{
 function attempt(change){
  const c=coupe(),cars=[c],players=[{...driver}],walkers=[]
  change(c,cars,players,walkers)
  for(let i=0;i<18&&!c.merge;i++){
   c.indicator=0
   pass(c,cars,players,[],walkers,i*.06,22)
  }
  return c.track
 }
 assert.equal(attempt(()=>{}),1)
 assert.equal(attempt((c,cars)=>cars.push({...c,x:c.x-26,z:c.z-3.25,v:30})),0)
 assert.equal(attempt((c,_,players)=>players.push({...driver,y:c.z-3.25})),0)
 assert.equal(attempt((c,_,players)=>players[0].indicator=-1),0)
 assert.equal(attempt((c,_,p,w)=>w.push([c.x+33,c.z-3.25])),0)
 assert.equal(attempt(c=>c.turn={bend:1}),0)
 assert.equal(attempt(c=>c.e.stop=8),0)
 assert.equal(attempt(c=>c.e.offsets=[1.6,1.6]),0)
 assert.equal(attempt(c=>c.e.len=27),0)
 assert.equal(attempt(c=>{c.e.len=27;c.e.next=road()}),1)
})
test('a late obstruction cancels a merge without a jump or a second reversal',()=>{
 const c=coupe(),{guard}=require('../../server/traffic/vetra.cjs')
 c.track=1;c.merge={shift:3.25,k:.15625,run:5,len:20,rolling:true}
 const pos=()=>c.e.offsets[c.track]+c.merge.shift*(1-c.merge.k)
 const before=pos()
 guard(c,[c],[{...driver,x:c.x+6,y:c.z-3.25}],[],[],1)
 assert.equal(c.track,0)
 assert.equal(pos(),before)
 assert.equal(c.signal,1)
 guard(c,[c],[{...driver,x:c.x+6,y:c.z}],[],[],1.06)
 assert.equal(c.track,0)
})
test('admin summon bypasses the timer and passes a stationary caller on Vakarinė g.',()=>{
 const tick=simulation(),p={id:100,x:-2791.7,y:250,a:-Math.PI/2,v:0}
 assert.equal(tick.summonVetra({...p,x:50000},[p]),'noRoad')
 assert.equal(tick.summonVetra(p,[p]),'spawned')
 assert.equal(tick.summonVetra(p,[p]),'active')
 let passed=false
 for(let i=0;i<130;i++){
  const guests=tick([p],i*.06,.06,()=>{}).filter(c=>c.vetra)
  assert.equal(guests.length,1)
  const c=guests[0]
  if(Math.abs(c.z-p.y)<5)assert.ok(Math.abs(c.x-p.x)>2.6)
  if(c.z<p.y-10){passed=true;break}
 }
 assert.ok(passed)
})

test('summon follows a lane past the caller on J. Basanavičiaus g.',()=>{
 const tick=simulation()
 const p={id:100,x:470,y:50,a:Math.PI/2,v:0}
 assert.equal(tick.summonVetra(p,[p]),'spawned')
 let closest=Infinity
 for(let i=0;i<220;i++){
  const guest=tick([p],i*.06,.06,()=>{}).find(c=>c.vetra)
  if(guest)closest=Math.min(closest,Math.hypot(guest.x-p.x,guest.z-p.y))
 }
 assert.ok(closest<8,`Closest approach was ${closest} m`)
})

test('summon can bring the coupe back when it is outside everyone’s view',()=>{
 const tick=simulation(),p={id:100,x:-2791.7,y:250,a:-Math.PI/2,v:0}
 const cars=tick([],0,.06,()=>{})
 cars.push({...coupe(),x:10008,z:10004.875})
 assert.equal(tick.summonVetra(p,[p,{x:10000,y:10000}]),'active')
 assert.equal(tick.summonVetra(p,[p]),'spawned')
 assert.equal(cars.filter(c=>c.vetra).length,1)
})

test('opposing-lane pass accelerates past a moving car and leaves a return gap',()=>{
 const tick=simulation()
 const c=coupe()
 Object.assign(c,{x:10030,z:10001.65,s:30,v:14})
 Object.assign(c.e,{offsets:[1.65,1.65],oppositePass:true})
 c.e.o.sets={1:{count:1,list:['through']},'-1':{count:1,tracks:[1.65]}}
 const p={...driver,x:10051,y:10001.65,v:7}
 const cars=tick([],0,.06,()=>{});cars.push(c)
 let passed=false,returned=false
 for(let i=0;i<120;i++){
  p.x+=p.v*.06
  tick([p],i*.06,.06,()=>{})
  if(Math.abs(c.x-p.x)<5){
   assert.ok(p.y-c.z>2.65)
   assert.ok(c.v>p.v+4)
   passed=true
  }
  if(c.vetra.pass?.returning){
   assert.ok(c.x-p.x>12)
   returned=true
  }
 }
 assert.ok(passed&&returned)
 assert.equal(c.vetra.pass,null)
 assert.ok(Math.abs(c.z-p.y)<.05)
})

test('opposing-lane pass waits for oncoming cars and rejects a short straight',()=>{
 const {oppositePass}=require('../../server/traffic/vetra.cjs')
 const setup=()=>{
  const c=coupe()
  Object.assign(c.e,{oppositePass:true,offsets:[1.65,1.65]})
  c.s=15
  c.e.o.sets[-1]={tracks:[1.65]}
  return c
 }
 function attempt(c,extra){
  const leader={...driver,y:c.z,x:c.x+22,v:8}
  for(let i=0;i<16;i++){
   c.indicator=0
   oppositePass(c,[c],[leader,...extra],[],24,i*.06,true)
  }
  return c.vetra.pass
 }
 let c=setup()
 assert.equal(attempt(c,[{id:'oncoming',x:c.x+135,y:c.z-3.3,v:17,a:Math.PI}]),undefined)
 c=setup();c.e.len=64
 assert.equal(attempt(c,[]),undefined)
 assert.ok(attempt(setup(),[]))
})

test('the five sound gears hold higher RPM under throttle and downshift when slowing',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 const source=fs.readFileSync(require.resolve('../../public/game/audio/vetra.js'),'utf8')
 const selectGear=vm.runInNewContext(source+'\nvetraGear')
 function shifts(load){
  let gear=1
  const changes=[]
  for(let kmh=1;kmh<=238;kmh++){
   const next=selectGear(gear,kmh/3.6,load,2)
   if(next!==gear)changes.push(kmh)
   gear=next
  }
  return changes
 }
 assert.deepEqual(shifts(1),[55,100,151,202])
 assert.deepEqual(shifts(0),[27,49,75,100])
 assert.equal(selectGear(2,86/3.6,1,1),2)
 assert.equal(selectGear(3,46/3.6,0,-3),2)
 assert.equal(selectGear(4,78/3.6,1,1),3)
})
