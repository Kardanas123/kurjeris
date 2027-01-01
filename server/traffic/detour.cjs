// Distances in the current road frame. Positive lateral distance is left.
function scan(c,e,track,cars,players,walkers,services,truck=false,ignore=null){
 const set=e.o.sets[e.dir],other=e.o.sets[-e.dir]
 if(e.o.ring||!set)return
 const opposite=set.count===1&&!e.o.direction&&other?.count===1
 const shift=opposite?e.offsets[0]+other.offsets[0]:e.offsets[track]-e.offsets[1-track]
 if(!Number.isFinite(shift)||Math.abs(shift)<2.45)return
 let nearest=Infinity,busy=false,closed=false,unsafe=false,wreck=false
 const observations=[]
 function observe(x,z,v,stopped,crash=false){
  const u=x-c.x,w=z-c.z,s=e.dx*u+e.dz*w,h=e.dz*u-e.dx*w
  if(s< -55||s>140)return
  if(s>1&&s<39&&Math.abs(h)<2.2&&stopped){
   nearest=Math.min(s,nearest);if(crash)wreck=true
  }
  observations.push([s,h,Math.abs(v)||0,stopped,crash])
 }
 for(const q of cars)if(q!==c&&q!==ignore&&!q.cleared)
  observe(q.x,q.z,q.v,q.v<.7&&(truck||!!q.wreck),!!q.wreck)
 for(const q of players)observe(q.x,q.y,q.v,Math.abs(q.v)<.8)
 for(const q of services)if(q!==c)observe(q.x,q.z,q.v,q.v<.7,q.v<.7)
 if(!Number.isFinite(nearest)||!truck&&!wreck)return
 for(const [x,z] of walkers)observe(x,z,1,false)
 for(const [s,h,v,stopped,crash] of observations){
  if(Math.abs(h-shift)<2.3){
   if(s> -9-v*1.5&&s<(opposite?Math.max(65,7*v+24):nearest+11))busy=true
   if(stopped&&s>1&&s<nearest+12)closed=true
  }
  if(h>1.8&&h<12&&s> -8&&s<(stopped?7.4:13+v*4.5))unsafe=true
 }
 return {shift,opposite,nearest,busy,blocked:closed&&(truck||wreck),
  canTurn:!unsafe&&!!other&&!e.o.direction&&!e.stop&&nearest>7.5}
}
function signal(c,dir,time){
 c.indicator=dir
 if(c.intent!==dir||time-c.seenIntent>.25){c.intent=dir;c.since=time}
 c.seenIntent=time
 return time-c.since>.7
}
function start(c,e,reverse,track){
 const h=reverse.offsets[track]+e.offsets[c.track]
 c.ut={x:c.x,z:c.z,dx:e.dx,dz:e.dz,h,reverse,track,progress:0}
}
function turn(c,dt){
 const u=c.ut
 u.progress=Math.min(1,u.progress+dt/4.2)
 const t=u.progress*Math.PI,s=4.2*Math.sin(t),h=.5*u.h*(1-Math.cos(t))
 c.x=u.x+u.dx*s+u.dz*h;c.z=u.z+u.dz*s-u.dx*h
 c.angle=Math.atan2(u.dx,u.dz)+Math.atan2(.5*u.h*Math.sin(t),4.2*Math.cos(t))
 c.indicator=-1;c.v=3
 if(u.progress===1){
  c.e=u.reverse;c.track=u.track;c.s=Math.max(0,Math.min(c.e.len-.01,(c.x-c.e.a[0])*c.e.dx+(c.z-c.e.a[1])*c.e.dz))
  c.ut=null;c.stalled=c.jam=c.advance=c.acc=0
  return true
 }
}
module.exports={scan,signal,start,turn}
