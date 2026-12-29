function falls299(put,height,mark){
 const active=new Map(),cool=new Map()
 let cars,time
 function begin(list){
  cars=list;time=env.elapsed
  for(const [key,until] of cool)if(time>until)cool.delete(key)
 }
 function push(x,z,dx,dz,v){
  if(Math.abs(v)<2.4)return
  const side=x*dz-z*dx
  if(Math.abs(side)>1.12||Math.abs(x*dx+z*dz)>2.47)return
  const a=Math.atan2(dx,dz)+(v<0?Math.PI:0)+side*.32
  return {a,force:Math.min(1,Math.abs(v)/25)}
 }
 function walk(key,m,x,z,size,a){
  let p=active.get(key)
  if(!p&&!tour&&!panels.paused&&!cool.has(key)&&Math.hypot(car.x-x,car.y-z)<90){
   let hit=push(x-car.x,z-car.y,Math.cos(car.a),Math.sin(car.a),car.v)
   if(!hit)for(const c of cars){
    if(Math.abs(x-c.x)>3||Math.abs(z-c.z)>3||c.air>1.3)continue
    hit=push(x-c.x,z-c.z,Math.sin(c.angle),Math.cos(c.angle),c.v)
    if(hit)break
   }
   if(hit){
    const dx=Math.sin(hit.a),dz=Math.cos(hit.a)
    let reach=0
    for(let d=.4;d<1.6+hit.force*6+Math.max(0,hit.force-.52)*10;d+=.4){
     if(surface(x+d*dx,z+d*dz,true)<0)break
     reach=d
    }
    p={m,x,z,size,a:hit.a,dx,dz,reach,start:time,air:.38+hit.force*.81,force:hit.force}
    active.set(key,p)
   }
  }
  if(p){p.tx=x;p.tz=z;p.seen=time}
  else put(m,x,height(x,z)+.035,z,size,size,size,a)
 }
 function finish(){
  for(const [key,p] of active){
   const t=time-p.start
   if(t<0||t>17){active.delete(key);continue}
   const u=Math.min(1,t/p.air),d=p.reach*u*(2-u)
   let x=p.x+p.dx*d,z=p.z+p.dz*d,a=p.a
   if(u===1&&p.force>.57&&!p.marked){mark(x,z,time,p.force);p.marked=true}
   const rise=Math.min(1,Math.max(0,(t-p.air-(p.force>.57?4:1.6))/.88))
   let tilt=Math.min(1,u*1.35)*(1-rise*rise*(3-2*rise))*1.51
   // Spin around the torso, retaining the prone pose after landing.
   const turns=p.force>.82?2:p.force>.4?1:0
   const tumble=turns*2*Math.PI*u*(2-u)
   const bounce=Math.max(0,Math.min(1,(t-p.air)/.42))
   const rebound=Math.sin(Math.PI*bounce)*p.force
   tilt+=tumble+.34*rebound
   a+=p.force*1.6*u*u*(p.dx<0?-1:1)
   const pivot=p.size*.82
   const shift=pivot*(Math.sin(tilt)-Math.sin(tilt-tumble))
   x-=Math.sin(a)*shift;z-=Math.cos(a)*shift
   const lift=4*u*(1-u)*(.46+p.force*1.25)+Math.abs(Math.sin(tilt))*.22+
    pivot*(Math.cos(tilt-tumble)-Math.cos(tilt))+.37*rebound
   if(rise===1){
    const step=Math.min(.12,Math.max(0,time-(p.last??time)))*2.65
    p.rx??=x;p.rz??=z
    const dx=p.tx-p.rx,dz=p.tz-p.rz,len=Math.hypot(dx,dz)
    if(len<.28||p.seen!==time){active.delete(key);cool.set(key,time+2);continue}
    x=p.rx+=dx/len*step;z=p.rz+=dz/len*step;a=Math.atan2(dx,dz)
   }
   p.last=time
   put(p.m,x,height(x,z)+.035+lift,z,p.size,p.size,p.size,a,undefined,-tilt)
  }
 }
 return {begin,walk,finish}
}
