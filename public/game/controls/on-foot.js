// The vehicle remains the authoritative parked object during a walk.
const onFoot=(()=>{
 let person=null,mode='drive',heading=0,approach=null,noticeUntil=0
 let host=null,pending=null,sprint=0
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
 function release(){
  if((host||pending)&&liveDrivers.id)liveDrivers.send({passenger:0})
  host=pending=null
  if(person)delete person.seat
 }
 function reset(){
  if(person){unlock();keys={}}
  release();sprint=0
  person=null;approach=null;mode='drive';hint.hidden=true;noticeUntil=0
 }
 function passenger(id){
  if(person?.seat===id)return person
  for(const peer of liveDrivers.players())if(peer.walker?.seat===id)return peer.walker
 }
 function vehicle(peer){
  if(!peer)return {x:car.x,y:car.y,a:car.a,v:car.v,tune:car.handling,id:liveDrivers.id}
  return {x:peer.x,y:peer.z,a:peer.a,v:peer.v,tune:garageCars[peer.vehicle][2],id:peer.id}
 }
 function local(b,f,r){
  const c=Math.cos(b.a),s=Math.sin(b.a)
  return {x:b.x+f*c-r*s,y:b.y+f*s+r*c}
 }
 const doorstep=(b,side)=>local(b,-.18,side*(b.tune.widthM/2+.83))
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 function nearest(){
  const own=vehicle()
  let best
  function check(b,side){
   const door=doorstep(b,side),d=distance(door,person)
   if(d<=1.65&&(!best||d<best.d))best={b,side,door,d}
  }
  check(own,-1);check(own,1)
  for(const peer of liveDrivers.players()){
   if(Math.hypot(peer.x-person.x,peer.z-person.y)<5)check(vehicle(peer),1)
  }
  return best
 }
 function clear(x,y){
  if(x< -8399||x>4799||Math.abs(y)>5099)return false
  for(const [u,v] of [[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]])
   if(surface(x+u,y+v,true)<0)return false
  function inside(b){
   const dx=x-b.x,dy=y-b.y,c=Math.cos(b.a),s=Math.sin(b.a)
   return Math.abs(dx*c+dy*s)<=b.tune.lengthM/2+.2&&Math.abs(dy*c-dx*s)<=b.tune.widthM/2+.21
  }
  if(inside(vehicle()))return false
  for(const peer of liveDrivers.players()){
   if(Math.hypot(peer.x-x,peer.z-y)<4&&inside(vehicle(peer)))return false
  }
  return true
 }
 function board(){
  approach={...person};mode='enter';person.v=0;keys={}
  unlock()
 }
 function confirm(id){
  if(!id){
   if(host){
    Object.assign(person,doorstep(host,1),{a:host.a,v:0,progress:1})
    mode='walk';approach=null;delete person.seat
   }
   host=pending=null
   if(person)notice('Keleivio vieta nepasiekiama')
   return
  }
  if(!pending||pending.id!==id||mode!=='walk'){liveDrivers.send({passenger:0});return}
  host=pending;pending=null;person.seat=id;board()
 }
 function toggle(){
  if(!available()||!car?.handling||pending||mode==='enter'||mode==='exit')return
  if(mode==='drive'||mode==='ride'){
   const b=host||vehicle(),door=doorstep(b,host?1:-1)
   if(Math.abs(b.v)>.45||!host&&(Math.abs(car.side||0)>.45||car.flip))return notice('Pirmiausia sustok')
   if(!clear(door.x,door.y))return notice('Prie durelių per mažai vietos')
   if(!host){stopVehicle(car);car.indicator=0}
   keys={};heading=b.a;approach=null
   person={...door,a:heading,v:0,progress:0}
   if(host)person.seat=host.id
   mode='exit';capture()
   return
  }
  const choice=nearest()
  if(!choice)return notice('Prieik prie priekinių durelių')
  const {b,side,door}=choice
  if(Math.abs(b.v)>.45)return notice('Palauk, kol automobilis sustos')
  for(let i=1;i<=8;i++)if(!clear(person.x+(door.x-person.x)*i/8,person.y+(door.y-person.y)*i/8))
   return notice('Prieik arčiau durelių')
  if(side<0)return board()
  if(passenger(b.id))return notice('Keleivio vieta užimta')
  if(!liveDrivers.id){
   host=b;person.seat=b.id;board()
  }else if(liveDrivers.send({passenger:b.id})){
   pending=b;keys={};person.v=0
  }
 }
 function update(dt){
  if(pending&&!liveDrivers.id)confirm(0)
  if(host){
   const peer=Array.from(liveDrivers.players()).find(p=>p.id===host.id)
   if(host.id===liveDrivers.id)host=vehicle()
   else if(peer)host=vehicle(peer)
   else confirm(0)
  }
  if(!available()){if(person){unlock();person.v=0}hint.hidden=true;if(mode!=='ride')return}
  if(!person){if(performance.now()>noticeUntil)hint.hidden=true;return}
  car.v=car.side=car.yaw=0
  const p=person,b=host||vehicle(),side=host?1:-1
  if(mode==='ride'){
   const seat=local(b,.18,b.tune.widthM*.23)
   Object.assign(p,seat,{a:b.a,v:0})
   heading=b.a
  }else if(mode!=='walk'){
   const exiting=mode==='exit'
   p.progress=clip(p.progress+(exiting?1:-1)*dt/1.65,0,1)
   const t=p.progress,out=smooth((t-.19)/.56),turn=smooth((t-.12)/.28)-smooth((t-.65)/.33)
   const seat=local(b,.18,side*b.tune.widthM*.23),door=doorstep(b,side)
   p.x=seat.x+(door.x-seat.x)*out;p.y=seat.y+(door.y-seat.y)*out
   p.a=b.a+side*turn*1.48
   if(approach){
    const k=smooth((t-.74)/.26)
    p.x+=(approach.x-p.x)*k;p.y+=(approach.y-p.y)*k
    p.a+=Math.atan2(Math.sin(approach.a-p.a),Math.cos(approach.a-p.a))*k
    heading=b.a+Math.atan2(Math.sin(heading-b.a),Math.cos(heading-b.a))*Math.exp(-dt*5)
   }
   if(exiting&&t===1){mode='walk';release()}
   if(!exiting&&t===0){
    if(!host){resetCam();return}
    mode='ride';approach=null;keys={}
   }
  }else if(!pending){
   const f=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
   const r=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
   const len=Math.hypot(f,r),a=heading+Math.atan2(r,f)
   const speed=keys.ShiftLeft||keys.ShiftRight?4.8:1.85
   const x=p.x,y=p.y,steps=Math.max(1,Math.ceil(speed*dt/.16))
   for(let i=0;len&&i<steps;i++){
    const u=p.x+Math.cos(a)*speed*dt/steps,v=p.y+Math.sin(a)*speed*dt/steps
    if(clear(u,p.y))p.x=u
    if(clear(p.x,v))p.y=v
   }
   p.v=Math.hypot(p.x-x,p.y-y)/Math.max(dt,.001)
   p.a+=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a))*(-Math.expm1(-dt*16))
  }
  sprint+=((p.v>2?1:0)-sprint)*(-Math.expm1(-dt*5))
  if(available()&&performance.now()>noticeUntil){
   hint.hidden=mode!=='walk'&&mode!=='ride'
   const choice=mode==='walk'&&nearest()
   const text=mode==='ride'?'Keleivis · F išlipti sustojus':
    choice?.side===1?'F · Sėsti į keleivio vietą':choice?'F · Vairuoti   /   Shift · Bėgti':
    'Automobilis · '+Math.round(distance(car,p))+' m'
   if(hint.textContent!==text)hint.textContent=text
  }
 }
 function camera(){
  const p=person,k=smooth(p.progress),b=host||vehicle()
  follow=heading;azimuth=-Math.PI/2-follow;tilt=42+6*sprint*k
  range=36-19*k+($('ride')?.classList?.contains('touch29')?clip((.58-window.innerWidth/Math.max(1,window.innerHeight))*26,0,6):0)
  const lead=5.8-4.5*k+sprint*.75*k
  X=b.x+(p.x-b.x)*k+Math.cos(heading)*lead
  Y=b.y+(p.y-b.y)*k+Math.sin(heading)*lead
 }
 function packet(){
  if(!person)return []
  const {x,y,a,v,progress}=person
  return [[+x.toFixed(2),+y.toFixed(2),+Math.atan2(Math.sin(a),Math.cos(a)).toFixed(3),+v.toFixed(2),+progress.toFixed(3)]]
 }
 return {get person(){return person},get seated(){return mode==='ride'},get rideSpeed(){return host?.v||0},
  update,toggle,reset,camera,packet,passenger,confirm}
})()
