const {garageCars}=require('../../public/game/vehicles/vehicle-data.js')

// Sweep the two oriented footprints between server ticks, including head-on passes.
function contact(a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const relX=b.px-a.px,relZ=b.pz-a.pz
 const mx=dx-relX,mz=dz-relZ
 let enter=0,exit=1,depth=Infinity,nx,nz
 for(const [x,z] of [[a.c,a.s],[-a.s,a.c],[b.c,b.s],[-b.s,b.c]]){
  const reach=p=>p.halfLength*Math.abs(p.c*x+p.s*z)+p.halfWidth*Math.abs(p.c*z-p.s*x)
  const r=reach(a)+reach(b),start=relX*x+relZ*z,d=mx*x+mz*z
  if(Math.abs(d)<1e-6){if(Math.abs(start)>r)return}
  else{
   const t=(-Math.sign(d)*r-start)/d
   if(t>enter){enter=t;nx=-Math.sign(d)*x;nz=-Math.sign(d)*z}
   exit=Math.min(exit,(Math.sign(d)*r-start)/d)
   if(enter>exit)return
  }
  const end=start+d
  if(!enter&&r-Math.abs(end)<depth){
   depth=r-Math.abs(end);nx=x*(Math.sign(end)||1);nz=z*(Math.sign(end)||1)
  }
 }
 const closing=(a.v*a.c-b.v*b.c)*nx+(a.v*a.s-b.v*b.s)*nz
 const push=enter?Math.max(0,-(mx*nx+mz*nz)*(1-enter)):depth
 if(push<0)return
 if(closing<.25&&push<.08)return
 const impulse=Math.max(0,closing)*(closing>5?1.32:1.04)
 const rx=relX+enter*mx,rz=relZ+enter*mz
 const spin=Math.max(-4.8,Math.min(4.8,(rz*nx-rx*nz)*impulse*.16))
 const roll=closing>23?Math.sign(spin||1)*Math.min(1.35,.85+closing*.007):0
 return [nx,nz,Math.min(6,push+.03),impulse,spin,roll]
}
module.exports=function contacts(){
 const previous=new Map(),cool=new Map()
 return (clients,now)=>{
  const cars=[]
  for(const s of clients){
   if(!s.contacts||s.readyState!==1||!s.pos||now-s.last>(Math.abs(s.pos[3])<.1?1600:450))continue
   const [x,z,angle,v]=s.pos,old=previous.get(s.id)
   const sweep=old&&Math.hypot(x-old.x,z-old.z)<10
   const {mass,lengthM,widthM}=(garageCars[s.vehicle]??garageCars[0])[2]
   cars.push({ws:s,x,z,px:sweep?old.x:x,pz:sweep?old.z:z,c:Math.cos(angle),s:Math.sin(angle),v,
    m:mass,halfLength:lengthM/2,halfWidth:widthM/2})
  }
  previous.clear()
  for(const a of cars)previous.set(a.ws.id,a)
  for(const [key,end] of cool)if(now>=end)cool.delete(key)
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
   const a=cars[i],b=cars[j]
   if(Math.abs(a.x-b.x)>25||Math.abs(a.z-b.z)>25)continue
   const key=a.ws.id+':'+b.ws.id
   if(cool.has(key))continue
   const hit=contact(a,b)
   if(!hit)continue
   const [x,z,push,dv,spin,roll]=hit
   cool.set(key,now+(roll?Math.abs(roll)*1000:180))
   for(const [p,q,dir] of [[a,b,-1],[b,a,1]]){
    const fraction=q.m/(a.m+b.m)
    p.ws.send(JSON.stringify({contact:[dir*x,dir*z,push*fraction,dv*fraction,spin]}))
   }
   if(roll){
    // Lateral hits trip the outside wheels more readily than straight impacts.
    const motion=(p,q,dir)=>{
     const side=dir*(z*p.c-x*p.s),forward=dir*(x*p.c+z*p.s)
     const force=dv*q.m/(a.m+b.m)
     const energy=force*(.64+.52*Math.abs(side))+.85*Math.abs(spin)
     if(energy<14||now<p.ws.rollUntil)return null
     const power=Math.min(1,(energy-14)/27)
     const duration=1.65-.34*power
     p.ws.rollUntil=now+duration*1000
     return [Math.sign(side||spin||dir),forward,power,duration]
    }
    const first=motion(a,b,-1),second=motion(b,a,1)
    if(first||second){
     const packet=JSON.stringify({flip:[a.ws.id,b.ws.id,roll,first,second]})
     for(const s of clients)if(s.contacts&&s.readyState===1)s.send(packet)
    }
   }
  }
 }
}
