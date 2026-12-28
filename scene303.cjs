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
const patrol=require('./patrol305.cjs')
function officer(u,t,dt,packets,cars,players,units){
 const r=u.originalRoad??=u.r,c=u.c
 const leaving=!!u.cargo
 const bodies=patrol.traffic(cars,players,units,packets,u)
 if(!u.officer){
  const a=r.at(u.d),b=r.at(u.d+2)
  const p={park:parking(r,c,true),d:u.d,v:0,...a,offset:0,angle:Math.atan2(b.x-a.x,b.z-a.z)}
  if(!patrol.safe(p,p,bodies))return false
  u.officer=p
 }
 const prev=u.officer,p={...prev}
 if(!p.arrived||leaving){
  if(!p.base)patrol.approach(p,r,leaving,dt,bodies)
  if(!leaving&&p.d>=p.park.road-.08&&!p.base){
   p.base={x:p.x,z:p.z,angle:p.angle}
  }
  if(p.base){
   p.v=0
   const k=leg(p,p.base,dt,leaving),a=p.base.angle
   p.angle=a+Math.atan2(Math.sin(p.park.angle-a),Math.cos(p.park.angle-a))*k
   if(k===1&&!leaving)p.arrived=t
   if(leaving&&!p.progress)p.base=null
  }
  if(patrol.safe(prev,p,bodies))u.officer=p
  else prev.v=0
 }
 const q=u.officer
 // If the exact parking spot is occupied, attend from the nearest safe position.
 if(!q.arrived&&Math.hypot(q.x-c.x,q.z-c.z)<13&&Math.hypot(q.x-prev.x,q.z-prev.z)<.003){
  q.wait=(q.wait||0)+dt
  if(q.wait>2){q.arrived=t;q.v=0}
 }else q.wait=0
 packets.push([c.id,q.x,q.z,q.angle,!q.arrived,!leaving,q.v])
 return q.arrived&&t-q.arrived>1
}
module.exports={parking,leg,officer}
