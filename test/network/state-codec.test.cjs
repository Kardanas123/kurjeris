const test=require('node:test'),assert=require('node:assert/strict')
const codec=require('../../public/game/network/state-codec.js')
test('independent baselines, unchanged rows, movement and departures',()=>{
 const a=codec(),b=codec()
 const send=p=>JSON.parse(JSON.stringify(a.pack(p)))
 const rows=[[1,4,0,50,12,3,0,0,null,null,null,[1,2]],[2,5,50,30]]
 assert.deepEqual(b.unpack(send({npcs:rows})).npcs,rows)
 assert.deepEqual(send({npcs:structuredClone(rows)}),{})
 const next=[[1,4,1,50,13,3,0,0,null,null,null,null]]
 const patch=send({npcs:next})
 assert.deepEqual(patch.npcsD,[[1,2068,1,13,null],[2,0]])
 assert.deepEqual(b.unpack(patch).npcs,next)
 assert.deepEqual(b.unpack(send({npcs:[]})).npcs,[])
 assert.equal(codec().pack({players:rows}).playersD[0][1],-1)
})
