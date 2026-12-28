// Angles in the traffic simulation are measured from +Z towards +X.
function strike(c,driver,t,p){
 if(c.wreck)return false
 const [x,z,a,v]=driver
 const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz)
 if(d>8||d<.01)return false
 const fx=Math.sin(c.angle),fz=Math.cos(c.angle)
 let nx=dx/d,nz=dz/d
 if(Array.isArray(p?.normal)){
  const [u,w]=p.normal
  if(Number.isFinite(u)&&Number.isFinite(w)&&Math.abs(Math.hypot(u,w)-1)<.01&&u*nx+w*nz>.12){nx=u;nz=w}
 }
 const closing=(Math.cos(a)*v-c.v*fx)*nx+(Math.sin(a)*v-c.v*fz)*nz
 const power=Math.min(34,closing,Number.isFinite(p?.closing)?p.closing:34)
 if(p?.nudge){
  if(d>5.1||Math.abs(v)>5||c.v>4||Math.abs(Math.cos(a)*nx+Math.sin(a)*nz)<.45)return false
  const forward=nx*fx+nz*fz
  c.s=Math.max(0,Math.min(c.e.len-.01,c.s+forward*.21))
  c.v=Math.max(0,Math.min(3,c.v+forward*.65))
  c.shove=(nx*fz-nz*fx)*1.9
  return true
 }
 if(power<1)return false
 const side=nx*fz-nz*fx,flip=power*(.48+.52*Math.abs(side))>15
 if(power<9){
  c.v=Math.max(0,c.v+power*.54*(nx*fx+nz*fz));c.shove=side*Math.min(power*.52,3.8);c.stalled=c.jam=0
  return true
 }
 const kick=power*.57
 c.wreck={power,vx:fx*c.v+nx*kick,vz:fz*c.v+nz*kick,spin:Math.max(-5,Math.min(5,((dz*nx-dx*nz)*.19+side*.07)*kick)),
  lift:Math.max(0,power-12)*.19,roll:0,goal:flip?(Math.sign(side)||1)*Math.PI:0,
  rock:side*Math.min(.8,power*.034),h:0,born:t}
 const pull=!flip&&!c.patrol&&require('./shoulder299.cjs')(c,power,t)
 if(pull){c.wreck.pull=pull;c.wreck.minor=true;c.wreck.lift=c.wreck.spin=0}
 c.turn=null;c.indicator=0
 return true
}
function advance(c,t,dt){
 const w=c.wreck,age=t-w.born
 if(w.pull)return require('./shoulder299.cjs').advance(c,w,w.pull,t,dt)
 const steps=Math.ceil(dt*60)
 for(let j=0;j<steps;j++){
  const h=dt/steps
  w.lift-=9.81*h;w.h+=w.lift*h
  if(w.h<=0){w.h=0;w.lift=w.lift< -2?-w.lift*.24:0}
  const speed=Math.hypot(w.vx,w.vz)
  const drag=Math.max(0,1-h*(w.h>.01?.08:.62+4/Math.max(.01,speed)))
  w.vx*=drag;w.vz*=drag
  c.x+=w.vx*h;c.z+=w.vz*h;c.angle+=w.spin*h
  w.spin*=Math.exp(-h*(w.h>.01?.65:3.3))
 }
 const p=Math.min(1,age/1.05)
 w.roll=w.goal?p*p*(3-2*p)*w.goal:w.rock*Math.sin(age*7)*Math.exp(-age*2.7)
 c.v=Math.hypot(w.vx,w.vz)
 return age>90
}
module.exports={strike,advance}
