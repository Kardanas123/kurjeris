const panels=(()=>{
 const panel=document.createElement('dialog'),map=document.createElement('section')
 panel.id='admin29';map.id='city29';map.hidden=true
 panel.innerHTML=`<header>Miesto valdymas<button class="close29" aria-label="Uždaryti">×</button></header>
 <form><label>Laikas<input type="time" required id="time29"></label>
 <label>Oras<select id="sky29"><option>Automatinis</option><option>Giedra</option><option>Lietus</option><option>Perkūnija</option><option>Rūkas</option></select></label>
 <button class="apply29">Taikyti visiems</button></form><output id="saved29"></output>
 <div id="options29"><strong>Mano žemėlapis</strong></div>
 <button id="open29">Atverti žemėlapį</button>
 <label>3D apžvalgos<select id="views29"></select></label><button id="view29">Peržiūrėti</button>`
 map.innerHTML=`<button class="close29" aria-label="Uždaryti žemėlapį">×</button>
 <div id="zoom29"><button>+</button><button>−</button></div>
 <div id="legend29"><b>⚑</b> Atsiradimo vieta　<span>●</span> Tu　<i>●</i> Žaidėjai</div>`
 const admin=document.createElement('button')
 admin.id='adminMenu29';admin.textContent='Admin menu';admin.hidden=true
 document.body.append(panel,map,admin)
 for(const name of ['tex','survey','alt'])$('options29').append($(name).parentElement)
 $('options29').append($('layers'))
 $('options29').onchange=()=>world?.invalidate()
 for(const p of places)$('views29').add(new Option(p[0]))
 let view,dragging,dirty=false
 function pause(){
  keys={};hornEnd?.();car.v=car.side=car.yaw=car.steer=0
 }
 function showAdmin(){
  if(!entry.admin||!driving)return false
  if(tour)stopTour()
  if(!map.hidden)toggle()
  if(panel.open)return true
  pause()
  $('time29').value=[Math.floor(env.minutes/60),Math.floor(env.minutes%60)].map(n=>String(n).padStart(2,'0')).join(':')
  $('sky29').selectedIndex=env.override
  $('saved29').textContent=''
  panel.showModal()
  return true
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
 function toggle(){
  if(!driving||tour||entry.flying)return
  if(!map.hidden){
   stopMap();cityPlan295.clear();map.hidden=true;dragging=null;document.body.classList.remove('view29');keys={};last=performance.now();return
  }
  if(panel.open)panel.close()
  hud296.hide();pause();view={x:car.x,y:car.y,z:Math.max(.35,Math.min(W,H)/950)}
  map.hidden=false;document.body.classList.add('view29');refresh()
 }
 $('open29').onclick=radar.onclick=map.querySelector('.close29').onclick=toggle
 radar.title='Žemėlapis (M)'
 const stopMap=mapControls296(map,()=>view,refresh,toggle)
 addEventListener('resize',refresh)
 addEventListener('keydown',e=>{
  if(!driving||!entry.active)return
  if(panel.open){e.stopImmediatePropagation();return}
  if(e.code==='KeyM'||!map.hidden){
   e.stopImmediatePropagation();e.preventDefault()
   if(!e.repeat&&['KeyM','Escape'].includes(e.code))toggle()
  }
 },true)
 return {blips,showAdmin,closeMap(){if(!map.hidden)toggle()},get mapOpen(){return !map.hidden},get paused(){return !entry.active||panel.open||!map.hidden||tour},
  unlock(){hud296.clear();admin.hidden=false},lock(){admin.hidden=true;panel.close();if(tour)stopTour()},
  saved(ok){$('saved29').textContent=ok?'Pritaikyta visiems':'Nepavyko. Patikrink teises.'}}
})()
function spawnFlag(ctx,r){
 ctx.fillStyle='#142735';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()
 ctx.strokeStyle='#ffcf65';ctx.lineWidth=2;ctx.stroke()
 ctx.fillStyle='#ffcf65';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+r*1.35+'px Arial';ctx.fillText('⚑',0,0)
}
