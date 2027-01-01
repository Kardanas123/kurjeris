const test=require('node:test')
const assert=require('node:assert/strict')
const {officer}=require('../../server/emergency/scene.cjs')
const {parking}=require('../../server/emergency/scene.cjs')
function fixture(lanes=1,stop=0){
 const e={dx:0,dz:1,len:160,dir:1,offsets:lanes===1?[2,2]:[5,1.6],limit:13,stop,o:{sets:{1:{count:lanes}}}}
 const r={start:-200,end:180,at:d=>({x:0,z:d}),path:[{e,start:-200}]}
 const c={id:1,x:0,z:0,i:0,v:0,angle:0},u={r,c,d:-100,police:true,park:parking(r,c,false),x:0,z:-100,v:0}
 const rows=[]
 function run(n,blockers=[],light=2){
  for(let i=0;i<n;i++){
   const packets=[]
   officer(u,(rows.length+1)*.05,.05,packets,u.cargo?[]:[c,...blockers],[],[u],()=>light)
   if(packets[0])rows.push(packets[0])
  }
 }
 return {rows,run,u}
}
test('patrol parks and departs by steering, without stationary translation',()=>{
 const {rows,run,u}=fixture()
 run(400)
 assert.ok(u.officer.arrived)
 assert.ok(Math.abs(u.officer.x)>2.4)
 u.cargo=[1];u.z=-8;run(110)
 assert.ok(u.officer.z>15&&Math.abs(u.officer.x)<.4)
 for(let i=1;i<rows.length;i++){
  const p=rows[i],q=rows[i-1],x=p[1]-q[1],z=p[2]-q[2],d=Math.hypot(x,z)
  assert.ok(d<.87&&Math.abs(x*Math.cos(p[3])-z*Math.sin(p[3]))<.09)
  if(!p[4])assert.equal(p[7],false)
 }
})
test('red lights stop patrol without blocked pulses',()=>{
 const {rows,run,u}=fixture(1,4)
 run(240,[],0)
 assert.ok(u.officer.z< -47&&u.officer.v===0)
 assert.ok(rows.every(q=>!q[7]&&Math.abs(q[1])<.01))
 run(260)
 assert.ok(u.officer.arrived)
})
test('use adjacent lane instead of sidewalk',()=>{
 const {rows,run,u}=fixture(2)
 run(450,[{x:0,z:-55,v:0,i:0,angle:0}])
 assert.ok(rows.some(q=>q[1]>2.5&&q[2]< -50))
 assert.ok(rows.every(q=>q[2]>-20||q[1]>-.45))
 assert.ok(u.officer.arrived)
})
test('a queue close to the scene permits a signalled detour',()=>{
 const {rows,run,u}=fixture()
 run(550,[-42,-34,-26].map(z=>({x:0,z,v:0,i:0,angle:0})))
 assert.ok(rows.some(q=>q[7]))
 assert.ok(rows.some(q=>q[8]===2))
 assert.ok(u.officer.arrived,JSON.stringify(u.officer))
})

test('siren pulses with half-second gaps and stops after parking',async()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../public/game/emergency/response.js'),'utf8')
 let gain,stops=0,loads=0
 const starts=[]
 const soundBus={currentTime:0,decodeAudioData:async()=>({}),
  createBufferSource:()=>({connect:g=>g,start(time,offset){starts.push([time,offset,this.loop])},stop(){stops++}}),
  createGain:()=>({connect(){},gain:{setTargetAtTime(v){gain=v}}})}
 const siren=require('node:vm').runInNewContext(src.slice(src.indexOf('function siren298'),src.indexOf('function patrol302'))+';siren298()',{
  soundBus,volume:{},tour:false,driving:true,car:{x:0,y:0},fetch:async()=>{loads++;return {ok:true,arrayBuffer(){}}}
 })
 const list=[[1,10,0,0,true,true,0,true]]
 siren(list);await new Promise(setImmediate)
 for(const t of [0,.49,.5,.99,1,1.51]){
  soundBus.currentTime=t;siren(list);assert.equal(gain>0,t%1<.5)
 }
 assert.deepEqual(starts,[[0,0,false],[1,0,false]])
 list[0][7]=false;siren(list);assert.ok(gain>0)
 assert.deepEqual(starts.at(-1),[1.51,0,true])
 soundBus.currentTime=2;siren(list);assert.equal(starts.length,3)
 list[0][7]=true;siren(list);assert.deepEqual(starts.at(-1),[2,0,false])
 list[0][4]=false;siren(list);assert.equal(stops,4);assert.equal(gain,0);assert.equal(loads,1)
})

test('rolling queue triggers siren pulses only in front of the patrol',()=>{
 for(const x of [0,3.5]){
  const {run,rows}=fixture()
  run(7,[{x,z:-88,v:3,i:0,angle:0}])
  assert.ok(rows.at(-1)[6]>0)
  assert.equal(rows.at(-1)[7],x===0)
  run(1)
  assert.equal(rows.at(-1)[7],false)
 }
})
