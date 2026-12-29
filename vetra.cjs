// One shared visitor. Times are simulation seconds, speeds are metres per second.
function visitor(random=Math.random){
 let remaining=45+random()*65,active=false
 return function visit(dt,cars,players,roads,locate){
  if(cars.some(c=>c.vetra)){active=true;return}
  if(active){remaining=180+random()*180;active=false}
  if(!players.length||cars.length>=180)return
  remaining-=dt
  if(remaining>0)return
  remaining=5
  const p=players[Math.floor(random()*players.length)]
  let best,score=-Infinity
  for(const e of roads){
   const u=p.x-e.a[0],w=p.y-e.a[1]
   const ahead=u*e.dx+w*e.dz,side=Math.abs(u*e.dz-w*e.dx)
   if(side>88||ahead<118||ahead>e.len+218)continue
   const s=Math.min(e.len-3,Math.max(3,ahead-161))
   const c={e,s,v:e.limit*.85,track:0,i:0,indicator:0}
   locate(c)
   if(Math.hypot(c.x-p.x,c.z-p.y)>218||players.some(q=>Math.hypot(c.x-q.x,c.z-q.y)<146)||
      cars.some(q=>Math.hypot(c.x-q.x,c.z-q.z)<16))continue
   const aligned=Math.cos(p.a)*e.dx+Math.sin(p.a)*e.dz>.94
   const rank=(aligned&&side<10?70:0)+(e.offsets[0]-e.offsets[1]>2.6?25:0)-side+random()*22
   if(rank>score){best=c;score=rank}
  }
  if(best){
   active=true;best.vetra={fast:random()<.58,left:10+random()*12}
   return best
  }
 }
}
function pace(c,dt,incidents){
 const state=c.vetra,e=c.e
 state.left-=dt
 if(state.left<=0){
  state.fast=!state.fast
  state.left=state.fast?7+Math.random()*7:14+Math.random()*18
 }
 if(!state.fast||incidents||e.o.k!=='m'||e.o.ring||e.o.taper||e.planned||c.turn)return e.limit*.97
 let target=Math.min(23,e.limit*1.58)
 // Start easing off before the end of a straight, even across short map segments.
 for(let n=e,d=e.len-c.s;d<95;n=n.next,d+=n.len){
  const q=n.next
  if(n.stop||!q||q.o.ring||q.o.taper||q.o.k!=='m'||q.limit<e.limit||n.dx*q.dx+n.dz*q.dz<.965){
   target=Math.min(target,Math.sqrt(Math.min(12,e.limit)**2+6*Math.max(0,d-15)))
   break
  }
 }
 return target
}

// Reverse the initial part of a lane change if the destination closes.
// Mirroring the smoothstep progress preserves the current lateral position.
function guard(c,cars,players,services,walkers,time){
 const m=c.merge
 if(!m?.rolling||m.returning||m.k>=.5)return
 const {dx,dz}=c.e
 let danger=false,homeFree=true
 function check(x,z,v){
  const u=x-c.x,w=z-c.z,s=dx*u+dz*w,h=dz*u-dx*w
  if(s< -12-Math.max(0,v-c.v)*1.6||s>10+Math.max(0,c.v-v)*1.6)return
  if(Math.abs(h-m.shift*(1-m.k))<2.1)danger=true
  if(Math.abs(h+m.shift*m.k)<2.1)homeFree=false
 }
 for(const q of cars)if(q!==c)check(q.x,q.z,q.v)
 for(const q of players)check(q.x,q.y,q.v)
 for(const q of services)check(q.x,q.z,q.v)
 for(const [x,z] of walkers)check(x,z,0)
 if(!danger||!homeFree)return
 m.returning=true;m.run=m.len-m.run;m.k=1-m.k;m.shift=-m.shift
 c.track=1-c.track;c.back331=!!c.track
 c.signal=-Math.sign(m.shift);c.changing=time+1;c.cool331=time+4
}
// Prefer a through lane that actually reaches the caller, including across
// short street segments. A nearby parallel road may lead away from them.
function summon(p,players,cars,edges,locate,lanePoint){
 let best,score=Infinity
 for(const e of edges){
  if(!e.next||e.len<9||e.o.ring||e.o.taper||e.limit<8)continue
  const u=p.x-e.a[0],w=p.y-e.a[1],ahead=u*e.dx+w*e.dz
  if(ahead<35||ahead>e.len+110||Math.abs(u*e.dz-w*e.dx)>45)continue
  const s=Math.max(3,Math.min(e.len-4,ahead-75))
  if(e.stop&&e.len-s<e.stop+22)continue
  const dual=e.offsets[0]-e.offsets[1]>=2.6
  const c={e,s,track:dual?1:0,i:0,indicator:0,v:Math.min(14,e.limit),vetra:{left:22,fast:true}}
  locate(c)
  const distance=Math.hypot(c.x-p.x,c.z-p.y)
  if(distance<40||distance>110)continue
  for(let n=e,d=-s;n&&d<140;d+=n.len,n=n.next){
   const t=Math.max(0,Math.min(n.len,(p.x-n.a[0])*n.dx+(p.y-n.a[1])*n.dz))
   if(d+t<30)continue
   const gap=Math.hypot(n.a[0]+t*n.dx-p.x,n.a[1]+t*n.dz-p.y)
   if(gap>Math.max(14,n.o.width/2+6))continue
   const alignment=Math.cos(p.a)*n.dx+Math.sin(p.a)*n.dz
   const rank=gap+Math.abs(distance-75)*.18+(1-alignment)*15+(dual?0:4)+(e.stop?8:0)
   if(rank>=score)continue
   const gapToLane=i=>{
    const [x,z]=lanePoint(n,t,i)
    return Math.hypot(x-p.x,z-p.y)
   }
   const candidate={...c,track:dual&&gapToLane(1)>=gapToLane(0)?1:0}
   locate(candidate)
   const {x,z}=candidate
   if(players.some(q=>Math.hypot(q.x-x,q.y-z)<24)||cars.some(q=>Math.hypot(q.x-x,q.z-z)<18))continue
   if([...(cars.tows||[]),...(cars.patrols||[])].some(q=>Math.hypot(q[1]-x,q[2]-z)<20))continue
   candidate.vetra.hold=d+t+12
   best=candidate;score=rank
  }
 }
 return best
}
module.exports={visitor,pace,guard,summon}
