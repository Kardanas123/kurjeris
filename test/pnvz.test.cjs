const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const test=require('node:test'),T=require('../public/game/three.min.js')
const read=name=>fs.readFileSync(__dirname+'/../public/game/'+name+'.js','utf8')
test('PNVZ packs match distinct old footprints and can be streamed and disposed',async()=>{
 const context=vm.createContext({console,performance,TextDecoder,Blob,createImageBitmap:async()=>({}),fetch:async url=>{
   const buf=require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/../public'+url))
   return new Response(buf)
 }})
 const [sites,create]=vm.runInContext(read('pnvzIndex')+'\n'+read('pnvz')+'\n;[pnvzSites,pnvzBuildings]',context)
 const city=vm.runInContext(read('city')+'\n;data',context)
 const stream=create(T,()=>{})
 const matches=[]
 for(const [type,,p] of city)if(type==='h'){
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
   const site=stream.match({a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs)})
   if(site)matches.push(site)
 }
 assert.equal(matches.length,713)
 assert.equal(new Set(matches).size,sites.length)
 for(const pack of new Set(matches.map(s=>s.pack))){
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
