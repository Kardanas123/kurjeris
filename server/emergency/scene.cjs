// Approach along the road, then take a short final leg to the disabled vehicle.
function parking(route,c,police){
 let best=Infinity,d=0
 for(let s=Math.max(-36,route.start);s<Math.min(route.end,36);s+=.75){
  const p=route.at(s),gap=Math.hypot(p.x-c.x,p.z-c.z)
  if(gap<best){best=gap;d=s}
 }
 const road=Math.max(route.start,d-(police?2:8))
 const a=route.at(road),b=route.at(road+1)
 const angle=Math.atan2(b.x-a.x,b.z-a.z)
 if(best<4.2)return {road,x:a.x+(police?-3.3*Math.cos(angle):0),z:a.z+(police?3.3*Math.sin(angle):0),angle}
 const near=route.at(d),nx=(c.x-near.x)/best,nz=(c.z-near.z)/best
 const offset=police?3.7:-2.3
 return {road,x:c.x-nx*3.4+nz*offset,z:c.z-nz*3.4-nx*offset,angle:Math.atan2(nx,nz)+(police?0:Math.PI)}
}
function leg(u,road,dt,back){
 const p=u.park
 const length=Math.hypot(p.x-road.x,p.z-road.z)
 u.progress=Math.max(0,Math.min(1,(u.progress||0)+(back?-1:1)*dt*2.7/Math.max(1,length)))
 const k=u.progress*u.progress*(3-2*u.progress)
 u.x=road.x+(p.x-road.x)*k;u.z=road.z+(p.z-road.z)*k
 return k
}
const patrol=require('../police/patrol.cjs')
function officer(u,t,dt,packets,cars,players,units,phase,walkers=[]){
 const r=u.originalRoad??=u.r,c=u.c
 const leaving=!!u.cargo
 const bodies=patrol.traffic(cars,players,units,packets,u)
 for(const [x,z] of walkers)bodies.push({x,z,dx:0,dz:1,l:.42,w:.42,v:1})
 if(!u.officer){
  const a=r.at(u.d),b=r.at(u.d+2)
  const p={park:parking(r,c,true),d:u.d,v:0,...a,offset:0,angle:Math.atan2(b.x-a.x,b.z-a.z)}
  const spot=r.at(p.park.road),next=r.at(p.park.road+1)
  const side=(c.x-spot.x)*(next.z-spot.z)-(c.z-spot.z)*(next.x-spot.x)
  p.park.side=side< -1.5?0:-3.45
  if(!patrol.safe(p,p,bodies))return false
  u.officer=p
 }
 const prev=u.officer,p={...prev}
 if(!p.arrived||leaving){
  patrol.approach(p,r,leaving,dt,bodies,phase)
  if(patrol.safe(prev,p,bodies))u.officer=p
  else {prev.v=0;prev.red=p.red;prev.waitTime=p.waitTime}
 }
 const q=u.officer
 const stopped=Math.hypot(q.x-prev.x,q.z-prev.z)<.003
 q.blocked=!q.arrived&&!q.red&&stopped?(prev.blocked||0)+dt:0
 if(!q.arrived&&!q.red&&(q.d>=q.park.road-.1||q.blocked>2&&Math.hypot(q.x-c.x,q.z-c.z)<13)){
  q.arrived=t;q.v=0;q.signal=0;q.blocked=0;q.offsetGoal=0
 }
 // Short presses also while crawling behind a same-lane vehicle.
 const dx=Math.sin(q.angle),dz=Math.cos(q.angle)
 const queue=!q.arrived&&!leaving&&!q.red&&q.v<9&&bodies.some(b=>{
  if(b.l<1||Math.abs(b.v)>6||dx*b.dx+dz*b.dz<.65)return false
  const x=b.x-q.x,z=b.z-q.z,ahead=x*dx+z*dz
  return ahead>0&&ahead<2.4+b.l+11&&Math.abs(x*dz-z*dx)<b.w+.68
 })
 q.queueTime=queue?(prev.queueTime||0)+dt:0
 if(!leaving||q.d<r.end-.1)packets.push([c.id,q.x,q.z,q.angle,!q.arrived,!leaving,q.v,q.blocked>.65||q.queueTime>.24,q.signal||0])
 return q.arrived&&t-q.arrived>1
}
module.exports={parking,leg,officer}
