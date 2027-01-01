// Roadside signs use the same local game rules as the traffic controller.
function roadLimit(o){return parseFloat(o.t.maxspeed)||(o.k==='m'?50:30)}
function signTexture(T,kind){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=canvas.height=192
 const blue='#1458a8',red='#c52b22'
 function polygon(color,...points){
  g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath();g.fillStyle=color;g.fill()
 }
 function disk(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 if(kind==='yield'){
  polygon('white',0,10,192,10,96,185);polygon(red,4,12,188,12,96,181);polygon('white',32,29,160,29,96,148)
 }else if(kind==='cross'||kind==='one'){
  g.fillStyle='white';g.fillRect(1,1,190,190);g.fillStyle=blue;g.fillRect(6,6,180,180)
  if(kind==='one')polygon('white',96,18,161,96,121,96,121,167,71,167,71,96,31,96)
  else{
   polygon('white',96,20,176,160,16,160)
   disk('#151b20',102,76,10)
   g.strokeStyle='#151b20';g.lineWidth=9
   for(let p of [[96,87,87,114,66,136],[88,111,113,137],[70,111,95,88,121,108]]){
    g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()
   }
   for(let i=0;i<5;i++)g.fillRect(39+24*i,144,16,7)
  }
 }else{
  disk('white',96,96,95);disk(red,96,96,92);disk('white',96,96,75)
  g.font='bold 92px Arial';g.fillStyle='#111';g.textAlign='center';g.fillText(kind,96,129)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,alphaTest:.45,side:T.DoubleSide})
}
function roadside(T,batch,put,height,poles,lenses,falls,choose){
 const icons=new Map()
 const panel=new T.PlaneGeometry()
 let boards=[],paths=[],ox=Infinity,oz=Infinity
 function populate(x,z){
  boards=[];paths=[];ox=x;oz=z
  function add(type,u,v,s,dir,off){
   const dx=s.dx*dir,dz=s.dy*dir
   u-=dz*off;v+=dx*off
   if(surface(u,v,true)<0||boards.some(p=>Math.hypot(p.u-u,p.v-v)<2.1))return
   if(!icons.has(type))icons.set(type,batch(panel,signTexture(T,type),128))
   boards.push({type,u,v,a:Math.atan2(-dx,-dz)})
  }
  for(const p of signs){
   if(p.k!=='crossing'||!p.link)continue
   let [u,v]=p.p,{o,s}=p.link
   if(Math.hypot(x-u,z-v)>138||o.k==='s'||u>445&&u<480&&v> -100&&v<275)continue
   paths.push({u,v,o,s})
  }
  for(let [u,v] of [[463.7,203.4],[461.7,-39]]){
   const link=closest(u,v)
   if(link&&Math.hypot(x-u,z-v)<138)paths.push({u,v,...link})
  }
  for(let p of paths){
   const {u,v,o,s}=p
   p.half=o.width/2+.92
   p.signal=lightSites.some(l=>Math.hypot(l.p[0]-u,l.p[1]-v)<27)
   p.seed=Math.abs(Math.floor(7*u+v))
   if(!p.signal)for(let d of o.direction?[o.direction]:[-1,1])add('cross',u-s.dx*d*2.35,v-s.dy*d*2.35,s,d,p.half)
  }
  for(const o of routes){
   if(o.k==='s'||o.length<18||o.t.junction==='roundabout'||o.a>x+140||o.d<x-140||o.b>z+140||o.e<z-140)continue
   for(let d of o.direction?[o.direction]:[1,-1]){
    let start=d>0?o.p[0]:o.p.at(-1),end=d>0?o.p.at(-1):o.p[0],s=d>0?o.segs.at(-1):o.segs[0]
    const cross=crossings17.get(end.join())
    if(o.k==='r'&&cross?.n>2&&cross.w>o.width+.9&&!signalGaps.has(approachKey(...end,s.dx*d,s.dy*d))){
     let r=cross.w/2+3
     add('yield',end[0]-r*s.dx*d,end[1]-r*s.dy*d,s,d,o.width/2+.7)
    }
   }
  }
 }
 return (focus,cars)=>{
  const x=focus.x,z=focus.y
  if(Math.hypot(x-ox,z-oz)>25)populate(x,z)
  for(let {u,v,a,type} of boards){
   if(Math.hypot(x-u,z-v)>100)continue
   let h=height(u,v)
   const fallen=roadImpact46.register('sign',u,v),board=icons.get(type)
   const start=poles.count,face=board.count
   put(poles,u,h+1.25,v,.085,2.52,.085,0,0x646665)
   hud296.data.signs++
   put(board,u,h+2.55,v,1.04,1.04,1,a,undefined,fallen?0:.31)
   if(fallen){
    const pose=roadImpact46.pose(T,fallen,h),matrix=new T.Matrix4()
    for(const [m,i] of [[poles,start],[board,face]])if(i<m.count){
     m.getMatrixAt(i,matrix);m.setMatrixAt(i,matrix.premultiply(pose))
    }
   }
  }
  activeWalkers.length=0
  for(let {u,v,o,s,half,seed,signal} of paths){
   if(Math.hypot(u-x,v-z)>86)continue
   const {time,duration,side}=controller56.walk(env.elapsed,u,v,half,signal)
   const progress=clip(time/duration,0,1)
   if(signal)for(let d of [-1,1]){
    let a=u-d*(s.dy*half+s.dx*2.35),b=v+d*(s.dx*half-s.dy*2.35)
    if(d!==o.direction&&o.direction)put(poles,a,height(a,b)+.94,b,.085,1.9,.085,0,0x646665)
    put(lenses,a,height(a,b)+1.85,b,.22,.28,.22,0,time>=0&&time<duration?0x36ff84:0xff3120)
   }
   if(time< -5||time>duration+3)continue
   const off=side*(progress*2-1)*half
   const a=u-s.dy*off,b=v+s.dx*off
   if(progress>0&&progress<1)activeWalkers.push([a,b])
   const pedestrian=choose(seed)
   if(pedestrian)falls.walk('cross'+u+','+v,pedestrian,a,b,.96,Math.atan2(-s.dy*side,s.dx*side))
  }
 }
}
const activeWalkers=[]
