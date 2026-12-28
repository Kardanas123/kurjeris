// Shared, deterministic linear height/roughness maps. No extra HTTP assets.
const finish36=(()=>{
 const maps=new Map()
 return (T,kind)=>{
  if(!maps.has(kind)){
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
   const n=canvas.width=canvas.height=256
   let seed=127
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const image=g.createImageData(n,n)
   for(let i=0;i<image.data.length;i+=4){
    const v=kind==='paint'?85+random()*5:kind==='stucco'?150+random()*100:120+random()*128
    image.data.set([v,v,v,255],i)
   }
   g.putImageData(image,0,0)
   if(kind==='paint')for(let i=0;i<26;i++){
    const x=random()*220,y=30+random()*160
    g.strokeStyle='rgba(245,245,245,.75)';g.lineWidth=.65
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+7,y+1,x+random()*30,y+random()*6-3);g.stroke()
   }
   const map=new T.CanvasTexture(canvas)
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.repeat.setScalar(kind==='road'?22:1)
   maps.set(kind,map)
  }
  const map=maps.get(kind)
  return {roughnessMap:map,roughness:1,bumpMap:map,bumpScale:kind==='paint'?.006:kind==='road'?.024:.036}
 }
})()

const finishes36=new Map()
function track36(T,material,kind){
 const apply=()=>{
  Object.assign(material,fx36[kind]?finish36(T,kind):{roughnessMap:null,bumpMap:null,roughness:kind==='paint'?.34:1})
  material.needsUpdate=true
 }
 finishes36.set(material,apply)
 material.addEventListener('dispose',()=>finishes36.delete(material))
 apply()
 return material
}
function refresh36(){for(const apply of finishes36.values())apply()}

function streetVolume36(T){
 return new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{density:{value:0}},
  vertexShader:`
   varying vec3 localPos,ray;
   void main(){
    localPos=position;
    vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
    ray=world.xyz-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec3 localPos,ray;
   uniform float density;
   void main(){
    vec3 dir=normalize(ray);
    float sum=0.;
    for(int i=0;i<10;i++){
     vec3 p=localPos+dir*(float(i)+.5)*.64;
     float f=(3.8-p.y)/7.6;
     if(f>0. && f<1.){
      float edge=length(p.xz)/(.15+f*3.25);
      sum+=(1.-smoothstep(.05,1.,edge))*(1.-f)*smoothstep(0.,.09,1.-f);
     }
    }
    gl_FragColor=vec4(1.,.73,.4,density*sum*.034);
   }`
 })
}

function visual36(T,renderer,scene,camera,shared){
 const mirror=new T.PerspectiveCamera(),look=new T.Vector3(),size=new T.Vector2()
 camera.layers.enable(1)
 const waterPlane=new T.Plane(new T.Vector3(0,1,0),0),clipPlanes=[waterPlane]
 const projection=shared.mirrorMatrix={value:new T.Matrix4()}
 const reflection=shared.mirrorMap={value:null},amount=shared.mirrorAmount={value:0}
 let target,frame,glow,last=-Infinity
 const hdr=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={useBloom:{value:false},useGrade:{value:false},source:{value:null},halo:{value:null},pixel:{value:new T.Vector2()},weather:{value:new T.Vector3()}}
 const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,fragmentShader:`
  varying vec2 coord;uniform bool useBloom,useGrade;uniform sampler2D source,halo;uniform vec2 pixel;uniform vec3 weather;
  void main(){`+fragmentShader+'\n}'})
 const bright=pass(`
  vec3 sum=vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
   vec3 c=texture2D(source,coord+vec2(float(x),float(y))*pixel*1.35).rgb;
   sum+=c*smoothstep(.72,1.1,max(c.r,max(c.g,c.b)));
  }
  gl_FragColor=vec4(sum/9.,1.);`)
 const grade=pass(`
  vec3 c=texture2D(source,coord).rgb;
  if(useBloom){
  vec3 bloom=vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
   vec2 d=vec2(float(x),float(y));
   bloom+=texture2D(halo,coord+d*pixel*5.).rgb*(2.-abs(d.x))*(2.-abs(d.y));
  }
  c+=bloom*(.08+.39*weather.x+.12*weather.y)/16.;
  }
  if(useGrade){
  c*=mix(vec3(1.),vec3(.92,.99,1.08),max(weather.x,weather.y));
  c*=mix(vec3(1.),vec3(1.09,1.015,.93),weather.z);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.045-.09*weather.y);
  c=max(c,vec3(0.));
  c=c/(1.+.24*c)*1.12;
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 `)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),bright)
 quad.frustumCulled=false;stage.add(quad)
 return (h,wet,night,day)=>{
  amount.value=0
  const enabled=!tour&&!entry.flying
  const post=enabled&&(fx36.bloom||fx36.grade)
  const reflectRoad=enabled&&fx36.reflections&&wet>.06&&camera.position.y>h
  if(!post&&frame){frame.dispose();frame=null;uniforms.source.value=null}
  if((!post||!fx36.bloom)&&glow){glow.dispose();glow=null;uniforms.halo.value=null}
  if(!reflectRoad&&target){target.dispose();target=null;reflection.value=null}
  renderer.getDrawingBufferSize(size)
  const w=size.x,hgt=size.y
  const now=performance.now()
  if(reflectRoad){
   if(!target||now-last>66){
    last=now
    target??=new T.WebGLRenderTarget(1,1)
    target.setSize(Math.max(1,Math.min(768,Math.round(320*w/hgt))),320)
    mirror.copy(camera);mirror.layers.set(0)
    mirror.position.y=2*h-camera.position.y
    camera.getWorldDirection(look);look.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1
    mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld()
    projection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const saved=renderer.clippingPlanes
    waterPlane.constant=.06-h
    renderer.clippingPlanes=clipPlanes
    renderer.setRenderTarget(target)
    try{renderer.render(scene,mirror)}finally{renderer.clippingPlanes=saved}
    reflection.value=target.texture
   }
   amount.value=Math.min(1,wet*2)
  }
  if(!post){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  frame??=new T.WebGLRenderTarget(w,hgt,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
  frame.setSize(w,hgt)
  uniforms.useBloom.value=fx36.bloom;uniforms.useGrade.value=fx36.grade
  renderer.setRenderTarget(frame);renderer.render(scene,camera)
  const stats={...renderer.info.render}
  uniforms.source.value=frame.texture;uniforms.pixel.value.set(1/w,1/hgt)
  uniforms.weather.value.set(night,wet,4*day*(1-day)*(1-wet))
  if(fx36.bloom){
  glow??=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  glow.setSize(Math.ceil(w/4),Math.ceil(hgt/4))
  uniforms.halo.value=null;quad.material=bright
  renderer.setRenderTarget(glow);renderer.render(stage,eye)
  uniforms.halo.value=glow.texture
  }
  quad.material=grade
  renderer.setRenderTarget(null);renderer.render(stage,eye)
  return stats
 }
}
