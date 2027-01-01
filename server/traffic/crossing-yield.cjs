// Hold before the turn spline. Once committed, clear the conflict area.
module.exports=function crossing(c,cars,players,services,phase){
 const {e,d}=c.turn
 const [x,z]=e.b
 const clearance=Math.max(9.4,(e.stop||0)+4.25)
 if(d<clearance-.15)return false
 const eta=Math.max(0,d-clearance)/Math.max(4,c.v)
 const window=eta+(c.i>=6?5.8:4.1)
 function conflict(u,v,dx,dz,speed){
  const along=(u-x)*e.dx+(v-z)*e.dz,side=(u-x)*e.dz-(v-z)*e.dx
  if(along< -5||along>95||side< -2||side>11||dx*e.dx+dz*e.dz>-.76)return false
  if(along<8)return true
  if(speed<.35)return false
  return (along-6)/speed<window&&(along+7)/speed>eta-.65
 }
 for(const q of cars){
  if(q===c||q.wreck||q.ut)continue
  if(q.turn&&Math.hypot(q.turn.e.b[0]-x,q.turn.e.b[1]-z)<12&&q.turn.bend<0)continue
  if(q.e.stop&&phase(q.e.dx,q.e)!==2&&q.e.len-q.s>q.e.stop+3.8)continue
  if(conflict(q.x,q.z,Math.sin(q.angle),Math.cos(q.angle),q.v))return clearance
 }
 for(const p of players)if(p.indicator!==-1&&conflict(p.x,p.y,Math.cos(p.a),Math.sin(p.a),p.v))return clearance
 for(const q of services)if(conflict(q.x,q.z,Math.sin(q.angle),Math.cos(q.angle),q.v))return clearance
 return false
}
