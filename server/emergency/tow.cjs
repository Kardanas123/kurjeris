const {scan,signal}=require('../traffic/detour.cjs')
// End the passing corridor before a junction, bend or lane drop.
function corridor(u,row,shift){
 const path=u.r.path,e=row.e
 let end=row.start+e.len
 for(let i=path.indexOf(row);i<path.length&&i>=0;i++){
  const p=path[i],q=p.e
  if(q.o.ring||q.dx*e.dx+q.dz*e.dz<.92||q.o.sets[q.dir]?.count<2||
     !(Math.abs(q.offsets[0]-q.offsets[1]-shift)<.4))return p.start
  end=p.start+q.len
  if(q.stop)return end-q.stop
  if(end-u.d>90)break
 }
 return end
}
function plan(u,row,t,cars,players,walkers,services,remaining){
 const {e,start}=row
 u.indicator=0
 if(u.progress||remaining<1)return
 if(u.bypass){
  const m=u.bypass
  if(!m.returning&&u.d>=m.end-15)m.returnAt=u.d
  if(u.d>=m.returnAt&&!m.returning){
   // Wait for a gap in the original lane before merging back.
   const a=u.r.at(u.d),busy=(x,z)=>{
    const dx=x-a.x,dz=z-a.z
    return Math.abs(dx*e.dx+dz*e.dz)<9&&Math.abs(dx*e.dz-dz*e.dx)<2.4
   }
   if(cars.some(q=>q!==u.c&&busy(q.x,q.z))||players.some(p=>busy(p.x,p.y))||services.some(q=>q!==u&&busy(q.x,q.z))||walkers.some(([x,z])=>busy(x,z))){
    m.returnAt=u.d+2
   }else if(signal(u,Math.sign(m.shift),t)){
    m.returning=true;m.start=u.d;m.len=10
   }
  }
  return
 }
 const info=scan(u,e,0,cars,players,walkers,services,true,u.c)
 if(!info||info.nearest>32||remaining<info.nearest-4||e.o.ring)return
 if(info.busy||info.blocked)return info
 const gap=info.nearest
 if(info.opposite)return info
 const end=Math.min(corridor(u,row,info.shift),u.leave?Infinity:u.park.road)
 if(end-u.d<gap+27)return info
 if(signal(u,-Math.sign(info.shift),t)&&gap>6){
  u.bypass={end,start:u.d,shift:info.shift,len:Math.max(6,Math.min(11,gap-2)),returnAt:u.d+gap+11}
 }
 return info
}
function offset(u){
 const m=u.bypass
 if(!m)return 0
 const f=Math.min(1,Math.max(0,(u.d-m.start)/m.len))
 const k=f*f*(3-2*f)
 if(f<1)u.indicator=Math.sign(m.shift)*(m.returning?1:-1)
 if(m.returning&&f>=1)u.bypass=null
 return m.shift*(m.returning?1-k:k)
}
module.exports={plan,offset}
