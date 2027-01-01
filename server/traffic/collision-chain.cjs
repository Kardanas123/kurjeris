const {advance}=require('../physics/impact.cjs')
const mass=[1400,1400,1400,1400,1400,2200,8000,9500],half=[2.25,2.3,2,2.5,2.25,2.55,2.75,5.2]
function hit(a,b,time){
 const dx=b.x-a.x,dz=b.z-a.z
 if(dx*dx+dz*dz>117||Math.abs((a.wreck?.h||0)-(b.wreck?.h||0))>1.45)return
 const ax=Math.sin(a.angle),az=Math.cos(a.angle),bx=Math.sin(b.angle),bz=Math.cos(b.angle)
 let depth=Infinity,nx,nz
 for(const [x,z] of [[ax,az],[-az,ax],[bx,bz],[-bz,bx]]){
  const gap=dx*x+dz*z
  const overlap=half[a.i]*Math.abs(ax*x+az*z)+.92*Math.abs(ax*z-az*x)+
    half[b.i]*Math.abs(bx*x+bz*z)+.92*Math.abs(bx*z-bz*x)-Math.abs(gap)
  if(overlap<=0)return
  if(overlap<depth){depth=overlap;nx=gap<0?-x:x;nz=gap<0?-z:z}
 }
 const wa=a.wreck,ux=b.wreck?.vx??bx*b.v,uz=b.wreck?.vz??bz*b.v
 const closing=(wa.vx-ux)*nx+(wa.vz-uz)*nz
 const ia=1/mass[a.i],ib=1/mass[b.i]
 for(const q of [a,b])if(q.wreck?.minor&&closing>1){
  const w=q.wreck;delete w.pull;w.parked=time
  if(closing>=12){w.minor=false;delete w.parked;w.born=time;w.power=closing}
 }
 if(!b.wreck&&closing>=12){
  const side=nx*bz-nz*bx,flip=closing*(.48+.52*Math.abs(side))>15
  b.wreck={power:closing,vx:ux,vz:uz,spin:0,lift:Math.max(0,closing-12)*.19,roll:0,
   goal:flip?(Math.sign(side)||1)*Math.PI:0,rock:side*Math.min(.7,closing*.04),h:0,born:time}
  b.indicator=0;b.turn=null
 }
 const share=b.wreck?ia/(ia+ib):1
 a.x-=nx*(depth+.005)*share;a.z-=nz*(depth+.005)*share
 if(b.wreck){b.x+=nx*(depth+.005)*(1-share);b.z+=nz*(depth+.005)*(1-share)}
 if(closing<=0)return
 const impulse=closing*1.14/(ia+ib)
 if(!b.wreck){b.v=Math.max(0,b.v+impulse*ib*(nx*bx+nz*bz));b.shove=(nx*bz-nz*bx)*impulse*ib}
 const twist=Math.max(-1.6,Math.min(1.6,(dz*nx-dx*nz)*.5))
 wa.vx-=impulse*ia*nx;wa.vz-=impulse*ia*nz
 wa.spin-=twist*impulse*ia*.32
 a.v=Math.hypot(wa.vx,wa.vz)
 if(b.wreck){
  b.wreck.vx+=impulse*ib*nx;b.wreck.vz+=impulse*ib*nz
  b.wreck.spin-=twist*impulse*ib*.32
  b.v=Math.hypot(b.wreck.vx,b.wreck.vz)
 }
}
module.exports=function chain(cars,time,dt){
 if(!cars.some(c=>c.wreck))return
 const steps=Math.ceil(dt*60),h=dt/steps
 for(let j=1;j<=steps;j++){
  const t=time-dt+j*h
  for(const a of cars)if(a.wreck)advance(a,Math.max(a.wreck.born,t),h)
  for(const a of cars)if(a.wreck)for(const b of cars){
   if(a===b||b.wreck&&a.id>b.id||Math.abs(a.x-b.x)>10.8||Math.abs(a.z-b.z)>10.8)continue
   hit(a,b,t)
  }
 }
}
