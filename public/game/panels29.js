const panels=(()=>{
 const panel=document.createElement('dialog'),map=document.createElement('section')
 panel.id='admin29';map.id='city29';map.hidden=true
 panel.innerHTML=`<header>Miesto valdymas<button class="close29" aria-label="Uždaryti">×</button></header>
 <form><label>Laikas<input type="time" required id="time29"></label>
 <label>Oras<select id="sky29"><option>Automatinis</option><option>Giedra</option><option>Lietus</option><option>Perkūnija</option><option>Rūkas</option></select></label>
 <button class="apply29">Taikyti visiems</button></form><output id="saved29"></output>
 <button type="button" id="chaseAll">Policija gaudo visus</button>
 <output id="chaseStatus" aria-live="polite"></output>
 <button id="summonVetra" type="button">Iškviesti „Vėtrą“</button>
 <output id="vetraStatus" aria-live="polite"></output>
 <button id="driveVetra" type="button">Vairuoti „Vėtrą“</button>
 <output id="vetraDriveStatus" aria-live="polite"></output>
 <div id="options29"><strong>Mano žemėlapis</strong></div>
 <button id="open29">Atverti žemėlapį</button>
 <button id="freeCam34" type="button">Free-cam · Laisva kamera</button>
 <label>3D apžvalgos<select id="views29"></select></label><button id="view29">Peržiūrėti</button>`
 map.innerHTML=`<button class="close29" aria-label="Uždaryti žemėlapį">×</button>
 <div id="zoom29"><button>+</button><button>−</button></div>
 <div id="legend29"><b>⚑</b> Atsiradimo vieta　<span>●</span> Tu　<i>●</i> Žaidėjai</div>`
 const admin=document.createElement('button')
 admin.id='adminMenu29';admin.textContent='Admin menu';admin.hidden=true
 document.body.append(panel,map,admin)
 for(const p of places)$('views29').add(new Option(p[0]))
 let view,hovered,dirty=false
 function pause(){
  $('ride').dispatchEvent(new Event('releasecontrols'))
  keys={};hornEnd?.();car.v=car.side=car.yaw=car.steer=0
 }
 function showAdmin(){
  if(!entry.admin||!driving)return false
  leave()
  if(tour)stopTour()
  if(!map.hidden)toggle()
  if(panel.open)return true
  pause()
  $('time29').value=[Math.floor(env.minutes/60),Math.floor(env.minutes%60)].map(n=>String(n).padStart(2,'0')).join(':')
  $('sky29').selectedIndex=env.override
  $('saved29').textContent=''
  if(!summon.disabled)vetraStatus.textContent=''
  refreshAdminGarage()
  panel.showModal()
  return true
 }
 let flight=null
 const held=new Set(),overlay=document.createElement('div')
 overlay.hidden=true
 overlay.style.cssText='position:fixed;inset:0;z-index:99999;touch-action:none;cursor:grab;color:white;font:14px system-ui;text-align:center'
 overlay.innerHTML='<div style="display:inline-block;margin-top:max(12px,env(safe-area-inset-top));padding:9px;background:#10202de6;border-radius:12px">Free-cam · WASD · Q/E aukštis · Shift greičiau · Vilk žvilgsniui <button>Grįžti · Esc</button></div>'
 document.body.append(overlay)
 function leave(){
  if(!flight)return
  ;[X,Y,follow,azimuth,range,tilt]=flight.saved
  flight=null;held.clear();keys={};overlay.hidden=true
 }
 overlay.querySelector('button').onclick=leave
 $('freeCam34').onclick=()=>{
  if(!entry.admin||!entry.active||!driving||!world||entry.flying||flight)return
  pause();panel.close()
  const a=tilt*Math.PI/180,r=range*Math.sin(a)
  flight={saved:[X,Y,follow,azimuth,range,tilt],x:X+r*Math.sin(azimuth),y:Y+r*Math.cos(azimuth),height:range*Math.cos(a)}
  overlay.hidden=false
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(!flight||e.ctrlKey||e.metaKey||e.altKey||e.code==='F12')return
  e.preventDefault();e.stopImmediatePropagation()
  if(type==='keyup')held.delete(e.code)
  else if(e.code==='Escape')leave()
  else held.add(e.code)
 },true)
 window.addEventListener('blur',()=>{held.clear();if(flight)flight.drag=null})
 overlay.oncontextmenu=e=>e.preventDefault()
 overlay.onpointerdown=e=>{
  if(!flight||e.target!==overlay)return
  overlay.setPointerCapture(e.pointerId)
  flight.drag=[e.clientX,e.clientY,e.pointerId]
 }
 overlay.onpointermove=e=>{
  const d=flight?.drag
  if(!d||d[2]!==e.pointerId)return
  azimuth-=(e.clientX-d[0])*.005
  tilt=clip(tilt-(e.clientY-d[1])*.16,0,55)
  d[0]=e.clientX;d[1]=e.clientY
 }
 overlay.onlostpointercapture=()=>{if(flight)flight.drag=null}
 overlay.onwheel=e=>{if(flight){e.preventDefault();flight.height-=Math.sign(e.deltaY)*2}}
 function fly(dt){
  if(!entry.active||!entry.admin||!driving){leave();return}
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  const speed=dt*(held.has('ShiftLeft')||held.has('ShiftRight')?54:16)
  azimuth+=axis('ArrowLeft','ArrowRight')*dt*1.7
  tilt=clip(tilt+axis('ArrowUp','ArrowDown')*dt*48,0,55)
  follow=-Math.PI/2-azimuth
  const forward=axis('KeyW','KeyS'),right=axis('KeyD','KeyA')
  const dx=Math.cos(follow),dy=Math.sin(follow),step=speed/Math.max(1,Math.hypot(forward,right))
  flight.x+=step*(dx*forward-dy*right)
  flight.y+=step*(dy*forward+dx*right)
  flight.height=clip(flight.height+axis('KeyE','KeyQ')*speed,2,44)
  const a=tilt*Math.PI/180
  range=flight.height/Math.cos(a)
  X=flight.x+dx*range*Math.sin(a);Y=flight.y+dy*range*Math.sin(a)
 }
 const summon=$('summonVetra'),vetraStatus=$('vetraStatus')
 const driveButton=$('driveVetra'),driveStatus=$('vetraDriveStatus')
 let summonTimer
 function bindGarage(button,status,visible,close,index=4){
  const name=index===5?'„Šilą R“':'„Vėtrą“'
  const prepare=index===5?prepareSilasModel:prepareVetraModel
  function refresh(){
   button.textContent=garage33.id===index?'Grįžti į savo automobilį':'Vairuoti '+name
   if(!button.disabled)status.textContent=''
  }
  button.onclick=async()=>{
   if(!visible()||!driving||button.disabled)return
   if(garage33.id===index)garage33.toggleSpecial(index)
   else{
    button.disabled=true
    status.textContent='Įkeliamas automobilio modelis…'
    const account=entry.active
    try{
     await prepare(THREE)
    }catch{
     status.textContent='Nepavyko įkelti automobilio modelio. Bandyk dar kartą.'
     return
    }finally{button.disabled=false}
    status.textContent=''
    if(!visible()||!driving||entry.active!==account)return
    garage33.toggleSpecial(index)
   }
   refresh()
   close()
  }
  return refresh
 }
 const refreshAdminGarage=bindGarage(driveButton,driveStatus,()=>panel.open&&entry.admin,()=>{pause();panel.close()})

 function vetraResult(status){
  clearTimeout(summonTimer)
  summon.disabled=false
  const messages={
   spawned:'„Vėtra“ iškviesta!',active:'„Vėtra“ jau mieste.',noRoad:'Šalia nėra laisvos juostos pravažiuoti. Pabandyk platesnėje gatvėje.',
   busy:'Pabandyk dar kartą po kelių sekundžių.',denied:'Reikia administratoriaus teisių.',
   offline:'Prisijunk prie žaidimo ir sėsk į automobilį.',timeout:'Serveris neatsakė.',
   model:'Nepavyko įkelti „Vėtros“ modelio. Pabandyk dar kartą.'
  }
  vetraStatus.textContent=messages[status]||'Iškviesti nepavyko.'
  if(status==='spawned'&&panel.open)panel.close()
 }
 summon.onclick=async()=>{
  if(!entry.admin||!driving||summon.disabled)return
  summon.disabled=true
  vetraStatus.textContent='Įkeliamas „Vėtros“ modelis…'
  try{
   await prepareVetraModel(THREE)
  }catch{
   return vetraResult('model')
  }
  if(!entry.admin||!driving||!liveDrivers.send({summonVetra:true}))return vetraResult('offline')
  vetraStatus.textContent='Ieškoma laisvos vietos…'
  summonTimer=setTimeout(()=>vetraResult('timeout'),6000)
 }
 const chaseButton=$('chaseAll')
 let chaseTimer
 function chaseStatus(status){
  clearTimeout(chaseTimer)
  chaseButton.disabled=false
  $('chaseStatus').textContent=({started:'Gaudynės pradėtos',denied:'Reikia administratoriaus teisių',busy:'Palaukite',empty:'Nėra vairuotojų'})[status]||'Nepavyko pradėti gaudynių'
  if(status==='started')panel.close()
 }
 chaseButton.onclick=()=>{
  if(!entry.admin||!driving||chaseButton.disabled)return
  if(!liveDrivers.send({chaseAll:true}))return chaseStatus('offline')
  chaseButton.disabled=true
  $('chaseStatus').textContent='Pradedama…'
  chaseTimer=setTimeout(()=>chaseStatus('error'),6000)
 }
 admin.onclick=showAdmin
 panel.querySelector('button').onclick=()=>panel.close()
 panel.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const [h,m]=$('time29').value.split(':').map(Number)
  $('saved29').textContent=liveDrivers.send({setWorld:{minutes:h*60+m,weather:$('sky29').selectedIndex}})?'Siunčiama…':'Nėra ryšio'
 }
 $('view29').onclick=()=>{pause();panel.close();viewPlace($('views29').selectedIndex)}
 $('backPlan').textContent='Admin menu'
 $('backPlan').onclick=()=>{stopTour();showAdmin()}
 $('goDrive').textContent='Grįžti į automobilį'
 const blips=blips296(map,()=>view)
 function paint(){
  dirty=false
  if(map.hidden)return
  const old=[X,Y,z]
  try{
   X=view.x;Y=view.y;z=view.z
   cityPlan295.paint()
   mapRegions.paint(g,view,W,H,hovered)
   g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-X,-Y)
   ordersClient.drawRoute(g,car,z)
   g.restore()
   blips()
   const pos=(u,v)=>[W/2+(u-X)*z,H/2+(v-Y)*z]
   g.save();g.translate(...pos(1814,832));spawnFlag(g,14);g.restore()
   g.save();g.translate(...pos(car.x,car.y));g.beginPath();g.arc(0,0,6,0,7);g.fillStyle='#09b4ad';g.fill();g.strokeStyle='#102939';g.lineWidth=2;g.stroke();g.restore()
  }finally{[X,Y,z]=old}
 }
 function refresh(){if(!dirty&&!map.hidden){dirty=true;requestAnimationFrame(paint)}}
 function hover(x,y){
  const next=x===undefined?undefined:mapRegions.at(g,view.x+(x-W/2)/view.z,view.y+(y-H/2)/view.z)
  if(hovered===next)return
  hovered=next;refresh()
 }
 function toggle(){
  if(!driving||tour||entry.flying)return
  if(!map.hidden){
   map.hidden=true;stopMap();cityPlan295.clear();document.body.classList.remove('view29');keys={};last=performance.now();return
  }
  if(panel.open)panel.close()
  hud296.hide();pause()
  const {a,b,d,e}=boundary
  view={x:(a+d)/2,y:(b+e)/2,z:Math.min((W-48)/(d-a),(H-96)/(e-b))}
  map.hidden=false;document.body.classList.add('view29');refresh()
 }
 $('open29').onclick=radar.onclick=map.querySelector('.close29').onclick=toggle
 radar.title='Žemėlapis (M)'
 const stopMap=mapControls296(map,()=>view,refresh,toggle,hover)
 addEventListener('resize',()=>{hover();refresh()})
 addEventListener('keydown',e=>{
  if(!driving||!entry.active)return
  if(panel.open){e.stopImmediatePropagation();return}
  if(e.code==='KeyM'||!map.hidden){
   e.stopImmediatePropagation();e.preventDefault()
   if(!e.repeat&&['KeyM','Escape'].includes(e.code))toggle()
  }
 },true)
 return {chaseStatus,exitViews(){leave();if(tour)stopTour();if(!map.hidden)toggle();if(panel.open)panel.close()},fly,vetraResult,bindGarage,get free(){return !!flight},blips,showAdmin,closeMap(){if(!map.hidden)toggle()},get mapOpen(){return !map.hidden},get paused(){return !!flight||!entry.active||panel.open||!map.hidden||tour},
  unlock(){hud296.clear();admin.hidden=false},lock(){leave();admin.hidden=true;panel.close();if(tour)stopTour()},
  saved(ok){$('saved29').textContent=ok?'Pritaikyta visiems':'Nepavyko. Patikrink teises.'}}
})()
function spawnFlag(ctx,r){
 ctx.fillStyle='#142735';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()
 ctx.strokeStyle='#ffcf65';ctx.lineWidth=2;ctx.stroke()
 ctx.fillStyle='#ffcf65';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+r*1.35+'px Arial';ctx.fillText('⚑',0,0)
}
