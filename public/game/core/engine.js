const compact32=matchMedia('(pointer:coarse)').matches
let preparingWorld=false
async function makeWorld(){
 const pause=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
 await pause()
 const T=THREE,renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:false,powerPreference:"high-performance",alpha:false})
 await pause()
 renderer.localClippingEnabled=true
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.25,40000)
 scene.background=new T.Color(0xc9dcd9);scene.fog=new T.Fog(0xc9dcd9,200,440)
 const key=new T.DirectionalLight(0xffefd7,2.65);key.position.set(-5,8,-4)
 scene.add(key.target)
 const sky=new T.HemisphereLight(0xe5f0ff,0xb6a79b,1.47);scene.add(key,sky)
 const ground=document.createElement('canvas'),ctx=ground.getContext('2d',{alpha:false})
 ground.width=ground.height=1
 const tex=new T.CanvasTexture(ground);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const geo=new T.PlaneGeometry(1,1,256,256);geo.rotateX(-Math.PI/2)
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:tex,side:T.FrontSide}));mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh)
 const van=new T.Group();scene.add(van)
 const body=new T.Group();van.add(body)
 const cube=new T.BoxGeometry(),mats=new Map(),tires=[],lights=[]
 function material(color){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.65}))
 return mats.get(color)
 }
 function box(x,y,z,l,h,w,col,parent=body){
 const obj=new T.Mesh(cube,material(col));obj.position.set(x,y,z);obj.scale.set(l,h,w);parent.add(obj);return obj
 }
 const paint=new T.MeshStandardMaterial({color:0x777b86,roughness:.34,metalness:.09,side:T.DoubleSide})
 const win=new T.MeshStandardMaterial({color:0x283140,roughness:.24,metalness:.2,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:0x202935,side:T.DoubleSide})
 const front299=new T.MeshBasicMaterial({color:0xc6d8e6,side:T.DoubleSide})
 const tail=new T.MeshStandardMaterial({color:0xf12828,side:T.DoubleSide})
 const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer
 let budgetStart=performance.now()
 for(let [id,vec,idx] of priusData){
 if(performance.now()-budgetStart>6){await pause();budgetStart=performance.now()}
 let raw=new Int16Array(decode(vec)),ind=new Uint16Array(decode(idx)),pos=[],norm=[],uv=[]
 for(let j=0;j<raw.length;j+=6){
 let x=raw[j]/1e4,y=raw[j+1]/1e4,z=raw[j+2]/1e4
 pos.push(x,y,z);norm.push(raw[j+3]/1e4,raw[j+4]/1e4,raw[j+5]/1e4)
 uv.push(.5+(x+.135)*Math.sign(z)/2.34,(y-.16)/1.03)
 }
 let mat=id==45?paint:[2,4,36,52].includes(id)?win:id==28||id==38||id==51&&false?tail:[20,23,29,30,40,44].includes(id)?material(0x697984):id==27||id==42||id==39?material(0xd1e8ec):trim
 let shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 let main=[],dec=[],frontLamp=[]
 for(let j=0;j<ind.length;j+=3){
 let i=ind[j]*3,x=pos[i],y=pos[i+1],z=pos[i+2]
 if((id==51||id==40)&&Math.abs(x)>1.52&&Math.abs(z)>.5){(x>0?frontLamp:dec).push(ind[j],ind[j+1],ind[j+2]);continue}
 let list=id==45&&Math.abs(z)>.68&&x> -1.48&&x<1.15&&y<1.14?dec:main
 list.push(ind[j],ind[j+1],ind[j+2])
 }
 shape.setIndex(main.concat(dec,frontLamp));shape.addGroup(0,main.length,0);if(dec.length)shape.addGroup(main.length,dec.length,1)
 if(frontLamp.length)shape.addGroup(main.length+dec.length,frontLamp.length,2)
 body.add(new T.Mesh(shape,[mat,(id==51||id==40)?tail:paint,front299]))
 }
 const base37=new T.CylinderGeometry(.317,.317,.225,24)
 for(let s of [-1,1]){
 for(let i of [-1,1]){
 let wheel=new T.Group();van.add(wheel);wheel.position.set(i>0?1.319:-1.38,.316,s*.742)
 for(let [rad,width,col] of [[.317,.225,0x121927],[.224,.23,0xa6bac8],[.172,.237,0x233141],[.071,.248,0xb8c3cb]]){
 let tire=new T.Mesh(rad===.317?base37:new T.CylinderGeometry(rad,rad,width,24),material(col));tire.rotation.x=Math.PI/2;wheel.add(tire)
 }
 for(let a=0;a<3;a++)box(0,0,s*.122,.37,.036,.014,0xc0cbd0,wheel).rotation.z=a*Math.PI/3
 tires.push({wheel,i})
 }
 }
 lights.push({material:tail})
 const shadow=new T.Mesh(cube,new T.MeshBasicMaterial({color:0x14203a,transparent:true,opacity:.37,depthWrite:false}))
 shadow.scale.set(4.58,.015,1.9);shadow.position.set(0,.045,0);van.add(shadow)
 const beacon=new T.Mesh(new T.RingGeometry(.72,1,40),new T.MeshBasicMaterial({color:0xff9a0b,side:T.DoubleSide,depthTest:false}));beacon.rotation.x=-Math.PI/2;beacon.renderOrder=10;scene.add(beacon)
 let cx=Infinity,cy=Infinity,size=0,mult=1
 await pause()
 const city3D=createPNVZ(scene)
 let mapReady=false
 function height(x,y){return mapReady?city3D.height(x,y):(elev(x,y)-52)*mult}
 const legacy=new T.Group();scene.add(legacy)
 let osmCity,firstDraw=false,compiled=false,compiling=false
 const bootStarted=performance.now()
 function houses(...args){osmCity?.show(...args)}
 if(typeof cityCarBatches==='function')cityCarBatches(T,body,tires)
 await pause()
 const skin33=garage33.mount(T,van)


 tail.name='brake56';front299.name='front56'
 await pause()
 const driver=walkingDriver(T,scene,height)
 const onlineCars=liveDrivers.world(T,scene,height,van,paint,skin33)
 await pause()
 const signals=traffic17(T,legacy,height),moving=cityTraffic(T,scene,height);let shadeAt=-100,ratio=0,shadowTour=null
 await pause()
 const environment37=lighting37(T,renderer,scene,key,height)
 const draw36=visual36(T,renderer,scene,camera,key)
 let mainStats
 const climate=atmosphere(T,scene,van,key,sky,renderer,body,front299),stream=streamGround(T,legacy,height,renderer);let switching=false;function bake(side,amp){
 if(ground.width===1)ground.width=ground.height=Math.min([1536,2048,2560][graphics34],renderer.capabilities.maxTextureSize);size=side;mult=amp
 cx=side>=13200?-1800:Math.round(X/15)*15;cy=side>=13200?0:Math.round(Y/15)*15
 paintGround(ctx,cx,cy,ground.width/side,ground.width,ground.width,1)
 tex.needsUpdate=true
 const pos=geo.attributes.position
 for(let j=0;j<=256;j++)for(let i=0;i<=256;i++){
 let x=cx+side*(i/256-.5),y=cy+side*(j/256-.5)
 let yy=clip(y,-5100,5100);pos.setXYZ(j*257+i,x,height(x,yy),yy);geo.attributes.uv.setY(j*257+i,.5-(yy-cy)/side)
 }
 geo.attributes.uv.needsUpdate=true;pos.needsUpdate=true;geo.computeVertexNormals()
 }
 function show(){
 const aspect=W/H,dist=tour?range*Math.min(1.38,Math.max(1,1.28/aspect)):range
 if(tour!==switching){stream.clear();switching=tour;size=0}
 if(tour){X=places[spotIndex][1];Y=places[spotIndex][2]}
 const ready=city3D.update(X,Y)
 // Avoid preparing a whole second city while the requested tiles are in flight.
 if(!firstDraw&&performance.now()-bootStarted<8000){
   if(!ready||city3D.stats()[2]>0)return
 }
 if(!ready&&!osmCity)osmCity=BuildingsBuilder.mount(T,legacy,height)
 if(ready!==mapReady){stream.clear();houses(null,null,0,0);size=0}
 mapReady=ready;legacy.visible=!ready
 mesh.visible=!ready&&(tour||entry.flying)
 if(!ready){
 if(entry.flying&&!size)bake(820,1)
 mesh.position.y=tour?0:-.24
 if(tour){
 X=places[spotIndex][1];Y=places[spotIndex][2]
 if(!size||Math.hypot(X-cx,Y-cy)>105)bake(820,1)
 }
 else{mult=1;if(range<80)stream.ensure(aspect)}
 }
 const quality=Math.min(devicePixelRatio,[.77,1,1.15][graphics34],Math.sqrt([760000,1350000,2073600][graphics34]/(W*H)))*(tour?1:perf.scale)
 if(camera.aspect!==aspect||ratio!==quality||renderer.domElement.width!==Math.floor(W*quality)||renderer.domElement.height!==Math.floor(H*quality)){
 ratio=quality;renderer.setPixelRatio(quality);renderer.setSize(W,H,false);camera.aspect=aspect
 }
 camera.fov=tour?48:40;camera.near=dist/160;camera.far=dist*5+500;camera.updateProjectionMatrix()
 const a=tilt*Math.PI/180,x=tour?places[spotIndex][1]:X,y=tour?places[spotIndex][2]:Y,h=height(x,y),r=dist*Math.sin(a)
 camera.position.set(x+r*Math.sin(azimuth),h+dist*Math.cos(a),y+r*Math.cos(azimuth));camera.lookAt(x,h+(tour?(spotIndex===1?10:spotIndex>=4?5:0):0),y)
 glass301.update(camera)
 const b=car,front=new T.Vector3(Math.cos(b.a),0,Math.sin(b.a)),up=new T.Vector3(height(b.x-1,b.y)-height(b.x+1,b.y),2,height(b.x,b.y-1)-height(b.x,b.y+1)).normalize()
 const right=new T.Vector3().crossVectors(front,up).normalize();front.crossVectors(up,right)
 van.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(front,up,right))
 const wheelTravel=b.wheelTravel||0,rearWheelTravel=b.rearWheelTravel||0,burnAngle=b.burnAngle||0
 const frontDrive=b.handling?.driveBiasFront??1,rearDrive=1-frontDrive
 const audi=skin33(van,garage33.id,wheelTravel,b.steer,burnAngle,rearWheelTravel,b.roll,b.pitch)
 if(audi)for(const m of audi.children.slice(1,5)){
  const frontWheel=m.position.x>0
  m.rotation.order='YXZ'
  m.rotation.y=(m.position.z>0?Math.PI:0)-(frontWheel?b.steer:0)
  m.rotation.z=(m.position.z>0?1:-1)*((frontWheel?wheelTravel:rearWheelTravel)/.324+((frontWheel?frontDrive:rearDrive)?burnAngle:0))
 }
 van.position.set(b.x,height(b.x,b.y)+.017,b.y)
 liveDrivers.roll(van,b)
 driver.update(onFoot.person,van,garage33.id,performance.now(),onFoot.passenger(liveDrivers.id),liveDrivers.id?onFoot.passenger(-liveDrivers.id):null)
 shadow.visible=!b.flip&&garage33.id===0
 body.rotation.x=(b.roll||0)+(b.kick296||0);body.rotation.z=b.pitch||0
 for(let {wheel,i} of tires){wheel.rotation.order='YXZ';wheel.rotation.y=i>0?-b.steer:0;wheel.rotation.z=-(i>0?wheelTravel:rearWheelTravel)/.317-((i>0?frontDrive:rearDrive)?burnAngle:0)}
 paint.color.setHex(vehicle56.color)
 tail.emissiveIntensity=b.brake56?1.8:.42
 for(let lamp of lights)lamp.material.emissive.setHex(b.brake56?0xf82714:env.night>.45?0xb60d03:0x360000)
 beacon.visible=!tour&&dist>110;beacon.position.copy(van.position);beacon.scale.setScalar(dist*.014)
 climate(x,h,y)
 const focus=tour||panels.free?{x,y,v:0}:onFoot.person||car
 if(!mapReady){houses(camera,focus,dist,mult,osmCity.update(focus,dist));signals(focus)}
 moving(focus,onlineCars())
 const mist=tour?0:env.mist,now=env.elapsed,day=tour?1:env.day
 const phase=tour?.85:(env.minutes-360)*Math.PI/720
 scene.fog.near=entry.flying?dist*.65:1e5
 scene.fog.far=entry.flying?dist*2.7:2e5
 if(mapReady&&!entry.flying){scene.fog.near=compact32?160:240;scene.fog.far=compact32?325:465}
 if(scene.background.isColor)scene.background.copy(scene.fog.color)
 if(shadowTour!==tour||now<shadeAt||now-shadeAt>(compact32?.12:.058)||Math.hypot(x-key.target.position.x,y-key.target.position.z)>4){
 shadowTour=tour;shadeAt=now
 let dx=128*Math.cos(phase),dy=55+Math.max(0,Math.sin(phase))*125,dz=73
 key.position.set(x+dx,h+dy,y+dz);key.target.position.set(x,h,y)

 }
 environment37(b,day,env.water,now)
 renderer.info.autoReset=false;renderer.info.reset()
 if(!compiled&&!compiling&&renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')){
   compiling=true
   key.castShadow=renderer.shadowMap.enabled=fx36.shadows&&!tour&&!entry.flying
   renderer.compileAsync(scene,camera).catch(e=>console.warn('Shader warmup',e)).finally(()=>{compiled=true;compiling=false})
 }
 if(compiling)return
 firstDraw=true
 mainStats=draw36(h,env.water,env.night,day);liveDrivers.tags(camera,T,height)
 }
 return {show,hasFrame:()=>firstDraw,renderStats:()=>({...mainStats||renderer.info.render,totalCalls:renderer.info.render.calls,city:mapReady?{loaded:true,tiles:city3D.stats()[0]}:osmCity?.stats(),shadowSize:key.castShadow?key.shadow.map?.width||0:0}),stats:()=>mapReady?city3D.stats():stream.stats(),release(){city3D.clear();stream.clear();houses(null,null,0,0)},invalidate(){size=0;stream.clear()}}
}
async function prepare3D(){
 if(!world)try{preparingWorld=true;world=await makeWorld()}catch(err){console.warn(err);$('factor').textContent='WebGL nepasiekiamas · 2D';return}finally{preparingWorld=false}
 if(!driving)return
 world.invalidate();$('scene').hidden=false
}
window.addEventListener('wheel',e=>{if(driving&&tour){e.preventDefault();if(tour)range=clip(range*(e.deltaY<0?.88:1.13),36,300)}},{passive:false})
// Opt in with ?physics=1. Vehicle-local axes: forward up, right to the right.
function vehicleDebugPanel(){
 const panel=document.createElement('div')
 panel.style.cssText='position:fixed;left:8px;top:8px;z-index:9999;background:#071422de;color:white;padding:10px;pointer-events:none'
 const label=document.createElement('pre'),canvas=document.createElement('canvas')
 canvas.width=260
 canvas.height=150
 const g=canvas.getContext('2d')
 panel.hidden=true
 panel.append(label,canvas)
 document.body.append(panel)
 const deg=angle=>(angle*180/Math.PI).toFixed(1)+'°'
 function axleText(axle){
  return [axle.surface,deg(axle.slip),Math.round(axle.usage*100)+'%',
   Math.round(axle.fx),Math.round(axle.fy),Math.round(axle.fz)].join('  ')
 }
 function vector(axle,y,angle,mass){
  g.save()
  g.translate(130,y)
  g.rotate(angle)
  g.fillStyle='white'
  g.fillRect(-15,-1,30,2)
  g.strokeStyle='#55e8b2'
  g.beginPath()
  g.moveTo(0,0)
  g.lineTo(axle.fy/mass*3,-axle.fx/mass*3)
  g.stroke()
  g.restore()
 }
 return b=>{
  const t=b?.telemetry
  panel.hidden=!driving||tour||!t
  if(panel.hidden)return
  const tune=b.handling
  label.textContent=[
   tune.id+'  '+(b.v*3.6).toFixed(1)+' km/h  '+t.ax.toFixed(1)+' m/s²',
   'Vairas '+deg(b.steer)+'  Sukimas '+deg(b.yaw)+'/s  Slydimas '+deg(b.slip),
   'Priekio trauka '+Math.round(t.driveBiasFront*100)+'%  Pagalba '+t.assistYaw.toFixed(2)+' rad/s²',
   'Stabdžių perskirstymas '+Math.round(t.brakeTransfer)+' N',
   tune.ratios?'Pavara '+(b.v<0?'R':b.gear)+'  '+Math.round(b.rpm)+' aps./min':'',
   'Ašis  Danga  Kampas  %  Fx/Fy/Fz (N)',
   'P  '+axleText(t.front),'G  '+axleText(t.rear)
  ].join('\n')
  g.clearRect(0,0,260,150)
  g.fillStyle='#ffcb48'
  g.fillRect(127,72,6,6)
  vector(t.front,75-65*tune.frontArm/tune.wheelbase,b.steer,tune.mass)
  vector(t.rear,75+65*tune.rearArm/tune.wheelbase,0,tune.mass)
 }
}
const showVehicleDebug=new URLSearchParams(location.search).get('physics')==='1'?vehicleDebugPanel():null
let physicsRemainder=0
function tick(t){
 if(!driving){showVehicleDebug?.(car);return}
 if(document.hidden){last=t;frame=requestAnimationFrame(tick);return}
 hud296.frame(t,t-last)
 let dt=clip((t-last)/1000,0,.1);last=t
 mouseCamera.update(dt)
 if(panels.paused)physicsRemainder=0
 garage33.update(car)
 onFoot.update(dt)
 if(onFoot.person&&!panels.paused)physicsRemainder=0
 else if(!panels.paused){
  const tiltTurn=tiltSteering.turn
  physicsRemainder=advanceVehicle(physicsRemainder,dt,tiltTurn)
 }else if(tour||panels.free)citySync.clock(dt)
 showVehicleDebug?.(car)
 if(!tour){
 frameRate(t);updateWeather(dt)
 if(panels.free)panels.fly(dt)
 else if(onFoot.person)onFoot.camera()
 else{trail(dt);entry.camera(dt)}
 if(t-radarTime>32&&(!world||world.hasFrame())){radarTime=t;updateRadar()}
 let b=car,focus=onFoot.person||b,link=closest(focus.x,focus.y)
 const name=link?.o.n
 if(name&&name!==b.street){
  if(name!==b.candidate){b.candidate=name;b.since=env.elapsed}
  if(!b.street||env.elapsed-b.since>.85){
   b.street=name;hudText('street15',name)
  }
 }else b.candidate=null
 hudText('warning15',link&&link.o.direction&&Math.sign(b.v)*link.o.direction*(Math.cos(b.a)*link.s.dx+Math.sin(b.a)*link.s.dy)<-.5&&Math.abs(b.v)>1?'PRIEŠ EISMĄ':'')
 dash331(onFoot.borrowed||focus);hudText('speed15',Math.round(Math.abs(onFoot.seated?onFoot.rideSpeed:focus.v)*3.6))
 if(onFoot.person&&!onFoot.borrowed)hudText('gear331',onFoot.seated?'K':'–')
 hudText('dash',(b.dist<1000?Math.round(b.dist)+' m':(b.dist/1000).toFixed(2)+' km')+'　'+(100*b.grade).toFixed(1)+' %')
 }
 if(panels.mapOpen)dashboard([],dt)
 else if(world)world.show();else if(!panels.paused)fallback15()
 frame=requestAnimationFrame(tick)
}
function fallback15(){
 const d=devicePixelRatio,scale=Math.max(W,H)/42
 g.setTransform(d,0,0,d,0,0);g.translate(W*.5,H*.59);g.scale(1,.83);g.rotate(-follow-Math.PI/2)
 const t=1080;if(!fallback15.map){fallback15.map=document.createElement('canvas');fallback15.map.width=fallback15.map.height=t}
 paintGround(fallback15.map.getContext('2d'),car.x,car.y,t/70,t,t,1)
 g.drawImage(fallback15.map,-35*scale,-35*scale,70*scale,70*scale);g.rotate(car.a);g.scale(scale,scale)
 g.fillStyle='#132437';g.fillRect(-2.2,-.91,4.4,1.82);g.fillStyle='#b9bcca';g.fillRect(-1.3,-.88,2.4,1.76);g.fillStyle='#fffbc2';g.fillRect(1.7,-.85,.4,1.7)
 g.setTransform(d,0,0,d,0,0);g.fillStyle='rgba(8,16,56,'+env.night*.55+')';g.fillRect(0,0,W,H)
}
function van(){
 if(!driving)return
 g.save();g.translate(W/2+(car.x-X)*z,H/2+(car.y-Y)*z);g.rotate(car.a);g.scale(z,z)
 function rect(x,y,w,h,col,r=.08){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 rect(-2.54,-.84,4.87,2.11,'#08162277',.32)
 for(let i of [-1,1])for(let j of [-1,1])rect(i*1.44-.38,j*1-.12,.76,.24,'#16212a')
 rect(-2.4,-1,4.8,2,'#192735',.32);rect(-2.28,-.92,4.53,1.84,'#747983',.26)
 rect(.33,-.87,1.33,1.74,'#173342',.2);rect(1.05,-.69,.25,1.38,'#527789')
 rect(-2.14,-.83,3,1.66,'#9397a0',.13)
 for(let i of [-1,1]){rect(2.12,i*.63-.16,.18,.32,'#fff');rect(-2.38,i*.63-.17,.16,.34,keys.Space?'#ff7960':'#d92e2e')}
 rect(-1.36,-.49,1,1,'#00be84');rect(-.96,-.49,.18,1,'#fff2b0')
 g.restore()
}
function toggleDrive(){if(driving)return;stopTour();
 driving=!driving;keys={};if(driving)allowSound();audioLevel();document.body.classList.toggle('driving',driving)
 if(driving){oldView=[X,Y,z,sel];if(!entry.admin){sel='';targetSpot=null}spawn(sel);resetCam();sel='';measuring=false;reset();drag=null;prepare3D().then(()=>{if(!driving)return;last=performance.now();frame=requestAnimationFrame(tick)})}
 else{world?.release();cancelAnimationFrame(frame);$("scene").hidden=true;[X,Y,z,sel]=oldView;draw()}
}
$('drive').onclick=$('exit').onclick=toggleDrive
c.addEventListener('pointermove',e=>{if(!driving){let x=X+(e.clientX-W/2)/z,y=Y+(e.clientY-H/2)/z;$('spot').textContent=x>=-8400&&x<=4800&&y>=-5100&&y<=5100?'≈ '+surveyElevation43(x,y).toFixed(1)+' m':'Už modelio ribų'}})
addEventListener('keydown',e=>{if(!driving||!entry.active||e.code==='Tab'||$('phone')?.hidden===false)return;e.preventDefault();if(tour&&['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown'].includes(e.code))stopTour();if(tour&&e.code=='ArrowRight')viewPlace(spotIndex+1);if(tour&&e.code=='ArrowLeft')viewPlace(spotIndex-1);if(e.code==='KeyH'&&!onFoot.person&&!e.repeat&&!tour){allowSound();liveDrivers.send({horn:true});horn(true)};if(e.code=='Escape'){if(tour)stopTour()}
 else if(!tour&&!e.repeat&&e.code==='KeyR'){allowSound();radioToggle()}
 else if(!tour&&!onFoot.person&&!e.repeat&&(e.code==='KeyQ'||e.code==='KeyE')){allowSound();setIndicator(e.code==='KeyQ'?-1:1)}
 else if(!tour&&(e.code==='KeyF'||e.code==='Delete')){
  if(e.repeat||panels.paused||entry.flying)return
  if(e.code==='Delete'){if(!pursuitHUD.blocked()){spawn();resetCam()}}
  else if(onFoot.person||!pursuitHUD.blocked())onFoot.toggle()
 }else keys[e.code]=1})
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>keys={})
document.addEventListener('visibilitychange',()=>{if(document.hidden)keys={}})


onresize=()=>{let view=[X,Y,z];resize();[X,Y,z]=view;draw()};resize()
$('center').onclick=()=>{sel=$('search').value=$('msg').textContent='';reset();z=Math.max(2.4,Math.min(W/260,H/163));X=92-margin()/2/z;Y=20;draw()}
$('all').onclick=$('home').onclick
let targetSpot=null

function gotoPlace(x,y,zoom,spot){
 sel=$('search').value=$('msg').textContent='';reset();z=zoom;X=x-margin()/2/z;Y=y;targetSpot=spot;draw()
}
$('square8').onclick=()=>gotoPlace(171,132,Math.min(W/260,H/246),[174,83.5])
$('bridge8').onclick=()=>gotoPlace(463,28,Math.min(W/250,H/287),[464,33])

$('yards').onclick=()=>{sel=$('search').value='';reset();X=-494-margin()/2/3.6;Y=-1467;z=3.6;targetSpot=null;let d=Infinity;for(let o of routes)for(let s of o.segs){let x=s.x+s.dx*s.l*.5,y=s.y+s.dy*s.l*.5,l=Math.hypot(x+494,y+1467);if(l<d&&l<180&&surface(x,y)==1){d=l;targetSpot=[x,y]}}draw()}
$('ort').onclick=()=>{let x=X+margin()/2/z,y=Y,lat=55.73-y/111336,lon=24.36+x/(111570*Math.cos(lat*Math.PI/180)),m=clip(Math.min(W,H)/z/2,80,900),u=m/62800,v=m/111336
window.open('https://www.geoportal.lt/arcgis/rest/services/NZT/ORT10LT_2024_2026/MapServer/export?bbox='+[lon-u,lat-v,lon+u,lat+v].join(',')+'&bboxSR=4326&imageSR=3857&size=1500,1500&format=jpg&f=image','_blank','noopener')}
$('center').addEventListener('click',()=>targetSpot=null)
$('all').addEventListener('click',()=>targetSpot=null)
$('center').click()
