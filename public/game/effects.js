const perf={scale:1,frames:0,stamp:0,good:0}
function frameRate(t){
 if(!perf.stamp||t-perf.stamp>2600){perf.stamp=t;perf.frames=0;return}
 perf.frames++
 if(t-perf.stamp<1200)return
 let fps=1000*perf.frames/(t-perf.stamp)
 perf.frames=0;perf.stamp=t
 if(fps<42){perf.scale=Math.max(.68,perf.scale-.08);perf.good=0}
 else if(fps>56&&++perf.good>3){perf.scale=Math.min(1,perf.scale+.04);perf.good=0}
 hudText('fps',Math.round(fps)+' FPS')
}
const radar=document.createElement('canvas'),mini=radar.getContext('2d')
radar.id='radar';radar.width=radar.height=320;$('ride').append(radar)
const radarArrow=new Path2D('M0 -26 L18 19 L0 11 L-18 19 Z')
const chart=document.createElement('canvas'),mc=chart.getContext('2d')
chart.width=chart.height=600
let mx=Infinity,my=Infinity,radarTime=-1
function drawVetraMarker(ctx,heading){
 const vetra=citySync.summonedVetra()
 if(!vetra)return
 const x=vetra.x-car.x,z=vetra.z-car.y
 const scale=Math.min(1,138/(Math.hypot(x,z)||1))
 ctx.save()
 ctx.translate(x*scale,z*scale)
 ctx.rotate(heading)
 ctx.beginPath()
 ctx.moveTo(0,-11);ctx.lineTo(10,0);ctx.lineTo(0,11);ctx.lineTo(-10,0)
 ctx.closePath()
 ctx.fillStyle='#b9ff40'
 ctx.strokeStyle='#152833'
 ctx.lineWidth=4
 ctx.stroke()
 ctx.fill()
 ctx.font='bold 22px system-ui'
 ctx.textAlign='center'
 ctx.lineJoin='round'
 const screenY=(z*Math.cos(heading)-x*Math.sin(heading))*scale
 const screenX=(x*Math.cos(heading)+z*Math.sin(heading))*scale
 const labelY=screenY>78?-17:32
 const textLimit=Math.sqrt(139**2-(screenY+labelY)**2)-31
 const labelX=clip(screenX,-textLimit,textLimit)-screenX
 ctx.strokeText('Vėtra',labelX,labelY)
 ctx.fillText('Vėtra',labelX,labelY)
 ctx.restore()
}
function updateRadar(){
 if(panels.mapOpen)return
 if(Math.hypot(car.x-mx,car.y-my)>120){
 mx=car.x;my=car.y
 mc.setTransform(1,0,0,1,300-mx,300-my)
 mc.fillStyle='#b8b59f';mc.fillRect(mx-301,my-301,602,602)
 const near=(o)=>o.a<mx+300&&o.d>mx-300&&o.b<my+300&&o.e>my-300
 function local(items){
  const found=new Set()
  for(let i=Math.floor((mx-300)/60);i<=Math.floor((mx+300)/60);i++)
  for(let j=Math.floor((my-300)/60);j<=Math.floor((my+300)/60);j++)
   for(const o of tileItems(items,i*60,j*60))if(near(o))found.add(o)
  return found
 }
 for(let [k,col] of [['g','#809766'],['w','#548998'],['h','#969082']]){
 mc.fillStyle=col;for(let o of local(types[k]))mc.fill(o.path,'evenodd')}
 mc.lineCap=mc.lineJoin='round'
 let ways=local(routes)
 for(let pad of [3,0])for(let o of ways){mc.strokeStyle=pad?'#9b998d':o.k=='m'?'#ffde91':o.k=='s'?'#d8d1bd':'#fff8df';mc.lineWidth=Math.max(o.width,5)+pad;mc.stroke(o.path)}
 }
 mini.setTransform(1,0,0,1,160,160)
 mini.rotate(-follow-Math.PI/2)
 mini.drawImage(chart,mx-car.x-300,my-car.y-300)
 ordersClient.updateNavigation(car,chart,mx,my)
 mini.save();mini.translate(-car.x,-car.y)
 ordersClient.drawRoute(mini,car,.65)
 mini.restore()
 liveDrivers.radar(mini)
 mini.fillStyle='#152833';mini.beginPath();mini.arc(0,-132,20,0,7);mini.fill()
 mini.save();mini.translate(0,-132);mini.rotate(follow+Math.PI/2);mini.fillStyle='white';mini.font='bold 24px system-ui';mini.textAlign='center';mini.fillText('N',0,8);mini.restore()
 const sx=1814-car.x,sy=832-car.y,sd=Math.hypot(sx,sy),sk=Math.min(1,146/(sd||1))
 mini.save();mini.translate(sx*sk,sy*sk);mini.rotate(follow+Math.PI/2);spawnFlag(mini,sd>146?14:17);mini.restore()
 drawVetraMarker(mini,follow+Math.PI/2)
 mini.rotate(car.a+Math.PI/2)
 mini.fillStyle='#50ffd3';mini.strokeStyle='#152833';mini.lineWidth=6;mini.lineJoin='round'
 mini.stroke(radarArrow);mini.fill(radarArrow)
}
// A repeating noise field for moving cloud cover and wet asphalt.
function skyField(T){
 const N=256,a=new Uint8Array(N*N*4)
 for(let n of [4,8,16,32,64,128]){
 const b=Float32Array.from({length:n*n},()=>Math.random()),f=(i,j)=>b[(i%n)+(j%n)*n]
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 let x=i*n/N,y=j*n/N,u=Math.floor(x),v=Math.floor(y),p=x-u,q=y-v
 p*=p*(3-2*p);q*=q*(3-2*q)
 let val=(f(u,v)*(1-p)+f(u+1,v)*p)*(1-q)+(f(u,v+1)*(1-p)+f(u+1,v+1)*p)*q
 let k=(j*N+i)*4;a[k]+=val*100*Math.pow(.6,Math.log2(n/4));a[k+3]=255
 }}
 let tex=new T.DataTexture(a,N,N);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return {skyNoise:{value:tex},climate17:{value:new T.Vector4()},skyTint:{value:new T.Color()},sunVec:{value:new T.Vector3()}}
}
function wetAsphalt(T,map,shared){
 const m=(fx36.road||fx36.normals||fx36.rough||fx36.noise)?new T.MeshStandardMaterial({map,...finish36(T,'road')}):new T.MeshLambertMaterial({map})
 if(!m.isMeshStandardMaterial&&!fx36.caustics&&!fx36.reflections)return m
 m.onBeforeCompile=s=>{
 Object.assign(s.uniforms,shared)
 s.uniforms.soil37={value:new T.Vector3(+fx36.noise,+fx36.rough,+fx36.road)}
 s.vertexShader='varying vec3 world17;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworld17=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 world17; uniform vec2 optics40; uniform vec3 soil37; uniform sampler2D mirrorMap; uniform mat4 mirrorMatrix; uniform float mirrorAmount; uniform sampler2D skyNoise; uniform vec4 climate17; uniform vec3 skyTint,sunVec;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 float road36=(1.-smoothstep(.15,.32,diffuseColor.g))*(1.-smoothstep(.028,.09,abs(diffuseColor.g-diffuseColor.b)));
 float grit37=texture2D(skyNoise,world17.xz*.19).r;
 float patch40=texture2D(skyNoise,world17.xz*.042).r;
 grit37=mix(grit37,patch40,.35);
 diffuseColor.rgb*=1.+soil37.x*(grit37-.5)*(.08+.07*road36);
 roughnessFactor=mix(.93,clamp(roughnessFactor+.21*(patch40-.5)*soil37.y,.56,1.),road36);
 roughnessFactor=mix(roughnessFactor,.12+.17*roughnessFactor+.08*patch40,road36*climate17.z*soil37.z);
 `).replace('#include <normal_fragment_maps>',`
 #ifdef USE_NORMALMAP
  vec3 flat37=normal;
 #endif
 #include <normal_fragment_maps>
 #ifdef USE_NORMALMAP
  normal=normalize(mix(flat37,normal,.19*road36*(.78+.44*grit37)));
 #endif
 `).replace('#include <opaque_fragment>',`
 vec2 p17=world17.xz;
 vec2 drift17=climate17.x*vec2(.003,.001);
 float cloud17=smoothstep(.31,.67,texture2D(skyNoise,p17/190.+drift17).r);
 outgoingLight*=1.-cloud17*climate17.y*.34;
 // Water fill #537e83, sampled after sRGB decoding.
 if(optics40.x>.5 && climate17.w>.06 && distance(diffuseColor.rgb,vec3(.086,.209,.227))<.035){
  vec2 wave=p17*.145;
  float a=texture2D(skyNoise,wave+drift17*5.).r;
  float b=texture2D(skyNoise,wave.yx*1.41-drift17*3.).r;
  float lace=1.-smoothstep(.0,.082,abs(a+b-1.));
  outgoingLight+=vec3(.09,.125,.11)*lace*climate17.w*(1.-climate17.y*.83);
 }
 if(climate17.z>.01){
 vec3 col17=diffuseColor.rgb;
 float asphalt17=(1.-smoothstep(.15,.32,col17.g))*(1.-smoothstep(.028,.09,abs(col17.g-col17.b)));
 vec2 n17=vec2(texture2D(skyNoise,p17*.042).r,texture2D(skyNoise,p17*.19).r);
 float pool=(.56+.36*dot(n17,vec2(.65,.35)))*asphalt17*climate17.z;
 vec3 eye17=normalize(world17-cameraPosition);
 vec3 ray17=reflect(eye17,normalize(vec3(.026*(n17.x-.5),1.,.026*(n17.y-.5))));
 float cover17=texture2D(skyNoise,ray17.xz/max(.18,ray17.y)*.31+drift17).r;
 vec3 refl=skyTint*(.36+cover17*1.1)+vec3(1.,.68,.37)*pow(max(0.,dot(ray17,sunVec)),42.)*climate17.w;
 if(mirrorAmount>.0&&asphalt17>.05){
  vec4 q=mirrorMatrix*vec4(world17,1.);
  vec2 uv36=q.xy/max(.001,q.w)*.5+.5+(n17-.5)*.009;
  vec2 border=min(uv36,1.-uv36);
  float mask=smoothstep(.0,.08,min(border.x,border.y))*step(.001,q.w);
  vec2 spread37=vec2(.0015+.005*abs(n17.x-.5),.002+.004*(1.-n17.y));
  vec3 reflected37=texture2D(mirrorMap,uv36).rgb*.5+
   .25*(texture2D(mirrorMap,uv36+spread37).rgb+texture2D(mirrorMap,uv36-spread37).rgb);
  refl=mix(refl,reflected37,mask*mirrorAmount*.87);
  pool*=1.+.55*mask*mirrorAmount;
 }
 outgoingLight=mix(outgoingLight*(1.-asphalt17*.16*climate17.z),refl,pool*(.08+mix(.19,.42,optics40.y)*pow(1.-clamp(ray17.y,0.,1.),2.)));
 }
 #include <opaque_fragment>`)
 }
 return m
}
