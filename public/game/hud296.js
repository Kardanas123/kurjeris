const hud296=(()=>{
 const icon=$('audio15'),tools=icon.parentElement
 const mixer=document.createElement('label')
 mixer.id='mixer296';mixer.hidden=true
 mixer.innerHTML='<input aria-label="Garsumas" type="range" min="0" max="100"><output></output>'
 tools.append(mixer)
 const slider=mixer.firstChild
 icon.title='Garsumas';icon.setAttribute('aria-label','Garsumas')
 let level=1
 try{level=clip(Number(localStorage.getItem('gain296')??100)/100,0,1)}catch{}
 slider.value=Math.round(level*100)
 function apply(){
  level=Number(slider.value)/100
  env.muted=!level
  icon.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(level?'M16 8Q20 12 16 16'+(level>.5?' M19 5Q25 12 19 19':''):'M16 9l6 6m0-6-6 6')+'"/></svg>'
  mixer.lastChild.value=slider.value+'%'
  audioLevel()
  if(station)station.volume=.48*level
 }
 slider.oninput=()=>{apply();try{localStorage.setItem('gain296',slider.value)}catch{}}
 function hide(){mixer.hidden=true;icon.setAttribute('aria-expanded','false')}
 icon.onclick=()=>{allowSound();mixer.hidden=!mixer.hidden;icon.setAttribute('aria-expanded',String(!mixer.hidden))}
 document.addEventListener('pointerdown',e=>{if(!tools.contains(e.target))hide()},true)
 slider.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')hide()}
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
    npcCars:n('cars'),crashes:n('crashes'),parked:n('parked'),pedestrians:n('people'),lamps:n('lamps'),
    signs:n('signs'),props:n('props'),signals:n('signals'),tiles,queue,tilesCreated:done,tileBuildMs,
    drawCalls:stats.calls||0,triangles:stats.triangles||0,renderScale:perf.scale,
    wsBytes:data.bytes,wsPackets:data.packets,wsKiBps:round(data.bytes/1024/seconds),wsMsgPerSec:round(data.packets/seconds),
    lastPacketMs:net?Math.max(0,Math.round(t-net)):null
   })
  }
  if(!box.hidden)box.textContent=[
   'DEV  /  30.8     '+(panels.mapOpen?'MAP':tour?'3D':panels.paused?'AFK':'LIVE'),
   Math.round(data.frames/seconds)+' FPS   max '+data.peak.toFixed(1)+' ms',
   'X '+car.x.toFixed(1)+'  Z '+car.y.toFixed(1)+'  '+Math.round(car.v*3.6)+' km/h',
   'Žaidėjai '+n('players')+'   šalia '+n('remote'),
   'NPC auto '+n('cars')+'   avarijos '+n('crashes'),
   'Parkuoja '+n('parked')+'   pėstieji '+n('people'),
   'Žibintai '+n('lamps')+'   ženklai '+n('signs'),
   'Kiti objektai '+n('props')+'   sankryžų signalai '+n('signals'),
   'Plytelės '+tiles+'   eilė '+queue+'   sukurta '+done,
   'Draw calls '+(stats.calls||0)+'   tris '+Math.round((stats.triangles||0)/1000)+'k',
   'WS ↓ '+(data.bytes/1024/seconds).toFixed(1)+' KiB/s   '+Math.round(data.packets/seconds)+' msg/s',
   'Paskutinis paketas '+(net?Math.max(0,Math.round(t-net))+' ms':'—')
  ].join('\n')
  resetWindow(t)
 }
 return {get level(){return level},apply,hide,clear,frame,packet,data}
})()
hud296.apply()
