function blips296(map,getView){
 const markers=new Map()
 return ()=>{
  if(map.hidden)return
  const view=getView(),seen=new Set()
  for(const p of liveDrivers.players()){
   const x=W/2+(p.tx-view.x)*view.z,y=H/2+(p.tz-view.y)*view.z
   if(x<0||x>W||y<0||y>H)continue
   seen.add(p.id)
   let dot=markers.get(p.id)
   if(!dot){
    dot=document.createElement('span');dot.className='blip296'
    dot.style.background=p.color
    dot.append(document.createElement('b'));map.prepend(dot);markers.set(p.id,dot)
   }
   if(dot.firstChild.textContent!==p.name)dot.firstChild.textContent=p.name
   dot.style.transform='translate3d('+x+'px,'+y+'px,0)'
  }
  for(const [id,dot] of markers)if(!seen.has(id)){dot.remove();markers.delete(id)}
 }
}
function mapControls296(map,getView,refresh,close,hover){
 const popup=document.createElement('button')
 popup.id='jump296';popup.hidden=true
 map.append(popup)
 let drag=null,target=null
 function stop(){
  const id=drag?.id
  drag=null;popup.hidden=true;hover()
  if(id!==undefined&&c.hasPointerCapture(id))c.releasePointerCapture(id)
 }
 function scale(k,x=W/2,y=H/2){
  stop()
  const v=getView(),next=clip(v.z*k,.012,12)
  v.x+=(x-W/2)*(1/v.z-1/next);v.y+=(y-H/2)*(1/v.z-1/next)
  v.z=next;cityPlan295.zoom(refresh);refresh()
 }
 function handle(e){
  if(map.hidden)return
  e.stopImmediatePropagation()
  const v=getView(),x=e.clientX,y=e.clientY
  if(e.type==='wheel'){
   e.preventDefault();scale(Math.exp(-e.deltaY*.0017),x,y);hover(x,y);return
  }
  if(e.type==='contextmenu'){
   e.preventDefault();stop()
   target=[v.x+(x-W/2)/v.z,v.y+(y-H/2)/v.z]
   popup.textContent='Teleportuotis čia';popup.hidden=false
   popup.style.left=clip(x,6,W-popup.offsetWidth-6)+'px'
   popup.style.top=clip(y,6,H-popup.offsetHeight-6)+'px'
   return
  }
  if(e.type==='pointerdown'){
   if(!e.isPrimary||e.button!==0)return
   stop();e.preventDefault();c.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x,y,u:v.x,w:v.y};return
  }
  if(!drag){
   if(e.type==='pointermove'&&e.pointerType==='mouse')hover(x,y)
   return
  }
  if(e.pointerId!==drag.id)return
  if(e.type!=='pointermove'||!(e.buttons&1)){
   stop()
   if(e.type==='pointerup'&&e.pointerType==='mouse'&&document.elementFromPoint(x,y)===c)hover(x,y)
   return
  }
  v.x=drag.u+(drag.x-x)/v.z;v.y=drag.w+(drag.y-y)/v.z;refresh()
 }
 c.addEventListener('pointerleave',()=>{if(!map.hidden)hover()})
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','contextmenu']){
  c.addEventListener(type,handle,{capture:true,passive:false})
 }
 window.addEventListener('blur',stop)
 $('zoom29').firstChild.onclick=()=>scale(1.6)
 $('zoom29').lastChild.onclick=()=>scale(1/1.6)
 const visit=document.createElement('button')
 visit.textContent='K75'
 visit.title='Kniaudiškių g. 75'
 visit.setAttribute('aria-label',visit.title)
 visit.onclick=()=>{
  stop()
  target=[-2485,565]
  const view=getView()
  view.x=target[0];view.y=target[1];view.z=Math.min(5,W/160,H/140)
  cityPlan295.zoom(refresh);refresh()
  popup.textContent='Teleportuotis prie Kniaudiškių g. 75'
  popup.hidden=false
  popup.style.left=Math.max(6,(W-popup.offsetWidth)/2)+'px'
  popup.style.top=H/2+'px'
 }
 $('zoom29').append(visit)
 popup.onclick=()=>{
  if(pursuitHUD.blocked()){popup.textContent='Gaudynių metu teleportuotis negalima';return}
  const [x,y]=target
  let angle=car.a
  const road=closest(x,y)
  if(road)angle=Math.atan2(road.s.dy,road.s.dx)+(road.o.direction<0?Math.PI:0)
  const dx=Math.cos(angle),dy=Math.sin(angle)
  for(const a of [-2.2,0,2.2])for(const b of [-.95,0,.95]){
   if(surface(x+a*dx-b*dy,y+a*dy+b*dx,true)<0){
    popup.textContent='Vieta užimta';return
   }
  }
  Object.assign(car,{x,y,a:angle,v:0,side:0,steer:0,yaw:0,spin296:0,kick296:0,indicator:0,yieldGap:Infinity,street:''})
  hudText('street15','');resetCam();world?.invalidate();close()
 }
 return stop
}
