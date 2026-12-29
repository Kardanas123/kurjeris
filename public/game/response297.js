// Smooth longitudinal sections, local +Z forward. Keep one instanced draw per fleet.
function sedan298(T){
 const pos=[],rgb=[],idx=[],color=new T.Color()
 function vertex(x,y,z,c){
  pos.push(x,y,z);color.setHex(c);rgb.push(color.r,color.g,color.b)
 }
 const white=0xf5f6ef,green=0x007448,glass=0x182b3d
 function shell(rows,profile){
  const curve=new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(...r)))
  for(let j=0;j<=48;j++){
   const {x:w,y:h,z}=curve.getPoint(j/48),section=profile(w,h,z)
   const start=pos.length/3,n=section.length
   for(const [x,y,c] of section)vertex(x,y,z,c)
   if(j)for(let k=0;k<n;k++){
    const a=start+k,b=start+(k+1)%n
    idx.push(a-n,b-n,b,b,a,a-n)
   }
   if(!j||j===48)for(let k=1;k<n-1;k++)idx.push(start,start+k,start+k+1)
  }
 }
 shell([[.69,.84,-2.36],[.88,.96,-2.2],[.93,1,-1.47],[.94,.97,.3],[.93,.96,1.42],[.87,.85,2.24],[.69,.76,2.36]],(w,h,z)=>{
  const paint=Math.abs(z)>.92&&Math.abs(z)<2.13?green:white
  return [[-w*.9,.2,white],[-w,.4,paint],[-w,h-.12,paint],[-w*.94,h-.025,paint],[-w*.78,h,white],[0,h+.025,white],[w*.78,h,white],[w*.94,h-.025,paint],[w,h-.12,paint],[w,.4,paint],[w*.9,.2,white]]
 })
 shell([[.73,.99,-1.76],[.74,1.16,-1.36],[.71,1.46,-.75],[.69,1.49,.18],[.73,1.33,.57],[.81,.98,1.13]],(w,h,z)=>{
  const top=z<-.87||z>.39?glass:white,side=Math.abs(z+.14)<.065?0x101419:glass
  return [[-.85,.915,side],[-w,h-.06,side],[-w*.94,h,top],[0,h+.035,top],[w*.94,h,top],[w,h-.06,side],[.85,.915,side]]
 })
 function part(g,x,y,z,c){
  const attr=g.attributes.position,start=pos.length/3
  for(let i=0;i<attr.count;i++)vertex(x+attr.getX(i),y+attr.getY(i),z+attr.getZ(i),c)
  for(const i of g.index.array)idx.push(i+start)
  g.dispose()
 }
 for(const s of [-1,1]){
  for(const z of [-1.46,1.48]){
   for(const [r,x,c] of [[.35,.86,0x15161a],[.235,.99,0xa0a5ae],[.16,1.003,0x333842],[.063,1.016,0xbec5ce]])
    part(new T.CylinderGeometry(r,r,r===.35?.25:.02,24).rotateZ(Math.PI/2),x*s,.35,z,c)
  }
  part(new T.BoxGeometry(.4,.13,.09),s*.52,.66,2.339,0xeafaff)
  part(new T.BoxGeometry(.4,.16,.09),s*.53,.69,-2.33,0xbd1221)
  part(new T.BoxGeometry(.29,.25,.07),s*.158,.605,2.355,0x12141a)
  part(new T.BoxGeometry(.21,.105,.15),s*.94,1.02,.66,white)
 }
 part(new T.BoxGeometry(1.34,.075,.22),0,1.545,0,0x192331)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(idx);geo.computeVertexNormals();return geo
}
function siren298(){
 let osc,gain
 return list=>{
  if(!soundBus||!volume)return
  let d=155
  for(const [,x,z,,responding] of list)if(responding!==false)d=Math.min(d,Math.hypot(car.x-x,car.y-z))
  const t=soundBus.currentTime
  if(d>=155||tour||!driving){
   if(osc){gain.gain.setTargetAtTime(0,t,.055);osc.stop(t+.32);osc=null}
   return
  }
  if(!osc){
   osc=soundBus.createOscillator();gain=soundBus.createGain()
   osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(volume);osc.start()
  }
  osc.frequency.setTargetAtTime(830+295*Math.sin(t*4.8),t,.025)
  gain.gain.setTargetAtTime(.115*(1-d/155)**2/(1+d/42),t,.1)
 }
}
function patrol302(T,scene,height,texture,mist){
 const units=new Map(),pool=[],siren=siren298()
 const police=new T.InstancedMesh(sedan298(T),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),6)
 police.frustumCulled=false;police.count=0;scene.add(police)
 const label=texture(g=>{
  g.fillStyle='#fafafa';g.fillRect(0,0,256,128)
  g.fillStyle='#00673e';g.beginPath();g.moveTo(0,0);g.lineTo(72,0);g.lineTo(0,83);g.fill()
  g.beginPath();g.moveTo(256,128);g.lineTo(184,128);g.lineTo(256,45);g.fill()
  g.fillStyle='#101922';g.font='900 47px Arial';g.textAlign='center';g.fillText('POLICIJA',128,80,209)
 })
 const badge=new T.MeshBasicMaterial({map:label}),plate=new T.PlaneGeometry(1.32,.56)
 const lamp=new T.BoxGeometry(.61,.14,.21)
 function patrol(){
  const group=new T.Group()
  for(const s of [-1,1]){
   const door=new T.Mesh(plate,badge);door.position.set(s*.946,.68,0);door.rotation.y=s*Math.PI/2;door.scale.y=.74;group.add(door)
  }
  const hood=new T.Mesh(plate,badge);hood.position.set(0,.99,1.56);hood.rotation.x=-Math.PI/2+.116;hood.rotation.z=Math.PI;group.add(hood)
  const lights=[-1,1].map(s=>{
   const bar=new T.Mesh(lamp,new T.MeshBasicMaterial());bar.position.set(s*.32,1.64,0);group.add(bar)
   const flash=new T.Sprite(new T.SpriteMaterial({map:mist,color:0x288aff,blending:T.AdditiveBlending,depthWrite:false}))
   flash.position.set(s*.47,1.8,0);flash.scale.setScalar(2.6);group.add(flash)
   return {bar,flash}
  })
  scene.add(group);return {group,lights}
 }
 return dt=>{
  police.count=0
  const list=citySync.patrols||[]
  siren(list)
  for(const [id,u] of units)if(!list.some(p=>p[0]===id)){
   u.group.visible=false;pool.push(u);units.delete(id)
  }
  for(const [id,x,z,a,responding,emergency,v] of list){
   if(!units.has(id)){
    const u=pool.pop()||patrol();units.set(id,u);u.group.visible=true;u.group.position.set(x,0,z);u.group.rotation.y=a
   }
   const {group:g,lights}=units.get(id),f=1-Math.exp(-dt*11),d=a-g.rotation.y
   g.position.x+=(x-g.position.x)*f;g.position.z+=(z-g.position.z)*f;g.position.y=height(g.position.x,g.position.z)+.05
   g.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*f;g.updateMatrix()
   police.setMatrixAt(police.count++,g.matrix)
   if(!panels.paused)vehicleImpact({x:g.position.x,z:g.position.z,i:1,angle:g.rotation.y,v},dt)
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
   const wide=c.wreck[4],width=wide?4.6:1.46
   for(const s of [-1,1])for(const l of wide?[-7,-5,-3,-1,1,3,5,7]:[-3,0,3]){
    if(cones.count>=1080)break
    const x=c.x+l*dx+s*width*dz,z=c.z+l*dz-s*width*dx
    dummy.position.set(x,height(x,z)+.04,z);dummy.updateMatrix();cones.setMatrixAt(cones.count++,dummy.matrix)
   }
  }
const list=citySync.tows||[]
  for(const id of units.keys())if(!list.some(p=>p[0]===id))units.delete(id)
  for(const [id,x,z,a,v,cargo,progress,signal,fire] of list){
   if(!units.has(id))units.set(id,{x,z,angle:a,i:3,tow:true,progress})
   const u=units.get(id),f=1-Math.exp(-dt*12)
   u.x+=(x-u.x)*f;u.z+=(z-u.z)*f;u.v=v
   u.angle+=Math.atan2(Math.sin(a-u.angle),Math.cos(a-u.angle))*f
   u.progress+=(progress-u.progress)*f
   const dx=Math.sin(u.angle),dz=Math.cos(u.angle),h=height(u.x,u.z)
   dummy.position.set(u.x,h+.05,u.z);dummy.rotation.set(0,u.angle,0,'YXZ');dummy.updateMatrix()
   if(!panels.paused)vehicleImpact(u,dt)
   if(fire){incident.engine(u,h,fire,cars.find(c=>c.id===Number(id.slice(1))));continue}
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
  if(car.burnout&&!tour&&!panels.paused&&clock<=0){
   clock=.075
   for(const s of [-1,1]){
    let p=smoke.find(q=>!q.visible)
    if(!p&&smoke.length<36){
     p=new T.Sprite(new T.SpriteMaterial({map:mist,depthWrite:false}));scene.add(p);smoke.push(p)
    }
    if(!p)break
    const dx=Math.cos(car.a),dz=Math.sin(car.a)
    p.position.set(car.x+1.32*dx-s*.81*dz,height(car.x,car.y)+.25,car.y+1.32*dz+s*.81*dx)
    p.visible=true;p.age=0;p.vx=-dx*.85-s*dz*.54;p.vz=-dz*.85+s*dx*.54
   }
  }
  for(const p of smoke)if(p.visible){
   p.age+=dt;p.position.x+=p.vx*dt;p.position.z+=p.vz*dt;p.position.y+=dt*.89
   p.scale.setScalar(.54+2*p.age);p.material.opacity=Math.max(0,.52-.42*p.age);p.visible=p.age<1.23
  }
 }
}

// Local instanced effects. The server owns ignition, arrival and suppression.
function incident45(T,scene,height,mist){
 const batches=[],o=new T.Object3D(),color=new T.Color(),debris=[]
 function batch(geometry,material,n){
  const m=new T.InstancedMesh(geometry,material,n)
  m.count=0;m.visible=false;m.frustumCulled=false;m.layers.set(1)
  scene.add(m);batches.push(m);return m
 }
 const solid=batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),560)
 const tire=batch(new T.CylinderGeometry(.5,.5,1,12),new T.MeshLambertMaterial(),64)
 const glow=batch(new T.BoxGeometry(),new T.MeshBasicMaterial(),64)
 const puff=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:mist,transparent:true,opacity:.58,depthWrite:false}),360)
 const flame=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:mist,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),240)
 for(const m of [puff,flame])m.material.onBeforeCompile=s=>{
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
   if(!state||state===3)continue
   const hot=state===2,x=c.x+1.23*Math.sin(c.angle),z=c.z+1.23*Math.cos(c.angle),y=height(c.x,c.z)+.78+(c.air||0)
   for(let i=0;i<(hot?15:7);i++){
    const k=(time*(hot ? .34:.24)+i*.618+c.id*.1)%1,s=(.55+k*2.9)*(1-k**5)
    put(puff,x+k*(1.9+.43*Math.sin(i+time)),y+k*(hot?6:3),z+.35*Math.sin(i*3+k*4),s,s*1.25,1,hot?0x29272b:0x878686)
   }
   if(hot)for(let i=0;i<13;i++){
    const k=(time*1.56+i*.618)%1,s=1.44*(1-k)
    put(flame,x+.48*Math.sin(i*4+time)+k*.3,y+k*1.73,z+.52*Math.cos(i*3+time),s,s*2.2,1,k<.32?0xffbe38:0xff4708)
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
 function engine(u,h,phase,target){
  const dx=Math.sin(u.angle),dz=Math.cos(u.angle)
  function part(x,y,z,w,b,d,c,m=solid,roll=0){
   put(m,u.x+x*dz+z*dx,h+y,u.z-x*dx+z*dz,w,b,d,c,0,u.angle,roll)
  }
  const red=0xc51d16,white=0xe6e5d6
  part(0,.66,0,2.38,.46,7.15,0x242528)
  part(0,1.81,2.15,2.42,2.24,2.55,red)
  part(0,2.18,3.44,2.15,.85,.05,0x173445)
  part(0,1.27,3.44,1.3,.52,.06,0x20232b)
  part(0,.76,3.56,2.46,.3,.22,white)
  part(0,1.89,-1.34,2.46,2.24,4.27,red)
  for(const s of [-1,1]){
   part(s*1.22,2.2,2.32,.04,.81,1.79,0x183744)
   part(s*1.25,1.47,2.16,.04,.21,2.43,white)
   part(s*.91,1.17,3.49,.47,.29,.08,0xffefb9,glow)
   for(const z of [-2.7,-1.34,.02])part(s*1.24,2.01,z,.06,1.57,1.2,0xa7adb0)
   part(s*1.28,1.54,-1.34,.04,.14,4.19,0xe9da66)
   for(const z of [-2.17,2.25]){
    part(s*1.1,.55,z,1.12,.42,1.12,0x181a1d,tire,Math.PI/2)
    part(s*1.32,.55,z,.56,.05,.56,0x9b9e9e,tire,Math.PI/2)
   }
   part(s*.48,3.12,-1.31,.07,.13,4.4,white)
   const flash=phase!==3&&Math.sin(time*22)*s>0
   part(s*.81,3.08,2.47,.56,.27,.39,flash?0x99ecff:0x1340ac,glow)
   if(flash)part(s*.81,3.22,2.47,1.44,1.4,1,0x2686ff,flame)
  }
  for(let i=0;i<10;i++)part(0,3.1,-3.29+i*.44,.99,.08,.07,white)
  if(phase!==2||!target)return
  const x=u.x+dx*.87,z=u.z+dz*.87,y=h+3.16,ty=height(target.x,target.z)+.94
  for(let i=0;i<56;i++){
   const k=(i+time*37%1)/56,s=.22+.45*k*k
   put(puff,x+(target.x-x)*k,y+(ty-y)*k+5*k*(1-k),z+(target.z-z)*k,s,s,1,0xc0eaff)
  }
 }
 function end(){
  for(const m of batches)if(m.visible=m.count>0){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 return {begin,engine,end}
}
