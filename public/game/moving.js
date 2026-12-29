function cityTraffic(T,scene,height){

 const sport=vetraView(T,scene)
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const meshes=fleetData.map(([data,indices],i)=>{
  const geo=new T.BufferGeometry(),xyz=[],colors=[],tint=new T.Color()
  for(let j=0;j<data.length;j+=5){
   xyz.push(data[j]*.00074,data[j+1]*(i===3?.00086:.00072),data[j+2]*.001)
   const index=(data[j+4]>>9)*16+(data[j+3]>>12)
   tint.setHex(carPalette[index]);colors.push(tint.r,tint.g,tint.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.InstancedMesh(geo,mat,256)
  mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh);return mesh
 })
 const trailer=fleet303(T,scene,mat,meshes);for(const mesh of meshes)mesh.castShadow=true
 const response=response297(T,scene,height,meshes)
 const shade=new T.InstancedMesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x101419,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}),256)
 shade.frustumCulled=false;scene.add(shade)
 const obj=new T.Object3D(),streetLife=sidewalkLife(T,scene,height)
 // Reuse the fleet shapes with neutral bodywork for individually painted cars.
 const painted=new Map(),paint=new T.Color()
 function parkingMesh(i){
  if(painted.has(i))return painted.get(i)
  const geo=meshes[i].geometry.clone(),data=fleetData[i][0]
  const colors=geo.attributes.color
  for(let n=0;n<colors.count;n++){
   const slot=data[n*5+3]>>12
   if(slot===1)paint.setHex(0x485c71)
   else if(slot===5)paint.setHex(0x292c32)
   else if(slot===3)paint.setHex(0xf8efdc)
   else if(slot===11)paint.setHex(0x90959c)
   else paint.setHex(0xffffff)
   colors.setXYZ(n,paint.r,paint.g,paint.b)
  }
  const batch=new T.InstancedMesh(geo,mat,48)
  batch.count=0;batch.frustumCulled=false;batch.castShadow=batch.receiveShadow=true
  scene.add(batch);painted.set(i,batch)
  return batch
 }
 let parked=[],cx=Infinity,cz=Infinity,clock=0
 return (focus,online=[])=>{
  const x=focus.x,z=focus.y,dist=c=>Math.hypot(c.x-x,c.z-z)
  const dt=clip(env.elapsed-clock,0,.1);clock=env.elapsed
  if(Math.hypot(x-cx,z-cz)>35){
   cx=x;cz=z
   parked=parkedBays.filter(p=>!p.empty&&dist(p)<118).sort((a,b)=>dist(a)-dist(b)).slice(0,48)
  }
  const cars=citySync.nearby(focus)
  sport.begin()
  for(const m of meshes)m.count=0
  for(const m of painted.values())m.count=0
  shade.count=0
  for(const p of parked){
   obj.position.set(p.x,height(p.x,p.z)+.05,p.z);obj.rotation.set(0,p.angle,0,'YXZ');obj.scale.setScalar(1);obj.updateMatrix()
   const m=p.paint?parkingMesh(p.i):meshes[p.i]
   if(p.paint)m.setColorAt(m.count,paint.setHex(p.paint))
   m.setMatrixAt(m.count++,obj.matrix)
   obj.rotation.x-=Math.PI/2;obj.scale.set(1.13,2.55,1);obj.updateMatrix();shade.setMatrixAt(shade.count++,obj.matrix)
   if(!panels.paused&&dist(p)<9)vehicleImpact({...p},dt)
  }
  if(!tour)car.yieldGap=Infinity
  for(const c of cars){
   if(!tour&&car.indicator===-1&&c.turn){
    const [u,v,ex,ez,stop,d]=c.turn,dx=Math.cos(car.a),dz=Math.sin(car.a),a=u-car.x,b=v-car.y
    if(d<23&&dx*ex+dz*ez<-.6&&Math.abs(a*dz-b*dx)<10&&a*dx+b*dz>0&&Math.hypot(a,b)<25&&(!stop||vehiclePhase(ex)===2||d<stop+3)){
     car.yieldGap=Math.min(car.yieldGap,a*dx+b*dz);hudText('warning15','Praleisk sukantį dešinėn')
    }
   }
   if(!panels.paused&&!(c.air>1.3)&&dist(c)<9)vehicleImpact(c,dt)
   if(behind39(c.x,c.z,35))continue
   const dx=Math.sin(c.angle),dz=Math.cos(c.angle),h=height(c.x,c.z),pitch=Math.atan2(height(c.x+dx,c.z+dz)-height(c.x-dx,c.z-dz),2)
   if(c.i===6){
    const a=c.trailerAngle??c.angle,u=c.x-1.6*dx-4.55*Math.sin(a),w=c.z-1.6*dz-4.55*Math.cos(a)
    obj.position.set(u,height(u,w)+.05,w);obj.rotation.set(0,a,0,'YXZ');obj.scale.setScalar(1);obj.updateMatrix()
    trailer.setMatrixAt(trailer.count++,obj.matrix)
    if(!panels.paused&&dist(c)<18)vehicleImpact({x:u,z:w,v:c.v,angle:a,i:8},dt)
   }
   const roll=c.roll||0,center=c.i>=6?1.38:c.i>=5?1.08:c.i===3?.89:.72
   // Roll around the centre of the body while keeping the tyres/roof above ground.
   const lift=(c.air||0)+Math.abs(Math.sin(roll))*.91+center*(Math.abs(Math.cos(roll))-Math.cos(roll))
   const shift=center*Math.sin(roll)
   obj.position.set(c.x+shift*dz,h+.05+lift,c.z-shift*dx);obj.rotation.set(-pitch,c.angle,roll,'YXZ');obj.scale.setScalar(1);obj.updateMatrix()
   c.body299??=new T.Matrix4()
   c.body299.copy(obj.matrix)
   if(c.vetra){
    if(!sport.show(obj.matrix,c.v,dt))continue
   }else{
    const m=meshes[c.i];m.setMatrixAt(m.count++,obj.matrix)
   }
   obj.position.set(c.x,h+.05,c.z);obj.rotation.set(-pitch-Math.PI/2,c.angle,0,'YXZ');obj.scale.set(c.i>=6?1.39:1.13,c.i===7?5.4:2.55,1);obj.updateMatrix();shade.setMatrixAt(shade.count++,obj.matrix)
  }
  response(cars,dt)
  const stats=hud296.data
  stats.cars=cars.length;stats.remote=online.length;stats.parked=parked.length
  stats.crashes=0;for(const c of cars)if(c.wreck)stats.crashes++
  const allCars=cars.concat(online);dashboard(allCars,dt);streetLife(focus,allCars)
  for(let m of [...meshes,shade])m.instanceMatrix.needsUpdate=true
  for(const m of painted.values())if(m.count){
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
  }
 }
}
