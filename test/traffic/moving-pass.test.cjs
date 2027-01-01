const assert=require('node:assert/strict'),pass=require('../../server/traffic/moving-pass.cjs')
const e={offsets:[4.95,1.65],len:125,dx:1,dz:0,o:{}}
function study(blocked,red){
 const c={track:0,e:{...e,stop:red},v:14,s:14,x:14,z:4.95}
 const list=[c,{x:39,z:4.95,e,v:9}]
 if(blocked)list.push({x:6,z:1.65,e,v:22})
 for(let i=0;i<18;i++)if(!c.merge){c.indicator=0;pass(c,list,[],[],[],i/20,16)}
 return c
}
assert.equal(study(true,false).track,0)
assert.equal(study(false,true).track,0)
let c=study(false,false);assert.equal(c.track,1);assert.equal(c.indicator,-1)
c.z=1.65;c.merge=null;c.indicator=0
for(let i=0;i<18;i++)if(!c.merge){c.indicator=0;pass(c,[c],[],[],[],6+i/20,16)}
assert.equal(c.track,0);assert.equal(c.indicator,1)
console.log('PASS safe merge, rear traffic, signal approach, return')