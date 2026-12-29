const grove=[[331,351,16],[358,365,18],[329,394,19],[349,443,15],[325,477,22],[414,346,26],[439,357,16],[411,392,18],[423,422,13],[351,530,24],[369,551,22],[340,583,17],[399,585,22],[428,514,12],[388,501,13],[522,318,19],[562,318,19],[275,132,11],[308,143,11],[331,157,8],[425,113,13],[501,42,11],[459,44,12],[370,51,13],[318,47,19],[302,6,16],[262,65,10],[410,54,10],[473,91,9],[137,209,10],[163,224,12],[154,249,13],[68,230,8],[662,215,13],[716,221,17],[763,218,16],[764,158,9],[826,168,10],[875,211,12],[530,407,13],[523,473,12],[632,486,9]].map(([x,y,r])=>[x*.401,y*.401,r*.28])
function treesFor(scene,T,height){
 const {trunk,canopy,draw,shrub}=treeModel18(T,scene)
 let previousAngle=Infinity,treeRevision=-1
 const parts46=[],temp46=new T.Matrix4()
 function animate46(){
  for(const part of parts46){
   if(part.done)continue
   const {p,h,pieces}=part,pose=roadImpact46.pose(T,p,h)
   for(const [mesh,i,base] of pieces){
    mesh.setMatrixAt(i,temp46.multiplyMatrices(pose,base))
    mesh.instanceMatrix.needsUpdate=true
   }
   part.done=performance.now()-p.start>=1000*p.duration
  }
 }
 const wind38={value:new T.Vector2()}
 const leafPower={value:0},rim40={value:0}
 canopy.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:canopy.material.map,alphaTest:canopy.material.alphaTest,side:T.DoubleSide})
 canopy.customDepthMaterial.onBeforeCompile=canopy.material.onBeforeCompile=shader=>{
  shader.uniforms.leafPower=leafPower;shader.uniforms.rim40=rim40
  shader.uniforms.wind38=wind38
  shader.vertexShader='uniform vec2 wind38;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 crown=instanceMatrix*vec4(transformed,1.);
   float phase=dot(crown.xz,vec2(.24,.17));
   float wave=sin(wind38.x*1.6+phase)+.36*sin(wind38.x*3.1+phase*.6);
   crown.xz+=wind38.y*wave*vec2(.32,.107);
   vec4 mvPosition=modelViewMatrix*crown;
   gl_Position=projectionMatrix*mvPosition;`)

  if(!shader.fragmentShader.includes('#include <opaque_fragment>'))return
  shader.fragmentShader='uniform float leafPower,rim40;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if NUM_DIR_LIGHTS > 0
    float backLight=max(0.,dot(-normal,directionalLights[0].direction));
    float scatter=pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.36)*leafPower*(.12+backLight)*(.32+scatter);
    float edge40=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    outgoingLight+=vec3(1.,.72,.29)*rim40*edge40*edge40*edge40*(.12+backLight);
   #endif
   #include <opaque_fragment>`)
 }
 for(let i=0;i<13;i++)grove.push([122+i*5,42+Math.sin(i*.27)*6,3.8+.7*Math.sin(i)])
 let ox=Infinity,oy=Infinity,wasTour,tx=Infinity,ty=Infinity,extras17=[],shrubs=[]
 return (dist,b)=>{
 wind38.value.set(env.elapsed,fx36.wind?1.05+env.wet*.55+env.storm*.83:0)
 rim40.value=fx36.rim ? .075*env.day*(1-env.cloud*.8):0
 leafPower.value=fx36.shadows?env.day*(1-env.cloud*.6):0
 let visible=dist<285&&buildingsOn!=0
 trunk.visible=canopy.visible=visible
 if(!visible)return
 if(treeRevision===roadImpact46.version&&wasTour===tour&&Math.abs(previousAngle-azimuth)<.22&&Math.hypot(ox-b.x,oy-b.y)<3){animate46();return}
 treeRevision=roadImpact46.version;parts46.length=0;roadImpact46.begin('tree')
 previousAngle=azimuth;ox=b.x;oy=b.y;wasTour=tour;trunk.count=canopy.count=0
 if(!tour&&Math.hypot(tx-ox,ty-oy)>22){
 tx=ox;ty=oy;extras17=[];shrubs=[]
 let nearby=new Set()
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let o of cells.get(cell(ox+i*50,oy+j*50))||[])if(o.k=='m'||o.k=='r')nearby.add(o)
 for(let o of nearby)for(let s of o.segs){
 let u=(ox-s.x)*s.dx+(oy-s.y)*s.dy
 for(let d=Math.max(0,Math.floor((u-124)/14))*14+7;d<Math.min(s.l,u+124);d+=14)for(let dir of [-1,1]){
 let a=dir*(o.width*.5+4.4),x=s.x+d*s.dx-s.dy*a,z=s.y+d*s.dy+s.dx*a
 if(Math.hypot(x-ox,z-oy)>120||x>85&&x<254&&z>42&&z<312||extras17.length>=140)continue
 if(survey(x,z)!==4||surface(x,z)!==0||extras17.some(t=>(t[0]-x)**2+(t[1]-z)**2<32))continue
 extras17.push([x,z,2.7+.65*Math.sin(x*5+z)])
 if(Math.sin(x*3+z)>.18&&d+5<s.l&&shrubs.length<96){
  for(const gap of [2.7,4.1]){
   const u=x+gap*s.dx,v=z+gap*s.dy
   if(survey(u,v)===4&&surface(u,v)===0)shrubs.push([u,v,height(u,v),1.45+.32*Math.sin(u+v)])
  }
 }
 }
 }}
 for(let [x,z,r] of tour?grove:grove.concat(extras17)){
 let m=Math.hypot(x-ox,z-oy)
 if(!tour&&(m>130||behind39(x,z,44)))continue
 let h=height(x,z)
 const first=trunk.count,leaf=canopy.count
 const p=!tour?roadImpact46.register('tree',x,z,m<25):null
 draw(x,z,r,h,m)
 if(p){
  const pieces=[]
  for(const [mesh,start] of [[trunk,first],[canopy,leaf]])for(let i=start;i<mesh.count;i++){
   const base=new T.Matrix4();mesh.getMatrixAt(i,base);pieces.push([mesh,i,base])
  }
  parts46.push({p,h,pieces})
 }
 }
 if(!tour)for(const [x,z,h,size] of shrubs){
  if((x-ox)**2+(z-oy)**2<85**2&&!behind39(x,z,24))shrub(x,z,h,size)
 }
 animate46()
 for(let t of [trunk,canopy]){t.instanceMatrix.needsUpdate=true;if(t.instanceColor)t.instanceColor.needsUpdate=true}
 }
}
for(let i=0;i<8;i++){
 grove.push([494.8+1.3*Math.sin(i),95+i*7.4,2.5+.54*Math.sin(i)])
 grove.push([479.6+2*Math.sin(i),153+i*6.6,2.82+.31*Math.cos(i)])
 }
 for(let i=0;i<6;i++)grove.push([452.2+.65*Math.sin(i),47+i*12.3,2.57])
 for(let i=0;i<9;i++)grove.push([134+i*6.8,88.4+(i*.53),1.04+.14*Math.cos(i)])
 for(let i=0;i<9;i++)grove.push([87+i*.48,-70+i*9,2.4+Math.sin(i)*.45])
 for(let i=0;i<6;i++)grove.push([96+i*4.8,16+Math.sin(i)*3.2,2.45+Math.sin(i)])
 for(let i=0;i<9;i++)grove.push([419+i*2.83,100+Math.sin(i*.65)*2,2.34+.3*Math.cos(i)])
 const terrainCells=new Map(),fixed=[]
for(const [x,y,k,polys] of surveyData){
 const path=new Path2D()
 for(let p of polys){
 for(let i=0;i<p.length;i+=2){let u=x+(p[i]+.5)*.75,v=y+(p[i+1]+.5)*.75
 if(i)path.lineTo(u,v);else path.moveTo(u,v)}
 path.closePath()}
 let key=Math.floor((x+840)/315)*1e4+Math.floor(y/315)
 if(!terrainCells.has(key))terrainCells.set(key,[])
 terrainCells.get(key).push({x,y,k,path})
}
function survey(x,y){
 for(let item of fixed)if(detector.isPointInPath(item.path,x,y))return item.k
 let a=terrainCells.get(Math.floor((x+840)/315)*1e4+Math.floor(y/315))||[]
 for(let i=a.length-1;i>=0;i--)if(detector.isPointInPath(a[i].path,x,y,'evenodd'))return a[i].k
 return 0
}
function field(path,k,paint){fixed.unshift({path,k,paint})}
function region(flat,k=1,paint=''){
 let path=new Path2D();for(let i=0;i<flat.length;i+=2)path.lineTo(flat[i],flat[i+1]);path.closePath();field(path,k,paint)
}
for(const grass of autoservisasGrass)region(grass.flat(),4)
function yard(list){region(list.map((v,i)=>i%2?-1467+(v-360)/2.4:-494+(v-360)/2.4))}
yard([232,206,244,204,245,273,263,275,262,304,277,309,277,355,252,354,246,320,228,317,230,286,237,276])
yard([264,347,274,347,275,363,291,364,290,407,278,409,272,424,252,478,242,476,261,405,261,370])
yard([268,474,382,488,377,503,260,490])
yard([548,285,562,282,561,273,577,273,580,344,553,345])
yard([568,204,581,205,587,270,621,268,622,281,585,286,592,307,613,306,618,358,597,363,614,517,600,515,577,301])
yard([589,277,616,273,620,358,602,357])
yard([262,345,285,349,285,359,264,357])
yard([161,212,190,218,191,236,206,239,210,284,192,286,185,304,174,303,167,235,159,232])
yard([274,368,289,370,292,395,324,393,326,406,269,414])
const sq=(a,k=2,col)=>region(a.map(v=>v*.401),k,col)
sq([281,200,395,216,471,219,518,210,588,195,579,303,544,298,502,299,461,334,300,330,289,310])
sq([299,312,463,318,430,449,454,465,449,505,410,657,399,814,332,800,308,647])
sq([295,216,468,229,460,313,302,304],2,'#eee0bc')
sq([491,226,570,200,614,196,599,304,498,300],2,'#e1d7bc')
sq([548,72,625,52,667,78,724,46,747,48,719,155,550,179])

sq([46,254,144,238,172,297,224,299,215,340,65,344],1)
sq([297,190,396,207,470,211,509,197,494,222,467,315,461,327,458,326,480,222,404,217,293,200],2,'#d7c6a9')
sq([310,325,347,339,375,357,382,382,359,420,368,451,343,489,312,510],4)
sq([391,345,462,340,445,447,415,431,378,412],4)
sq([314,520,438,497,417,613,369,602,328,617],4)
sq([413,775,433,660,404,675,392,743],4)
for(let [x,y,w,h,k,col] of [[364,738,24,19,4],[365,780,25,19,4],[373,652,35,34,2,'#e1dfd4'],[395,463,20,19,2,'#9b9b8f'],[556,289,11,11,2,'#a5a18e']]){
 let path=new Path2D();path.ellipse(x*.401,y*.401,w*.401,h*.401,0,0,Math.PI*2);field(path,k,col)}
sq([267,132,309,146,306,159,368,172,412,177,457,173,515,168,545,153,548,139,560,152,495,190,408,188,316,180,270,152],2)



 function precise(g,X,Y,W,H,z,visible,show,paints){
 let [grass,asphalt,paving,slab,square,brick,red]=paints
 const ink=[null,asphalt,slab,'#b19e80',grass]
 if(show('p'))for(let o of visible.items?.(types.p)??types.p)if(visible(o)){
 if(o.t.footway==='crossing'||o.t.cycleway==='crossing')continue
 g.lineWidth=o.t.highway==='pedestrian'?3.8:o.t.highway==='cycleway'?2.15:1.55
 g.strokeStyle=o.t.highway==='cycleway'?red:slab;pave309(g,o)
 }
 const local=(visible.items?.(routes)??routes).filter(o=>visible(o)&&show(o.k))
 // Shoulders and curbs below all asphalt. Intersecting streets cut through them.
 g.save();g.lineCap=g.lineJoin='round'
 for(let o of local){
  if(o.k==='s'||o.t.junction==='roundabout'||o.t.sidewalk==='no'||o.t.sidewalk==='separate'||/_link$/.test(o.t.highway))continue
  if(o.direction&&o.k==='m'){
   if(!o.walk){
    o.walk=new Path2D()
    const off=sidewalkOffset(o)*o.direction
    for(let s of o.segs){
     o.walk.lineTo(s.x-s.dy*off,s.y+s.dx*off)
     o.walk.lineTo(s.x+s.dx*s.l-s.dy*off,s.y+s.dy*s.l+s.dx*off)
    }
   }
   g.lineWidth=2.7;g.strokeStyle=slab;g.stroke(o.walk)
  }else{
   g.lineWidth=o.width+(o.k==='m'?5.85:4.55);g.strokeStyle='#827f73';pave309(g,o)
   g.lineWidth=o.width+(o.k==='m'?5.4:4.1);g.strokeStyle=o.k==='m'?slab:paving;pave309(g,o)
  }
 }
 for(let o of local)if(o.k!=='s'){
  g.lineWidth=o.width+.65;g.strokeStyle='#746f65';pave309(g,o)
  g.lineWidth=o.width+.44;g.strokeStyle='#d9d3c4';pave309(g,o)
  if(o.bays)for(const p of o.bays){
   g.save();g.translate(p.x,p.z);g.rotate(Math.PI/2-p.angle)
   g.fillStyle=slab;g.fillRect(-3.23,.9,6.46,2.4)
   g.fillStyle=asphalt;g.fillRect(-3.23,-1.45,6.46,2.62)
   g.fillStyle='#d7cfbd';g.fillRect(-3.23,1.17,6.46,.21)
   g.fillStyle='#fff9e6';g.fillRect(-3.22,-1.1,.12,2.2);g.restore()
  }
 }
 g.restore()
 g.save();g.lineCap=g.lineJoin='round'
 for(let o of local){
 g.strokeStyle=o.t.surface=='paving_stones'?slab:/gravel|unpaved|dirt/.test(o.t.surface)?'#b09d7a':asphalt;g.lineWidth=o.width;pave309(g,o)
 }
 g.restore()
 curves331(g,local,asphalt,slab)
 if(show('m'))orthoJunctions(g,visible,asphalt,slab,grass)
 if(show('s'))for(let i=fixed.length-1;i>=0;i--){let o=fixed[i];g.fillStyle=o.paint||ink[o.k];g.fill(o.path)}
 if(visible({a:0,b:-55,d:400,e:400})){
 g.save();g.scale(.401,.401)
 function line(p,w,c,dash=[]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
 g.save();g.beginPath();g.moveTo(296,216);g.lineTo(469,229);g.lineTo(460,313);g.lineTo(301,304);g.clip()
 g.fillStyle=square;g.save();g.scale(2.49,2.49);g.fillRect(115,84,78,46);g.restore()
 g.fillStyle='#e2ceac58';g.fillRect(290,210,190,115);for(let j=212;j<315;j+=2.6)for(let i=295;i<471;i+=2.6){let a=Math.sin(i*36.7+j*47.92+Math.cos(j*11.54+i*27.4)*92);g.fillStyle=a>.82?'#ae87603b':a<-.78?'#fff9e26b':'#dac59f24';g.fillRect(i,j,2.49,2.49)}
 g.restore()

 for(let j=0;j<21;j++)line([501+j*4.85,227-j*1.35,498+j*4.85,300],.19,'#b09878')
 for(let j=0;j<17;j++)line([501,227+j*4.35,603,199+j*6.2],.18,'#b09878')
 line([296,216,469,229,460,313,301,304,296,216],1.2,'#938369')
 for(let j=1;j<=6;j++){let t=j/7;line([296+173*t,216+13*t,301+159*t,304+9*t],1.05,'#8e7965')}
 g.fillStyle='#ead8b9';g.fillRect(331,530,95,217)
 for(let [x,y,rx,ry] of [[359,553,21,30],[394,590,19,31],[359,728,26,18],[402,738,17,29]]){
 g.fillStyle=grass;g.beginPath();g.ellipse(x,y,rx,ry,.38,0,7);g.fill()
 }
 line([484,219,467,315,446,428,430,504,413,620,400,760,393,809],8,'#be8371')
 line([273,22,307,55,375,84,446,78,570,65,608,55,668,31,697,0],9,'#bf776a')
 line([297,0,351,26,409,35,453,31,505,21,555,4],24,'#cb796a')
 for(let j=0;j<5;j++){
 let dy=j*6
 line([495,27+dy,515,25+dy,538,17+dy,555,14+dy],2.7,'#a66650')
 line([495,25+dy,515,23+dy,538,15+dy,555,12+dy],.8,'#efd1a5')
 }
 line([552,0,579,71],13,'#c18374');line([552,0,527,-104],10,'#c1aa89');for(let y=-10;y>=-100;y-=4)line([545+(y+10)*.24,y,554+(y+10)*.24,y-2],.55,'#735e51')
 g.save();g.lineJoin='round'
 g.restore();g.restore()
 }
 if(show('s')||show('m')||show('r'))streets18(g,visible,asphalt,slab,grass)
 g.save();g.lineCap=g.lineJoin='round'
 for(const o of local)if(o.ring){g.lineWidth=o.width;g.strokeStyle=asphalt;g.stroke(o.path)}
 for(const o of local)if(o.ring&&o.lanes===2){g.lineWidth=.14;g.setLineDash([2.4,3.8]);g.strokeStyle='#fff9e6';g.stroke(o.path)}
 g.restore()
 if(!driving&&show('g'))for(let [x,y,r] of grove){
 g.save();g.translate(x,y);g.rotate(x);g.drawImage(treeTop18,-r,-r,r*2,r*2);g.restore()
 }
}

for(let [k,p,t] of extras.concat(ramygalos65YardSurfaces,autoservisasSurfaces)){
 if(k=='road'||k=='building'){lines.set(lineKey(p),t);continue}
 if(k=='crossing'||k=='traffic_signals'){signs.push({p,k});continue}
 if(k==='parking'&&autoservisasUnmarkedLots.has(p[0].join(',')))t={...t,markings:'no'}
 let path=new Path2D(),a=Infinity,b=a,d=-a,e=d,angle=0,len=0
 p.forEach(([x,y],i)=>{path.lineTo(x,y);a=Math.min(a,x);b=Math.min(b,y);d=Math.max(d,x);e=Math.max(e,y)
 if(i){let dx=x-p[i-1][0],dy=y-p[i-1][1];if(Math.hypot(dx,dy)>len){len=Math.hypot(dx,dy);angle=Math.atan2(dy,dx)}}})
 let lot={a,b,d,e,k,p,path,angle,t}
 lots.push(lot)
 if(k=='parking'||k=='plaza')for(let x=Math.floor(a/50);x<=d/50;x++)for(let y=Math.floor(b/50);y<=e/50;y++){
 let id=x*10000+y;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(lot)}
}
const routes=[]
for(let k of ['m','r','s','h','p'])for(let o of types[k]||[]){
 const t=o.t=lines.get(lineKey(o.p))||{};if(k=='h'||k=='p')continue
 o.direction=t.oneway=='-1'?-1:['yes','1','true'].includes(t.oneway)||t.junction=='roundabout'&&t.oneway!='no'?1:0
 o.lanes=clip(parseInt(t.lanes)||0,0,8)
 o.width=clip(parseFloat(t.width)||(o.lanes?o.lanes*3.18:k=='s'?3.45:o.direction?4.4:k=='m'?9:t.highway=='living_street'?4.8:6.5),2.6,26)
 if(k==='m'&&!t.width){
  if(!o.lanes&&!o.direction&&t.junction!=='roundabout'){o.lanes=2;o.width=6.8}
  if(o.n==='Smėlynės g.'&&o.b>=-55&&o.e<=27)o.width=14.2
  if(o.n==='J. Basanavičiaus g.'&&o.b>=26&&o.e<=306)o.width=o.lanes===5?16.8:14.3
  if(o.direction&&/^(Klaipėdos|Nemuno|Vakarinė) g/.test(o.n)&&t.junction!=='roundabout')o.width=(o.lanes||2)*3.25
 }
 o.length=0;o.segs=[]
 for(let i=1;i<o.p.length;i++){
 let [x,y]=o.p[i-1],[u,v]=o.p[i],l=Math.hypot(u-x,v-y);if(l<.01)continue
 o.segs.push({x,y,l,dx:(u-x)/l,dy:(v-y)/l,start:o.length});o.length+=l}
 routes.push(o)
}


function lateral309(o,d,off,dir=0){
 if(!o.taper)return off
 const t=o.taper,k=d<t[2]/2?0:1,target=t[4+k]
 if(!target)return off
 const f=Math.max(0,1-Math.min(d,t[2]-d)/t[3]),mix=f*f*(3-2*f)
 const [n,m,N,M]=target
 const lane=(off/o.width+.5)*n
 let dest
 if(dir){
  const rank=Math.floor(Math.max(0,dir>0?n-lane:lane))
  const center=Math.min(rank,Math.max(0,(dir>0?N-M:M)-1))+.5
  dest=dir>0?N-center:center
 }else dest=lane<m?Math.min(lane,M):Math.max(M,N-(n-lane))
 return off+mix*((dest/N-.5)*t[k]-off)
}
function width309(o,d){
 const t=o.taper
 if(!t)return o.width
 const k=Math.max(0,1-Math.min(d,t[2]-d)/t[3])
 return o.width+((d<t[2]/2?t[0]:t[1])-o.width)*k*k*(3-2*k)
}

function pave309(g,o){
 if(!o.taper)return g.stroke(o.path)
 const extra=g.lineWidth-o.width
 g.save();g.fillStyle=g.strokeStyle;g.beginPath()
 for(const s of o.segs){
  const n=Math.ceil(s.l/3)
  for(let i=0;i<=n;i++){
   const d=s.l*i/n,x=s.x+d*s.dx,y=s.y+d*s.dy,r=(width309(o,s.start+d)+extra)/2
   g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2)
   if(i===n)continue
   const l=s.l/n,b=(width309(o,s.start+d+l)+extra)/2
   g.moveTo(x+s.dy*r,y-s.dx*r);g.lineTo(x+l*s.dx+s.dy*b,y+l*s.dy-s.dx*b)
   g.lineTo(x+l*s.dx-s.dy*b,y+l*s.dy+s.dx*b);g.lineTo(x-s.dy*r,y+s.dx*r);g.closePath()
  }
 }
 g.fill();g.restore()
}
function closest(x,y){
 let best=Infinity,res=null
 for(let o of cells.get(cell(x,y))||[])if(o.segs)for(let s of o.segs){
 let i=clip((x-s.x)*s.dx+(y-s.y)*s.dy,0,s.l),d=Math.hypot(x-s.x-i*s.dx,y-s.y-i*s.dy)
 if(d<best&&(d<o.width/2+1||o.k==="m"&&d<11&&mainRoad18(x,y))){best=d;res={o,s}}}
 return res
}
for(let s of signs)s.link=closest(...s.p)
function streets(g,X,Y,W,H,z,r,visible,layer,game,paintKatedros){
 const patterns=materials.map((a,i)=>a[clip(Math.floor(Math.log2(512/(r*z*[16,10,6,5,4,4,6,10][i]))),0,6)])
 const [grass,asphalt,paving,slab,square,brick,red,lotTex]=patterns
 const show=k=>game||on[k],fine=z>1.05
 const near=(visible.items?.(routes)??routes).filter(o=>visible(o)&&show(o.k))
 if(show('g')){
 g.fillStyle=grass;g.fillRect(X-W/z/2,Y-H/z/2,W/z,H/z);layer('g',0,0,grass)
 for(let l of (visible.items?.(lots)??lots))if(visible(l)&&['wood','industry','court'].includes(l.k)){g.fillStyle={wood:'#20493682',industry:'#c9bfaaa6',court:'#40876c'}[l.k];g.fill(l.path)}
 }
 paintKatedros?.(g,visible)
 if(show('p'))for(const lot of visible.items?.(lots)??lots)if(lot.k==='yard_paving'&&visible(lot)){
  g.fillStyle=slab;g.fill(lot.path)
 }
 const ink=[null,asphalt,slab,'#b19e80',grass]
 if(show('s')){
 const bounds=new Path2D()
 for(let lot of (visible.items?.(lots)??lots))if(lot.k==='parking'&&visible(lot)){
   bounds.rect(lot.a-5,lot.b-5,lot.d-lot.a+10,lot.e-lot.b+10)
 }
 g.save();g.clip(bounds)
 for(let i=Math.floor((X-W/z/2+840)/315);i<=Math.floor((X+W/z/2+840)/315);i++)
 for(let j=Math.floor((Y-H/z/2)/315);j<=Math.floor((Y+H/z/2)/315);j++)
 for(let o of terrainCells.get(i*1e4+j)||[]){
 g.fillStyle=ink[o.k];g.fill(o.path,'evenodd')
 }g.restore()}
 if(!game&&$('alt').checked)shade()
 if(show('w')){layer('w',0,0,'#537e83');layer('v',7.4,1,'#536244');layer('v',4.4,1,'#807451');layer('v',2,1,'#537e83')}
 if(show('t')){layer('t',3,1.3);layer('t',1,.65,'white',types.t,[3,5])}
 g.setLineDash([])

 if(show('s'))for(let l of (visible.items?.(lots)??lots))if(visible(l)&&(l.k=='parking'||l.k=='plaza')){
 g.fillStyle=l.k=='plaza'?square:l.t.surface=='paving_stones'?brick:asphalt;g.fill(l.path)
 if(l.k=='plaza')continue
 g.fillStyle='#8993a223';g.fill(l.path);if(game&&l.t.markings!=='no'&&!klaipedos92.isLot(l))bays32(g,l)

 }
 if(game&&typeof gardenPaint32==='function')gardenPaint32(g,X,Y,W/z/2,H/z/2)
 if(game)yard34(g,X,Y,W,H,z,lotTex,slab)
 precise(g,X,Y,W,H,z,visible,show,patterns);if(z>.52){
 if(game)bridges34(g,X,Y,W/z,H/z,asphalt,slab)
 if(game)for(const o of near)wear32(g,o)
 g.lineCap='butt'
 for(let o of near){
 lanePaint(g,o);approachArrows(g,o)
 if(game||o.k==='s'||!o.direction||o.length<6)continue
 let count=Math.max(1,Math.floor(o.length/40))
 for(let i=0;i<count;i++){
 let m=o.length*(i+.5)/count,s=o.segs.find(s=>s.start+s.l>=m);if(!s)continue
 g.save();g.translate(s.x+s.dx*(m-s.start),s.y+s.dy*(m-s.start));g.rotate(Math.atan2(s.dy,s.dx)+(o.direction<0?Math.PI:0))
 g.scale(Math.max(1,3/z),Math.max(1,3/z));g.fillStyle=game?'#fff5cd':'#ffce57';g.fill(new Path2D('M-1.6 -.14L.1 -.14L-.28 -.68L1.6 0L-.28 .68L.1 .14L-1.6 .14Z'));g.restore()
 }}
 g.setLineDash([]);g.lineCap='round'
 stopBars(g,X,Y,W/z/2,H/z/2)
 for(let {p:[x,y],k,link} of signs)if(link&&Math.abs(x-X)<W/z/2+8&&Math.abs(y-Y)<H/z/2+8){
 let {o,s}=link;if(!show(o.k)||k=='crossing'&&x>445&&x<480&&y> -100&&y<275)continue
 g.save();g.translate(x,y);g.rotate(Math.atan2(s.dy,s.dx))
 if(k=='crossing'){g.fillStyle=asphalt;g.fillRect(-1.64,-o.width/2,3.28,o.width);g.fillStyle='#fef8e2cf';for(let j=-o.width/2+.24;j<o.width/2-.35;j+=.88)g.fillRect(-1.48,j,2.96,.41)}
 else if(!game){g.translate(0,o.width/2+.85);g.scale(Math.max(1,4/z),Math.max(1,4/z));g.fillStyle='#192936';g.fillRect(-.46,-1.15,.92,2.3);['#ff6552','#ffcd38','#2dda91'].forEach((col,i)=>{g.fillStyle=col;g.beginPath();g.arc(0,(i-1)*.7,.26,0,7);g.fill()})}
 g.restore()}
 }
 if(show('s')&&visible(klaipedos92.bounds))klaipedos92.paint(g,patterns)
 if(show('h'))for(let o of (visible.items?.(types.h)??types.h))if(visible(o)){
 if(game&&o.site92==='canopy')continue
 let t=o.t
 g.fillStyle=t.building=='garage'||t.building=='garages'?'#777f83':t.building=='industrial'?'#9aa8ab':t.building=='apartments'?'#bcc0b6':t['roof:shape']=='gabled'?'#ba715d':['#9ca6ac','#abaaa3','#9e9c92','#b9b6aa'][Math.abs(Math.floor(o.a+o.b))%4]
 g.fill(o.path,'evenodd');g.strokeStyle='#374952';g.lineWidth=.21;g.stroke(o.path)}
}

function surface(x,y,collision=false){
 if(x<-8370||x>4770||y<-5070||y>5070)return -1
 let road=mainRoad18(x,y)||(x>=475&&x<=491.9&&y>94&&y<144)||(x>=471&&x<475&&y>139&&y<144),water=false
 for(let o of cells.get(cell(x,y))||[]){
 if(o.k=='h'){if(detector.isPointInPath(o.collisionPath||o.path,x,y,'evenodd'))return -1}
 else if(o.k=='w'){if(!road&&detector.isPointInPath(o.path,x,y,'evenodd'))water=true}
 else if(o.k=='parking'||o.k=='plaza'){if(detector.isPointInPath(o.path,x,y))road=true}else if(!road){detector.lineWidth=o.width;if(detector.isPointInStroke(o.path,x,y)&&(!o.taper||o.segs.some(s=>{const d=clip((x-s.x)*s.dx+(y-s.y)*s.dy,0,s.l);return Math.hypot(x-s.x-d*s.dx,y-s.y-d*s.dy)<=width309(o,s.start+d)/2})))road=true}
 }
 if(water&&!road)return -1;if(collision||road)return 1;let ground=(cells.get(cell(x,y))||[]).some(l=>l.k==='parking'&&x>=l.a-5&&x<=l.d+5&&y>=l.b-5&&y<=l.e+5)?survey(x,y):0;return road||ground==1||ground==2?1:0
}
let driving=false,car,keys={},last=0,frame,oldView,focusX=0,focusY=0
function spawn(sel=oldView?.[3]){
 let x=1814,y=832,a=2.50
 if(sel){
 let o=roads.get(sel).slice().sort((a,b)=>Math.hypot(b.d-b.a,b.e-b.b)-Math.hypot(a.d-a.a,a.e-a.b))[0],p=o.p
 let best=0
 for(let j=1;j<p.length;j++){
 let [u,v]=p[j-1],[r,s]=p[j],len=Math.hypot(r-u,s-v)
 if(len>best&&surface((u+r)/2,(s+v)/2)==1){best=len;x=(u+r)/2;y=(v+s)/2;a=Math.atan2(s-v,r-u)+(o.direction<0?Math.PI:0)}
 }
 }
 if(!sel&&targetSpot){let hit=closest(...targetSpot);if(hit){[x,y]=targetSpot;a=Math.atan2(hit.s.dy,hit.s.dx)+(hit.o.direction<0?Math.PI:0)}}
 ;[x,y]=liveDrivers.spawn(x,y,a)
 car={x,y,a,v:0,side:0,steer:0,grade:0,dist:0};X=x;Y=y;z=clip(H/59,8,18)
}
