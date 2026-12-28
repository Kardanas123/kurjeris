// Bake small components into one indexed, vertex-coloured geometry per model.
function model303(T){
 const pos=[],rgb=[],idx=[],tint=new T.Color()
 function vertex(x,y,z,c){pos.push(x,y,z);tint.setHex(c);rgb.push(tint.r,tint.g,tint.b)}
 function add(g,x,y,z,c){
  const a=g.attributes.position,start=pos.length/3
  for(let i=0;i<a.count;i++)vertex(x+a.getX(i),y+a.getY(i),z+a.getZ(i),c)
  for(const n of g.index.array)idx.push(start+n)
  g.dispose()
 }
 function box(x,y,z,w,h,d,c){add(new T.BoxGeometry(w,h,d),x,y,z,c)}
 function rod(a,b,r,c){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
  const g=new T.CylinderGeometry(r,r,axis.length(),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
  add(g,...a.map((v,i)=>(v+b[i])/2),c)
 }
 function wheel(z,w){
  for(const s of [-1,1])for(const [r,x,c] of [[.47,w-.13,0x151b21],[.25,w-.06,0x94a2af]])
   add(new T.CylinderGeometry(r,r,.31,14).rotateZ(Math.PI/2),x*s,.47,z,c)
 }
 function build(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals();return g
 }
 return {box,rod,wheel,add,build,vertex,idx}
}
function fleet303(T,scene,mat,meshes){
 function batch(g){
  const m=new T.InstancedMesh(g,mat,192);m.count=0;m.frustumCulled=false;m.receiveShadow=true;scene.add(m);return m
 }
 for(const [j,[data,indices]] of vehicles303.entries()){
  const m=model303(T)
  for(let i=0;i<data.length;i+=4)m.vertex(data[i]*(j?.00168:.00142),data[i+1]*(j?.002:.00164),data[i+2]*(j?.002:.00184),data[i+3])
  m.idx.push(...indices)
  if(j)m.box(0,1.08,-1.23,1.93,.19,2.7,0x323640)
  meshes.push(batch(m.build()))
 }
 const dark=0x172b3b,white=0xe6e9e9,red=0xc33027
 const bus=model303(T),b=bus.box
 b(0,1.68,0,2.43,2.52,10.4,white);b(0,.82,0,2.46,.63,10.44,red)
 b(0,2.09,0,2.47,1.24,10.46,dark);b(0,3.04,-.6,1.8,.26,3.8,0xaab5bc)
 for(let s of [-1,1]){
  for(let i=-4;i<=4;i++)b(s*1.24,2.08,i*1.12,.035,1.3,.089,0x101921)
  b(s*.91,.95,5.25,.42,.18,.07,0xffefb4);b(s*.92,.94,-5.24,.27,.39,.09,0xff2319)
  b(s*1.3,2.39,4.94,.18,.39,.26,dark)
 }
 for(let z of [4.27,-.55,-4.06])b(-1.25,1.51,z,.062,2.24,1.16,dark)
 b(0,2.59,5.245,1.29,.14,.04,0xffb335)
 bus.wheel(-3.28,1.22);bus.wheel(3.12,1.22)
 meshes.push(batch(bus.build()))
 const semi=model303(T),s=semi.box
 s(0,2.31,0,2.49,2.63,11.6,white);s(0,.86,0,2.38,.33,11.58,dark)
 for(const side of [-1,1]){
  s(side*1.25,1.57,0,.03,.45,11.59,0x246ca5)
  s(side*1.25,1.97,0,.035,.1,11.59,0xe29223)
  s(side*1.15,2.32,-5.82,.085,2.51,.06,red)
  s(side*.28,2.34,-5.83,.04,2.4,.05,dark)
  s(side*.94,.83,-5.83,.41,.17,.08,0xff3219)
 }
 for(let z of [-4.7,-3.66,-2.62])semi.wheel(z,1.21)
 const trailer=batch(semi.build())
 meshes.push(trailer)
 return trailer
}
function cyclists303(T,batch,put,height){
 const m=model303(T),dark=0x1d2634,frame=0x26aab0
 for(const z of [-.54,.54]){
  m.add(new T.TorusGeometry(.322,.032,5,18).rotateY(Math.PI/2),0,.36,z,dark)
  for(let i=0;i<5;i++){
   const y=.32*Math.sin(i*.628),d=.32*Math.cos(i*.628)
   m.rod([0,.36+y,z+d],[0,.36-y,z-d],.009,0x9babb0)
  }
  m.rod([0,.36,z],[0,.36,0],.028,frame)
 }
 for(const [a,b] of [[[-.54,.36],[-.18,.92]],[[-.18,.92],[0,.36]],[[0,.36],[.36,.91]],[[.36,.91],[.54,.36]],[[.36,.91],[-.18,.92]]])
  m.rod([0,a[1],a[0]],[0,b[1],b[0]],.035,frame)
 m.rod([-.29,1.07,.38],[.29,1.07,.38],.032,dark)
 m.rod([0,.91,-.16],[0,1.41,.09],.187,0xd9512c)
 m.add(new T.SphereGeometry(.154,10,7),0,1.57,.14,0xc6936d)
 m.add(new T.SphereGeometry(.17,10,7).scale(1,.67,1.13),0,1.665,.14,0xffd546)
 for(const s of [-1,1])m.rod([s*.14,1.37,.06],[s*.23,1.07,.38],.059,0x293d54)
 const bike=batch(m.build(),new T.MeshLambertMaterial({vertexColors:true}),64)
 const leg=batch(new T.CylinderGeometry(.065,.065,1,6),new T.MeshLambertMaterial({color:dark}),256)
 return (x,z,a,t)=>{
  const y=height(x,z)+.04,dx=Math.sin(a),dz=Math.cos(a)
  put(bike,x,y,z,1,1,1,a)
  for(const side of [-1,1]){
   const h=.38+side*.155*Math.cos(t),l=side*.155*Math.sin(t)
   for(const [u,v,r,s] of [[-.16,.94,.18,h*.5+.52],[.18,h*.5+.52,l,h]])
    put(leg,x+dx*(u+r)/2+dz*side*.108,y+(v+s)/2,z+dz*(u+r)/2-dx*side*.108,1,Math.hypot(u-r,v-s),1,a,undefined,Math.atan2(r-u,v-s))
  }
 }
}
