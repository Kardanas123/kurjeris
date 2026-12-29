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
// Follow a look-ahead point with bounded curvature. Route distance and
// lateral displacement both advance only while the wheels are moving.
function approach(p,r,leaving,dt,bodies,phase=()=>2){
 const row=r.path.findLast(q=>q.start<=p.d)||r.path[0],e=row.e
 const a=r.at(p.d),b=r.at(p.d+2)
 const angle=Math.atan2(b.x-a.x,b.z-a.z),dx=Math.sin(angle),dz=Math.cos(angle)
 const local=(p.x-a.x)*dz-(p.z-a.z)*dx
 const lane=e.offsets[0]-e.offsets[1]
 const multi=e.o.sets[e.dir]?.count>1&&Math.abs(lane)>2.45
 const remain=leaving?r.end-p.d:p.park.road-p.d
 const parking=!leaving&&remain<16
 let limit=Math.min(leaving?13:17,(e.limit||12)*(leaving?1:1.12)),red=Infinity
 for(const q of r.path){
  if(q.start>p.d+58)break
  const gap=q.start+q.e.len-p.d
  if(gap<0)continue
  if(q.e.stop&&gap>q.e.stop+3.8&&phase(q.e.dx,q.e)!==2)red=Math.min(red,gap-q.e.stop-4.25)
  if(gap<13&&(q.e.o.ring||q.e.next&&q.e.dx*q.e.next.dx+q.e.dz*q.e.next.dz<.82))limit=Math.min(limit,5.5)
 }
 const nearby=[]
 for(const q of bodies){
  const x=q.x-a.x,z=q.z-a.z,s=x*dx+z*dz,h=x*dz-z*dx
  if(s< -42||s>60)continue
  const dot=Math.abs(q.dx*dx+q.dz*dz),cross=Math.abs(q.dx*dz-q.dz*dx)
  nearby.push({s,h,length:q.l*dot+q.w*cross,width:q.w*dot+q.l*cross,v:Math.abs(q.v)})
 }
 const clear=off=>!nearby.some(q=>q.s> -q.length-5-q.v*1.25&&q.s<q.length+17+q.v&&Math.abs(q.h-off)<q.width+1.15)
 const ahead=off=>nearby.reduce((gap,q)=>q.s>0&&Math.abs(q.h-off)<q.width+1.09?Math.min(gap,q.s-q.length-3.1):gap,Infinity)
 const jam=ahead(local)
 p.red=red<Math.min(38,remain)
 p.waitTime=!p.red&&jam<12&&p.v<2?(p.waitTime||0)+dt:0
 let goal=p.offsetGoal||0
 if(p.red||e.o.ring){
  goal=multi&&Math.abs(local-lane)<1.6?lane:0
 }else if(parking){
  goal=p.park.side
 }else if(jam<26&&multi&&clear(Math.abs(local)<1.6?lane:0)){
  goal=Math.abs(local)<1.6?lane:0
 }else if(!leaving&&p.waitTime>2.8&&remain<65&&clear(-3.45)){
  goal=-3.45
 }else if(goal!==0&&clear(0)&&Math.abs(local-goal)<.55){
  goal=0
 }else if(goal>0&&!multi)goal=0
 p.offsetGoal=goal
 p.hazard=goal< -2.6&&!parking&&!leaving
 p.signal=p.hazard?2:Math.abs(goal-local)>.48?-Math.sign(goal-local):0
 if(p.hazard||parking||Math.abs(local)>2&&!multi)limit=Math.min(limit,3.8)
 const changing=Math.abs(goal-local)>.45&&clear(goal)
 // Leave steering room while checking a blocked lane. No sideways
 // translation is possible once stopped bumper-to-bumper.
 const reserve=!parking&&!leaving&&!p.hazard&&jam<26&&remain<65&&nearby.some(q=>q.s>0&&q.s<30&&q.v<1)?5.5:0
 const obstacle=changing?ahead(goal):jam-reserve
 const room=Math.max(0,Math.min(remain,red,obstacle))
 const target=Math.min(limit,Math.sqrt(6.6*room))
 p.v=Math.min(p.v+3.6*dt,Math.max(target,p.v-7*dt))
 const travel=Math.min(p.v*dt,room)
 if(travel<.0001){p.v=0;return}
 const look=Math.min(8,3.55+p.v*.32)
 const to=r.at(Math.min(r.end,p.d+look)),next=r.at(Math.min(r.end,p.d+look+1))
 const yaw=Math.hypot(next.x-to.x,next.z-to.z)>.1?Math.atan2(next.x-to.x,next.z-to.z):angle
 const tx=to.x+Math.cos(yaw)*goal-p.x,tz=to.z-Math.sin(yaw)*goal-p.z
 const error=Math.atan2(tx,tz)-p.angle
 const turn=Math.max(-.24,Math.min(.24,2*Math.sin(error)/Math.max(3,Math.hypot(tx,tz))))*travel
 const mid=p.angle+turn*.5
 p.x+=Math.sin(mid)*travel;p.z+=Math.cos(mid)*travel;p.angle+=turn
 p.d+=travel*Math.max(.2,Math.cos(mid-angle))
 p.offset=local+travel*Math.sin(mid-angle)
}
module.exports={traffic,safe,approach}
