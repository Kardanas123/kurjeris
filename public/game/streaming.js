function streamGround(T,scene,height,renderer,shared){
 const meadow=grass38(T)
 const rails=railings34(T,height)
 const cached=new Map(),cellSize=60
 let lastCX=Infinity,lastCY=Infinity,oldTilt=-1,oldAngle=0,oldVelocity=0,oldRange=0,oldAspect=0,waiting=[],done=0,buildMs=0
 function remove(k,t){scene.remove(t);for(const child of t.children)child.dispose();t.geometry.dispose();t.material.map.dispose();t.material.map.image.width=1;t.material.dispose();cached.delete(k)}
 function clear(){for(let [k,t] of cached)remove(k,t);lastCX=Infinity;waiting=[]}
 function make({i,j,k}){
 const texSize=[320,448,576][graphics34]
 const began=performance.now()
 let x=i*cellSize,y=j*cellSize
 const paper=document.createElement('canvas');paper.width=paper.height=texSize
 paintGround(paper.getContext('2d',{alpha:false}),x+30,y+30,(texSize-4)/cellSize,texSize,texSize,1)
 const texture=new T.CanvasTexture(paper);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2
 texture.offset.set(2/texSize,2/texSize);texture.repeat.setScalar((texSize-4)/texSize)
 const depth=channel34(x,y),steps=depth?36:12
 const geometry=new T.PlaneGeometry(cellSize,cellSize,steps,steps);geometry.rotateX(-Math.PI/2)
 const pos=geometry.attributes.position
 for(let n=0;n<pos.count;n++){
  const u=x+30+pos.getX(n),v=y+30+pos.getZ(n)
  const turf=fx36.grass&&!depth&&Math.abs(pos.getX(n))<30&&Math.abs(pos.getZ(n))<30&&survey(u,v)===4&&surface(u,v)===0
  const ripple=turf ? .09*Math.sin(u*.39+v*.17)+.055*Math.cos(v*.52-u*.13):0
  pos.setY(n,height(u,v)+ripple-(depth?depth(u,v):0))
 }
 geometry.computeVertexNormals()
 let obj=new T.Mesh(geometry,wetAsphalt(T,texture,shared));obj.position.set(x+30,0,y+30);obj.receiveShadow=true
 obj.layers.set(1);if(fx36.grass)obj.userData.grassTile={x,y,texture,texSize,depth};rails(obj,x,y);scene.add(obj);cached.set(k,obj);renderer.initTexture(texture);done++;buildMs+=performance.now()-began
 }
 function ensure(aspect){
 meadow.update()
 if(fx36.grass){
  let nearest,score=42
  for(const t of cached.values()){
   const d=Math.hypot(Math.max(0,Math.abs(X-t.position.x)-30),Math.max(0,Math.abs(Y-t.position.z)-30))
   if(t.userData.blades)t.userData.blades.visible=d<42&&!behind39(t.position.x,t.position.z,65)
   else if(t.userData.grassTile&&d<score){score=d;nearest=t}
  }
  if(nearest){
   const {x,y,texture,texSize,depth}=nearest.userData.grassTile
   meadow.add(nearest,x,y,texture,texSize,depth)
  }
 }
 const follow=-Math.PI/2-azimuth
 if(Math.abs(tilt-oldTilt)>2||Math.hypot(X-lastCX,Y-lastCY)>3||Math.abs(oldAngle-follow)>.105||Math.abs(car.v-oldVelocity)>4||Math.abs(range-oldRange)>1.5||aspect!==oldAspect){
 oldTilt=tilt;oldRange=range;lastCX=X;lastCY=Y;oldAngle=follow;oldVelocity=car.v;oldAspect=aspect
 const camHalf=20*Math.PI/180,fx=Math.cos(follow),fy=Math.sin(follow),far=Math.min([85,105,123][graphics34],tilt>=68?115:range*Math.sin(camHalf)/Math.max(.035,Math.cos(tilt*Math.PI/180+camHalf))),width=(range+far*Math.sin(Math.min(90,tilt)*Math.PI/180))*Math.tan(camHalf)*aspect,reach=Math.min(116,width+12),ahead=Math.max(0,car.v)*.85
 const radius=Math.ceil((Math.hypot(reach,far+ahead)+55)/cellSize),cx=Math.floor(X/cellSize),cy=Math.floor(Y/cellSize)
 let wanted=new Set();waiting=[]
 for(let i=cx-radius;i<=cx+radius;i++)for(let j=cy-radius;j<=cy+radius;j++){
 let dx=(i+.5)*60-X,dy=(j+.5)*60-Y
 let f=fx*dx+fy*dy,side=Math.abs(fy*dx-fx*dy),pad=30*(Math.abs(fx)+Math.abs(fy))
 if(side>Math.min(reach,Math.max(32,(range+f+pad)*.4*aspect+15))+pad||f< -pad-23+Math.min(0,car.v)*1.6||f>pad+far+ahead+14)continue
 let k=i*10000+j;wanted.add(k)
 if(!cached.has(k))waiting.push({k,i,j,urgent:side<pad+width+4&&f<pad+far+4&&f> -pad-range*.52,score:Math.hypot(dx,dy)-f*.2})
 }
 for(let [k,t] of cached)if(!wanted.has(k)&&(behind39(t.position.x,t.position.z,72)||Math.hypot(t.position.x-X,t.position.z-Y)>reach+18))remove(k,t)
 waiting.sort((a,b)=>Number(b.urgent)-Number(a.urgent)||a.score-b.score)
 }
 if(waiting.length){const cold=!cached.size||waiting.length>cached.size,start=performance.now();do{make(waiting.shift())}while(waiting[0]?.urgent&&(cold&&performance.now()-start<6||performance.now()-start<1))}
 }
 return {ensure,clear,stats:()=>[cached.size,done,waiting.length,+buildMs.toFixed(2)]}
}
// Reuse one tuft geometry. Sample the painted terrain in the vertex shader so
// grass follows actual green patches without copying tile pixels back to CPU.
function grass38(T){
 const wind={value:new T.Vector2()},dummy=new T.Object3D()
 const shape=new T.BufferGeometry(),pts=[],shade=[]
 for(let i=0;i<4;i++){
  const a=i*2.4,x=.27*Math.sin(a),z=.27*Math.cos(a)
  const dx=.094*Math.cos(a),dz=-.094*Math.sin(a)
  pts.push(x-dx,-.035,z-dz,x+dx,-.035,z+dz,x*1.35,.32+.21*(i%3)/2,z*1.35)
  shade.push(.52,.52,1.52)
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 shape.setAttribute('light38',new T.Float32BufferAttribute(shade,1))
 shape.computeVertexNormals()
 function add(tile,x,z,map,n,depth){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   s.uniforms.grassMap={value:map};s.uniforms.wind=wind
   s.uniforms.trim38={value:1-4/n}
   s.vertexShader='uniform sampler2D grassMap;uniform vec2 wind;uniform float trim38;attribute float light38;varying vec3 blade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    vec3 base=instanceMatrix[3].xyz;
    vec2 p=(modelMatrix*vec4(base,1.)).xz;
    vec3 turf=texture2D(grassMap,vec2(.5)+vec2(base.x,-base.z)*trim38/60.).rgb;
    float dist=length(cameraPosition.xz-p);
    float fade=(1.-smoothstep(24.,41.,dist))*step(max(turf.r*1.012,turf.b*1.14),turf.g);
    float patch39=.5+.24*sin(p.x*1.4+p.y*.47)+.26*sin(p.y*1.87-p.x*.24);
    transformed.y*=.61+patch39*.96;
    transformed*=fade;
    float phase=dot(p,vec2(.55,.38));
    float gust=sin(phase-wind.x*2.3)+.45*sin(phase*1.8-wind.x*3.5);
    transformed.xz+=max(0.,transformed.y)*vec2(.4,.13)*gust*wind.y;
    blade=turf*light38*(.78+.42*patch39);`)
   s.fragmentShader='varying vec3 blade;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=blade;')
  }
  const count=graphics34===2?4200:2600
  const mesh=new T.InstancedMesh(shape,mat,count)
  let seed=(x*1723+z*479+7823)|0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Interpolate the same surface triangles used by the road mesh.
  const grid=tile.geometry.attributes.position,steps=depth?36:12,stride=steps+1
  for(let i=0;i<count;i++){
   const a=rand()*steps,b=rand()*steps,k=Math.floor(a)+stride*Math.floor(b)
   const f=a%1,g=b%1
   const h=f+g<1?grid.getY(k)*(1-f-g)+grid.getY(k+1)*f+grid.getY(k+stride)*g:
    grid.getY(k+stride+1)*(f+g-1)+grid.getY(k+1)*(1-g)+grid.getY(k+stride)*(1-f)
   dummy.position.set(a*60/steps-30,h,b*60/steps-30)
   dummy.rotation.y=rand()*6.28;dummy.scale.setScalar(.68+rand()*.65);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix)
  }
  mesh.layers.set(1);mesh.receiveShadow=true
  mesh.addEventListener('dispose',()=>mat.dispose())
  tile.add(mesh);tile.userData.blades=mesh
 }
 return {add,update(){wind.value.set(env.elapsed,fx36.wind?.7+env.wet*.45+env.storm*.8:0)}}
}
