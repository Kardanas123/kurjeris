function behind39(x,z,margin){
 if(tour||entry.flying||!driving||panels.free)return false
 return (x-X)*Math.sin(azimuth)+(z-Y)*Math.cos(azimuth)>margin+Math.max(0,-car.v)*1.5
}

function visual36(T,renderer,scene,camera,key){
 // A single, texel-stabilized local sun map. Never refresh it for the mirror.
 const mirror=cityMirror(T,renderer,scene,key),air=cityAir(T,scene)
 const sun=key.shadow,sm=renderer.shadowMap
 sm.type=T.PCFSoftShadowMap;sm.autoUpdate=false
 sun.bias=-.00022;sun.normalBias=.055
 const basis=new T.Matrix4(),offset=new T.Vector3(),up=new T.Vector3(0,1,0)
 let lastSize=0,lastShadow=-Infinity
 function localShadow(day){
  const active=fx36.shadows&&!tour&&!entry.flying
  key.castShadow=sm.enabled=active
  const stamp=performance.now()
  sm.needsUpdate=active&&(!sun.map||stamp-lastShadow>=14)
  if(!active)return
  const size=graphics34===2&&!compact32?1536:768,extent=graphics34===2?44:35
  if(lastSize!==size){
   lastSize=size;sm.needsUpdate=true
   sun.map?.dispose();sun.map=null
   sun.mapSize.set(size,size)
   Object.assign(sun.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:320})
   sun.camera.updateProjectionMatrix()
  }
  if(sm.needsUpdate)lastShadow=stamp
  const pos=key.target.position,step=2*extent/size
  basis.lookAt(key.position,pos,up)
  offset.copy(pos).applyMatrix4(basis.transpose())
  offset.set(Math.round(offset.x/step)*step-offset.x,Math.round(offset.y/step)*step-offset.y,0)
  offset.applyMatrix4(basis.transpose())
  if(offset.lengthSq()>1e-10){
   pos.add(offset);key.position.add(offset)
  }
 }
 const size=new T.Vector2()
 camera.layers.enable(1)
 let frame,glow
 const hdr=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const vp=new T.Matrix4()
 const uniforms={film40:{value:false},mist40:{value:0},inverse40:{value:new T.Matrix4()},origin40:{value:new T.Vector3()},toneMappingExposure:{value:.84},depth37:{value:null},blur37:{value:0},ao37:{value:false},nearFar:{value:new T.Vector2()},useBloom:{value:false},useGrade:{value:false},source:{value:null},halo:{value:null},pixel:{value:new T.Vector2()},weather:{value:new T.Vector3()}}
 Object.assign(uniforms,{
   airLayer:{value:false},focusOn:{value:false},focusDepth:{value:10},shafts:{value:false},airTime:{value:0},headPower:{value:0},
   eyeWorld:{value:new T.Vector3()},sunWorld:{value:new T.Vector3()},carWorld:{value:new T.Vector3()},
   forwardWorld:{value:new T.Vector3()},sunVP:{value:new T.Matrix4()},sunDepth:{value:null},haveShadow:{value:false}
 })
 const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,fragmentShader:`
  #include <tonemapping_pars_fragment>
  uniform bool film40;uniform float mist40;uniform mat4 inverse40;uniform vec3 origin40;
  uniform sampler2D depth37;uniform float blur37;uniform bool ao37;uniform vec2 nearFar;
  float linear37(float d){return nearFar.x*nearFar.y/(nearFar.y-d*(nearFar.y-nearFar.x));}
  varying vec2 coord;uniform bool useBloom,useGrade;uniform sampler2D source,halo;uniform vec2 pixel;uniform vec3 weather;
  ${cityAtmosphereGLSL}
  void main(){`+fragmentShader+'\n}'})
 const bright=pass(`
  vec3 sum=vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
   vec3 c=texture2D(source,coord+vec2(float(x),float(y))*pixel*1.35).rgb;
   float peak=max(c.r,max(c.g,c.b));
   sum+=c*smoothstep(.67,1.16,peak)/(1.+.42*peak);
  }
  gl_FragColor=vec4(sum/9.,1.);`)
 const grade=pass(`
  vec3 c=texture2D(source,coord).rgb;
  float depth=(ao37||mist40>0.||focusOn||shafts||airLayer)?texture2D(depth37,coord).x:1.;
  float distance37=linear37(depth);
  ${cityDepthGLSL}
  // Screen-space speed streaks keep the chase car and road ahead readable.
  if(blur37>0.){
   vec2 offset=coord-vec2(.5,.52);
   float strength=mix(.14,1.,smoothstep(.20,.57,length(offset)));
   vec2 shift=offset*(.014*blur37*strength);
   if(length(shift/pixel)>.25){
    vec3 sum=c*3.;
    for(int i=1;i<=2;i++){
     vec2 stepUV=shift*(.5*float(i));
     sum+=(texture2D(source,coord+stepUV).rgb+texture2D(source,coord-stepUV).rgb)*(3.-float(i));
    }
    c=sum/9.;
   }
  }
  if(ao37 && depth<1. && distance37<70.){
   float occ=0.;
   float radius=clamp(.65/max(distance37,.1),pixel.y*2.,pixel.y*13.);
   for(int i=0;i<7;i++){
    float a=float(i)*.448799;
    vec2 d=vec2(cos(a)*pixel.x/pixel.y,sin(a))*radius;
    float left=distance37-linear37(texture2D(depth37,coord+d).r);
    float right=distance37-linear37(texture2D(depth37,coord-d).r);
    occ+=smoothstep(.03,.46,left+right)*(1.-smoothstep(.8,2.,max(abs(left),abs(right))));
   }
   c*=1.-occ*.062*(1.-smoothstep(40.,70.,distance37));
  }
  if(mist40>0. && depth<1. && distance37>14.){
   vec4 p=inverse40*vec4(vec3(coord,depth)*2.-1.,1.);
   float y=p.y/p.w-origin40.y;
   // Integrate an exponential layer from camera to visible surface.
   float a=clamp(origin40.z*.095,-1.,8.), b=clamp(y*.095,-1.,8.);
   float layer=abs(a-b)<.001?exp(-a):(exp(-a)-exp(-b))/(b-a);
   float haze=min(.32,1.-exp(-layer*(distance37-14.)*mist40));
   c=mix(c,mix(vec3(.84,.59,.39),vec3(.36,.44,.49),weather.y*(1.-.75*weather.z))*(1.-.94*weather.x),haze);
  }
  if(useBloom){
  // Four bilinear taps reconstruct the tent kernel on the quarter-size halo.
  vec2 d=pixel*2.;
  vec3 bloom=texture2D(halo,coord+d).rgb+texture2D(halo,coord-d).rgb
            +texture2D(halo,coord+vec2(d.x,-d.y)).rgb+texture2D(halo,coord+vec2(-d.x,d.y)).rgb;
  bloom+=texture2D(halo,coord).rgb;
  c+=bloom*vec3(1.,.94,.83)*(.09+.46*weather.x+.09*weather.y)/5.;
  }
  if(useGrade){
   float l=dot(c,vec3(.2126,.7152,.0722));
   float warm=(.58+.42*coord.y+.55*weather.z)*(1.-.32*weather.y*(1.-weather.z));
   c*=mix(vec3(1.),vec3(1.092,1.01,.92),warm*smoothstep(.014,.42,l));
   c*=mix(vec3(1.),vec3(.95,1.01,1.09),weather.x*(1.-smoothstep(.06,.68,l)));
   c=mix(c,c*vec3(.92,.98,1.045),weather.y*.76);
   c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.10-.06*weather.x-.08*weather.y);
   c=max(c,vec3(0.))+vec3(.003,.002,.0035)*(1.-smoothstep(.0,.17,l));
  }
  if(useGrade)c*=1.+.38*weather.x;
  if(film40)c=ACESFilmicToneMapping(c);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 `)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),bright)
 quad.frustumCulled=false;stage.add(quad)
 return (h,wet,night,day)=>{
  const enabled=!tour&&!entry.flying
  const post=enabled&&(fx36.air||fx36.focus||fx36.shafts||fx36.bloom||fx36.grade||fx36.ao||fx36.blur||fx36.film||fx36.mist)
  if(!post&&frame){frame.dispose();frame=null;uniforms.source.value=null}
  if((!post||!fx36.bloom)&&glow){glow.dispose();glow=null;uniforms.halo.value=null}
  renderer.getDrawingBufferSize(size)
  const w=size.x,hgt=size.y
  localShadow(day)
  air(X,h,Y,day,env.wet)
  mirror(camera,h,wet)
  if(!post){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  frame??=new T.WebGLRenderTarget(w,hgt,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
  frame.depthTexture??=new T.DepthTexture(w,hgt)
  frame.setSize(w,hgt)
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  uniforms.blur37.value=fx36.blur&&!tour&&!panels.free&&!panels.paused?clip((Math.abs(car.v)-12)/34,0,1):0
  uniforms.ao37.value=fx36.ao
  uniforms.film40.value=fx36.film
  uniforms.mist40.value=fx36.mist ? .0013+.003*wet+.007*day*(1-day):0
  uniforms.focusOn.value=fx36.focus&&!panels.free&&range<65
  uniforms.shafts.value=fx36.shafts;uniforms.airLayer.value=fx36.air
  uniforms.eyeWorld.value.copy(camera.position)
  uniforms.sunWorld.value.subVectors(key.position,key.target.position).normalize()
  uniforms.carWorld.value.set(car.x,h+.74,car.y)
  uniforms.forwardWorld.value.set(Math.cos(car.a),0,Math.sin(car.a))
  uniforms.focusDepth.value=-uniforms.carWorld.value.clone().applyMatrix4(camera.matrixWorldInverse).z
  uniforms.headPower.value=!car.flip&&vehicle56.lit()?1:0
  uniforms.airTime.value=env.elapsed
  if(fx36.mist||fx36.shafts||fx36.air){
   uniforms.inverse40.value.copy(vp).invert()
   uniforms.origin40.value.set(0,h,camera.position.y-h)
  }
  uniforms.nearFar.value.set(camera.near,camera.far)
  uniforms.depth37.value=frame.depthTexture
  uniforms.useBloom.value=fx36.bloom;uniforms.useGrade.value=fx36.grade
  renderer.setRenderTarget(frame);renderer.render(scene,camera)
  uniforms.haveShadow.value=!!(sm.enabled&&sun.map)
  uniforms.sunDepth.value=sm.enabled?sun.map?.texture||null:null
  uniforms.sunVP.value.copy(sun.matrix)
  const stats={...renderer.info.render}
  uniforms.source.value=frame.texture;uniforms.pixel.value.set(1/w,1/hgt)
  uniforms.weather.value.set(night,wet,Math.max(0,1-Math.abs(Math.sin((env.minutes-360)*Math.PI/720)-.17)*2.65))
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

function lighting37(T,renderer,scene,key,height){
 let previous=0,emit=0,cursor=0
 const geo=new T.BufferGeometry(),positions=new Float32Array(96*3),velocity=new Float32Array(96*3),life=new Float32Array(96)
 const streaks=new Float32Array(96*6),colors=new Float32Array(96*6)
 geo.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
 const mat=new T.LineBasicMaterial({transparent:true,opacity:.32,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})
 const spray=new T.LineSegments(geo,mat);spray.frustumCulled=false;spray.layers.set(1);scene.add(spray)
 return (b,day,wet,time)=>{
  const dt=Math.max(0,Math.min(.08,time-previous));previous=time
  spray.visible=fx36.spray&&!tour
  if(!spray.visible){if(emit||cursor){life.fill(0);emit=cursor=0}return}
  let count=0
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
   const n=count++*6,alpha=life[i]*(.23+.77*day)
   for(let axis=0;axis<3;axis++){
    const k=j+axis
    streaks[n+axis]=positions[k]
    streaks[n+3+axis]=positions[k]-velocity[k]*.018
    colors[n+axis]=alpha*(axis===0?.60:axis===1?.43+.24*wet:.23+.54*wet)
    colors[n+3+axis]=colors[n+axis]*.12
   }
  }
  geo.setDrawRange(0,count*2)
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
}
