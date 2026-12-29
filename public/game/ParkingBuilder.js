const ParkingBuilder=(()=>{
 function plan({p,t={},holes=[]}){
  let longest=0,origin,angle
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[a,b]=p[(i+1)%p.length],length=Math.hypot(a-x,b-z)
   if(length>longest){longest=length;origin=[x,z];angle=Math.atan2(b-z,a-x)}
  }
  const slots=[],limit=parseInt(t.capacity)
  if(!origin)return {slots,capacity:0}
  const c=Math.cos(angle),s=Math.sin(angle)
  const local=ring=>ring.map(([x,z])=>[(x-origin[0])*c+(z-origin[1])*s,(z-origin[1])*c-(x-origin[0])*s])
  const rings=[p,...holes].map(local)
  const zs=rings[0].map(q=>q[1]),sign=Math.abs(Math.min(...zs))>Math.max(...zs)?-1:1
  // Reject any boundary entering a stall, including holes and concave notches.
  function fits(x,z){
   let inside=false
   for(const ring of rings)for(let i=0;i<ring.length;i++){
    const [a,b]=ring[i],[d,e]=ring[(i+1)%ring.length]
    if((b>z)!==(e>z)&&x<a+(d-a)*(z-b)/(e-b))inside=!inside
    if(Math.max(a,d)<=x-1.249||Math.min(a,d)>=x+1.249||Math.max(b,e)<=z-2.499||Math.min(b,e)>=z+2.499)continue
    if(Math.abs((x-a)*(e-b)-(z-b)*(d-a))<1.249*Math.abs(e-b)+2.499*Math.abs(d-a))return false
   }
   return inside
  }
  const depth=Math.max(...zs.map(z=>z*sign))
  for(const z of depth>=15?[2.5,depth-2.5]:[2.5]){
   for(let x=longest%2.5/2+1.25;x<=longest-1.249;x+=2.5){
    if(slots.length>=limit)break
    if(fits(x,z*sign))slots.push([x,z*sign])
   }
  }
  return {slots,origin,angle,capacity:limit>=0?limit:slots.length}
 }
 function paint(g,o,T){
  if(!o.parkingMesh){
   const data=plan(o)
   const mesh=new T.Mesh(new T.ShapeGeometry(TerrainBuilder.shape(T,o.p,o.holes)),new T.MeshBasicMaterial({color:0x55585a}))
   mesh.rotation.x=-Math.PI/2;mesh.position.y=TerrainBuilder.layers.parking
   mesh.userData=data
   // The tile compositor draws this footprint once. Keep the mesh for game queries.
   o.parkingMesh=mesh
  }
  const {slots,angle,origin}=o.parkingMesh.userData
  if(!slots.length||o.t.markings==='no')return
  g.save();g.clip(o.path,'evenodd');g.translate(...origin);g.rotate(angle)
  g.strokeStyle='#faf9ed';g.lineWidth=.11;g.beginPath()
  for(const [x,z] of slots)for(const d of [-1.25,1.25]){g.moveTo(x+d,z-2.5);g.lineTo(x+d,z+2.5)}
  g.stroke();g.restore()
 }
 return {plan,paint}
})()
