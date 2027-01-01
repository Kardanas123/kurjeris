// A tileable height field. RG stores signed normal slopes, B roughness, A grain.
function cityNormalMap(T){
 const size=256,n=size*size,field=new Float32Array(n),data=new Uint8Array(n*4)
 let seed=3967
 for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;field[i]=seed/4294967296}
 const at=(x,y)=>field[(x&255)+256*(y&255)]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(x+y*size)
  data[i]=128+120*(at(x-1,y)-at(x+1,y))
  data[i+1]=128+120*(at(x,y-1)-at(x,y+1))
  data[i+2]=130+90*at(x,y)+35*at(x>>2,y>>2)
  data[i+3]=255*at(x,y)
 }
 const t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}

function cityMaterials(T,ground,leaves){
 const common={grainMap:{value:cityNormalMap(T)},weatherWet:{value:0},layersOn:{value:true},
   mirrorTex:{value:null},mirrorVP:{value:new T.Matrix4()},mirrorOn:{value:false},
   planeY:{value:0},lightDir:{value:new T.Vector3()},lightPower:{value:1},leafScatter:{value:true}}
 const base=ground.onBeforeCompile
 ground.customProgramCacheKey=()=> 'pnvz-surface-v2'
 ground.onBeforeCompile=s=>{
   base(s);Object.assign(s.uniforms,common)
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D grainMap,mirrorTex;
    uniform mat4 mirrorVP;
    uniform float weatherWet,planeY;
    uniform bool layersOn,mirrorOn;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float pond=step(3.5,vk)*(1.-step(4.5,vk));
    float paved=step(4.5,vk)*(1.-step(7.5,vk));
    float fadeDetail=1.-smoothstep(20.,72.,length(vViewPosition));
    vec2 ripple=vec2(tm*.033,-tm*.021)*pond;
    vec4 chip=texture2D(grainMap,vw.xz*.84+ripple);
    vec4 fine=texture2D(grainMap,vw.zx*.27-ripple);
    vec2 slope=(chip.rg-.5)*.24+(fine.gr-.5)*.13;
    float pooling=layersOn?smoothstep(.38,.76,.55*vn(vw.xz*.31)+.35*vn(vw.xz*.92)+.10*fine.a):0.;
    float film=paved*weatherWet*(.38+.62*pooling);
    float gloss=max(film,pond);
    float baseR=layersOn?mix(.94,chip.b,.65*fadeDetail):.91;
    roughnessFactor=mix(baseR,.26+.12*fine.b,gloss);
    if(layersOn){
      float stone=smoothstep(.91,.995,chip.a)*fadeDetail;
      diffuseColor.rgb*=1.+paved*(stone*.19-.19*film);
      diffuseColor.rgb*=1.+(1.-step(3.5,vk))*(fine.a-.5)*.24*fadeDetail;
    }`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(layersOn){
      vec3 bump=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
      normal=normalize(normal+bump*fadeDetail*mix(1.,.34,gloss));
    }`)
    .replace('#include <opaque_fragment>',`
    if(mirrorOn&&gloss>.01){
      vec4 clipPos=mirrorVP*vec4(vw.x,planeY,vw.z,1.);
      vec2 uv=clipPos.xy/max(.01,clipPos.w)*.5+.5+slope*(.012+.033*pond);
      vec2 edge=min(uv,1.-uv);
      float visible=smoothstep(.01,.105,min(edge.x,edge.y))*(1.-smoothstep(.38,2.4,abs(vw.y-planeY)));
      float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      vec3 refl=texture2D(mirrorTex,clamp(uv,.001,.999)).rgb;
      outgoingLight=mix(outgoingLight,refl,visible*gloss*(.13+.22*pond+.45*fres));
    }
    #include <opaque_fragment>`)
 }
 const leafBase=leaves.onBeforeCompile
 leaves.customProgramCacheKey=()=> 'pnvz-foliage-v2'
 leaves.onBeforeCompile=s=>{
   leafBase(s);Object.assign(s.uniforms,common)
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform vec3 lightDir;uniform float lightPower;uniform bool leafScatter;`)
    .replace('#include <opaque_fragment>',`
    if(leafScatter){
      vec3 L=mat3(viewMatrix)*lightDir;
      float transmission=max(0.,dot(-normal,L));
      float forward=pow(max(0.,dot(-normalize(vViewPosition),L)),3.);
      outgoingLight+=diffuseColor.rgb*vec3(.78,1.,.44)*lightPower*transmission*(.11+.32*forward);
    }
    #include <opaque_fragment>`)
 }
 return common
}

// Mirror the camera around the local horizontal plane and clip geometry below it.
function cityMirror(T,renderer,scene,key){
 const eye=new T.PerspectiveCamera(),up=new T.Vector3(),look=new T.Vector3(),clipPlane=new T.Plane()
 const plane=new T.Vector4(),q=new T.Vector4(),size=new T.Vector2()
 let target,stamp=-Infinity,lastY=Infinity
 return (camera,h,wet)=>{
   if(typeof activePNVZ==='undefined'||!activePNVZ)return
   const u=activePNVZ.materials
   u.weatherWet.value=wet;u.layersOn.value=fx36.layers
   u.leafScatter.value=fx36.foliage;u.lightPower.value=key.intensity
   u.lightDir.value.subVectors(key.position,key.target.position).normalize()
   const water=activePNVZ.waterLevel(X,Y)
   const level=water??h
   const enabled=fx36.mirror&&(water!=null||wet>.06)&&camera.position.y>level+.15&&!tour&&!entry.flying
   u.mirrorOn.value=enabled
   if(!enabled){
     if(target){target.dispose();target=null;u.mirrorTex.value=null;stamp=-Infinity}
     return
   }
   const now=performance.now()
   if(now-stamp<(compact32?130:66)&&Math.abs(lastY-level)<.25)return
   stamp=now;lastY=level
   renderer.getDrawingBufferSize(size)
   const scale=Math.min(.46,(compact32?320:640)/size.x)
   target??=new T.WebGLRenderTarget(1,1)
   target.setSize(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)))
   camera.updateMatrixWorld()
   eye.copy(camera,false);eye.layers.set(0)
   camera.getWorldDirection(look);look.y*=-1
   eye.position.y=2*level-camera.position.y
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   eye.up.copy(up);eye.lookAt(look.add(eye.position));eye.updateMatrixWorld()
   clipPlane.setComponents(0,1,0,-level+.025).applyMatrix4(eye.matrixWorldInverse)
   plane.set(clipPlane.normal.x,clipPlane.normal.y,clipPlane.normal.z,clipPlane.constant)
   const e=eye.projectionMatrix.elements
   q.set((Math.sign(plane.x)+e[8])/e[0],(Math.sign(plane.y)+e[9])/e[5],-1,(1+e[10])/e[14])
   plane.multiplyScalar(2/plane.dot(q))
   e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
   u.mirrorVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
   u.planeY.value=level
   const before=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate
   u.mirrorOn.value=false;u.mirrorTex.value=null
   renderer.shadowMap.needsUpdate=false
   try{renderer.setRenderTarget(target);renderer.render(scene,eye)}
   finally{
     renderer.setRenderTarget(before);renderer.shadowMap.needsUpdate=shadows
     u.mirrorTex.value=target.texture;u.mirrorOn.value=true
   }
 }
}

function cityAir(T,scene){
 // Twin dipped lights. Start at the lenses and feather the overlapping edges.
 const lamps=[-1,1].map(side=>{
   const light=new T.SpotLight(0xffefd7,0,29,.68,.94,1.14)
   light.layers.enable(1)
   scene.add(light,light.target)
   return {side,light}
 })
 return (x,h,z,day,wet)=>{
   const lit=!tour&&!car.flip&&vehicle56.lit()
   const dx=Math.cos(car.a),dz=Math.sin(car.a)
   const road=typeof activePNVZ!=='undefined'&&activePNVZ
   const base=road?road.height(car.x,car.y):h
   const rise=road?Math.max(-.55,Math.min(.55,road.height(car.x+dx*6,car.y+dz*6)-base)):0
   for(const {side,light} of lamps){
     light.intensity=lit?12+21*(1-day):0
     if(!lit)continue
     const offset=side*.73
     light.position.set(car.x+dx*2.08-dz*offset,base+.72,car.y+dz*2.08+dx*offset)
     light.target.position.set(car.x+dx*11-dz*side*1.65,base+rise-.48,car.y+dz*11+dx*side*1.65)
   }
 }
}

function npcHeadlights(T,scene,height,frontOffsets){
 // Reuse one spotlight for the nearby NPC whose beam best reaches the player.
 const light=new T.SpotLight(0xffefd7,0,28,.58,.68,1.35)
 light.name='NPC headlights'
 light.shadow.mapSize.set(256,256)
 light.shadow.camera.near=.35
 light.shadow.bias=-.0002
 light.shadow.normalBias=.025
 scene.add(light,light.target)

 return (cars,player,night,shadows)=>{
   let best=null,bestScore=0
   if(player&&night>.2)for(const npc of cars){
     if(npc.wreck||(npc.parking&&Math.abs(npc.v)<.5))continue
     const dx=Math.sin(npc.angle),dz=Math.cos(npc.angle)
     const front=(npc.vetra?2.26:frontOffsets[npc.i]??2.3)+.12
     const x=npc.x+dx*front,z=npc.z+dz*front
     const px=player.x-x,pz=player.y-z
     const along=px*dx+pz*dz,d=Math.hypot(px,pz)
     if(along<=0||d>=28||along<d*.8)continue
     const score=(along/d)*Math.min(1,(28-d)/7)/(d+4)
     if(score>bestScore){best={npc,x,z,dx,dz,d};bestScore=score}
   }
   light.castShadow=!!best&&shadows
   light.intensity=best?46*Math.min(1,(night-.2)/.4)*Math.min(1,(28-best.d)/7):0
   if(!best)return

   const {npc,x,z,dx,dz}=best
   const lens=npc.i>=5?.93:.67
   const base=height(x,z),tx=x+dx*12,tz=z+dz*12
   const rise=Math.max(-.8,Math.min(.8,height(tx,tz)-base))
   light.position.set(x,base+lens,z)
   light.target.position.set(tx,base+lens+rise-.48,tz)
 }
}

const cityAtmosphereGLSL=`
uniform bool shafts,focusOn,haveShadow,airLayer;
uniform float focusDepth,airTime,headPower;
uniform vec3 eyeWorld,sunWorld,carWorld,forwardWorld;
uniform mat4 sunVP;
uniform sampler2D sunDepth;
float visibilityAt(vec3 p){
 if(!haveShadow)return 1.;
 vec4 uv=sunVP*vec4(p,1.);
 vec3 s=uv.xyz/uv.w;
 if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
 float z=dot(texture2D(sunDepth,s.xy),vec4(1./16777216.,1./65536.,1./256.,1.))*(255./256.);
 return step(s.z-.001,z);
}
`
const cityDepthGLSL=`
 if(focusOn&&depth<1.){
   float coc=smoothstep(.35,2.4,abs(distance37-focusDepth)/max(4.,focusDepth));
   if(coc>.05){
     vec3 nearSum=c*2.;float weight=2.;
     for(int i=0;i<8;i++){
       float a=float(i)*2.399963;
       vec2 tap=coord+vec2(cos(a),sin(a))*pixel*coc*(1.55+.18*float(i));
       float z=linear37(texture2D(depth37,tap).r);
       float w=1.-smoothstep(.05,.32,abs(z-distance37)/max(1.,distance37));
       nearSum+=texture2D(source,tap).rgb*w;weight+=w;
     }
     c=mix(c,nearSum/weight,coc*.87);
   }
 }
 if(shafts||airLayer){
   vec4 world=inverse40*vec4(vec3(coord,depth)*2.-1.,1.);
   vec3 path=world.xyz/world.w-eyeWorld;
   float len=min(92.,length(path));
   vec3 ray=normalize(path);
   float phase=.23+.77*pow(max(0.,dot(ray,sunWorld)),5.);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   float light=0.,head=0.,density=0.,rainAmount=weather.y;
   for(int i=0;i<8;i++){
     vec3 p=eyeWorld+ray*len*((float(i)+jitter)/8.);
     vec3 dv=p-carWorld;
     float cloud=airLayer?.92+.08*sin(p.x*.062+airTime*.16)*sin(p.z*.077+p.y*.085):1.;
     float sampleDensity=cloud*exp(-max(0.,dv.y)*.083);
     float vis=shafts?visibilityAt(p):0.;
     density+=sampleDensity;light+=vis*sampleDensity;
     float along=dot(dv,forwardWorld);
     // Only airborne moisture scatters a faint, broad pool of light.
     if(shafts&&along>2.&&along<22.&&rainAmount>.01){
       float side=dot(dv.xz,vec2(-forwardWorld.z,forwardWorld.x));
       float r=length(vec2(max(0.,abs(side)-.85),dv.y*1.4));
       head+=(1.-smoothstep(0.,1.4+.49*along,r))*sampleDensity
         *smoothstep(2.,5.,along)*(1.-smoothstep(6.,22.,along))*rainAmount;
     }
   }
   float mass=len/8.*(.00095+.003*rainAmount);
   vec3 tint=mix(vec3(1.,.86,.62),vec3(.24,.38,.72),weather.x);
   if(airLayer){
     float airMix=1.-exp(-density*mass*.36);
     c=mix(c,mix(vec3(.43,.50,.55),vec3(.039,.057,.09),weather.x),airMix);
   }
   c+=mass*(tint*light*phase*(1.-weather.x*.54)+vec3(1.,.88,.65)*head*headPower*.28);
 }
`
