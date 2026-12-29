function cityProps(T,root,height,items,roads,walls,signs,boxes,focusX,focusZ){
 const dummy=new T.Object3D(),color=new T.Color()
 const water=[],ground=[],trees=[],boards=[]
 function box(...a){boxes.push(a)}
 function fill(p,holes,kind){
  const wet=kind===2,list=wet?water:ground
  const rings=[p,...holes||[]].map(r=>r.map(q=>new T.Vector2(...q))),points=[p,...holes||[]].flat()
  for(const tri of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)))for(const i of tri){
   const [x,z]=points[i];list.push(x,height(x,z)+(wet?-.1:.02),z,kind)
  }
 }
 function contains(x,z,p){
  let test=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[c,d]=p[j]
   if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)test=!test
  }
  return test
 }
 function tree(x,z){
  const h=height(x,z),r=1.65+.65*Math.sin(x*5+z)
  box(x,h+1.6,z,.26,3.4,.26,0x645648)
  trees.push([x,h+3+r,z,r,r*1.35,r,Math.sin(z)>.2?0x698146:0x50703d])
 }
 function lamp(x,z,a){
  const y=height(x,z)
  box(x,y+3.1,z,.105,6.2,.105,0x69717a)
  box(x,y+6.2,z,.24,.14,1.35,0xcfd4ca,a)
 }
 for(const o of items){
  const {p,t,c:[cx,cz],bounds}=o
  if(o.point){
   const [x,z]=p,y=height(x,z)
   if(t.natural==='tree'){tree(x,z);continue}
   const road=cityWall(p,roads),a=road?.angle||0
   if(t.amenity==='parcel_locker'){
    const wall=cityWall(p,walls),angle=wall?.d<=15?wall.angle:a
    const brand=cityBrand(t)
    box(x,y+1,z,3.6,2,.75,parodyBrands[brand][2],angle)
    for(let i=-3;i<=3;i++)box(x+i*.46*Math.cos(angle),y+.92,z-i*.46*Math.sin(angle),.019,1.76,.76,0x574e44,angle)
    for(let i=1;i<=5;i++)box(x,y+i*.3,z,3.6,.017,.766,0x584f40,angle)
    signs.push({m:p,y:y+1.91,L:3.6,angle,near:road,brand,locker:true})
   }else if(t.highway==='bus_stop'){
    box(x,y+2.55,z,4.4,.15,1.75,0x505c63,a)
    const s=road&&((road.x-x)*Math.sin(a)+(road.z-z)*Math.cos(a))>0?1:-1
    box(x-.7*s*Math.sin(a),y+1.27,z-.7*s*Math.cos(a),4,2.52,.07,0x66838c,a)
    box(x,y+.51,z,3.2,.125,.51,0xa27b59,a)
    for(const i of [-1,1])box(x+i*1.88*Math.cos(a),y+1.24,z-i*1.88*Math.sin(a),.12,2.5,.12,0x394550)
   }else if(t.highway==='street_lamp')lamp(x,z,a)
   // Traffic signals already belong to the simulation.
  }else if(t.leisure==='park'||t.landuse==='forest'){
   for(let x=Math.ceil(bounds[0]/10)*10;x<bounds[2];x+=10)for(let z=Math.ceil(bounds[1]/10)*10;z<bounds[3];z+=10){
    const u=x+3*Math.sin(z+x),v=z+2*Math.cos(x-z)
    if((u-focusX)**2+(v-focusZ)**2>115**2||trees.length>=120)continue
    if(contains(u,v,p)&&!o.holes?.some(q=>contains(u,v,q))&&surface(u,v)===0)tree(u,v)
   }
  }else if(o.closed&&(t.natural==='water'||t.waterway))fill(p,o.holes,2)
  else if(o.closed&&t.amenity==='parking')fill(p,o.holes,1)
  else if(o.closed&&(t.area==='yes'||t.highway==='pedestrian'))fill(p,o.holes,0)
  else for(const [a,b] of cityEdges(p,false)){
   const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
   if(!l)continue
   const w=(t.waterway?1.8:t.highway==='pedestrian'?2.8:.85)/l
   const edge=(q,s)=>[q[0]+s*w*dz,q[1]-s*w*dx]
   fill([edge(a,1),edge(b,1),edge(b,-1),edge(a,-1)],[],t.waterway?2:0)
  }
 }
 for(const [a,b] of roads){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  for(let i=15;i<len;i+=35){
   const x=a[0]+(dx*i+dz*6)/len,z=a[1]+(dz*i-dx*6)/len
   if(surface(x,z)===0&&survey(x,z)===4)lamp(x,z,-Math.atan2(dz,dx))
  }
 }
 for(const o of signs){
  const {m:[x,z],near,brand,angle,L,y,locker}=o
  const s=near&&((near.x-x)*Math.sin(angle)+(near.z-z)*Math.cos(angle))<0?-1:1
  const d=s*(locker?.4:.17)
  boards.push([x+d*Math.sin(angle),y,z+d*Math.cos(angle),Math.min(6,L*.89),locker?.34:.95,.12,0xffffff,angle+(s<0?Math.PI:0),brand])
 }
 function instances(list,geo,mat){
  if(!list.length){geo.dispose();mat.dispose();return}
  const mesh=new T.InstancedMesh(geo,mat,list.length)
  list.forEach(([x,y,z,w,h,d,c,a=0],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.set(c))
  })
  mesh.layers.set(1);root.add(mesh)
 }
 instances(boxes,new T.BoxGeometry(),new T.MeshLambertMaterial())
 instances(trees,new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}))
 if(boards.length){
  const c=document.createElement('canvas');c.width=512;c.height=128*parodyBrands.length
  const g=c.getContext('2d')
  parodyBrands.forEach(([,name,bg,fg],i)=>{
   g.fillStyle=bg;g.fillRect(0,i*128,512,128);g.textAlign='center'
   g.fillStyle=fg;g.font='900 96px Arial';g.fillText(name,256,i*128+96,470)
  })
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial({map})
  geo.setAttribute('brand',new T.InstancedBufferAttribute(new Float32Array(boards.map(b=>b[8])),1))
  mat.onBeforeCompile=s=>{s.vertexShader='attribute float brand;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.y=(8.-brand+.03+.94*vMapUv.y)/9.;')}
  instances(boards,geo,mat)
 }
 for(const data of [ground,water]){
  if(!data.length)continue
  const geo=new T.BufferGeometry(),pos=[],kind=[]
  for(let i=0;i<data.length;i+=4){pos.push(data[i],data[i+1],data[i+2]);kind.push(data[i+3])}
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0},day:{value:1}},vertexShader:`
   attribute float kind;varying float k;varying vec3 p;
   void main(){p=position;k=kind;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`
   varying float k; varying vec3 p;uniform float time,day;
   void main(){
    vec3 c=vec3(.39,.36,.32);
    if(k>.5){
     vec2 grid=mod(p.xz,vec2(2.6,15.));
     float line=min(grid.x,2.6-grid.x);
     float mark=step(grid.y,5.)*(1.-smoothstep(.035,.035+.45*fwidth(p.x),line));
     c=mix(vec3(.015996,.017642,.021219),vec3(.84),mark);
    }
    if(k>1.5){
     vec2 st=p.xz+vec2(sin(p.z*.71+time*.4),cos(p.x*.62+time*.35));
     vec3 n=normalize(vec3(.048*sin(dot(st,vec2(2.,4.))+time)+.024*cos(st.y*13.),1.,.05*cos(st.y*6.-time*1.7+st.x)));
     vec3 v=normalize(cameraPosition-p);
     vec3 reflected=reflect(-v,n);
     float fres=pow(1.-max(0.,dot(v,n)),3.);
     c=mix(vec3(.006,.045,.054),vec3(.46,.61,.68),fres+.025)+pow(max(0.,dot(reflected,normalize(vec3(.5,.75,.3)))),55.)*.7;
    }
    gl_FragColor=vec4(c*(.14+.86*day),1.);
    #include <colorspace_fragment>
   }`})
  const obj=new T.Mesh(geo,mat);obj.layers.set(1);root.add(obj)
 }
}
