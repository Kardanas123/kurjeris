// Shared atlas. Both flanks run nose to tail, lettering reads from outside.
function patrolPaint(T){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=1024
 const g=canvas.getContext('2d')
 g.fillStyle='white';g.fillRect(0,0,1024,1024)
 function shape(fill,...points){
  g.fillStyle=fill;g.beginPath()
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath();g.fill()
 }
 function text(str,x,y,size,width,color='#101921'){
  g.fillStyle=color;g.textAlign='center';g.font='900 '+size+'px Arial Black, Arial'
  g.fillText(str,x,y,width)
 }
 const green='#007552'
 for(const side of [1,-1]){
  g.save();g.translate(0,side===1?0:224)
  shape(green,0,0,446,0,193,101,0,175)
  shape(green,634,181,1024,17,1024,181)
  shape('white',0,54,410,10,0,58)
  shape('white',0,163,216,54,0,167)
  shape('white',662,156,1024,96,1024,100)
  shape('white',911,40,975,185,970,185)
  g.fillStyle='#849391'
  for(const x of [310,535,735])g.fillRect(x,16,1.3,168)
  g.save();g.translate(541,0);g.scale(side,1)
  text('POLICIJA',0,113,58,277)
  text('GINTI. SAUGOTI. PADĖTI.',0,134,15,243)
  g.restore()
  g.save();g.translate(812,0);g.scale(side,1);text('G0428',0,45,28,102);g.restore()
  g.translate(541-181*side,100)
  for(let i=0;i<24;i++){
   g.rotate(Math.PI/12);shape('#34404a',-10,0,0,-49,10,0);shape('#ccd1d4',-9,0,0,-46,9,0)
  }
  shape('#af0921',-24,-26,24,-26,22,12,15,23,0,31,-15,23,-22,12)
  shape('white',-21,-4,-16,-13,-10,-14,-6,-5,13,-5,21,2,14,0,17,14,12,13,8,4,-5,4,-15,14,-17,12,-10,0,-13,-9)
  shape('#e8edf1',-6,-18,0,-21,5,-17,2,-13,9,-7,4,0,-3,-5,-9,-10,0,-13)
  shape('#f6cb57',-20,-22,14,-18,14,-16,-20,-21)
  shape('#1d5095',4,-13,13,-13,12,-4,8,-2,4,-5)
  g.restore()
 }
 text('POLICIJA',512,533,85,565)
 text('G0428',512,674,110,525)
 g.fillStyle='#092f87';g.fillRect(22,727,41,95)
 text('LT',42,814,23,36,'white');text('KCV 402',275,807,93,397)
 text('112',630,806,78,160);text('G0428',870,805,72,251)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function sedan298(T){
 const pos=[],rgb=[],uv=[],idx=[],color=new T.Color()
 const white=0xfafbf9,green=0x007552,glass=0x203445,black=0x11151c,silver=0xc6ced4
 function vertex(x,y,z,c,u=50,v=941){
  pos.push(x,y,z);uv.push(u/1024,1-v/1024);color.setHex(c);rgb.push(color.r,color.g,color.b)
 }
 function quad(a,b,c,d,paint,rect){
  const n=pos.length/3,[u,v,r,t]=rect||[50,941,50,941]
  vertex(...a,paint,u,v);vertex(...b,paint,r,v);vertex(...c,paint,r,t);vertex(...d,paint,u,t)
  idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 function part(g,x,y,z,c){
  const attr=g.attributes.position,start=pos.length/3
  for(let i=0;i<attr.count;i++)vertex(x+attr.getX(i),y+attr.getY(i),z+attr.getZ(i),c)
  for(const i of g.index.array)idx.push(i+start)
  g.dispose()
 }
 const box=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),x,y,z,c)
 const width=z=>.946-.022*(z/2.44)**2-.148*Math.max(0,(Math.abs(z)-2)/.44)**2
 const height=z=>.965-.018*z-.118*Math.max(0,(z-1.17)/1.27)**1.6-.046*Math.max(0,-z-1.8)
 const zs=new Set([-2.44,2.44,-1.82,-1.07,-.97,-.33,-.23,.37,.45,1.1])
 for(let i=-24;i<=24;i++)zs.add(i/10)
 for(const s of [-1,1])for(let i=0;i<=16;i++)zs.add(s*1.46+.39*Math.cos(Math.PI*i/16))
 const rows=[...zs].sort((a,b)=>a-b)
 for(const s of [-1,1]){
  let last
  for(const z of rows){
   const w=width(z),h=height(z),d=Math.abs(z)-1.46
   const low=Math.abs(d)<.39001?.35+Math.sqrt(Math.max(0,.39**2-d*d)):.185
   const row=[[s*(w-.036),low,z],[s*w,Math.max(low+.012,.29),z],[s*w,h-.066,z],[s*(w-.038),h-.015,z],[s*w*.61,h+.019,z],[0,h+.031,z]]
   if(last)for(let j=0;j<5;j++){
    const [a,b,c,e]=[last[j+1],row[j+1],row[j],last[j]]
    if(j<3){
     const n=pos.length/3
     for(const p of [a,b,c,e])vertex(...p,white,512-p[2]*209,(s===1?0:224)+(1.02-p[1])*209)
     idx.push(n,n+1,n+2,n,n+2,n+3)
    }else quad(a,b,c,e,j===3&&z>1.1?green:white)
   }
   if(last)quad(last[0],row[0],[0,.18,z],[0,.18,last[0][2]],black)
   last=row
  }
  // Glazing, roof rails and pillars.
  let prev
  for(const [z,y,w] of [[-1.8,1.018,.79],[-1.53,1.155,.76],[-1.07,1.398,.704],[-.97,1.439,.69],[-.57,1.471,.686],[-.33,1.476,.685],[-.23,1.476,.685],[.27,1.447,.699],[.37,1.413,.71],[.45,1.38,.73],[.76,1.219,.77],[1.13,.968,.832]]){
   const base=height(z)-.023
   const row=[[s*.909,base,z],[s*.898,base+.022,z],[s*w,y-.033,z],[s*(w-.04),y,z],[0,y+.024,z]]
   if(prev)for(let j=0;j<4;j++){
    const shade=[silver,z===-.23?black:z<=-1.53?white:glass,white,z<=-1.07||z>.37?glass:white][j]
    quad(prev[j],row[j],row[j+1],prev[j+1],shade)
   }
   prev=row
  }
  for(const z of [-1.46,1.46]){
   for(const [r,x,c] of [[.352,.815,0x15161a],[.245,.936,silver],[.219,.942,0x313741],[.15,.948,0x626871],[.055,.961,silver]])
    part(new T.CylinderGeometry(r,r,r>.3?.23:.009,32).rotateZ(Math.PI/2),x*s,.352,z,c)
   for(let i=0;i<10;i++){
    const a=(i+(i%2?.29:0))*Math.PI/5
    part(new T.BoxGeometry(.016,.203,.028).rotateX(a+.21),s*.956,.352+.134*Math.cos(a),z+.134*Math.sin(a),silver)
   }
  }
  for(const z of [-.896,.002])box(s*.95,.834,z,.029,.03,.165,silver)
  for(const z of [-1.46,1.46])part(new T.CylinderGeometry(.051,.051,.019,16).rotateZ(Math.PI/2),s*.975,.352,z,black)
  box(s*.917,1.004,.738,.16,.048,.077,black)
  part(new T.SphereGeometry(1,12,8).scale(.132,.066,.094),s*1.008,1.05,.74,white)
  const Z=s*2.44,h=height(Z)
  quad([-.774,h,Z],[.774,h,Z],[.74,.184,Z],[-.74,.184,Z],white)
  quad([-.774,h,Z],[.774,h,Z],[.472,h+.02,Z],[-.472,h+.02,Z],white)
  quad([-.472,h+.02,Z],[.472,h+.02,Z],[0,h+.031,Z],[0,h+.031,Z],white)
  quad([s*.277,.553,Z+s*.019],[-s*.277,.553,Z+s*.019],[-s*.277,.427,Z+s*.019],[s*.277,.427,Z+s*.019],white,[485,722,18,828])
  // Three linked hexagons on the boot only.
  if(s<0)for(const x of [-.092,0,.092]){
   part(new T.TorusGeometry(.056,.011,5,6).scale(1.19,.87,1),x,.816,-2.451,0x354352)
   part(new T.TorusGeometry(.056,.006,5,6).scale(1.19,.87,1),x,.816,-2.461,silver)
  }
  for(const end of [-1,1]){
   const f=end>0,y=f?.781:.856,x=f?.418:.357
   const p=(u,v,d=.005)=>[s*u,y-v,end*(2.44+d)]
   quad(p(x,0),p(.775,-.012),p(.761,.147),p(x+.042,.122),f?black:0x9d1223)
   quad(p(x+.048,.09,.009),p(.758,.115,.009),p(.758,.133,.009),p(x+.048,.111,.009),f?0xeafaff:0xff3345)
   quad(p(.785,-.012),[s*.853,y+.019,end*2.35],[s*.853,y-.101,end*2.35],p(.785,.147),f?glass:0xb41924)
   quad([s*.853,y+.019,end*2.35],[s*.921,y+.036,end*2.17],[s*.921,y-.045,end*2.17],[s*.853,y-.101,end*2.35],f?glass:0xb41924)
   quad(p(.43,.147),p(.761,.159),p(.74,y-.265),p(.515,y-.265),green)
  }
  box(s*.607,.327,2.45,.268,.108,.021,black)
  part(new T.SphereGeometry(.043,12,8),s*.665,.724,2.451,0xd4edff)
  part(new T.TorusGeometry(.054,.013,6,18),s*.587,.237,-2.46,silver)
  box(s*.587,.237,-2.447,.108,.1,.015,black)
  box(s*.443,1.503,0,.065,.067,.135,black)
 }
 for(const [w,z,c] of [[.437,2.45,silver],[.419,2.453,black]])
  quad([-w,.8,z],[w,.8,z],[w-.09,.228,z],[-w+.09,.228,z],c)
 for(let i=0;i<9;i++)box(0,.268+i*.059,2.455,.65+i*.017,.008,.004,0x39404a)
 quad([.46,.546,-2.45],[.299,.546,-2.45],[.299,.474,-2.45],[.46,.474,-2.45],white,[740,733,1004,821])
 quad([-.301,.546,-2.45],[-.431,.546,-2.45],[-.431,.474,-2.45],[-.301,.474,-2.45],white,[545,733,717,821])
 quad([-.465,height(1.86)+.036,1.86],[.465,height(1.86)+.036,1.86],[.465,height(2.29)+.036,2.29],[-.465,height(2.29)+.036,2.29],white,[215,451,809,558])
 quad([-.401,1.504,-.67],[.401,1.504,-.67],[.401,1.503,-.19],[-.401,1.503,-.19],white,[227,563,797,701])
 box(0,1.542,0,1.34,.039,.222,black)
 const geo=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
 geo.setIndex(idx);geo.computeVertexNormals();return geo
}
function siren298(){
 let buffer,pending,retry=0
 const voices=new Map()
 return list=>{
  if(!soundBus||!volume)return
  const t=soundBus.currentTime
  for(const [id,p] of voices){
   if(tour||!driving||!list.some(q=>q[0]===id&&q[4]&&Math.hypot(car.x-q[1],car.y-q[2])<155)){
    p.gain.gain.setTargetAtTime(0,t,.045);if(p.press<0)p.source.stop(t+.22);voices.delete(id)
   }
  }
  if(tour||!driving)return
  for(const [id,x,z,,responding,,,blocked] of list){
   const d=Math.hypot(car.x-x,car.y-z)
   if(!responding||d>=155)continue
   if(!buffer){
    if(!pending&&t>=retry)pending=fetch('game/sounds/SIREN_PA20A_WAIL.wav')
     .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
     .then(data=>soundBus.decodeAudioData(data)).then(audio=>{buffer=audio})
     .catch(()=>{retry=soundBus.currentTime+15}).finally(()=>{pending=null})
    continue
   }
   let p=voices.get(id)
   // A button press starts the WAV at zero, even mid-wail.
   const since=blocked?(p?.since??t):null
   const press=blocked?Math.floor(t-since):-1
   if(!p||press!==p.press){
    if(p){
     p.gain.gain.setTargetAtTime(0,t,.004)
     if(p.press<0||t<p.end)p.source.stop(t+.02)
    }
    const source=soundBus.createBufferSource(),gain=soundBus.createGain()
    gain.gain.value=0;source.buffer=buffer;source.loop=!blocked
    source.connect(gain).connect(volume);source.start(t,0)
    p={source,gain,since,press,end:t+.5};voices.set(id,p)
    if(blocked)source.stop(p.end)
   }
   const level=blocked&&t>=p.end?0:.19*(1-d/155)**2/(1+d/42)
   if(Math.abs(level-(p.level??-1))>.0005||level===0&&p.level!==0){
    p.gain.gain.setTargetAtTime(level,t,blocked ? .019:.075);p.level=level
   }
  }
 }
}
function patrol302(T,scene,height,texture,mist){
 const units=new Map(),pool=[],siren=siren298()
 const police=new T.InstancedMesh(sedan298(T),new T.MeshPhongMaterial({map:patrolPaint(T),shininess:38,vertexColors:true,side:T.DoubleSide}),32)
 police.castShadow=true;police.frustumCulled=false;police.count=0;scene.add(police)
 const lamp=new T.BoxGeometry(.61,.069,.203)
 function patrol(){
  const group=new T.Group()
  const lights=[-1,1].map(s=>{
   const bar=new T.Mesh(lamp,new T.MeshBasicMaterial());bar.position.set(s*.32,1.592,0);group.add(bar)
   for(const end of [-1,1]){
    const led=new T.Mesh(lamp,bar.material);led.scale.set(.145,.39,.066);led.position.set(s*(end>0?.296:.667),end>0?.68:.796,end*2.466);group.add(led)
   }
   const flash=new T.Sprite(new T.SpriteMaterial({map:mist,color:0x288aff,blending:T.AdditiveBlending,depthWrite:false}))
   flash.position.set(s*.47,1.606,0);flash.scale.setScalar(1.47);group.add(flash)
   return {bar,flash}
  })
  const indicators=[]
  for(const side of [-1,1])for(const end of [-1,1]){
   const light=new T.Mesh(lamp,new T.MeshBasicMaterial({color:0xff9f14}))
   light.scale.set(.14,.52,.06);light.position.set(-side*.726,end>0?.753:.826,end*2.461)
   group.add(light);indicators.push({light,side})
  }
  scene.add(group);return {group,lights,indicators}
 }
 return dt=>{
  police.count=0
  const list=citySync.patrols||[]
  // Limit simultaneous sirens at crowded intersections.
  siren(list.filter(q=>q[4]).sort((a,b)=>Math.hypot(a[1]-car.x,a[2]-car.y)-Math.hypot(b[1]-car.x,b[2]-car.y)).slice(0,4))
  for(const [id,u] of units)if(!list.some(p=>p[0]===id)){
   u.group.visible=false;pool.push(u);units.delete(id)
  }
  for(const [id,x,z,a,responding,emergency,v,blocked,signal,roll=0,air=0] of list){
   if(police.count>=police.instanceMatrix.count)break
   if(!units.has(id)){
    const u=pool.pop()||patrol();units.set(id,u);u.group.visible=true;u.group.position.set(x,0,z);u.group.rotation.set(0,a,roll,'YXZ')
   }
   const {group:g,lights}=units.get(id),f=1-Math.exp(-dt*11),d=a-g.rotation.y
   g.position.x+=(x-g.position.x)*f;g.position.z+=(z-g.position.z)*f;g.position.y=height(g.position.x,g.position.z)+.05
   const dr=roll-g.rotation.z
   const tilt=g.rotation.z+Math.atan2(Math.sin(dr),Math.cos(dr))*f
   g.rotation.set(0,g.rotation.y+Math.atan2(Math.sin(d),Math.cos(d))*f,tilt,'YXZ')
   g.position.y+=air+.92*Math.abs(Math.sin(tilt))+.76*(1-Math.cos(tilt))
   g.updateMatrix()
   for(const {light,side} of units.get(id).indicators)light.visible=(signal===2||signal===side)&&env.elapsed%.76<.38
   police.setMatrixAt(police.count++,g.matrix)
   if(!panels.paused&&air<.9)vehicleImpact({x:g.position.x,z:g.position.z,i:1,angle:g.rotation.y,v},dt)
   lights.forEach(({bar,flash},i)=>{
    flash.visible=emergency&&(Math.floor(env.elapsed*9)%2)===i;bar.material.color.setHex(flash.visible?0x88ddff:0x073aa0)
   })
  }
  if(police.count)police.instanceMatrix.needsUpdate=true
 }
}
function response297(T,scene,height,meshes){

 const dummy=new T.Object3D(),units=new Map()
 const [cones,truck]=kit301.map(([data,indices],i)=>{
  const geo=new T.BufferGeometry(),pos=[],rgb=[],tint=new T.Color()
  for(let n=0;n<data.length;n+=4){
   pos.push(data[n]*.001,data[n+1]*.001,data[n+2]*.001)
   tint.setHex(data[n+3]);rgb.push(tint.r,tint.g,tint.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),i?6:1080)
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);return mesh
 })
 function texture(draw){
  const c=document.createElement('canvas');c.width=256;c.height=128
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
 }
 const mist=texture(g=>{
  g.scale(2,1);const fill=g.createRadialGradient(64,64,0,64,64,64)
  fill.addColorStop(0,'white');fill.addColorStop(.43,'#ffffff95');fill.addColorStop(1,'#ffffff00')
  g.fillStyle=fill;g.fillRect(0,0,128,128)
 })
 const patrolUpdate=patrol302(T,scene,height,texture,mist)
 const amber=new T.InstancedMesh(new T.SphereGeometry(.125,8,6),new T.MeshBasicMaterial({color:0xff9a0a}),12)
 amber.frustumCulled=false;scene.add(amber)
 const incident=incident45(T,scene,height,mist)
 const smoke=[]
 let clock=0
 return function update(cars,dt){
  patrolUpdate(dt)
  incident.begin(cars,dt)
  amber.count=cones.count=truck.count=0
  for(const c of cars)if(c.wreck?.[2]){
   const dx=Math.sin(c.angle),dz=Math.cos(c.angle)
   const width=1.46
   for(const s of [-1,1])for(const l of [-3,0,3]){
    if(cones.count>=1080)break
    const x=c.x+l*dx+s*width*dz,z=c.z+l*dz-s*width*dx
    dummy.position.set(x,height(x,z)+.04,z);dummy.updateMatrix();cones.setMatrixAt(cones.count++,dummy.matrix)
   }
  }
const list=citySync.tows||[]
  for(const id of units.keys())if(!list.some(p=>p[0]===id))units.delete(id)
  for(const [id,x,z,a,v,cargo,progress,signal] of list){
   if(!units.has(id))units.set(id,{x,z,angle:a,i:3,tow:true,progress})
   const u=units.get(id),f=1-Math.exp(-dt*12)
   u.x+=(x-u.x)*f;u.z+=(z-u.z)*f;u.v=v
   u.angle+=Math.atan2(Math.sin(a-u.angle),Math.cos(a-u.angle))*f
   u.progress+=(progress-u.progress)*f
   const dx=Math.sin(u.angle),dz=Math.cos(u.angle),h=height(u.x,u.z)
   dummy.position.set(u.x,h+.05,u.z);dummy.rotation.set(0,u.angle,0,'YXZ');dummy.updateMatrix()
   if(!panels.paused)vehicleImpact(u,dt)
   truck.setMatrixAt(truck.count++,dummy.matrix)
   if(signal&&env.elapsed%.72<.37){
    for(const l of [-3.84,3.47]){
     dummy.position.set(u.x+l*dx-signal*dz*1.1,h+.9,u.z+l*dz+signal*dx*1.1)
     dummy.updateMatrix();amber.setMatrixAt(amber.count++,dummy.matrix)
    }
   }
   if(!cargo)continue
   const [i,sx,sz,sa,roll]=cargo,t=u.progress,k=t*t*(3-2*t)
   const r=roll*(1-Math.min(1,3*t)),center=i===3?.89:.72
   const lift=Math.abs(Math.sin(r))*.91+center*(Math.abs(Math.cos(r))-Math.cos(r))
   const y=height(sx,sz)+.05
   dummy.position.set(sx+(u.x-dx*1.14-sx)*k,y+(h+1.39-y)*k+lift+Math.sin(Math.PI*t)*1.6,sz+(u.z-dz*1.14-sz)*k)
   dummy.rotation.set(0,sa+Math.atan2(Math.sin(u.angle-sa),Math.cos(u.angle-sa))*k,r,'YXZ')
   dummy.updateMatrix()
   const m=meshes[i];m.setMatrixAt(m.count++,dummy.matrix)
  }
  for(const m of [cones,truck,amber])if(m.count)m.instanceMatrix.needsUpdate=true
  incident.end()
  clock-=dt
  const wheelSmoke=tireSmokeAxles(car)
  if(wheelSmoke.some(Boolean)&&!tour&&!panels.paused&&clock<=0){
   clock=wheelSmoke.every(Boolean)?.15:.075
   const dx=Math.cos(car.a),dz=Math.sin(car.a),travelDirection=car.v<0?-1:1
   const tune=car.handling||handling297
   for(let axle=0;axle<2;axle++)if(wheelSmoke[axle])for(const s of [-1,1]){
    let p=smoke.find(q=>!q.visible)
    if(!p&&smoke.length<36){
     p=new T.Sprite(new T.SpriteMaterial({map:mist,depthWrite:false}));scene.add(p);smoke.push(p)
    }
    if(!p)break
    const offset=axle===0?tune.frontMarker:tune.rearMarker
    const x=car.x+offset*dx-s*tune.trackWidthM*.5*dz,z=car.y+offset*dz+s*tune.trackWidthM*.5*dx
    p.position.set(x,height(x,z)+.25,z)
    p.visible=true;p.age=0;p.vx=-travelDirection*dx*.85-s*dz*.54;p.vz=-travelDirection*dz*.85+s*dx*.54
   }
  }
  for(const p of smoke)if(p.visible){
   p.age+=dt;p.position.x+=p.vx*dt;p.position.z+=p.vz*dt;p.position.y+=dt*.89
   p.scale.setScalar(.54+2*p.age);p.material.opacity=Math.max(0,.52-.42*p.age);p.visible=p.age<1.23
  }
 }
}

// Local instanced effects. Only debris and occasional smoke.
function incident45(T,scene,height,mist){
 const batches=[],o=new T.Object3D(),color=new T.Color(),debris=[]
 function batch(geometry,material,n){
  const m=new T.InstancedMesh(geometry,material,n)
  m.count=0;m.visible=false;m.frustumCulled=false;m.layers.set(1)
  scene.add(m);batches.push(m);return m
 }
 const solid=batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),560)
 const puff=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:mist,transparent:true,opacity:.58,depthWrite:false}),360)
 puff.material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*mvPosition;`)
 }
 const palette=[0x26282a,0x8995a0,0x1b2024,0xb53520,0x9ebbc3]
 function put(m,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
  if(m.count>=m.instanceMatrix.count)return
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
  m.setColorAt(m.count,color.setHex(c));m.setMatrixAt(m.count++,o.matrix)
 }
 let time=0
 function begin(cars,dt){
  time+=dt
  for(const m of batches)m.count=0
  for(const c of cars){
   if(!c.wreck)continue
   const [, , ,state, ,power]=c.wreck
   if(power&&!c.fragments45&&debris.length<160){
    c.fragments45=true
    for(let i=0;i<Math.min(16,Math.ceil(power*.55));i++){
     const a=i*2.4+c.angle,s=1.6+Math.random()*power*.27
     debris.push({x:c.x,z:c.z,vx:s*Math.sin(a),vz:s*Math.cos(a),y:.65,vy:1+Math.random()*4,t:0,i})
    }
   }
   if(!state)continue
   const x=c.x+1.23*Math.sin(c.angle),z=c.z+1.23*Math.cos(c.angle),y=height(c.x,c.z)+.78+(c.air||0)
   for(let i=0;i<7;i++){
    const k=(time*.24+i*.618+c.id*.1)%1,s=(.55+k*2.9)*(1-k**5)
    put(puff,x+k*(1.9+.43*Math.sin(i+time)),y+k*3,z+.35*Math.sin(i*3+k*4),s,s*1.25,1,0x878686)
   }
  }
  for(let j=debris.length-1;j>=0;j--){
   const p=debris[j];p.t+=dt
   if(p.t>7){debris.splice(j,1);continue}
   p.vy-=dt*9.81;p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt
   if(p.y<.035){p.y=.035;p.vy=Math.abs(p.vy)*.32;p.vx*=.64;p.vz*=.64}
   const size=Math.min(1,7-p.t)*(p.i%4===0 ? .41:.17)
   put(solid,p.x,height(p.x,p.z)+p.y,p.z,size,.14*size,size*.52,palette[p.i%5],p.y>.05?p.t*9:0,p.i+p.t*2*(p.y>.05))
  }
 }
 function end(){
  for(const m of batches)if(m.visible=m.count>0){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 return {begin,end}
}
