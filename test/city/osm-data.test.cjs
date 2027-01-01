const test=require('node:test')
const assert=require('node:assert/strict')
const {parse}=require('../../scripts/fetchPanevezysData.js')
test('OSM local origin and joined multipolygon with a hole',()=>{
 const p=(a,b)=>({lat:55.731+a*.0001,lon:24.355+b*.0001})
 const ring=(a,b)=>[p(a,a),p(a,b),p(b,b),p(b,a),p(a,a)]
 const q=ring(0,5)
 const data=parse([{type:'relation',id:1,tags:{building:'yes'},members:[
  {role:'outer',geometry:q.slice(0,3)},{role:'outer',geometry:q.slice(2).reverse()},
  {role:'inner',geometry:ring(1,2)}]}])
 assert.equal(data.buildings[0].holes.length,1)
 assert.deepEqual(data.buildings[0].p.find(a=>!a[0]&&!a[1]),[0,0])
})
