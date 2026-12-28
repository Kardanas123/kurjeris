// Choose a straight stretch with room on the right, outside a junction.
module.exports=function shoulder(c,power,t){
 const e=c.e
 if(!e||power>=17||e.o.ring||e.len-c.s<(e.stop||0)+6)return
 const {dx,dz}=e,outer=Math.max(...e.o.sets[e.dir].offsets)
 const lateral=(c.z-e.a[1])*dx-(c.x-e.a[0])*dz
 const move=outer+1.75-lateral
 if(move<.6||move>5.6)return
 return {x:c.x,z:c.z,angle:c.angle,dx,dz,move,run:Math.min(11,e.len-c.s-(e.stop||0)-2),start:t,duration:5+move*.38}
}
module.exports.advance=function pull(c,w,p,t,h){
 const u=Math.min(1,Math.max(0,(t-p.start)/p.duration)),f=u*u*(3-2*u)
 const d=p.run*(2*u-u*u),s=p.move*f
 const x=p.x+p.dx*d-p.dz*s,z=p.z+p.dz*d+p.dx*s
 w.vx=(x-c.x)/h;w.vz=(z-c.z)/h
 c.x=x;c.z=z;c.v=Math.hypot(w.vx,w.vz)
 const a=Math.atan2(p.dx,p.dz)-Math.sin(Math.PI*u)*Math.atan2(p.move,p.run)
 c.angle+=Math.atan2(Math.sin(a-c.angle),Math.cos(a-c.angle))*Math.min(1,h*5)
 w.roll=.08*Math.sin(u*19)*Math.exp(-u*6)
 if(u>=1){w.parked=t;w.vx=w.vz=c.v=w.spin=w.lift=0;delete w.pull}
}
