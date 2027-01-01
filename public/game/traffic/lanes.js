// Distances from the left edge in the direction of travel.
function laneSet(o,dir){
 const n=o.lanes||(o.direction?1:2), t=o.t
 const turns=t[o.direction?'turn:lanes':dir>0?'turn:lanes:forward':'turn:lanes:backward']
 const opposite=Number(t[dir>0?'lanes:backward':'lanes:forward'])
 const count=o.direction?n:n===1?1:clip(Number(t[dir>0?'lanes:forward':'lanes:backward'])||(opposite?n-opposite:dir>0?Math.ceil(n/2):Math.floor(n/2)),1,n-1)
 let list=Array(count).fill('through')
 const end=dir>0?o.segs.at(-1):o.segs[0],pt=dir>0?o.p.at(-1):o.p[0]
 if(end&&!o.ring){
  const ways=new Set()
  for(const [x,z] of exitsByNode.get(pt.join())||[]){
   const dot=dir*(end.dx*x+end.dy*z),bend=dir*(end.dx*z-end.dy*x)
   if(dot>-.78)ways.add(dot>.72?'through':bend<0?'left':'right')
  }
  if(ways.size){
   if(count===1)list[0]=[...ways].join(';')
   else if(!turns){
    if(ways.has('left'))list[0]=ways.has('through')&&n!==3?'left;through':'left'
    if(ways.has('right'))list[count-1]=ways.has('through')?'through;right':'right'
    if(!ways.has('through'))list=list.map(v=>v==='through'?[...ways][0]:v)
   }
  }
  if(turns&&count>1)list=list.map((v,i)=>turns.split('|')[i]||v)
  if(n===3&&!o.direction&&count===2&&ways.has('left')&&ways.has('through')){
   list=['left',ways.has('right')?'through;right':'through']
  }
 }
 
 let lane=list.findLastIndex(x=>!x||x.includes('through')||x==='none')
 if(lane<0)lane=count-1
 const through=list.map((v,i)=>!v||v.includes('through')||v==='none'?i:-1).filter(i=>i>=0).reverse()
 return {n,count,list,lane,through,offset:i=>n===1?0:o.width*(.5-(count-i-.5)/n)}
}
function centreProfile(o,z){
 if(!['J. Basanavičiaus g.','Smėlynės g.'].includes(o.n)||z< -32||z>207||o.a<440)return
 let i=roadSection18.findIndex(r=>r[0]>=z),b=roadSection18[Math.max(i,1)],a=roadSection18[Math.max(i,1)-1]
 return a.map((u,j)=>u+(b[j]-u)*(z-a[0])/(b[0]-a[0]))
}
function lanePoint(e,s,track=0){
 let {o,dx,dz}=e,off=e.offsets[track],x=e.a[0]+s*dx,z=e.a[1]+s*dz,r=centreProfile(o,z)
 if(r){
  const n=dz>0?2+clip((z-116)/26,0,1):2
  if(e.turnLane)track=e.turnLane>0?0:n-1
  x=dz>0?r[1]+(r[2]-r[1])*(track+.5)/n:r[4]-(r[4]-r[3])*(track+.5)/2
  return [x,z]
 }
 if(o.taper)off=e.dir*lateral309(o,e.station+(e.dir>0?s:e.len-s),e.dir*off,e.dir)
 return [x-dz*off,z+dx*off]
}
function approachKey(x,y,dx,dy){return x+','+y+':'+(Math.abs(dx)>.707?(dx>0?'E':'W'):(dy>0?'S':'N'))}
const signalGaps=new Map()
function junctionSignals(){
 const nodes=new Set(signs.filter(s=>s.k==='traffic_signals').map(s=>s.p.join())),out=[]
 for(const o of routes)if(o.k!=='s')for(let i=1;i<o.p.length;i++)for(let dir of o.direction?[o.direction]:[-1,1]){
  let a=o.p[dir>0?i-1:i],p=o.p[dir>0?i:i-1]
  if(!nodes.has(p.join())||nodes.has(a.join())&&Math.hypot(p[0]-a[0],p[1]-a[1])<24)continue
  let s=o.segs[i-1];if(!s)continue
  let k=approachKey(...p,s.dx*dir,s.dy*dir)
  if(signalGaps.has(k))continue
  let gap=Math.max(5.5,(crossings17.get(p.join())?.w||7)/2+1.6)
  // Keep the entire zebra clear even where the crossing is on a preceding segment.
  for(let cross of signs)if(cross.k==='crossing'&&cross.link){
   const x=p[0]-cross.p[0],z=p[1]-cross.p[1],d=(x*s.dx+z*s.dy)*dir
   if(d>2&&d<26&&Math.abs(z*s.dx-x*s.dy)<2.1)gap=Math.max(gap,d+2.05)
  }
  signalGaps.set(k,gap);out.push({p,link:{o,s},single:dir,gap})
 }
 return out
}
function approachArrows(g,o){
 if(o.ring||o.k==='s'||o.length<19)return
 for(let dir of o.direction?[o.direction]:[1,-1]){
  let {list,offset,count}=laneSet(o,dir)
  const tagged=o.t['turn:lanes']||o.t['turn:lanes:forward']||o.t['turn:lanes:backward']
  const pt=dir>0?o.p.at(-1):o.p[0],end=dir>0?o.segs.at(-1):o.segs[0]
  if(!end)continue
  const gap=signalGaps.get(approachKey(...pt,end.dx*dir,end.dy*dir))
  if(!tagged&&!gap&&!(o.k==='m'&&crossings17.get(pt.join())?.n>2))continue
  for(let dist of [(gap||7)+9,(gap||7)+29]){
   if(dist>o.length-4)continue
   let d=dir>0?o.length-dist:dist,s=o.segs.find(q=>q.start+q.l>=d)
   if(!s)continue
   const x=s.x+s.dx*(d-s.start),y=s.y+s.dy*(d-s.start),r=centreProfile(o,y)
   for(let j=0;j<count;j++){
    let turns=list[j]||'through',dx=s.dx*dir,dz=s.dy*dir
    const off=dir*lateral309(o,d,dir*offset(j),dir);let u=x-dz*off,v=y+dx*off
    if(inJunction(u,v,1.5))continue
    if(r)u=dz>0?r[2]-(j+.5)*(r[2]-r[1])/count:r[3]+(j+.5)*(r[4]-r[3])/count
    g.save();g.translate(u,v);g.rotate(Math.atan2(dz,dx))
    g.fillStyle=g.strokeStyle='#fff9e6e3';g.lineWidth=.21;g.setLineDash([])
    g.fillRect(-2,-.11,2.4,.22)
    if(turns.includes('through')||turns==='none')g.fill(new Path2D('M0 -.11H.8V-.48L2.2 0 .8 .48V.11H0Z'))
    for(let k of [-1,1])if(turns.includes(k<0?'left':'right')){
     g.save();g.scale(1,k);g.fill(new Path2D('M-.42 -.1H.42V.61H.94L.29 1.18 -.42 .61H.16V.1H-.42Z'));g.restore()
    }
    g.restore()
   }
  }
 }
}
function sidewalkOffset(o){
 return o.width/2+(o.direction&&o.k==='m'?(o.n==='Nemuno g.'?3.9:o.n==='Klaipėdos g.'&&o.a< -2000?4.6:1.55):o.k==='m'?1.36:1.03)
}
let lastStaticImpact=-Infinity
function roadSound(crash=false,level=1,surface='vehicle'){
 if(!crash)return horn(false,level)
 if(!soundBus||soundBus.state!=='running'||!volume||env.muted||tour||level<=0)return
 const t=soundBus.currentTime
 if(surface!=='vehicle'){
  if(t-lastStaticImpact<.16)return
  lastStaticImpact=t
 }
 impactNoise(soundBus,volume,t,level,surface)
 for(const hz of surface==='prop'?[145,221]:[88,145,221]){
  let osc=soundBus.createOscillator(),amp=soundBus.createGain()
  osc.type='sawtooth';osc.frequency.value=hz
  osc.frequency.exponentialRampToValueAtTime(27,t+.21)
  amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(.14*level,t+.009)
  amp.gain.exponentialRampToValueAtTime(.001,t+.36)
  osc.connect(amp).connect(volume);osc.start(t);osc.stop(t+.54)
  osc.onended=()=>{osc.disconnect();amp.disconnect()}
 }
}
// Minimum translation along the separating axes of the two car bodies.
function vehicleImpact(c,dt){
 if(tour||typeof onFoot!=='undefined'&&onFoot.person)return
 const tune=car.handling||handling297
 const halfLength=tune.lengthM/2,halfWidth=tune.widthM/2
 const otherTune=c.vetra?garageCars[4][2]:null
 const otherHalfLength=otherTune?otherTune.lengthM/2:c.tow?3.78:[2.25,2.3,2,2.5,2.25,2.55,2.75,5.23,5.8][c.i]
 const otherHalfWidth=otherTune?otherTune.widthM/2:c.tow||c.i>=6?1.25:.92
 const dx=car.x-c.x,dz=car.y-c.z
 if(Math.hypot(dx,dz)>Math.hypot(halfLength,halfWidth)+Math.hypot(otherHalfLength,otherHalfWidth))return
 const ax=Math.cos(car.a),az=Math.sin(car.a),bx=Math.sin(c.angle),bz=Math.cos(c.angle)
 let depth=Infinity,nx,nz
 for(let [x,z] of [[ax,az],[-az,ax],[bx,bz],[-bz,bx]]){
  const d=dx*x+dz*z
  const q=halfLength*Math.abs(ax*x+az*z)+halfWidth*Math.abs(ax*z-az*x)+
   otherHalfLength*Math.abs(bx*x+bz*z)+otherHalfWidth*Math.abs(bx*z-bz*x)-Math.abs(d)
  if(q<=0)return
  if(q<depth){depth=q;nx=d<0?-x:x;nz=d<0?-z:z}
 }
 const vx=car.v*ax-car.side*az-c.v*bx,vz=car.v*az+car.side*ax-c.v*bz
 const impulse=Math.max(0,-(vx*nx+vz*nz))*(c.id?.57:.82)
 let x=car.x+nx*(depth+.015),z=car.y+nz*(depth+.015)
 if(c.push&&Math.abs(car.v)<4.5&&nx*bx+nz*bz>-.15){
  const shift=c.push*Math.min(dt,.06)*2.9
  car.spin296=clip((car.spin296||0)-shift*(ax*bx+az*bz)*1.6,-1.35,1.35)
  const u=x+bz*shift,w=z-bx*shift
  if(!vehiclePoseBlocked(u,w,ax,az,tune)){x=u;z=w}
 }
 if(!vehiclePoseBlocked(x,z,ax,az,tune)){car.x=x;car.y=z}
 car.v+=impulse*(ax*nx+az*nz);car.side+=impulse*(ax*nz-az*nx)
 if(c.id&&!c.wreck&&!c.push&&impulse<=1.3&&!(c.nudge>env.elapsed)&&
    (keys.KeyW||keys.KeyS||keys.ArrowUp||keys.ArrowDown)&&Math.abs(car.v)<4){
  liveDrivers.send({impact:c.id,normal:[-nx,-nz],nudge:true})
  c.nudge=env.elapsed+.2
 }
 if(impulse>1.3&&!(c.hit>env.elapsed)){
  glass301.bump(impulse/(c.id?.57:.82))
  if(c.id&&!c.wreck)liveDrivers.send({impact:c.id,normal:[-nx,-nz],closing:impulse/.57})
  c.hit=env.elapsed+.32;c.spin=clip((bx*nz-bz*nx)*impulse*.043,-.55,.55)
  const lateral=ax*nz-az*nx
  const arm=(c.x-car.x)*ax+(c.z-car.y)*az
  const offset=(c.z-car.y)*ax-(c.x-car.x)*az
  const torque=arm*lateral-offset*(ax*nx+az*nz)
  car.spin296=clip((torque*.47+lateral*.15)*impulse,-4.8,4.8)
  car.kick296=clip(lateral*impulse*.035,-.34,.34)
  car.skid296=clip((impulse-2)/18,0,1)
  roadSound(true,Math.min(1,impulse/8))
 }
}
