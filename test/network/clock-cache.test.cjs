const test=require('node:test'),assert=require('node:assert/strict')
const createServer=require('../../server.cjs')
test('page revalidates, unchanged game assets can be reused',async t=>{
 const server=createServer({cleanSessions:async()=>{},close:async()=>{}})
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port+'/'
 const home=await fetch(url)
 assert.equal(home.headers.get('cache-control'),'no-cache')
 const html=await home.text()
 const file=html.match(/src="(game\/network\/world-sync\.js\?rev=[^"]+)"/)[1]
 const asset=await fetch(url+file)
 assert.equal(asset.status,200)
 assert.match(asset.headers.get('cache-control'),/immutable/)
 assert.equal((await fetch(url+file,{headers:{'If-None-Match':asset.headers.get('etag')}})).status,304)
 assert.doesNotMatch((await fetch(url+'game/network/world-sync.js')).headers.get('cache-control'),/immutable/)
 const hud=html.match(/href="(game\/ui\/hud\/hud\.css\?rev=[^"]+)"/)[1]
 const stylesheet=await fetch(url+hud)
 assert.equal(stylesheet.status,200)
 assert.match(stylesheet.headers.get('content-type'),/^text\/css/)
 const region=await fetch(url+'data/pnvz/map/index.gz')
 assert.equal(region.status,200)
 assert.equal(region.headers.get('content-encoding'),'gzip')
 await region.json()
})
test('one game minute per second, including midnight and admin reset',()=>{
 const world=require('../../server/world/index.cjs')({clients:[]})
 const real=performance.now.bind(performance)
 let now=real()
 Object.defineProperty(performance,'now',{configurable:true,value:()=>now})
 try{
  world.setWorld(1439,1)
  world.tick([])
  now+=2000
  world.tick([])
  const state=world.tick([])({}).state
  assert.ok(Math.abs(state.minutes-1)<.001)
 }finally{delete performance.now}
})
