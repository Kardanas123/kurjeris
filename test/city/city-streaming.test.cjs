const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const test=require('node:test'),T=require('../../public/game/vendor/three.min.js')
const read=name=>fs.readFileSync(__dirname+'/../../public/game/'+name+'.js','utf8')
test('PNVZ packs match distinct old footprints and can be streamed and disposed',async()=>{
 const context=vm.createContext({console,performance,TextDecoder,Blob,createImageBitmap:async()=>({}),fetch:async url=>{
   assert.equal(new URL(url,'https://example.org/').pathname,'/'+url)
   const buf=require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/../../public/'+url))
   return new Response(buf)
 }})
 const [sites,create]=vm.runInContext(read('city/building-index')+'\n'+read('city/building-models')+'\n;[pnvzSites,pnvzBuildings]',context)
 const city=vm.runInContext(read('data/city-layout')+'\n;data',context)
 const stream=create(T,()=>{})
 const matches=[]
 for(const [type,,p] of city)if(type==='h'){
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
   const site=stream.match({a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs)})
   if(site)matches.push(site)
 }
 assert.equal(matches.length,713)
 assert.equal(new Set(matches).size,713)
 assert.equal(sites.length,1531)
 const props=await stream.props()
 assert.equal(props.length,105)
 assert.ok(props.every(p=>p.m.length))
 const all=sites.map(([id])=>stream.match({id}))
 for(const pack of new Set(all.map(s=>s.pack))){
   for(const site of pack.sites)stream.get(site)
   await new Promise(resolve=>setImmediate(resolve))
   for(const site of pack.sites){
     const m=stream.get(site)
     assert.ok(m?.isPNVZ,site.id)
     const box=new T.Box3().setFromObject(m)
     assert.ok(!box.isEmpty()&&Number.isFinite(box.min.x)&&box.max.y>0,site.id)
   }
   stream.sweep();stream.sweep();stream.sweep()
   assert.equal(pack.buf,null)
   assert.ok(pack.sites.every(site=>!site.mesh))
 }
})
test('PNVZ facades and roofs produce finite geometry across the entire legacy grid',()=>{
 const rows=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/../../public/data/pnvz/houses.gz')))
 const build=vm.runInNewContext(read('city/house-models')+'\n;pnvzHouses(T)',{T})
 const city=vm.runInNewContext(read('data/city-layout')+'\n;data')
 const houses=city.filter(([type])=>type==='h')
 assert.equal(houses.length,rows.length)
 assert.equal(rows.filter(Boolean).length,24538)
 houses.forEach(([,,p],i)=>{
   const x=p.map(q=>q[0]),z=p.map(q=>q[1])
   const o={p,a:Math.min(...x),b:Math.min(...z),d:Math.max(...x),e:Math.max(...z)}
   const mesh=build(o,rows[i])
   assert.ok(mesh,'missing mesh '+i)
   const {position,win,color}=mesh.geometry.attributes
   assert.equal(position.count,win.count)
   for(const a of [position,win,color])assert.ok(a.array.every(Number.isFinite),'invalid vertex '+i)
   mesh.geometry.dispose()
 })
})
test('PNVZ regional packs cover all indexed regions and contain the city and model sites',()=>{
 const load=name=>JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/../../public/data/pnvz/map/'+name+'.gz')))
 const idx=load('index'),regions={},models=new Set(vm.runInNewContext(read('city/building-index')+'\n;pnvzSites.map(s=>s[0])'))
 for(const name of new Set(Object.values(idx.packs))){
   const data=load(name)
   for(const [key,r] of Object.entries(data)){
     assert.equal(idx.packs[key],name)
     assert.ok(!regions[key])
     regions[key]=r
     for(const tile of Object.values(r.t))for(const b of tile.b||[])models.delete(b.i)
   }
 }
 assert.deepEqual(Object.keys(regions).sort(),idx.R.sort())
 assert.equal(models.size,0)
 assert.equal(idx.B.length,44)
 assert.ok(regions['1_0'].t['9_4'].a.length)
 assert.ok(regions['-1_0'].t['-7_1'].a.length)
})
