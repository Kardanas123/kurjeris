// Coordinates are measured along the road and to the driver's left.
module.exports=function pass(c,p,cars,players,walkers,time,dt){
 const e=c.e,set=e.o.sets[e.dir],other=e.o.sets[-e.dir]
 const opposite=!e.o.direction&&set.count===1&&other?.count===1
 const shift=opposite?e.offsets[0]+other.offsets[0]:e.offsets[c.track]-e.offsets[1-c.track]
 if(c.changing>time||c.merge)return true
 if(e.planned||(!opposite&&set.count<2)||Math.abs(shift)<2.3||e.len-c.s<(opposite?24:9))return false
 const d=(p.x-c.x)*e.dx+(p.y-c.z)*e.dz
 function occupied(x,z,rear=false,v=0){
  const u=x-c.x,w=z-c.z,s=u*e.dx+w*e.dz,h=u*e.dz-w*e.dx
  if(rear)return s<0&&s> -8-Math.abs(v)&&Math.abs(h)<2.25
  return s> -12-Math.abs(v)*1.6&&s<(opposite?Math.max(58,Math.abs(v)*6+20):d+10)&&Math.abs(h-shift)<2.25
 }
 function busy(rear){
  return cars.some(q=>q!==c&&occupied(q.x,q.z,rear,q.v))||
   players.some(q=>occupied(q.x,q.y,rear,q.v))||
   (cars.patrols||[]).some(([,x,z,,,v])=>occupied(x,z,rear,v))||
   (cars.tows||[]).some(([,x,z,,v])=>occupied(x,z,rear,v))||
   walkers.some(([x,z])=>occupied(x,z,rear))
 }
 if(busy(false)){c.signaled=0;return false}
 c.indicator=-Math.sign(shift)
 c.signaled=(c.signaled||0)+dt
 if(c.signaled<.85)return true
 if(d<8.4&&c.s>2&&c.v<.4&&!busy(true)){
  c.reverse=Math.min(1.05*dt,8.45-d);return true
 }
 if(d<4.6)return false
 c.merge={shift,run:0,len:Math.max(6.6,Math.abs(shift)*2.1)}
 if(opposite)c.overtake={e,until:c.s+d+6,shift}
 else c.track=1-c.track
 c.changing=time+2;c.signal=c.indicator;c.signaled=0
 return true
}
