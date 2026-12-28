// Oriented vehicle footprints, in metres. Traffic headings are measured from +Z.
function traffic(cars,players,units,packets,self){
 const bodies=[]
 function add(x,z,a,l,w,v=0){
  bodies.push({x,z,dx:Math.sin(a),dz:Math.cos(a),l,w,v})
 }
 for(const q of cars){
  if(q.cleared)continue
  add(q.x,q.z,q.angle||0,[2.25,2.3,2,2.5,2.25,2.55,2.75,5.23][q.i]||2.4,q.i>=6?1.26:1,q.v)
  const tr=q.trailer
  if(tr)add(tr.x-4.55*Math.sin(tr.a),tr.z-4.55*Math.cos(tr.a),tr.a,5.8,1.26,q.v)
 }
 for(const p of players)add(p.x,p.y,Math.PI/2-(p.a||0),2.25,.95,p.v)
 for(const u of units){
  if(u!==self&&u.officer&&!packets.some(q=>q[0]===u.c.id)){
   const p=u.officer;add(p.x,p.z,p.angle,2.4,1,p.v)
  }
  if(!u.police||u.officer?.arrived)add(u.x,u.z,u.heading||0,3.8,1.28,u.v)
 }
 for(const [,x,z,a,,,v] of packets)add(x,z,a,2.4,1,v)
 return bodies
}
function overlaps(x,z,a,b){
 const u=b.x-x,w=b.z-z
 if(Math.abs(u)>10||Math.abs(w)>10)return false
 const dx=Math.sin(a),dz=Math.cos(a)
 function clear(ax,az){
  const first=2.41*Math.abs(ax*dx+az*dz)+1.03*Math.abs(ax*dz-az*dx)
  const second=b.l*Math.abs(ax*b.dx+az*b.dz)+b.w*Math.abs(ax*b.dz-az*b.dx)
  return Math.abs(ax*u+az*w)>first+second+.13
 }
 return !(clear(dx,dz)||clear(dz,-dx)||clear(b.dx,b.dz)||clear(b.dz,-b.dx))
}
function safe(from,to,bodies){
 const d=to.angle-from.angle,da=Math.atan2(Math.sin(d),Math.cos(d))
 const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.45),Math.ceil(Math.abs(da)/.14))
 for(const b of bodies){
  if(Math.abs(to.x-b.x)>11&&Math.abs(from.x-b.x)>11||Math.abs(to.z-b.z)>11&&Math.abs(from.z-b.z)>11)continue
  for(let i=1;i<=n;i++){
   const k=i/n
   if(overlaps(from.x+(to.x-from.x)*k,from.z+(to.z-from.z)*k,from.angle+da*k,b))return false
  }
 }
 return true
}
function approach(p,r,leaving,dt,bodies){
 const a=r.at(p.d),b=r.at(p.d+2),angle=Math.atan2(b.x-a.x,b.z-a.z)
 const dx=Math.sin(angle),dz=Math.cos(angle)
 let room=leaving?Infinity:Math.max(0,p.park.road-p.d),lane=0
 const nearby=[]
 for(const q of bodies){
  const x=q.x-a.x,z=q.z-a.z,s=x*dx+z*dz,h=x*dz-z*dx
  if(s< -24||s>75)continue
  const dot=Math.abs(q.dx*dx+q.dz*dz),cross=Math.abs(q.dx*dz-q.dz*dx)
  const length=q.l*dot+q.w*cross,width=q.w*dot+q.l*cross
  nearby.push({s,h,length,width,v:q.v})
  if(s>0&&Math.abs(h-p.offset)<width+1.23)room=Math.min(room,Math.max(0,s-length-3.2))
 }
 const blocked=nearby.some(q=>q.s> -q.length-4&&q.s<q.length+26&&Math.abs(q.h)<q.width+1.22)
 if(blocked){
  const edge=r.path.findLast(row=>row.start<=p.d)?.e
  const shift=edge?edge.offsets[0]-edge.offsets[1]:0
  const choices=[p.offsetGoal,shift,3.35,-3.35]
  for(const off of choices){
   if(!off||Math.abs(off)<2.5)continue
   if(nearby.some(q=>q.s> -q.length-5-Math.abs(q.v)*.7&&q.s<q.length+14+Math.abs(q.v)*3&&Math.abs(q.h-off)<q.width+1.23))continue
   lane=off;break
  }
 }
 const target=Math.min(leaving?12:17,Math.sqrt(9*room))
 p.v=Math.min(p.v+4*dt,Math.max(target,p.v-8*dt))
 const delta=Math.min(p.v*dt,room)
 p.d+=delta
 if(delta<.001)p.v=0
 p.offsetGoal=lane
 p.offset+=Math.max(-2.7*dt,Math.min(2.7*dt,lane-p.offset))
 const here=r.at(p.d)
 p.x=here.x+dz*p.offset;p.z=here.z-dx*p.offset;p.angle=angle
}
module.exports={traffic,safe,approach}
