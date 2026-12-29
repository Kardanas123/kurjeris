let graphics34=2
try{const q=localStorage.getItem('graphics34');if(['0','1','2'].includes(q))graphics34=+q}catch{}
const options36={
 curbs:['Street Curbs','Prideda atskirus bordiūrus palei šaligatvius.'],
 road:['PBR Wet Asphalt','Lyjant sumažina asfalto šiurkštumą ir suteikia blizgesio.'],
 reflections:['Planar Reflections','Šlapiame kelyje rodo aplinkos atspindžius. Didina vaizdo plokštės apkrovą.'],
 bloom:['Emissive Bloom','Aplink ryškius žibintus sukuria švelnų švytėjimą.'],
 volume:['Volumetric Lighting','Naktį po gatvės žibintais matomi šviesos pluoštai.'],
 grade:['Warm Color Grading','Šilti saulės tonai ir švelnios vakaro spalvos, išlaikant tamsių vietų kontrastą.'],
 film:['ACES Filmic','Tolygiai sušvelnina ryškią šviesą ir išsaugo detales šviesiose vietose.'],
 mist:['Volumetric Fog','Žemumose kaupiasi švelni migla, stipresnė auštant ir lyjant.'],
 caustics:['Water Caustics','Saulė vandenyje piešia judančius šviesos raštus.'],
 rim:['Fresnel Rim Light','Išryškina slystančią šviesą lapų ir šlapio asfalto pakraščiuose.'],
 noise:['Procedural Noise','Suteikia žemei smulkių spalvos netolygumų.'],
 normals:['Asphalt Normal Mapping','Šviesa išryškina smulkius asfalto nelygumus.'],
 rough:['Roughness Map','Keičia šviesos sklaidą pagal kelio paviršiaus šiurkštumą.'],
 ao:['Ambient Occlusion','Patamsina vietas, kuriose paviršiai susiliečia.'],
 shadows:['Soft Shadows','Dinaminiai medžių, automobilių ir pastatų šešėliai šalia žaidėjo.'],
 spray:['Wheel Particles','Nuo padangų kyla vandens purslai arba dulkės.'],
 blur:['Motion Blur','Važiuojant greitai švelniai sulieja judančius vaizdo kraštus.'],
 wind:['Vegetation Wind','Vėjas judina medžių lajas. Per audrą judesiai stipresni.']
}
function preset36(level){
 return Object.fromEntries(Object.keys(options36).map(k=>[k,level===2||level===1&&['curbs','shadows','wind'].includes(k)]))
}
const fx36=preset36(graphics34)
try{
 const saved=JSON.parse(localStorage.getItem('features36'))
 // Only migrate exact legacy presets. Keep individually configured combinations.
 const oldHigh=graphics34===2&&!localStorage.getItem('preset44')&&saved&&Object.keys(options36).every(k=>saved[k]===['curbs','shadows','wind','rim','spray','volume'].includes(k))
 const oldMedium=graphics34===1&&!localStorage.getItem('preset41')&&saved&&Object.keys(options36).every(k=>saved[k]===['curbs','wind'].includes(k))
 if(!oldHigh&&!oldMedium)for(const k in fx36)if(typeof saved?.[k]==='boolean')fx36[k]=saved[k]
}catch{}
const hud296=(()=>{
 const icon=$('audio15'),tools=icon.parentElement
 const mixer=document.createElement('section')
 mixer.id='mixer296';mixer.hidden=true
 mixer.innerHTML='<strong>Nustatymai</strong><span>Garsumas</span><input aria-label="Garsumas" type="range" min="0" max="100"><output></output><span>Radijas</span><input aria-label="Radijo garsumas" type="range" min="0" max="100"><output></output>'
 const radioValue=mixer.lastChild
 radioValue.id='phoneRadioLevel'
 mixer.insertAdjacentHTML('beforeend',`
  <label for="preset36">Grafikos profilis</label>
  <select id="preset36"><option>Žema</option><option>Vidutinės</option><option>Aukštas</option><option disabled>Individualus</option></select>
  <label for="resolution36">Raiška ir matomumas</label>
  <select id="resolution36"><option>Žema</option><option>Vidutinės</option><option>Aukštas</option></select>
  <div id="features36"></div>`)
 const quality=mixer.querySelector('#preset36'),resolution=mixer.querySelector('#resolution36'),checks={}
 function syncOptions(){
  const preset=preset36(graphics34)
  quality.selectedIndex=Object.keys(fx36).every(k=>fx36[k]===preset[k])?graphics34:3
  resolution.selectedIndex=graphics34
  for(const k in checks)checks[k].checked=fx36[k]
 }
 function change(level,changes){
  const rebuild=level!==graphics34||['noise','normals','rough','caustics','reflections'].some(k=>k in changes&&changes[k]!==fx36[k])||('road' in changes&&changes.road!==fx36.road)
  graphics34=level
  Object.assign(fx36,changes)
  syncOptions()
  try{
   localStorage.setItem('graphics34',graphics34)
   localStorage.setItem('features36',JSON.stringify(fx36))
   localStorage.setItem('preset41','1')
   localStorage.setItem('preset44','1')
  }catch{}
  if(rebuild)world?.invalidate()
 }
 const hint=document.createElement('div')
 hint.id='graphicHint39';hint.hidden=true;document.body.append(hint)
 function explain(el,text){
  function show(){
   hint.textContent=text;hint.hidden=false
   const rect=el.getBoundingClientRect()
   hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,rect.right+9))+'px'
   hint.style.top=Math.max(6,Math.min(innerHeight-hint.offsetHeight-6,rect.bottom+3))+'px'
  }
  el.onmouseenter=el.onfocusin=show
  el.onmouseleave=el.onfocusout=()=>{hint.hidden=true}
 }
 mixer.onscroll=()=>{hint.hidden=true}
 explain(quality,'Pritaiko paruoštą grafikos rinkinį. Pakeitus parinktis rankiniu būdu rodoma „Individualus“.')
 explain(resolution,'Keičia vaizdo raišką, žemės tekstūrų kokybę ir matomą atstumą.')
 for(const [k,[title,description]] of Object.entries(options36)){
  const label=document.createElement('label'),input=checks[k]=document.createElement('input')
  input.type='checkbox';input.onchange=()=>change(graphics34,{[k]:input.checked})
  explain(label,description);input.setAttribute("aria-description",description)
  label.append(title,input);mixer.querySelector('#features36').append(label)
 }
 quality.onchange=()=>change(quality.selectedIndex,preset36(quality.selectedIndex))
 resolution.onchange=()=>change(resolution.selectedIndex,{})
 mixer.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()})
 syncOptions()
 const credits=$('mapCredits43')
 mixer.append(credits,$('logoutBtn'),$('logoutNote'))
 credits.hidden=false
 tools.append($('nick331'),mixer)
 const stack=document.createElement('div'),row=document.createElement('div')
 stack.id='status35';row.id='user35'
 const info=document.querySelector('#ride .right15'),address=document.querySelector('#ride .left15')
 $('name331').remove()
 row.append(tools,$('online296'))
 stack.append(row,info,address)
 $('ride').append(stack)
 $('street15').insertAdjacentHTML('beforebegin','<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>')
 const slider=mixer.querySelector('input')
 mixer.setAttribute('aria-label','Nustatymai')
 icon.setAttribute('aria-controls',mixer.id)
 icon.setAttribute('aria-expanded','false')
 icon.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 2h4l.6 2.6 2 .9 2.3-1.4 2.9 3-1.4 2.3.8 2 2.3.6v3l-2.7.6-.9 2 1.2 2.1-2.8 2.7-2.2-1.3-2 .8-.5 2.1H10l-.6-2.5-2-.9-2.3 1.3-2.8-2.8 1.4-2.3-.9-2L.5 14v-3.5l2.5-.6.9-2-1.2-2.2 2.8-2.6L8 4.5l1.5-.5Z" transform="translate(1 0) scale(.91)"/><circle cx="12" cy="12" r="3.6"/></svg>'
 icon.title='Nustatymai';icon.setAttribute('aria-label','Nustatymai')
 const radio=mixer.querySelectorAll('input')[1]
 radio.value=48
 try{radio.value=localStorage.getItem('radio334')??48}catch{}
 radio.oninput=()=>{apply();try{localStorage.setItem('radio334',radio.value)}catch{}}
 radio.onkeydown=e=>e.stopPropagation()
 let level=1
 try{level=clip(Number(localStorage.getItem('gain296')??100)/100,0,1)}catch{}
 slider.value=Math.round(level*100)
 function apply(){
  level=Number(slider.value)/100
  env.muted=!level
  slider.nextElementSibling.value=slider.value+'%'
  radioValue.value=radio.value+'%'
  audioLevel()
  if(station)station.volume=radio.value/100*level
 }
 slider.oninput=()=>{apply();try{localStorage.setItem('gain296',slider.value)}catch{}}
 function hide(){
  hint.hidden=true
  if(mixer.closest('#phone'))return
  mixer.hidden=true
  icon.setAttribute('aria-expanded','false')
 }
 icon.onclick=()=>{hint.hidden=true;allowSound();mixer.hidden=!mixer.hidden;icon.setAttribute('aria-expanded',String(!mixer.hidden))}
 document.addEventListener('pointerdown',e=>{if(!icon.contains(e.target)&&!mixer.contains(e.target))hide()},true)
 slider.onkeydown=e=>e.stopPropagation()
 document.addEventListener('keydown',e=>{
  if(!mixer.closest('#phone')&&!mixer.hidden&&e.key==='Escape'){e.stopPropagation();hide();icon.focus()}
 },true)
 const check=document.createElement('label')
 check.innerHTML='<input type="checkbox" id="metrics296"> Debug · diagnostika'
 $('options29').append(check)
 const box=document.createElement('pre')
 box.id='debug296';box.hidden=true;document.body.append(box)
 const data={bytes:0,packets:0,players:0,frames:0,peak:0}
 let stamp=0,net=0
 let over33=0,over50=0
 function resetWindow(t){
  stamp=t;data.frames=data.bytes=data.peak=data.packets=over33=over50=0
 }
 const recorder=metricsRecorder297(check,resetWindow,flush)
 function clear(){recorder.finish();box.hidden=true;check.firstChild.checked=false}
 check.firstChild.onchange=()=>{
  box.hidden=!entry.admin||!check.firstChild.checked
  if(!recorder.active)resetWindow(performance.now())
 }
 const encoder=new TextEncoder()
 function packet(raw,count){
  if(count!=null)data.players=count
  if(box.hidden&&!recorder.active)return
  data.bytes+=encoder.encode(raw).length;data.packets++;net=performance.now()
 }
 function frame(t,dt){
  if(box.hidden&&!recorder.active)return
  if(!entry.admin)return clear()
  dt=Math.max(0,Math.min(dt,t-stamp));data.frames++;data.peak=Math.max(data.peak,dt)
  if(dt>33.333)over33++;if(dt>50)over50++
  if(t-stamp>=500)flush(t)
 }
 function flush(t){
  if(t<=stamp||(!data.frames&&!data.packets))return
  const seconds=(t-stamp)/1000,stats=world?.renderStats()||{},[tiles,done,queue,tileBuildMs]=world?.stats()||[0,0,0]
  const n=k=>data[k]??0
  if(recorder.active){
   const round=v=>Math.round(v*100)/100
   recorder.sample({
    elapsedMs:round(t-recorder.start),intervalMs:round(t-stamp),mode:panels.mapOpen?'MAP':tour?'3D':panels.paused?'AFK':'LIVE',
    frames:data.frames,fps:round(data.frames/seconds),maxFrameMs:round(data.peak),over33ms:over33,over50ms:over50,
    x:round(car.x),z:round(car.y),kmh:round(car.v*3.6),players:n('players'),nearbyPlayers:n('remote'),
    server:data.server, npcCars:n('cars'),crashes:n('crashes'),parked:n('parked'),pedestrians:n('people'),lamps:n('lamps'),
    signs:n('signs'),props:n('props'),signals:n('signals'),tiles,queue,tilesCreated:done,tileBuildMs,
    drawCalls:stats.calls||0,triangles:stats.triangles||0,renderScale:perf.scale,
    wsBytes:data.bytes,wsPackets:data.packets,wsKiBps:round(data.bytes/1024/seconds),wsMsgPerSec:round(data.packets/seconds),
    rttMs:data.rtt??null,lastPacketMs:net?Math.max(0,Math.round(t-net)):null
   })
  }
  if(!box.hidden)box.textContent=[
   'DEV  /  34.0     '+(panels.mapOpen?'MAP':tour?'3D':panels.paused?'AFK':'LIVE'),
   Math.round(data.frames/seconds)+' FPS   max '+data.peak.toFixed(1)+' ms',
   'X '+car.x.toFixed(1)+'  Z '+car.y.toFixed(1)+'  '+Math.round(car.v*3.6)+' km/h',
   'Žaidėjai '+n('players')+'   šalia '+n('remote'),
   'KLIENTAS · NPC auto '+n('cars')+'   avarijos '+n('crashes'),
   'Parkuoja '+n('parked')+'   pėstieji '+n('people'),
   'Žibintai '+n('lamps')+'   ženklai '+n('signs'),
   'Kiti objektai '+n('props')+'   sankryžų signalai '+n('signals'),
   'Plytelės '+tiles+'   eilė '+queue+'   sukurta '+done,
   'Draw calls '+(stats.calls||0)+'   tris '+Math.round((stats.triangles||0)/1000)+'k',
   'WS ↓ '+(data.bytes/1024/seconds).toFixed(1)+' KiB/s   '+Math.round(data.packets/seconds)+' msg/s',
   ...(data.server?[
    'SERVERIS · ryšiai '+data.server.clients+'   vairuoja '+data.server.drivers,
    'NPC '+data.server.cars+'   stovi '+data.server.parked+'   avarijos '+data.server.crashes,
    'Tarnybos '+data.server.services+'   simuliacija '+data.server.tickMs+' ms'
   ]:[]),
   'Ping (RTT) '+(data.rtt==null?'—':data.rtt+' ms'),
   'Nuo paskutinio paketo '+(net?Math.max(0,Math.round(t-net))+' ms':'—')
  ].join('\n')
  resetWindow(t)
 }
 return {get measuring(){return !box.hidden||recorder.active},get radioGain(){return radio.value/100*level},get level(){return level},apply,hide,clear,frame,packet,data}
})()
hud296.apply()
