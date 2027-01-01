const vetra=require('./vetra.cjs')
const parking=require('./parking.cjs')
const crossing=require('./crossing-yield.cjs')
const detour=require('./detour.cjs')
const pass=require('./passing.cjs')
const chain=require('./collision-chain.cjs')
const {sites,roads:routes,lights:stops,paths}=require('../../scripts/build-roads.cjs')
const clip=(x,a,b)=>Math.max(a,Math.min(x,b)),lights=new Map(stops)


const roadSection18=[[-32,454.8,461.9,461.9,469],[26,455.7,462.8,462.8,469.9],[75,456.7,463.9,463.9,471.1],[84,456,462.8,464.3,471.3],[110,455.9,462.3,464.7,471.7],[127,455.6,463.4,465.1,472.1],[142,455.4,464.8,465.4,472.2],[207,455.4,464.8,465.4,472.2]]
function centreProfile(o,z){
 if(!['J. Basanavičiaus g.','Smėlynės g.'].includes(o.n)||z< -32||z>207||o.a<440)return
 let i=roadSection18.findIndex(r=>r[0]>=z),b=roadSection18[Math.max(i,1)],a=roadSection18[Math.max(i,1)-1]
 return a.map((u,j)=>u+(b[j]-u)*(z-a[0])/(b[0]-a[0]))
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
function lanePoint(e,s,track=0){
 let {o,dx,dz}=e,off=e.offsets[track],x=e.a[0]+s*dx,z=e.a[1]+s*dz,r=centreProfile(o,z)
 if(r){
  const n=dz>0?2+clip((z-116)/26,0,1):2
  if(e.turnLane)track=e.turnLane>0?0:n-1
  x=dz>0?r[1]+(r[2]-r[1])*(track+.5)/n:r[4]-(r[4]-r[3])*(track+.5)/2
  return [x,z]
 }
 if(o.taper)off=e.dir*lateral309(o,e.station+(e.dir>0?s:e.len-s),e.dir*off,e.dir);return [x-dz*off,z+dx*off]
}
function approachKey(x,y,dx,dy){return x+','+y+':'+(Math.abs(dx)>.707?(dx>0?'E':'W'):(dy>0?'S':'N'))}

function laneSet(o,d){const set=o.sets[d];return {...set,offset:i=>set.offsets[i]}}
const passMoving331=require('./moving-pass.cjs')
module.exports=function simulation(){const env={elapsed:0},from=new Map(),edges=[],cars=[];let serial=0,spawn=0,lastHorn=0
const controller=require('../../public/game/traffic/signal-phases.js')(sites)
function vehiclePhase(dx,e,track=0){
 if(!e)return 0
 const set=e.o.sets[e.dir],lane=set.offsets.indexOf(e.offsets[track]??e.offsets[0])
 const a=controller.aspect(env.elapsed,...e.b,dx,e.dz,set.list[lane]==='left')
 return a===4?2:a===3?0:a
}

function nextTurn(c){
 let e=c.e,d=e.len-c.s
 for(let i=0;i<12&&e.next&&d<38;i++){
  const n=e.next,bend=e.dx*n.dz-e.dz*n.dx
  if(!e.o.ring&&Math.abs(bend)>.56)return {e,d,bend}
  e=n;d+=e.len
 }
}
function opposingRight(left,right){
 if(!left||!right||left.bend>=0||right.bend<=0)return false
 const a=left.e,b=right.e
 return a.dx*b.dx+a.dz*b.dz<-.65&&Math.hypot(a.b[0]-b.b[0],a.b[1]-b.b[1])<13&&
  a.next.dx*b.next.dx+a.next.dz*b.next.dz>.6&&(!b.stop||vehiclePhase(b.dx,b)===2||right.d<b.stop+3)
}

 for(const o of routes){
  if(o.taper){let d=0;o.stations=o.p.map(([x,z],i)=>i?d+=Math.hypot(x-o.p[i-1][0],z-o.p[i-1][1]):0)}

  for(let i=1;i<o.p.length;i++)for(let dir of o.direction?[o.direction]:[1,-1]){
   const a=o.p[dir>0?i-1:i],b=o.p[dir>0?i:i-1],len=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(len<.01)continue
   const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
   const station=o.taper?o.stations[i-1]:0;const offsets=o.sets[dir].tracks
   const e={a,b,len,dx,dz,station,offsets,o,dir,stop:lights.get(approachKey(...b,dx,dz)),limit:o.limit}
   if(!from.has(a.join()))from.set(a.join(),[])
   e.bay=parking.bay(e);from.get(a.join()).push(e);edges.push(e)
  }
 }
 for(const e of edges){
  let score=-.78
  for(let n of from.get(e.b.join())||[]){
   let q=e.dx*n.dx+e.dz*n.dz
   if(q<-.78||n.b.join()===e.a.join())continue
   if(n.o.n===e.o.n)q+=.18
   if(e.o.ring&&n.o.ring)q+=2
   if(q>score){e.next=n;score=q}
  }
 }
 for(const e of edges){
  const o=e.o,sets=o.sets
  if(e.len<95||e.stop||o.direction||o.ring||o.taper||o.k!=='m'||
     sets[e.dir].count!==1||sets[-e.dir]?.count!==1||
     o.passing==='no'||(e.dir>0?o.passing==='backward'||o.passingForward==='no':
                                      o.passing==='forward'||o.passingBackward==='no'))continue
  if(paths.some(([x,z])=>{
   const dx=x-e.a[0],dz=z-e.a[1],s=dx*e.dx+dz*e.dz
   return s>0&&s<e.len&&Math.abs(dx*e.dz-dz*e.dx)<o.width/2+5
  }))continue
  e.oppositePass=true
 }
 // Choose a legal exit in advance, retaining the chosen lane up to the bend.
 function plan(c){
  let e=c.e
  if(e.planned||!e.next)return
  if(e.o.ring){
   const exit=(from.get(e.b.join())||[]).find(q=>!q.o.ring&&q.next&&q.dx*e.dx+q.dz*e.dz>-.55)
   if(exit&&(Math.random()<.54||(c.passed||0)>=2)){c.e={...e,next:exit,planned:true};c.passed=0}
   else if(exit)c.passed=(c.passed||0)+1
   return
  }
  if(c.vetra&&(c.merge||c.vetra.fast||c.track||c.vetra.hold>0||c.vetra.pass)||Math.random()>.43)return
  let chain=[],distance=-c.s,route=e.o
  for(let n=e;n&&n.o===route&&distance<65;n=n.next){
   chain.push(n);distance+=n.len
   if(distance<11)continue
   const set=laneSet(route,n.dir)
   let exits=(from.get(n.b.join())||[]).filter(q=>q!==n.next&&q.next&&q.o!==route&&!q.o.ring)
   for(let q of exits){
    let cross=n.dx*q.dz-n.dz*q.dx
    if(Math.abs(cross)<.69||q.len<1||n.dx*q.dx+n.dz*q.dz<-.72)continue
    let side=Math.sign(cross),idx=side>0?set.count-1:0
    if(set.count>1&&!set.list[idx]?.includes(side>0?'right':'left'))continue
    if(q.b.join()===n.a.join())continue
    let next=q
    for(let j=chain.length-1;j>=0;j--){
     let n=chain[j],off=set.offset(idx)
     next={...n,offsets:[off,off],next,planned:true,turnLane:side}
    }
    c.e=next;return
   }
  }
 }
 function locate(c){
  let {e,s}=c,n=e.next||e
  const dot=e.dx*n.dx+e.dz*n.dz,turn=dot<.8&&n!==e
  const reach=turn?Math.min(e.len*.85,8):Math.min(e.len,13)
  let t=clip(1-(e.len-s)/reach,0,1),k=t*t*(3-2*t)
  let [u,v]=lanePoint(e,s,c.track),[x,z]=lanePoint(e,e.len,c.track),[tx,tz]=lanePoint(n,0,c.track)
  c.x=u+(tx-x)*k;c.z=v+(tz-z)*k
  c.angle=Math.atan2(e.dx*(1-k)+n.dx*k,e.dz*(1-k)+n.dz*k)
  if(turn&&t>0){
   const lead=Math.min(n.len*.45,6),[ax,az]=lanePoint(e,e.len-reach,c.track),[bx,bz]=lanePoint(n,lead,c.track)
   const len=.51*Math.hypot(bx-ax,bz-az),f=1-t
   const axis=(a,b,d,g)=>a*f*f*f+3*(a+len*d)*f*f*t+3*(b-len*g)*f*t*t+b*t*t*t
   const tangent=(a,b,d,g)=>len*(f*f*d+t*t*g)+2*t*f*(b-a-len*(d+g))
   c.x=axis(ax,bx,e.dx,n.dx);c.z=axis(az,bz,e.dz,n.dz)
   c.angle=Math.atan2(tangent(ax,bx,e.dx,n.dx),tangent(az,bz,e.dz,n.dz))
   c.advance=lead
   c.indicator=Math.sign(e.dx*n.dz-e.dz*n.dx)
  }
 }

const grid=new Map()
 for(const e of edges)if(e.next&&e.len>7){
  const k=Math.floor(e.a[0]/200)*10000+Math.floor(e.a[1]/200)
  if(!grid.has(k))grid.set(k,[]);grid.get(k).push(e)
 }
 const visit=vetra.visitor()
 const approaches=edges.filter(e=>e.next&&e.len>10&&e.o.k==='m'&&!e.stop&&!e.o.ring&&!e.o.taper&&e.limit>=8)
 const signalPoints=edges.filter(e=>e.stop).map(e=>e.b)
 function lightsNear(x,z){return signalPoints.some(([u,v])=>(x-u)**2+(z-v)**2<32**2)}
 const rescue=require('../emergency/rescue.cjs')(edges,lanePoint)
 function density(minutes){
  const m=(minutes%1440+1440)%1440
  if(m<330||m>=1230)return 9
  if(m<420)return Math.round(15+14*(m-330)/90)
  if(m<540)return 36
  if(m<690)return 22
  if(m<840)return 26
  if(m<960)return Math.round(23+10*(m-840)/120)
  if(m<1080)return 36
  return Math.round(28-16*(m-1080)/150)
 }
 function tick(players,time,dt,beep,minutes=480){
  env.elapsed=time
  if(!players.length){cars.length=0;rescue(cars,players,time,dt,()=>Infinity);return cars}
  const dist=c=>{let best=Infinity;for(const p of players)best=Math.min(best,(p.x-c.x)**2+(p.y-c.z)**2);return Math.sqrt(best)}
  const guest=visit(dt,cars,players,approaches,locate)
  if(guest){guest.id=++serial;cars.push(guest)}
  spawn-=dt
  if(spawn<=0){
   spawn=.8
   const goal=Math.round(density(minutes)*.75)
   for(const p of players){
    const x=Math.floor(p.x/200),z=Math.floor(p.y/200)
    let added=0
    let count=cars.filter(c=>Math.hypot(c.x-p.x,c.z-p.y)<195).length
    if(count>goal){
     const idx=cars.findIndex(c=>!c.vetra&&!c.park&&!c.wreck&&dist(c)>162&&Math.hypot(c.x-p.x,c.z-p.y)<195)
     if(idx>=0)cars.splice(idx,1)
    }
    if(count>=goal||cars.length>=180)continue
    const near=[]
    for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++)for(const e of grid.get(i*10000+j)||[])if(Math.hypot(e.a[0]-p.x,e.a[1]-p.y)<210+e.len)near.push(e)
    for(let i=0;near.length&&i<180&&added<6&&count<goal&&cars.length<180;i++){
     const e=near[Math.floor(Math.random()*near.length)]
     if(e.o.k!=='m'&&Math.random()<.66)continue
     const c={id:++serial,e,s:Math.random()*e.len,v:0,track:Math.random()<.38?1:0,i:serial%5,indicator:0}
     if(serial%6===0)c.i=5
     plan(c);locate(c)
     if(c.e.stop&&c.e.len-c.s<c.e.stop+4||dist(c)<158||Math.hypot(c.x-p.x,c.z-p.y)>194||cars.some(q=>Math.hypot(c.x-q.x,c.z-q.z)<15))continue
     if((c.x-p.x)*e.dx+(c.z-p.y)*e.dz>0&&Math.random()<.78)continue
     if(cars.some(q=>q.vetra?.pass&&vetra.oncomingSpawn(q,c)))continue
     c.v=e.stop&&e.len-c.s<32?0:e.limit*.8
     cars.push(c);count++;added++
    }
   }

  }
  const activeWalkers=[]
  for(const [u,v,dx,dz,half,signal] of paths){
   const {time:t,side,duration}=controller.walk(time,u,v,half,signal)
   if(t<=0||t>=duration)continue
   const off=side*(t/duration*2-1)*half
   activeWalkers.push([u-dz*off,v+dx*off])
  }
  const services=[...(cars.tows||[]),...(cars.patrols||[])].map(q=>({x:q[1],z:q[2],angle:q[3],v:typeof q[4]==='boolean'?q[6]:q[4]}))
  const wrecks=cars.filter(q=>q.wreck)
  const incidents=services.length||wrecks.length
  for(const c of cars)c.turn=c.wreck?null:nextTurn(c)
  for(let i=cars.length-1;i>=0;i--){
   let c=cars[i],e=c.e,target=e.limit*[.86,.94,1,.97,1.13,.91,1,.98,1.24,1][(c.id||0)%10]
   if(c.wreck){
    if(c.cleared||dist(c)>235)cars.splice(i,1)
    continue
   }
   if(c.park&&dist(c)>235){cars.splice(i,1);continue}
   if(!c.vetra&&(c.park||e.bay)&&parking.move(c,time,dt,cars,players,services,activeWalkers))continue
   if(c.ut){if(detour.turn(c,dt))plan(c);continue}
   const nearbyIncident=q=>{
    const x=q.x-c.x,z=q.z-c.z
    const ahead=x*e.dx+z*e.dz
    return ahead> -12&&ahead<72&&Math.abs(x*e.dz-z*e.dx)<(e.o.width??7)/2+4
   }
   const obstacles=c.vetra?services.some(nearbyIncident)||wrecks.some(nearbyIncident):incidents
   if(c.vetra)target=vetra.pace(c,obstacles)
   let giveWay=0
   if(!c.merge&&!c.turn&&!c.overtake&&!e.o.ring)for(const [,x,z,a,responding] of cars.patrols||[]){
    if(!responding||Math.sin(a)*e.dx+Math.cos(a)*e.dz<.8)continue
    const behind=(c.x-x)*e.dx+(c.z-z)*e.dz,across=(c.x-x)*e.dz-(c.z-z)*e.dx
    if(behind< -6||behind>39||Math.abs(across)>5.4)continue
    const side=e.o.sets[e.dir].count>1&&e.offsets[c.track]===Math.min(...e.offsets)?1:-1
    const free=(x,z)=>Math.abs((x-c.x)*e.dx+(z-c.z)*e.dz)>5.7||Math.abs((x-c.x)*e.dz-(z-c.z)*e.dx-side*.85)>2.05
    if(cars.every(q=>q===c||free(q.x,q.z))&&players.every(q=>free(q.x,q.y))&&activeWalkers.every(([u,v])=>free(u,v)))giveWay=side*.85
    target=Math.min(target,Math.max(3.2,e.limit*.55))
    break
   }
   if(c.i>=6)target=Math.min(target,11.5)
   if(e.o.ring)target=Math.min(target,6.6)
   if(!c.vetra&&e.next&&e.dx*e.next.dx+e.dz*e.next.dz<.8)target=Math.min(target,Math.sqrt(9+6*Math.max(0,e.len-c.s-9)))
   let blocked=false,room=Infinity,red=false,queued=false
   c.indicator=0
   let gap=e.len-c.s
   for(let n=e;n&&gap<(c.vetra?105:55);n=n.next){
    if(!c.vetra&&n.next&&n.dx*n.next.dx+n.dz*n.next.dz<.8)target=Math.min(target,Math.sqrt(9+6*Math.max(0,gap-9)))
    if(n.stop&&vehiclePhase(n.dx,n,c.track)!==2&&gap>n.stop+3.8){
     red=true;room=Math.min(room,gap-n.stop-(c.i===7?7.4:4.25))
     target=Math.min(target,Math.sqrt(5.2*Math.max(0,room)))
    }
    if(!n.next)break
    if(!c.indicator&&gap<Math.max(24,c.v*2.7)){
     const bend=n.dx*n.next.dz-n.dz*n.next.dx
     if(Math.abs(bend)>.47&&(n.o!==n.next.o||n.planned))c.indicator=Math.sign(bend)
    }
    gap+=n.next.len
   }
   let yielding=false
   if(c.turn?.bend<0&&c.turn.d>=9.25){
    const {e:a,d}=c.turn
    const playerRight=players.some(car=>car.indicator===1&&Math.cos(car.a)*a.dx+Math.sin(car.a)*a.dz<-.65&&
     Math.hypot(car.x-a.b[0],car.y-a.b[1])<23&&(car.x-a.b[0])*a.dx+(car.y-a.b[1])*a.dz>0)
    const hold=crossing(c,cars,players,services,vehiclePhase)
    if(hold||playerRight||cars.some(b=>opposingRight(c.turn,b.turn)&&b.turn.d<Math.max(14,b.v*3))){
     yielding=true;room=Math.min(room,d-(hold||9.4));target=Math.min(target,Math.sqrt(6*Math.max(0,room)))
    }
   }
   c.push=0;c.reverse=0
   let blocker=null
   if(c.vetra&&c.merge)vetra.guard(c,cars,players,services,activeWalkers,time)
   if(c.vetra&&(e.oppositePass||c.vetra.pass)){
    const clear=!red&&!yielding&&!obstacles&&!(c.vetra.hold>0)
    vetra.oppositePass(c,cars,players,activeWalkers,target,time,clear)
   }
   if(!red&&!yielding&&!obstacles&&!(c.vetra?.hold>0)&&!c.vetra?.pass)passMoving331(c,cars,players,services,activeWalkers,time,target)
   if(obstacles&&!yielding&&!red&&!c.vetra?.pass&&!c.merge&&!c.overtake&&!c.turn&&!e.o.ring){
    const road=e.planned?{...e,offsets:e.o.sets[e.dir].tracks}:e
    const lane=e.planned&&Math.abs(road.offsets[1]-e.offsets[0])<.1?1:e.planned?0:c.track
    const info=detour.scan(c,road,lane,cars,players,activeWalkers,services)
    if(info&&info.nearest<32){
     const {shift,nearest,busy,blocked:closed,canTurn}=info
     if(closed||busy&&services.some(q=>q.v<.7&&Math.hypot(q.x-c.x,q.z-c.z)<22)){
      room=Math.min(room,Math.max(0,nearest-10))
      target=Math.min(target,Math.sqrt(6*room))
      const reverse=canTurn&&(from.get(e.b.join())||[]).find(q=>q.b.join()===e.a.join())
      if(reverse&&c.i<6&&c.v<.5&&nearest<15&&detour.signal(c,-1,time)){
       c.track=lane;detour.start(c,road,reverse,reverse.offsets[0]>reverse.offsets[1]?0:1);continue
      }
     }else if(!busy&&nearest>4.8&&(!info.opposite||e.len-c.s>nearest+12&&!e.stop)){
      target=Math.min(target,6)
      if(detour.signal(c,-Math.sign(shift),time)){
       if(e.planned)c.e=e={...road,turnLane:0}
       c.merge={shift,run:0,len:Math.max(5.5,Math.min(11,nearest-2))}
       if(info.opposite)c.overtake={e,until:c.s+nearest+7,shift}
       else c.track=1-lane
       c.signal=-Math.sign(shift);c.changing=time+1.6
      }
     }
    }
   }
   function brake(x,z,player=false,extra=0,lead=0){
    let u=x-c.x,v=z-c.z,d=u*e.dx+v*e.dz
    const vetraPass=c.vetra?.pass
    if(vetraPass&&d>0){
     const across=u*e.dz-v*e.dx
     const laneAhead=(vetraPass.returning?0:vetraPass.shift)-vetraPass.offset
     if(Math.abs(across-laneAhead)<2.35){
      room=Math.min(room,d-extra-5.8)
      const speed=player?player.v*(Math.cos(player.a)*e.dx+Math.sin(player.a)*e.dz):lead
      target=Math.min(target,Math.sqrt(Math.max(0,speed)**2+7*Math.max(0,d-extra-5.8)))
     }
    }
    if(c.vetra&&c.merge&&d>0&&Math.abs(u*e.dz-v*e.dx-c.merge.shift*(1-(c.merge.k||0)))<2.35){
     room=Math.min(room,d-extra-5.8)
     target=Math.min(target,Math.sqrt(8*Math.max(0,room)))
    }
    if(!c.vetra&&c.merge&&d>2.3&&Math.abs(u*e.dz-v*e.dx-c.merge.shift*(1-(c.merge.k||0)))>2.2)return
    if(d>0&&d<(c.vetra?80:40)&&Math.abs(u*e.dz-v*e.dx)<(c.vetra?2.35:2.13)){
     if(player&&d<10){
      blocked=true
      if(!c.vetra&&!red&&!e.stop&&!e.o.ring&&!c.turn&&Math.abs(player.v)<2.3&&d<9.5&&
         !lightsNear(player.x,player.y)){
       blocker=player
       if(c.blockId===player.id&&c.impatient>3.1&&pass(c,player,cars,players,activeWalkers,time,dt)){
        c.impatient=Math.min(c.impatient,8)
       }else if(c.blockId===player.id&&c.impatient>9&&c.impatient<15){
        c.push=c.pushSide
        room=Math.min(room,d-2.7)
        target=Math.min(target,3.8)
        return
       }
      }
     }
     d-=extra+(c.i===7?3:c.i===6?.6:0)
     room=Math.min(room,d-5.3)
     // A moving lead vehicle has its own stopping distance. Keep room to
     // brake in the current lane until the coupe is fully alongside.
     if(c.vetra){
      if(player)lead=player.v*(Math.cos(player.a)*e.dx+Math.sin(player.a)*e.dz)
      const closing=Math.max(0,lead||0)
      target=Math.min(target,Math.max(0,(d-6)*1.15),Math.sqrt(closing**2+7*Math.max(0,room)))
     }else target=Math.min(target,Math.max(0,(d-6)*1.15),Math.sqrt(6.6*Math.max(0,room)))
    }
   }
   for(const [,x,z] of cars.tows||[])brake(x,z)
   for(const [,x,z] of cars.patrols||[])brake(x,z)
   for(const car of players)brake(car.x,car.y,car)
   for(let b of cars)if(b!==c){
    if(!c.vetra&&b.wreck&&b.v<.6&&!red&&!e.stop&&!c.turn&&!e.o.ring&&!c.overtake&&!c.merge&&e.o.sets[e.dir].count===1){
     const x=b.x-c.x,z=b.z-c.z,d=x*e.dx+z*e.dz
     if(d>0&&d<10&&Math.abs(x*e.dz-z*e.dx)<1.94&&c.v<.6)
      pass(c,{x:b.x,y:b.z},cars,players,activeWalkers,time,dt)
    }
    const was=room
    brake(b.x,b.z,false,b.i===7?3:b.i===6?.6:0,c.vetra&&!b.wreck?b.v*(e.dx*b.e.dx+e.dz*b.e.dz):0)
    if(b.trailer)for(const l of [2,6,10]){
     const tr=b.trailer
     brake(tr.x-l*Math.sin(tr.a),tr.z-l*Math.cos(tr.a))
    }
    if(room<was&&room<4&&b.v<.7)queued=true
    if(!e.o.ring&&e.next?.o.ring&&b.e.o.ring&&Math.hypot(b.x-e.b[0],b.z-e.b[1])<10&&e.len-c.s>3){
     room=Math.min(room,e.len-c.s-4);target=Math.min(target,Math.sqrt(Math.max(0,5*room)))
    }
   }
   if(blocker&&(!queued||c.push)&&!red){
    if(c.blockId!==blocker.id){
     c.blockId=blocker.id;c.impatient=0
     c.pushSide=(blocker.x-c.x)*e.dz-(blocker.y-c.z)*e.dx>.25?1:-1
    }
    if(c.v<.7||c.push)c.impatient+=dt
    if(c.impatient>=15)c.impatient=0
   }else{c.signaled=0;c.impatient=0;c.blockId=null;c.push=0}
   // Exclude time spent waiting for signals. Remove the blocker before its queue.
   c.stalled=yielding||c.v>.6?0:(c.stalled||0)+(red?0:dt)
   if(!red&&!blocker&&c.stalled>14&&cars.some(b=>{
    if(b===c||b.v>1||b.wreck)return false
    const x=c.x-b.x,z=c.z-b.z,d=x*b.e.dx+z*b.e.dz
    return d>0&&d<13&&Math.abs(x*b.e.dz-z*b.e.dx)<2
   })){cars.splice(i,1);spawn=Math.max(spawn,3);continue}
   c.jam=!yielding&&queued&&c.v<.55?(c.jam||0)+(red?0:dt):0
   if(!red&&c.jam>18+c.i*2&&dist(c)>14&&cars.filter(b=>b.v<1&&Math.hypot(b.x-c.x,b.z-c.z)<32).length>=4){
    cars.splice(i,1);spawn=Math.max(spawn,4);continue
   }
   for(let [u,v] of activeWalkers)brake(u,v)
   c.wait=blocked&&c.v<.7?(c.wait||0)+dt:0
   if(c.wait>2.5&&time>lastHorn){beep(c.x,c.z);lastHorn=time+6;c.wait=0}
   if(c.hit>env.elapsed)target=0
   if(c.reverse)c.indicator=c.indicator||c.signal
   if(c.vetra?.pass&&!c.vetra.pass.returning){
    const remaining=e.len-c.s-14
    room=Math.min(room,remaining)
    target=Math.min(target,Math.sqrt(9*Math.max(0,remaining)))
   }
   if(c.overtake||c.merge&&!c.merge.rolling)target=Math.min(target,c.merge?4.5:6.5)
   const sport=c.vetra?.fast&&!obstacles
   const desired=clip((target-c.v)*(c.vetra?1.2:2),c.vetra?-8:-6.8,sport?5.5:2.4)
   c.acc=(c.acc||0)+clip(desired-(c.acc||0),-14*dt,(sport?10:8)*dt)
   c.v=Math.max(0,c.v+c.acc*dt)
   if(!target&&c.v<.4)c.v=0
   const travel=Math.min(c.v*dt,Math.max(0,room))
   if(travel<c.v*dt){c.v=0;c.acc=0}
   if(c.vetra?.hold>0){
    c.vetra.hold-=travel
    if(c.vetra.hold<=0&&c.track)c.back331=true
   }
   c.s+=travel-c.reverse
   while(c.e&&c.s>=c.e.len){c.s+= (c.advance||0)-c.e.len;c.advance=0;c.e=c.e.next;if(c.e)plan(c)}
   if(!c.e||dist(c)>235){cars.splice(i,1);continue}
   const px=c.x,pz=c.z,old=c.angle
   locate(c)
   const dx=Math.sin(c.angle),dz=Math.cos(c.angle)
   if(c.vetra?.pass)vetra.steerPass(c,travel,time,dt)
   if(c.overtake){
    const o=c.overtake
    if(o.e!==c.e||c.s>=o.until){
     c.merge={shift:-o.shift,run:0,len:9};c.overtake=null;c.signal=1;c.changing=time+1.9
    }else{
     c.x+=dz*o.shift;c.z-=dx*o.shift
    }
   }
   if(c.merge){
    const m=c.merge
    m.run+=travel
    const f=Math.min(1,m.run/m.len)
    m.k=f*f*(3-2*f)
    c.x-=dz*m.shift*(1-m.k);c.z+=dx*m.shift*(1-m.k)
    c.indicator=-Math.sign(m.shift)
    if(f===1)c.merge=null
   }
   c.yieldOffset=(c.yieldOffset||0)+clip(giveWay-(c.yieldOffset||0),-dt*1.25,dt*1.25)
   c.x+=dz*c.yieldOffset;c.z-=dx*c.yieldOffset
   const error=(c.x-px)*dz-(c.z-pz)*dx
   const maxSide=Math.min(dt*4,travel*.88+c.reverse*.23+dt*.08)
   const lateral=c.reverse?-c.indicator*c.reverse*.15:clip(error,-maxSide,maxSide)
   const correction=lateral-error+(c.shove||0)*dt
   c.shove=(c.shove||0)*Math.exp(-dt*4)
   c.x+=dz*correction;c.z-=dx*correction
   const yaw=c.angle-old+clip(Math.atan2(c.reverse?-lateral:lateral,Math.max(.025,travel+c.reverse)),-.61,.61)
   c.angle=old+clip(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-dt*1.6,dt*1.6)
   if(c.changing>time)c.indicator=c.signal

  }
  chain(cars,time,dt)
  for(const c of cars)if(c.i===6){
   const x=c.x-1.6*Math.sin(c.angle),z=c.z-1.6*Math.cos(c.angle),tr=c.trailer
   const a=tr?Math.atan2(x-tr.x+8.8*Math.sin(tr.a),z-tr.z+8.8*Math.cos(tr.a)):c.angle
   c.trailer={x,z,a}
  }
  rescue(cars,players,time,dt,dist,activeWalkers,vehiclePhase)
  return cars
 }
 tick.summonVetra=(player,players)=>{
  const current=cars.findIndex(c=>c.vetra)
  if(current>=0&&players.some(p=>Math.hypot(cars[current].x-p.x,cars[current].z-p.y)<145))return 'active'
  if(current<0&&cars.length>=180)return 'busy'
  const guest=vetra.summon(player,players,cars,edges,locate,vehiclePhase)
  if(!guest)return 'noRoad'
  guest.id=++serial
  if(current>=0)cars[current]=guest
  else cars.push(guest)
  return 'spawned'
 }
 return tick
}