const test=require('node:test')
const assert=require('node:assert/strict')
const T=require('../../public/game/vendor/three.min.js')
const source=require('node:fs').readFileSync(__dirname+'/../../public/game/environment/city-light.js','utf8')
function setup(){
 const env={activePNVZ:{waterLevel:()=>null},fx36:{mirror:true,layers:true,foliage:true},X:0,Y:0,
   tour:false,entry:{flying:false},compact32:false,performance:{now:()=>1000}}
 require('node:vm').runInNewContext(source,env)
 return env
}
test('surface map has stable roughness and normal variation across reloads',()=>{
 const env=setup(),a=env.cityNormalMap(T),b=env.cityNormalMap(T)
 assert.deepEqual(a.image.data,b.image.data)
 assert.equal(a.wrapS,T.RepeatWrapping)
 for(let channel=0;channel<4;channel++){
  const values=new Set(a.image.data.filter((_,i)=>i%4===channel))
  assert.ok(values.size>70)
 }
})
test('mirrored camera clips the plane, excludes particles, and restores renderer state',()=>{
 const env=setup(),scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,500)
 camera.position.set(1,9,10);camera.lookAt(1,2,0)
 const u=env.activePNVZ.materials=env.cityMaterials(T,new T.MeshStandardMaterial(),new T.MeshLambertMaterial())
 let active=null,count=0
 const r={shadowMap:{needsUpdate:true},getDrawingBufferSize:s=>s.set(1280,720),getRenderTarget:()=>active,
   setRenderTarget:t=>active=t,render:(s,c)=>{
    count++;assert.equal(s,scene);assert.equal(c.position.y,-5)
    assert.equal(c.layers.mask,1)
    assert.equal(u.mirrorTex.value,null)
    assert.ok(c.projectionMatrix.elements.every(Number.isFinite))
    assert.ok(new T.Vector3(1,0,0).project(c).z< -1)
    assert.ok(new T.Vector3(1,3,0).project(c).z> -1)
   }}
 const run=env.cityMirror(T,r,scene,new T.DirectionalLight())
 run(camera,2,0);assert.equal(count,0)
 run(camera,2,1);assert.equal(count,1)
 assert.equal(active,null);assert.ok(r.shadowMap.needsUpdate)
 assert.ok(u.mirrorOn.value&&u.mirrorTex.value)
 run(camera,2,1);assert.equal(count,1)
 env.fx36.mirror=false;run(camera,2,1)
 assert.equal(u.mirrorTex.value,null)
 env.fx36.mirror=true;env.activePNVZ.waterLevel=()=>2
 run(camera,2,0);assert.equal(count,2)
})

test('dipped lights use separate lenses, follow heading and turn off when flipped',()=>{
 const env=setup(),scene=new T.Scene()
 Object.assign(env,{activePNVZ:{height:()=>2},car:{a:0,x:0,y:0},vehicle56:{lit:()=>true},env:{elapsed:0}})
 const update=env.cityAir(T,scene),lamps=scene.children.filter(m=>m.isSpotLight)
 update(0,2,0,0,0)
 assert.equal(lamps.length,2)
 assert.deepEqual(lamps.map(l=>l.position.z),[-.73,.73])
 for(const lamp of lamps){
   assert.ok(lamp.intensity>0&&lamp.penumbra>.9)
   assert.ok(lamp.target.position.y<lamp.position.y)
   assert.ok(Math.abs(lamp.target.position.z)>.73)
 }
 env.car.a=Math.PI/2
 update(0,2,0,0,1)
 assert.ok(lamps.every(l=>l.target.position.z>l.position.z))
 env.car.flip=true
 update(0,2,0,0,1)
 assert.ok(lamps.every(l=>l.intensity===0))
})

test('one nearby NPC projects its headlights onto the player at night',()=>{
 const env=setup(),scene=new T.Scene()
 const update=env.npcHeadlights(T,scene,()=>0,[2.25])
 const [lamp]=scene.children.filter(m=>m.isSpotLight)
 const player={x:0,y:0}
 const approaching={i:0,x:0,z:-10,angle:0,v:5}
 const facingAway={...approaching,z:-5,angle:Math.PI}
 const parked={...approaching,z:-6,v:0,parking:true}
 const wrecked={...approaching,z:-7,wreck:[0,0]}
 const far={...approaching,z:-43}
 assert.equal(scene.children.filter(m=>m.isSpotLight).length,1)
 update([approaching,facingAway,parked,wrecked,far],player,1,true)
 assert.ok(lamp.intensity>0&&lamp.castShadow)
 assert.ok(Math.abs(lamp.position.z+7.63)<.01)
 assert.ok(lamp.target.position.z>lamp.position.z&&lamp.target.position.y<lamp.position.y)
 assert.equal(lamp.shadow.mapSize.x,256)

 update([approaching],player,1,false)
 assert.ok(lamp.intensity>0)
 assert.equal(lamp.castShadow,false)
 for(const [cars,driver,night] of [[[approaching],player,0],[[approaching],null,1],[[far,facingAway,parked,wrecked],player,1]]){
   update(cars,driver,night,true)
   assert.equal(lamp.intensity,0)
   assert.equal(lamp.castShadow,false)
 }
})
