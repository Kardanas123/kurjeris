const test=require('node:test'),assert=require('node:assert/strict'),parking=require('../../server/traffic/parking.cjs')
test('NPC signals, parks, starts and yields before leaving',()=>{
 const e={dx:1,dz:0,a:[0,0],offsets:[1.6],o:{width:6.4},bay:true}
 const c={id:5,i:2,x:0,z:1.6,s:0,e,v:7}
 const step=(t,p=[])=>parking.move(c,t,.066,[c],p,[],[])
 step(0);assert.equal(c.indicator,1)
 for(let i=1;i<110;i++)step(i*.066)
 assert.equal(c.park.phase,2);assert.equal(c.v,0);assert.equal(c.z,4.42)
 const start=c.park.until
 step(start);assert.equal(c.park.phase,3)
 step(start+2,[{x:5,y:1.6,v:14}]);assert.equal(c.v,0)
 for(let i=0;i<80&&c.park;i++)step(start+3+i*.066)
 assert.equal(c.park,null);assert.equal(c.z,1.6);assert(c.v>0)
})
