// The vehicle remains the authoritative parked object during a walk.
const onFoot=(()=>{
 let person=null,mode='drive',heading=0,approach=null,noticeUntil=0
 const hint=document.createElement('div')
 hint.style.cssText='position:fixed;bottom:12%;left:50%;transform:translateX(-50%);background:#071423df;color:white;padding:8px 14px;border-radius:12px;font:600 13px system-ui;pointer-events:none;z-index:32;text-align:center'
 hint.hidden=true
 document.body.append(hint)
 const smooth=t=>{t=clip(t,0,1);return t*t*(3-2*t)}
 function notice(text){
  hint.textContent=text;hint.hidden=false;noticeUntil=performance.now()+1900
 }
 const available=()=>driving&&!entry.flying&&!panels.paused&&$('phone')?.hidden!==false
 function unlock(){
  if(document.pointerLockElement===document.body)document.exitPointerLock()
 }
 function capture(){
  if(!available()||document.pointerLockElement)return
  try{document.body.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 window.addEventListener('mousemove',e=>{
  if(mode==='walk'&&available()&&e.movementX)heading+=clip(e.movementX,-150,150)*.004
 })
 window.addEventListener('click',e=>{
  if(mode==='walk'&&e.button===0&&!e.target.closest?.('button,input,dialog,label,a'))capture()
 })
 function reset(){
  if(person){unlock();keys={}}
  person=null;approach=null;mode='drive';hint.hidden=true;noticeUntil=0
 }
 function local(f,r){
  const c=Math.cos(car.a),s=Math.sin(car.a)
  return {x:car.x+f*c-r*s,y:car.y+f*s+r*c}
 }
 const doorstep=()=>local(-.18,-car.handling.widthM/2-.83)
 function clear(x,y){
  if(x< -8399||x>4799||Math.abs(y)>5099)return false
  for(const [u,v] of [[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]])
   if(surface(x+u,y+v,true)<0)return false
  const dx=x-car.x,dy=y-car.y,c=Math.cos(car.a),s=Math.sin(car.a)
  return Math.abs(dx*c+dy*s)>car.handling.lengthM/2+.2||
         Math.abs(dy*c-dx*s)>car.handling.widthM/2+.21
 }
 function toggle(){
  if(!available()||!car?.handling||mode==='enter'||mode==='exit')return
  const door=doorstep()
  if(mode==='drive'){
   if(Math.hypot(car.v,car.side||0)>.45||car.flip)return notice('Pirmiausia sustok')
   if(!clear(door.x,door.y))return notice('Prie vairuotojo durelių per mažai vietos')
   stopVehicle(car);car.indicator=0;keys={}
   heading=car.a
   person={...door,a:heading,v:0,progress:0}
   mode='exit';capture()
  }else{
   if(Math.hypot(door.x-person.x,door.y-person.y)>1.65)return notice('Prieik prie vairuotojo durelių')
   for(let i=1;i<=8;i++)if(!clear(person.x+(door.x-person.x)*i/8,person.y+(door.y-person.y)*i/8))
    return notice('Prieik iš vairuotojo pusės')
   approach={...person};mode='enter';person.v=0;keys={}
   unlock()
  }
 }
 function update(dt){
  if(!available()){if(person){unlock();person.v=0}hint.hidden=true;return}
  if(!person){if(performance.now()>noticeUntil)hint.hidden=true;return}
  car.v=car.side=car.yaw=0
  const p=person,door=doorstep()
  if(mode!=='walk'){
   const exiting=mode==='exit'
   p.progress=clip(p.progress+(exiting?1:-1)*dt/1.65,0,1)
   const t=p.progress,out=smooth((t-.19)/.56),turn=smooth((t-.12)/.28)-smooth((t-.65)/.33)
   const seat=local(.18,-car.handling.widthM*.48)
   p.x=seat.x+(door.x-seat.x)*out;p.y=seat.y+(door.y-seat.y)*out
   p.a=car.a-turn*1.48
   if(approach){
    const k=smooth((t-.74)/.26)
    p.x+=(approach.x-p.x)*k;p.y+=(approach.y-p.y)*k
    p.a+=Math.atan2(Math.sin(approach.a-p.a),Math.cos(approach.a-p.a))*k
    heading=car.a+Math.atan2(Math.sin(heading-car.a),Math.cos(heading-car.a))*Math.exp(-dt*5)
   }
   if(exiting&&t===1)mode='walk'
   if(!exiting&&t===0){resetCam();return}
  }else{
   const f=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
   const r=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
   const len=Math.hypot(f,r),a=heading+Math.atan2(r,f)
   const distance=len?dt*1.85:0,x=p.x,y=p.y
   const u=x+Math.cos(a)*distance,v=y+Math.sin(a)*distance
   if(distance&&clear(u,y))p.x=u
   if(distance&&clear(p.x,v))p.y=v
   p.v=Math.hypot(p.x-x,p.y-y)/Math.max(dt,.001)
   p.a+=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a))*(-Math.expm1(-dt*16))
  }
  if(performance.now()>noticeUntil){
   hint.hidden=mode!=='walk'
   const d=Math.hypot(door.x-p.x,door.y-p.y)
   const text=d<=1.65?'F · Įlipti   /   WASD · Eiti   /   Pelė · Kryptis':'Automobilis · '+Math.round(d)+' m'
   if(hint.textContent!==text)hint.textContent=text
  }
 }
 function camera(){
  const p=person,k=smooth(p.progress)
  follow=heading;azimuth=-Math.PI/2-follow;tilt=42
  range=36+($('ride')?.classList?.contains('touch29')?clip((.58-window.innerWidth/Math.max(1,window.innerHeight))*26,0,6):0)
  const lead=5.8-3.8*k
  X=car.x+(p.x-car.x)*k+Math.cos(heading)*lead
  Y=car.y+(p.y-car.y)*k+Math.sin(heading)*lead
 }
 function packet(){
  if(!person)return []
  const {x,y,a,v,progress}=person
  return [[+x.toFixed(2),+y.toFixed(2),+Math.atan2(Math.sin(a),Math.cos(a)).toFixed(3),+v.toFixed(2),+progress.toFixed(3)]]
 }
 return {get person(){return person},update,toggle,reset,camera,packet}
})()
