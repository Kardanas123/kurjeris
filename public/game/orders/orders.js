// Telefono „Užsakymai" programėlė. Priima serverio ws pranešimus per
// network.js ir leidžia valdyti užsakymus.
const ordersClient=(()=>{
 const escalation=[[0,1],[30000,1.1],[60000,1.2],[90000,1.3],[120000,1.5],[150000,1.6]]
 function factor(age){
  if(!(age>0))return 1
  for(let i=1;i<escalation.length;i++){
   const [t1,f1]=escalation[i-1],[t2,f2]=escalation[i]
   if(age<=t2)return f1+(f2-f1)*(age-t1)/(t2-t1)
  }
  return escalation[escalation.length-1][1]
 }
 const euro=cents=>(cents/100).toLocaleString('lt-LT',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'
 const km=m=>(m/1000).toFixed(1).replace('.',',')+' km'
 function clock(ms){
  const s=Math.max(0,Math.floor(ms/1000))
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 }
 const reasons={taken:'Šis užsakymas jau paimtas.',far:'Privažiuok arčiau taško.',moving:'Sustok prie taško.',limit:'Jau turi aktyvų užsakymą.',cooldown:'Trumpam negali imti užsakymų.',state:'Netinkama užsakymo būsena.'}


 let list=[], active=null, clockOffset=0, cooldownUntil=0

 const navigation=courierNavigation(routes)
 const phone=document.getElementById('phone')
 const empty={updateNavigation(){},drawRoute(){},receive(){},list:()=>[],active:()=>null,accept(){},pickup(){},deliver(){}}
 if(!phone)return empty

 const home=document.createElement('div')
 home.className='ordScreen';home.id='ordHome'
 const icon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
 home.innerHTML=`
  <div class="ordClock"><strong id="ordTime"></strong><span>Panevėžys · <span id="ordWeather"></span></span></div>
  <div class="ordWallet"><span>Balansas</span><strong id="ordHomeBal">—</strong><small id="ordHomeInfo"></small></div>
  <div class="ordDock">
   <button id="ordOpen"><b>${icon('M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5V14')}<span id="ordCount" hidden></span></b>Kurjeris</button>
   <button id="ordMap"><b>${icon('M3 4l6-2 6 3 6-2v17l-6 2-6-3-6 2zM9 2v17M15 5v17')}</b>Žemėlapis</button>
   <button id="ordSound" aria-label="Naujų užsakymų garsas"><b>${icon('M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0M12 2v1')}</b><span></span></button>
  </div>`
 const driveNav=document.createElement('section')
 driveNav.id='driveNav'
 driveNav.innerHTML='<b id="driveArrow" aria-hidden="true"></b><span><strong id="driveTurn"></strong><small id="driveStreet"></small></span><small id="driveStage"></small>'
 $('ride').append(driveNav)
 const offer=document.createElement('button')
 offer.type='button'
 offer.id='driveOffer'
 offer.hidden=true
 offer.textContent='Naujas užsakymas'
 offer.onclick=()=>{offer.hidden=true;gamePhone.open();if(!phone.hidden)showOrders()}
 $('ride').append(offer)
 let offerTimer
 const arrival=document.createElement('button')
 arrival.type='button'
 arrival.id='driveArrival'
 arrival.hidden=true
 arrival.onclick=()=>{gamePhone.open();if(!phone.hidden)showOrders()}
 driveNav.append(arrival)
 const orders=document.createElement('div')
 orders.className='ordScreen';orders.id='ordOrders';orders.hidden=true
 orders.innerHTML=`<div class="ordHead"><button class="ordBack" id="ordBack" aria-label="Atgal">‹</button><h2>Kurjeris</h2><button id="ordCancel" hidden>Atsisakyti</button></div>
  <div class="ordMsg" id="ordWait"></div>
  <div class="ordMsg" role="status" id="ordMsg"></div>
  <div id="ordBody"></div>`
 phone.append(home,orders)

 const bell=$('ordSound')
 let alerts=true,clipPromise
 try{alerts=localStorage.getItem('courierAlerts')!=='off'}catch{}
 function syncBell(){
  bell.setAttribute('aria-pressed',String(alerts))
  bell.lastElementChild.textContent=alerts?'Užsakymų pranešimų garsas įjungtas':'Užsakymų pranešimų garsas išjungtas'
 }
 syncBell()
 async function notify(){
  if(!alerts||env.muted||!soundBus||soundBus.state!=='running'||document.hidden)return
  try{
   clipPromise??=fetch('game/sounds/new-order.wav?v=2').then(r=>r.arrayBuffer()).then(bytes=>soundBus.decodeAudioData(bytes))
   const buffer=await clipPromise
   if(!alerts||active||env.muted||document.hidden)return
   const source=soundBus.createBufferSource()
   source.buffer=buffer
   source.connect(volume)
   source.start()
  }catch{clipPromise=null}
 }

 const launch=document.getElementById('phoneLaunch')
 let badge=null
 if(launch){badge=document.createElement('span');badge.className='ordBadge';badge.hidden=true;launch.append(badge)}


 function serverNow(){return Date.now()+clockOffset}
 function carPos(){return typeof car!=='undefined'&&car?{x:car.x,y:car.y,v:car.v||0,a:car.a||0}:null}

 function navTarget(a){return a.status==='ACCEPTED'?{x:a.px,y:a.py}:{x:a.dx,y:a.dy}}
 function updateNavigation(pos,chart,mx,my){
  if(!active){
   hudText('driveArrow','')
   hudText('driveTurn',$('street15').textContent||'Panevėžys')
   hudText('driveStreet','')
   hudText('driveStage','')
   arrival.hidden=true
   return
  }
  navigation.update(pos)
  const guide=navigation.guidance(pos)
  const distance=guide.meters>=1000?km(guide.meters):Math.round(guide.meters)+' m'
  const toPickup=active.status==='ACCEPTED'
  const target=navTarget(active)
  const arrived=Math.hypot(pos.x-target.x,pos.y-target.y)<=18&&Math.abs(pos.v||0)<=1.5
  arrival.hidden=!arrived
  if(arrived)hudText('driveArrival',toPickup?'Paimti':'Perduoti')
  hudText('driveArrow',guide.symbol)
  hudText('driveTurn',arrived?'Atvykai':guide.label)
  hudText('driveStreet',[guide.meters>0?distance:'',guide.street].filter(Boolean).join(' · '))
  hudText('driveStage',toPickup?'Į restoraną':'Pas klientą')
  if(phone.hidden||orders.hidden)return
  const c=document.getElementById('ordNav')
  if(!c)return
  const w=c.clientWidth,h=c.clientHeight
  if(!w||!h)return
  const dpr=Math.min(2,window.devicePixelRatio||1)
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  const g=c.getContext('2d'),scale=Math.max(1.2,Math.hypot(w/2,h*.67)/175)
  g.setTransform(dpr,0,0,dpr,w*dpr/2,h*dpr*.67)
  g.save()
  g.rotate(-pos.a-Math.PI/2)
  g.scale(scale,scale);g.translate(-pos.x,-pos.y)
  g.drawImage(chart,mx-300,my-300)
  navigation.draw(g,pos,scale)
  g.restore()
  g.fillStyle='#063973';g.strokeStyle='white';g.lineWidth=2;g.lineJoin='round'
  g.beginPath();g.moveTo(0,-13);g.lineTo(9,9);g.lineTo(0,5);g.lineTo(-9,9);g.closePath();g.fill();g.stroke()
  hudText('ordArrow',guide.symbol)
  hudText('ordTurn',guide.label)
  hudText('ordNextStreet',guide.street||'')
  hudText('ordNavDist',distance)
 }

 function listHTML(){
  if(!list.length)return '<div class="ordEmpty">Laisvų užsakymų nėra — palauk…</div>'
  return '<div class="ordList">'+list.map(o=>{
   const [id,name,px,py,dx,dy,baseCents,routeMeters,createdAt,expiresAt]=o
   return `<div class="ordCard" data-id="${id}" data-base="${baseCents}" data-born="${createdAt}" data-exp="${expiresAt}" data-px="${px}" data-py="${py}">
    <div class="ordName">🍽 ${name}</div>
    <div class="ordRow"><span>📦 iki paėmimo <b class="ordDist">—</b></span><span class="ordReward">—</span></div>
    <div class="ordRow"><span>🏠 pristatymas ${km(routeMeters)}</span><span class="ordTimer">—</span></div>
    <button data-accept="${id}">Priimti</button>
   </div>`
  }).join('')+'</div>'
 }

 function activeHTML(a){
  const picked=a.status==='PICKED_UP'
  const street=picked?(a.dropStreet||''):(a.pickupStreet||'')
  return `<div class="ordCard ordNavCard">
   <div class="ordRow"><span>${picked?'2 / 2 · Pristatymas':'1 / 2 · Paėmimas'}</span><span class="ordReward">${euro(a.rewardCents)}</span></div>
   <div class="ordName">${picked?(street||'Klientas'):a.venue}</div>
   <div class="ordNavInfo"><span id="ordArrow">↑</span><div><b id="ordTurn">Skaičiuojamas maršrutas…</b><small id="ordNextStreet"></small></div></div>
   <canvas id="ordNav" class="ordNav" aria-label="Maršrutas iki užsakymo vietos"></canvas>
   <div class="ordRow"><b id="ordNavDist">—</b><span>${picked?'Iki kliento':street||'Iki restorano'}</span></div>
   <div class="ordMsg" id="ordHint"></div>
   ${picked?'<button data-act="deliver">Pristatyta klientui</button>':'<button data-act="pickup">Paimta iš restorano</button>'}
  </div>`
 }

 function renderBody(){
  $('ordCancel').hidden=!active
  const body=document.getElementById('ordBody')
  if(body)body.innerHTML=active?activeHTML(active):listHTML()
 }

 function updateBadge(){
  if(!badge)return
  const n=active?0:list.length
  badge.hidden=!n
  $('ordCount').hidden=!n
  if(n)badge.textContent=$('ordCount').textContent=n
 }

 function tickUI(){
  const t=serverNow(),pos=carPos()
  const wait=Math.max(0,Math.ceil((cooldownUntil-t)/1000))
  const penalty=wait?'Priimti galėsi po '+clock(wait*1000):''
  hudText('ordWait',penalty)
  hudText('ordTime',$('clock15').textContent)
  hudText('ordWeather',$('weather15').textContent)
  for(const card of document.querySelectorAll('#ordBody .ordCard[data-id]')){
   card.querySelector('[data-accept]').disabled=wait>0
   const base=+card.dataset.base,born=+card.dataset.born,exp=+card.dataset.exp
   const px=+card.dataset.px,py=+card.dataset.py
   const rw=card.querySelector('.ordReward');if(rw)rw.textContent=euro(Math.round(base*factor(t-born)))
   const tm=card.querySelector('.ordTimer');if(tm)tm.textContent=clock(exp-t)
   const ds=card.querySelector('.ordDist');if(ds)ds.textContent=pos?km(Math.hypot(px-pos.x,py-pos.y)):'—'
  }
  if(active){
   const target=navTarget(active)
   const hint=document.getElementById('ordHint')
   if(pos){
    const d=Math.hypot(target.x-pos.x,target.y-pos.y)
    if(hint)hint.textContent=d>18?'Privažiuok arčiau taško.':Math.abs(pos.v)>1.5?'Sustok prie taško.':'✓ Vietoje – spausk mygtuką.'
   }else{
    if(hint)hint.textContent=''
   }
  }
  const balance=document.getElementById('balance333')
  if(balance&&!balance.hidden)hudText('ordHomeBal',balance.textContent+' €')
  const info=document.getElementById('ordHomeInfo')
  if(info)info.textContent=penalty||(active?'Aktyvus užsakymas':'Laisvų užsakymų: '+list.length)
 }

 function setBalance(cents){
  const el=document.getElementById('balance333')
  if(el){el.hidden=false;el.textContent=(cents/100).toLocaleString('lt-LT',{minimumFractionDigits:2,maximumFractionDigits:2})}
  hudText('ordHomeBal',euro(cents))
 }

 function send(data){if(!liveDrivers.send(data))hudText('ordMsg','Nėra ryšio su serveriu.')}

 function refresh(){renderBody();updateBadge();tickUI()}
 function showOrders(){gamePhone.show(orders);refresh()}
 function showHome(){gamePhone.show(home)}

 function handleResult(r){
  if(Number.isFinite(r.balanceCents))setBalance(r.balanceCents)
  const el=document.getElementById('ordMsg')
  if(el)el.textContent=r.ok?'':(reasons[r.reason]||'Nepavyko.')
 }

 function receive(m){
  if(m.orders){
   const previous=list
   list=m.orders.list||[]
   if(Number.isFinite(m.orders.now))clockOffset=m.orders.now-Date.now()
   if(!active&&!m.orders.snapshot&&serverNow()>=cooldownUntil&&list.some(([id])=>!previous.some(o=>o[0]===id))){
    notify()
    if(phone.hidden){
     offer.hidden=false
     clearTimeout(offerTimer)
     offerTimer=setTimeout(()=>{offer.hidden=true},3800)
    }
   }
   if(!list.length)offer.hidden=true
   if(!active)refresh()
  }
  if(Object.prototype.hasOwnProperty.call(m,'order')){
   if(Number.isFinite(m.now))clockOffset=m.now-Date.now()
   cooldownUntil=m.cooldownUntil||0
   active=m.order
   navigation.setTarget(active?navTarget(active):null)
   if(active)offer.hidden=true
   refresh()
  }
  if(m.orderResult)handleResult(m.orderResult)
 }

 $('ordOpen').onclick=showOrders
 $('ordMap').onclick=()=>{gamePhone.close();radar.click()}
 bell.onclick=()=>{
  alerts=!alerts
  syncBell()
  try{localStorage.setItem('courierAlerts',alerts?'on':'off')}catch{}
  if(alerts)allowSound()
 }
 $('ordCancel').onclick=()=>{
  if(!active)return
  $('ordCancel').hidden=true
  $('ordBody').innerHTML=`<div class="ordCard ordConfirm"><strong>Atsisakyti užsakymo?</strong>
   <span>Atlygio negausi. ${Math.ceil(active.cancelPenaltyMs/1000)} s negalėsi priimti kitų užsakymų.</span>
   <button id="ordKeep">Tęsti užsakymą</button>
   <button id="ordConfirm">Taip, atsisakyti</button></div>`
  $('ordKeep').onclick=refresh
  $('ordConfirm').onclick=()=>{
   send({order:{action:'cancel',id:active.id}})
   refresh()
  }
  phone.scrollTop=0
 }
 orders.addEventListener('click',e=>{
  if(e.target.closest('#ordBack'))return showHome()
  const acc=e.target.closest('[data-accept]')
  if(acc)return send({order:{action:'accept',id:acc.dataset.accept}})
  const act=e.target.closest('[data-act]')
  if(act&&active)send({order:{action:act.dataset.act,id:active.id}})
 })
 setInterval(tickUI,1000)

 return {
  receive,updateNavigation,drawRoute:navigation.draw,
  list:()=>list.slice(),
  active:()=>active,
  accept:id=>send({order:{action:'accept',id}}),
  pickup:id=>send({order:{action:'pickup',id}}),
  deliver:id=>send({order:{action:'deliver',id}})
 }
})()
