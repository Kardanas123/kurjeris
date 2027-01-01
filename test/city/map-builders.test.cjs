const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const T=require('../../public/game/vendor/three.min.js')
const [terrain,roads,parking,houses]=['Terrain','Roads','Parking','Buildings'].map(name=>{
 const id=name+'Builder'
 return new Function(fs.readFileSync('public/game/city/'+name.toLowerCase()+'-builder.js','utf8')+';return '+id)()
})
test('local Mercator grid',()=>{
 const [x,z]=terrain.project(24.361,55.731)
 assert.ok(x>62&&x<64&&z< -111&&z> -112)
})
test('junction and carriageway widths',()=>{
 const ways=[[1,0],[0,1],[-1,0]].map(p=>({p:[[0,0],p],k:'r',t:{},width:6.5}))
 assert.equal(roads.graph(ways).nodes.get('0,0:0').arms.length,3)
 assert.equal(roads.dimensions(ways[0]).width,6.5)
 assert.equal(roads.dimensions({k:'s',t:{}}).width,3.5)
 assert.equal(roads.dimensions({k:'m',t:{},lanes:4}).width,13)
 const ring=[{p:[[0,0],[10,0],[10,10]]},{p:[[0,0],[0,10],[10,10]]}]
 roads.islands(ring);assert.equal(ring[0].island56.length,5)
})
const p=[[0,0],[10,0],[10,10],[0,10]],holes=[[[3,3],[7,3],[7,7],[3,7]]]
test('parking cuts out holes',()=>{
 assert.equal(parking.plan({p}).capacity,4)
 assert.equal(parking.plan({p,holes}).capacity,2)
 assert.equal(parking.plan({p,t:{capacity:'1'}}).slots.length,1)
})
test('courtyard and pitched roof',()=>{
 const build=new Function('TerrainBuilder',fs.readFileSync('public/game/city/buildings-builder.js','utf8')+';return BuildingsBuilder.build')(terrain)
 const m=build(T,{p,holes,t:{building:'apartments'}})
 assert.equal(m.userData.height,15)
 assert.equal(new T.Raycaster(new T.Vector3(5,30,5),new T.Vector3(0,-1,0)).intersectObject(m).length,0)
 const roof=build(T,{p,t:{building:'house','roof:shape':'gabled'}})
 roof.geometry.computeBoundingBox()
 assert.equal(roof.geometry.boundingBox.max.y,6)
 assert.equal(houses.info({shop:'supermarket'}).type,'supermarket')
})

test('server finishes street preparation before starting traffic',()=>{
 const {buildings,paths,lights}=require('../../scripts/build-roads.cjs')
 assert.ok(buildings.length&&buildings.every(o=>o.t))
 assert.ok(paths.length&&lights.length)
})
test('city-wide phase separation and all-red pedestrian interval',()=>{
 const {sites,paths,roads}=require('../../scripts/build-roads.cjs')
 const controller=require('../../public/game/traffic/signal-phases.js')(sites)
 assert.ok(sites.length&&roads.some(o=>o.ring))
 const aspects=new Set()
 for(const [x,z,dx,dz,left] of sites){
  const g=controller.at(x,z)
  for(let t=0;t<g.end*2+16;t+=.25){
   const a=controller.aspect(t,x,z,dx,dz,false)
   aspects.add(a)
   const green=v=>v===2||v===4
   if(left&&green(a))assert.ok(!green(controller.aspect(t,x,z,dx,dz,true)))
   if(green(a))assert.ok(!green(controller.aspect(t,x,z,-dz,dx,false)))
  }
 }
 assert.equal(aspects.size,5)
 for(const [x,z,,,half,signal] of paths)if(signal){
  const g=controller.at(x,z)
  for(let t=0;t<2*g.end+16;t+=.5){
   const w=controller.walk(t,x,z,half,true)
   if(w.time<0||w.time>=w.duration)continue
   for(const [a,b,dx,dz] of g.sites)assert.equal(controller.aspect(t,a,b,dx,dz,false),0)
  }
 }
})

test('lane offsets meet at the same vertex on a 90 degree bend',()=>{
 const a={dx:1,dy:0,l:20},b={dx:0,dy:1,l:20}
 for(const offset of [-3,3]){
  const d=roads.joinShift(a,b,offset)
  assert.deepEqual([-d,offset],[-offset,d])
 }
})
test('the game loads the surveyed road layers before the street renderer',()=>{
 const page=fs.readFileSync(__dirname+'/../../public/index.html','utf8')
 const scripts=[...page.matchAll(/<script\b[^>]*\b(?:data-)?src="(game\/[^"?]+)/g)]
 assert.ok(scripts.length)
 for(const [,file] of scripts)
  assert.ok(fs.existsSync(__dirname+'/../../public/'+file),file)
 for(const name of ['data/road-survey','data/residential-layout','textures/photos','city/landscape','city/road-lots','city/materials','data/parking-bays']){
  const index=page.indexOf('game/'+name+'.js')
  assert.ok(index>=0&&index<page.indexOf('game/city/streets.js'),name)
 }
})
