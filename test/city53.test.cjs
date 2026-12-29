const test=require('node:test')
const assert=require('node:assert/strict')
const {parse}=require('../scripts/fetchPanevezysData.js')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const T=require('../public/game/three.min.js')
const ctx=vm.createContext({THREE:T})
for(const name of ['ParodyBrands','PanevezysBuilder'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/city/'+name+'.js'),'utf8'),ctx)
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
test('OSM height precedence and sign lookup',()=>{
 for(const [t,h] of [[{building:'apartments'},16],[{building:'retail'},3.2],[{building:'house'},6.4],[{'building:levels':'9'},28.8],[{height:'12 m','building:levels':'9'},12]])assert.equal(ctx.cityType(t,0,0).h,h)
 for(const [i,name] of ['Maxima XX','Rimi','Norfa','Lidl','Iki','Omniva','LP Express','DPD','Other'].entries())assert.equal(ctx.cityBrand({name}),i)
})
test('wall UV scale and finite flat, gabled and hipped roof batches',()=>{
 const p=[[0,0],[12,0],[12,8],[0,8]]
 for(const shape of ['flat','gabled','hipped']){
  const pair=ctx.cityBuilding(T,{p,t:{building:'house','roof:shape':shape},c:[6,4],edges:ctx.cityEdges(p)},()=>0,{regions:new Proxy({},{get:()=>[0,0,1,1]})},[],[],[])
  const {position,uv}=pair[0].attributes
  assert.equal(uv.getX(1),Math.hypot(position.getX(1)-position.getX(0),position.getZ(1)-position.getZ(0))/4)
  assert.ok(Math.abs(uv.getY(2)-(position.getY(2)-position.getY(0))/3.2)<1e-5)
  for(const geo of pair)for(const a of Object.values(geo.attributes))assert.ok(a.count&&a.array.every(Number.isFinite))
  pair[1].computeBoundingBox()
  assert.ok(Math.abs(pair[1].boundingBox.max.y-6.4)<.001)
 }
})
