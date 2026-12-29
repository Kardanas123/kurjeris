// Recovery routes follow the directed road graph, measured in metres from the incident.
module.exports=function rescue(edges,point){
 const detour=require('./detour304.cjs')
 const search=require('./reroute304.cjs')(edges,route,(...args)=>parking(...args))
 const bypass=require('./tow304.cjs')
 const {parking,leg,officer}=require('./scene303.cjs')
 const incoming=new Map(),units=new Map()
 for(const e of edges){
  const k=e.b.join()
  if(!incoming.has(k))incoming.set(k,[])
  incoming.get(k).push(e)
 }
 function route(c){
  let e=c.e,s=Math.max(0,Math.min(e.len,c.s+(c.x-e.a[0]-e.dx*c.s)*e.dx+(c.z-e.a[1]-e.dz*c.s)*e.dz))
  let path=[{e,start:-s}],start=-s,end=e.len-s
  for(let i=0;i<100&&start>-380;i++){
   const prev=(incoming.get(e.a.join())||[]).filter(n=>n.dx*e.dx+n.dz*e.dz>-.75)
   prev.sort((a,b)=>(b.dx-a.dx)*e.dx+(b.dz-a.dz)*e.dz)
   if(!prev.length)break
   e=prev[0];start-=e.len;path.unshift({e,start})
  }
  for(e=c.e.next;e&&end<1600&&path.length<650;e=e.next){path.push({e,start:end});end+=e.len}
  function at(d){
   const {e,start}=path.findLast(p=>p.start<=d)||path[0]
   const [x,z]=point(e,Math.max(0,Math.min(e.len,d-start)),0)
   return {x,z}
  }
  return {start,end,at,path}
 }
return function update(cars,players,t,dt,dist,walkers=[],phase=()=>2){
  const services=[...units.values(),...(cars.patrols||[]).map(([,x,z,,,v])=>({x,z,v}))]
  cars.tows=[];cars.patrols=[]
  if(!players.length){units.clear();return}
  for(const [id,u] of units)if(!u.cargo&&!cars.includes(u.c))units.delete(id)
  for(const c of cars){
   if(units.size>=6)break
   const w=c.wreck
   if(!w||c.cleared||units.has(c.id)||c.v>.6||!(w.minor?t-w.parked>2:t-w.born>3))continue
   let r=w.towRoute??=route(c)
   if(r.start> -25&&!w.checked){
    w.checked=true
    let best=28
    for(const e of edges){
     const x=c.x-e.a[0],z=c.z-e.a[1],s=Math.max(0,Math.min(e.len,x*e.dx+z*e.dz))
     const gap=Math.hypot(x-s*e.dx,z-s*e.dz)
     if(gap>=best)continue
     const candidate=route({e,s,x:c.x,z:c.z})
     if(candidate.start< -70){best=gap;r=w.towRoute=candidate}
    }
   }
   let d=Math.max(r.start,-185)
   while(d<-70&&dist(r.at(d))<100)d+=6
   if(d>=-70||dist(r.at(d))<100){
    // Short isolated roads: enter at the furthest reachable point.
    d=r.start
    if(d>-12||dist(r.at(d))<16){if(t-w.born>95)c.cleared=true;continue}
   }
   if([...units.values()].some(u=>Math.hypot(u.x-r.at(d).x,u.z-r.at(d).z)<12))continue
   units.set(c.id,{c,r,d,v:0,park:parking(r,c,false),police:!!w.goal||w.power>=28,...r.at(d)})
  }
  for(const [id,u] of units){
   const {r,c}=u
   if(u.cargo&&dist(u)>205){units.delete(id);continue}
   if(u.police&&!officer(u,t,dt,cars.patrols,cars,players,units.values(),phase,walkers))continue
   if(u.ut){
    if(detour.turn(u,dt)){
     const next=u.redirect
     u.r=next.r;u.d=next.d;u.park=next.park;u.redirect=null;u.v=0
    }
    cars.tows.push([id,u.x,u.z,u.angle,u.v,u.cargo||null,u.cargo?1:0,-1])
    continue
   }
   const a=r.at(u.d),b=r.at(u.d+3)
   const angle=Math.atan2(b.x-a.x,b.z-a.z),dx=Math.sin(angle),dz=Math.cos(angle)
   const stop=u.park.road
   if(u.cargo&&t-u.loaded>=4&&!u.progress)u.leave=true
   let room=u.leave?Infinity:Math.max(0,stop-u.d),limit=14
   for(const {e,start} of r.path){
    const gap=start+e.len-u.d
    if(gap<0)continue
    if(start>u.d+42)break
    limit=Math.min(limit,e.limit||12,e.o.ring?6:14)
    if(e.stop&&phase(e.dx,e)!==2&&gap>e.stop+3.8)room=Math.min(room,Math.max(0,gap-e.stop-5.8))
    if(e.next&&e.dx*e.next.dx+e.dz*e.next.dz<.8&&gap<15)limit=Math.min(limit,5)
    if(e.next?.o.ring&&!e.o.ring&&gap>4&&cars.some(q=>q.e.o.ring&&Math.hypot(q.x-e.b[0],q.z-e.b[1])<12))room=Math.min(room,gap-5)
   }
   const row=r.path.findLast(q=>q.start<=u.d)||r.path[0]
   const info=bypass.plan(u,row,t,cars,players,walkers,services,room)
   if(info?.blocked&&info.canTurn&&info.nearest>9){
    room=Math.min(room,Math.max(0,info.nearest-12))
    if(u.v<.5&&info.nearest<16&&detour.signal(u,-1,t)&&!(u.retry>t)){
     u.retry=t+5
     const next=search(u,row)
     if(next&&next.rev.offsets[0]+row.e.offsets[0]>=6){
      u.track=0;u.redirect=next;detour.start(u,row.e,next.rev,0)
     }
    }
   }
   const oldOffset=bypass.offset(u)
   if(u.bypass&&!u.bypass.returning)room=Math.min(room,u.bypass.end-u.d-11)
   if(info||u.bypass)limit=Math.min(limit,5.5)
   function brake(x,z,size){
    const l=(x-a.x)*dx+(z-a.z)*dz,h=(x-a.x)*dz-(z-a.z)*dx
    const lane=u.bypass&&!u.bypass.returning?u.bypass.shift:oldOffset
    if(l>0&&l<45&&Math.abs(h-lane)<2.4)room=Math.min(room,Math.max(0,l-size))
   }
   for(const q of cars)if(q!==c&&!q.cleared)brake(q.x,q.z,7.3)
   for(const p of players)brake(p.x,p.y,7.3)
   for(const [x,z] of walkers)brake(x,z,5)
   for(const q of units.values())if(q!==u)brake(q.x,q.z,9)
   room=Math.max(0,room)
   const target=Math.min(limit,Math.sqrt(6*room))
   u.v+=Math.max(-7*dt,Math.min(3*dt,target-u.v))
   u.d=Math.min(r.end,u.d+Math.min(room,u.v*dt))
   if(room<.08)u.v=0
   if(!u.cargo&&u.d>=stop-.08){
    u.d=stop;u.v=0
    if(c.v<.6&&u.progress===1){
     u.cargo=[c.i,c.x,c.z,c.angle,c.wreck.roll]
     u.loaded=t
     cars.splice(cars.indexOf(c),1)
    }
   }
   const p=r.at(u.d)
   const lateral=bypass.offset(u)
   u.x=p.x+dz*lateral;u.z=p.z-dx*lateral
   if(u.leave&&u.d>=r.end-.05){units.delete(id);continue}
   let heading=angle+Math.atan2(lateral-oldOffset,Math.max(.02,u.v*dt))
   if(!u.leave&&u.d>=stop-.08){
    const k=leg(u,p,dt,u.cargo&&t-u.loaded>=4)
    heading+=Math.atan2(Math.sin(u.park.angle-angle),Math.cos(u.park.angle-angle))*k
   }

   u.heading=heading
   cars.tows.push([id,+u.x.toFixed(2),+u.z.toFixed(2),+heading.toFixed(3),+u.v.toFixed(2),
    u.cargo||null,u.cargo?Math.min(1,(t-u.loaded)/3.6):0,u.indicator])
  }
 }
}
