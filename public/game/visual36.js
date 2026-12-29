// Shared, deterministic linear height/roughness maps. No extra HTTP assets.
const finish36=(()=>{
 const maps=new Map(),normalMaps=new Map()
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
  if(kind==='road'&&fx36.normals&&!normalMaps.has(kind)){
   const n=256,data=new Uint8Array(n*n*4),field=new Float32Array(n*n)
   let seed=119
   const index=(x,y)=>(x&255)+((y&255)<<8)
   // Tileable multi-scale soil ridges, central differences in tangent space.
   for(const step of [32,16,8,4,2]){
    const values=Float32Array.from(field,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const a=x-x%step,b=y-y%step,t=(x-a)/step,s=(y-b)/step
     const row=k=>values[index(a,k)]*(1-t)+values[index(a+step,k)]*t
     field[index(x,y)]+=(row(b)*(1-s)+row(b+step)*s)*Math.sqrt(step)
    }
   }
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=field[index(x-1,y)]-field[index(x+1,y)],dy=field[index(x,y-1)]-field[index(x,y+1)]
    const k=127/Math.hypot(dx,dy,2)
    data.set([128+dx*k,128+dy*k,128+2*k,255],index(x,y)*4)
   }
   const tex=new T.DataTexture(data,n,n)
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.setScalar(9)
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
   normalMaps.set(kind,tex)
  }
  const normalMap=fx36.normals?normalMaps.get(kind)||null:null
  return {roughnessMap:fx36.rough?map:null,roughness:kind==='paint'&&!fx36.rough?.34:1,normalMap,bumpMap:normalMap||kind==='road'&&!fx36.road?null:map,bumpScale:kind==='paint'?.006:kind==='road'?.024:.036}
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
    for(int i=0;i<14;i++){
     vec3 p=localPos+dir*(float(i)+.5)*.5;
     float f=(3.8-p.y)/7.6;
     if(f>0. && f<1.){
      float edge=length(p.xz)/(.15+f*3.25);
      sum+=(1.-smoothstep(.05,1.,edge))*(1.-f)*smoothstep(0.,.09,1.-f);
     }
    }
    gl_FragColor=vec4(1.,.73,.4,density*sum*.027);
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
 const prev=new T.Matrix4(),vp=new T.Matrix4()
 let history=false
 const uniforms={depth37:{value:null},motion37:{value:new T.Matrix4()},blur37:{value:0},ao37:{value:false},nearFar:{value:new T.Vector2()},useBloom:{value:false},useGrade:{value:false},source:{value:null},halo:{value:null},pixel:{value:new T.Vector2()},weather:{value:new T.Vector3()}}
 const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,fragmentShader:`
  uniform sampler2D depth37;uniform mat4 motion37;uniform float blur37;uniform bool ao37;uniform vec2 nearFar;
  float linear37(float d){return nearFar.x*nearFar.y/(nearFar.y-d*(nearFar.y-nearFar.x));}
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
  float depth=texture2D(depth37,coord).x;
  float distance37=linear37(depth);
  if(blur37>0. && depth<1.){
   vec4 old=motion37*vec4(vec3(coord,depth)*2.-1.,1.);
   vec2 shift=clamp(old.xy/max(.01,old.w)*.5+.5-coord,-pixel*14.,pixel*14.)*blur37;
   float count=1.;
   for(int i=1;i<=5;i++){
    vec2 uv=coord+shift*float(i)*.2;
    float weight=1.-smoothstep(.2,1.4,abs(linear37(texture2D(depth37,uv).r)-distance37));
    c+=texture2D(source,uv).rgb*weight;count+=weight;
   }
   c/=count;
  }
  if(ao37 && depth<1.){
   float occ=0.;
   float radius=clamp(.65/max(distance37,.1),pixel.y*2.,pixel.y*13.);
   for(int i=0;i<6;i++){
    float a=float(i)*.523599;
    vec2 d=vec2(cos(a)*pixel.x/pixel.y,sin(a))*radius;
    float left=distance37-linear37(texture2D(depth37,coord+d).r);
    float right=distance37-linear37(texture2D(depth37,coord-d).r);
    occ+=smoothstep(.03,.46,left+right)*(1.-smoothstep(.8,2.,max(abs(left),abs(right))));
   }
   c*=1.-occ*.073;
  }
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
  const post=enabled&&(fx36.bloom||fx36.grade||fx36.ao||fx36.blur)
  if(!post)history=false
  const reflectRoad=enabled&&fx36.reflections&&wet>.06&&camera.position.y>h
  if(!post&&frame){frame.dispose();frame=null;uniforms.source.value=null}
  if((!post||!fx36.bloom)&&glow){glow.dispose();glow=null;uniforms.halo.value=null}
  if(!reflectRoad&&target){target.dispose();target=null;reflection.value=null}
  renderer.getDrawingBufferSize(size)
  const w=size.x,hgt=size.y
  const now=performance.now()
  if(reflectRoad){
   if(!target||now-last>(Math.abs(car.v)>12?33:66)){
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
  frame.depthTexture??=new T.DepthTexture(w,hgt)
  frame.setSize(w,hgt)
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  uniforms.motion37.value.copy(vp).invert().premultiply(prev)
  uniforms.blur37.value=history&&fx36.blur?Math.min(.78,Math.abs(car.v)*.026):0
  uniforms.ao37.value=fx36.ao
  uniforms.nearFar.value.set(camera.near,camera.far)
  prev.copy(vp);history=true
  uniforms.depth37.value=frame.depthTexture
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

// Linear HDR panorama for image-based lighting, generated once per lighting regime.
function sky37(T,day,wet){
 const w=256,h=128,data=new Float32Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const lat=((j+.5)/h-.5)*Math.PI,lon=((i+.5)/w-.5)*2*Math.PI
  const y=Math.sin(lat),haze=Math.exp(-Math.abs(y)*5)
  const sun=Math.pow(Math.max(0,Math.cos(lon-.6)*Math.cos(lat)*.8+y*.6),460)*24*day*(1-wet)
  const cloud=Math.max(0,Math.sin(lon*6+lat*3)+.46*Math.cos(lon*13-lat*9))*haze
  const light=(.055+.72*day)*(1-wet*.4)
  const sky=y>0?[.21+.53*haze+.23*cloud,.43+.39*haze+.19*cloud,.84+.11*cloud]:[.16,.155,.13]
  for(let k=0;k<3;k++)data[(i+j*w)*4+k]=sky[k]*light+sun*(1-.12*k)
  data[(i+j*w)*4+3]=1
 }
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 return tex
}

function lighting37(T,renderer,scene,key,height){
 const background=scene.background
 let sky,phase=-1,last=-1,previous=0,emit=0,cursor=0
 const shadows=key.shadow
 Object.assign(shadows.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:370})
 shadows.camera.updateProjectionMatrix()
 shadows.mapSize.set(1024,1024);shadows.normalBias=.045;shadows.bias=-.0002
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const geo=new T.BufferGeometry(),positions=new Float32Array(96*3),velocity=new Float32Array(96*3),life=new Float32Array(96)
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('life',new T.BufferAttribute(life,1))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{wet:{value:0}},
 vertexShader:`attribute float life;varying float alpha;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(135.*(1.25-life)/max(.1,-p.z),1.,20.);alpha=life;}`,
 fragmentShader:`uniform float wet;varying float alpha;
 void main(){float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
 gl_FragColor=vec4(mix(vec3(.48,.33,.2),vec3(.69,.8,.89),wet),alpha*a*.43);
 #include <colorspace_fragment>
 }`})
 const spray=new T.Points(geo,mat);spray.frustumCulled=false;spray.layers.set(1);scene.add(spray)
 return (b,day,wet,time)=>{
  const mode=fx36.sky&&renderer.capabilities.isWebGL2?Math.round(day*3)+(wet>.5?4:0):-1
  if(mode!==phase){
   phase=mode;sky?.dispose()
   sky=mode<0?null:sky37(T,(mode%4)/3,mode>=4?.8:0)
   scene.environment=sky;scene.background=sky||background
  }
  const enabled=fx36.shadows&&day>.12&&!tour
  key.castShadow=renderer.shadowMap.enabled=enabled
  if(enabled&&(time-last>.05||time<last)){
   last=time;renderer.shadowMap.needsUpdate=true
  }
  const dt=Math.max(0,Math.min(.08,time-previous));previous=time
  spray.visible=fx36.spray&&!tour
  if(!spray.visible){life.fill(0);return}
  mat.uniforms.wet.value=wet
  const speed=Math.abs(b.v),dx=Math.cos(b.a),dz=Math.sin(b.a)
  if(speed>4&&!b.flip&&(wet>.18||!b.road))emit+=Math.min(105,speed*3)*dt
  while(emit>=1){
   emit--;const i=cursor++%96,j=i*3,side=i%2?1:-1
   const x=b.x-dx*1.48-side*dz*.79,z=b.y-dz*1.48+side*dx*.79
   positions.set([x,height(x,z)+.12,z],j);life[i]=1
   velocity.set([dx*b.v*.18-side*dz,1+Math.random()*1.8,dz*b.v*.18+side*dx],j)
  }
  for(let i=0;i<96;i++)if(life[i]>0){
   const j=i*3
   life[i]=Math.max(0,life[i]-dt*2.7);velocity[j+1]-=7*dt
   for(let k=j;k<j+3;k++)positions[k]+=velocity[k]*dt
  }
  geo.attributes.position.needsUpdate=geo.attributes.life.needsUpdate=true
 }
}
