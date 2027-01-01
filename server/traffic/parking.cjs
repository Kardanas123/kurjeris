const bays=require('../../public/game/data/parking-bays.js')
function bay(e){
 return e.dir===1&&bays.has([...e.a,e.dx,e.dz].join(','))
}
function move(c,time,dt,traffic,players,services,walkers){
 const e=c.e,a=Math.atan2(e.dx,e.dz),off=e.o.width/2+1.22
 const free=(start,end,merging)=>{
  function blocked(x,z,speed=0){
   const dx=x-e.a[0],dz=z-e.a[1],d=dx*e.dx+dz*e.dz,w=dz*e.dx-dx*e.dz
   return d>start-(merging?Math.max(0,speed)*1.8:0)&&d<end&&w>e.offsets[0]-1.9&&w<off+1.8
  }
  return !traffic.some(b=>b!==c&&blocked(b.x,b.z,b.v))&&!players.some(p=>blocked(p.x,p.y,Math.abs(p.v)))&&!services.some(p=>blocked(p.x,p.z,p.v))&&!walkers.some(([x,z])=>blocked(x,z))
 }
 if(!c.park){
  if(!e.bay||c.s>9||c.i>4||c.merge||c.overtake||c.ut||c.turn||c.v>10||c.checkedBay===e)return false
  c.checkedBay=e
  if(c.id%3===0||!free(10,26,false)||traffic.some(b=>b.park&&b.e===e))return false
  c.park={phase:1}
 }
 const p=c.park
 c.turn=null;c.jam=0;c.acc=0
 if(p.phase===2){
  c.indicator=0
  if(time<p.until)return true
  p.phase=3;p.start=time
 }
 if(p.phase===3){
  c.indicator=-1
  if(time-p.start<1.6||!free(12,36,true))return true
  p.phase=4
 }
 const entering=p.phase===1,end=entering?19.45:30
 c.indicator=entering?1:-1
 const clear=free(c.s-2,Math.min(end+4,c.s+6),false)
 const desired=clear?(entering?Math.min(7,Math.sqrt(4.5*Math.max(0,end-c.s))):4):0
 c.v=Math.min(desired,c.v+dt*2)
 c.s=Math.min(end,c.s+c.v*dt)
 const t=entering?Math.max(0,(c.s-8)/11.45):(30-c.s)/10.55
 const gap=off-e.offsets[0],w=e.offsets[0]+gap*t*t*(3-2*t)
 c.x=e.a[0]+e.dx*c.s-e.dz*w;c.z=e.a[1]+e.dz*c.s+e.dx*w
 c.angle=a-Math.atan((entering?1:-1)*gap*6*t*(1-t)/(entering?11.45:10.55))
 if(c.s>=end){
  c.indicator=0
  if(entering){c.v=0;p.phase=2;p.until=time+55+c.id%11}
  else c.park=null
 }
 return true
}
module.exports={bay,move}
