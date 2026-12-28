// Telefono „Užsakymai" programėlė. Priima serverio ws pranešimus per
// network.js ir leidžia valdyti užsakymus. Telefono HUB (phone.js) neliečiamas.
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
 const km=m=>(m/1000).toFixed(1)+' km'
 function clock(ms){
  const s=Math.max(0,Math.floor(ms/1000))
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 }
 const reasons={taken:'Šis užsakymas jau paimtas.',far:'Privažiuok arčiau taško.',moving:'Sustok prie taško.',limit:'Jau turi aktyvų užsakymą.',cooldown:'Trumpam negali imti užsakymų.',state:'Netinkama užsakymo būsena.'}
 const statusNames={ACCEPTED:'Priimtas',PICKED_UP:'Paimta'}

 let list=[], active=null, clockOffset=0, raf=0

 const phone=document.getElementById('phone')
 const empty={receive(){},list:()=>[],active:()=>null,accept(){},pickup(){},deliver(){}}
 if(!phone)return empty

 const home=document.createElement('div')
 home.className='ordScreen';home.id='ordHome'
 home.innerHTML=`<div class="ordStatus">Kurjeris · Prisijungęs</div>
  <button class="ordAppBtn" id="ordOpen"><b>📦</b><span>Užsakymai<br><small id="ordHomeBal">0,00 €</small></span></button>
  <div class="ordBal" id="ordHomeInfo">Laisvų užsakymų: 0</div>`
 const orders=document.createElement('div')
 orders.className='ordScreen';orders.id='ordOrders';orders.hidden=true
 orders.innerHTML=`<div class="ordHead"><button class="ordBack" id="ordBack" aria-label="Atgal">‹</button><h2>Užsakymai</h2></div>
  <div class="ordMsg" id="ordMsg"></div>
  <div id="ordBody"></div>`
 phone.append(home,orders)

 const launch=document.getElementById('phoneLaunch')
 let badge=null
 if(launch){badge=document.createElement('span');badge.className='ordBadge';badge.hidden=true;launch.append(badge)}


 function serverNow(){return Date.now()+clockOffset}
 function carPos(){return typeof car!=='undefined'&&car?{x:car.x,y:car.y,v:car.v||0,a:car.a||0}:null}

 function navTarget(a){return a.status==='ACCEPTED'?{x:a.px,y:a.py}:{x:a.dx,y:a.dy}}
 function navActive(){return !!active&&!orders.hidden&&!phone.hidden}
 function startNav(){if(!raf&&navActive())raf=requestAnimationFrame(navFrame)}
 function navFrame(){
  raf=0
  if(!navActive())return
  drawNav()
  raf=requestAnimationFrame(navFrame)
 }
 function drawNav(){
  const c=document.getElementById('ordNav')
  if(!c||!active)return
  const w=c.clientWidth,h=c.clientHeight
  if(!w||!h)return
  const dpr=Math.min(2,window.devicePixelRatio||1)
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  const g=c.getContext('2d')
  g.setTransform(dpr,0,0,dpr,0,0)
  g.fillStyle='#0b1a24';g.fillRect(0,0,w,h)
  const pos=carPos(),target=navTarget(active)
  const cx=pos?pos.x:target.x,cy=pos?pos.y:target.y
  const pad=22,span=Math.max(140,pos?Math.hypot(target.x-cx,target.y-cy):140)
  const scale=Math.min((w-pad*2)/span,(h-pad*2)/span)
  const mid={x:(cx+target.x)/2,y:(cy+target.y)/2}
  const sx=x=>w/2+(x-mid.x)*scale,sy=y=>h/2+(y-mid.y)*scale
  if(span<1500&&typeof routes!=='undefined'){
   const hw=w/(2*scale),hh=h/(2*scale)
   g.strokeStyle='#2c4a58';g.lineWidth=Math.max(1.5,3*scale);g.lineCap='round'
   let drawn=0
   for(const o of routes){
    if(drawn>260)break
    if(o.a>mid.x+hw||o.d<mid.x-hw||o.b>mid.y+hh||o.e<mid.y-hh)continue
    drawn++
    g.beginPath()
    for(const s of o.segs){g.moveTo(sx(s.x),sy(s.y));g.lineTo(sx(s.x+s.dx*s.l),sy(s.y+s.dy*s.l))}
    g.stroke()
   }
  }
  if(pos){
   g.strokeStyle='#5ee6c0';g.lineWidth=2;g.setLineDash([6,5])
   g.beginPath();g.moveTo(sx(cx),sy(cy));g.lineTo(sx(target.x),sy(target.y));g.stroke()
   g.setLineDash([])
  }
  const tx=sx(target.x),ty=sy(target.y)
  g.fillStyle='#5ee6c0';g.beginPath();g.arc(tx,ty,6,0,7);g.fill()
  g.strokeStyle='#0b1a24';g.lineWidth=2;g.stroke()
  if(pos){
   const px=sx(cx),py=sy(cy),a=pos.a||0
   const fx=Math.cos(a),fy=Math.sin(a)
   g.fillStyle='#ffd166';g.beginPath()
   g.moveTo(px+fx*9,py+fy*9)
   g.lineTo(px-fy*6-fx*5,py+fx*6-fy*5)
   g.lineTo(px+fy*6-fx*5,py-fx*6-fy*5)
   g.closePath();g.fill()
  }
  g.strokeStyle='#ffffff22';g.lineWidth=1;g.strokeRect(.5,.5,w-1,h-1)
 }
 function openPhone(){if(phone.hidden){const l=document.getElementById('phoneLaunch');if(l)l.click()}}
 function revealNavigation(){showOrders();openPhone();startNav()}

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
   <div class="ordStatus">${statusNames[a.status]||a.status}</div>
   <div class="ordName">${picked?'🏠 Pristatymas':'📦 Paėmimas'}: ${picked?(a.dropStreet||'klientas'):a.venue}</div>
   <canvas id="ordNav" class="ordNav" aria-label="Navigacija"></canvas>
   <div class="ordNavInfo"><span id="ordArrow" class="ordArrow">▲</span><b id="ordNavDist">—</b><span id="ordNavStreet" class="ordNavStreet">${street}</span></div>
   <div class="ordRow"><span>Atlygis</span><span class="ordReward">${euro(a.rewardCents)}</span></div>
   <div class="ordMsg" id="ordHint"></div>
   ${picked?'<button data-act="deliver">Pristatyta klientui</button>':'<button data-act="pickup">Paimta iš restorano</button>'}
  </div>`
 }

 function renderBody(){
  const body=document.getElementById('ordBody')
  if(body)body.innerHTML=active?activeHTML(active):listHTML()
 }

 function updateBadge(){
  if(!badge)return
  const n=active?0:list.length
  badge.hidden=!n
  if(n)badge.textContent=n
 }

 function tickUI(){
  const t=serverNow(),pos=carPos()
  for(const card of document.querySelectorAll('#ordBody .ordCard[data-id]')){
   const base=+card.dataset.base,born=+card.dataset.born,exp=+card.dataset.exp
   const px=+card.dataset.px,py=+card.dataset.py
   const rw=card.querySelector('.ordReward');if(rw)rw.textContent=euro(Math.round(base*factor(t-born)))
   const tm=card.querySelector('.ordTimer');if(tm)tm.textContent=clock(exp-t)
   const ds=card.querySelector('.ordDist');if(ds)ds.textContent=pos?km(Math.hypot(px-pos.x,py-pos.y)):'—'
  }
  if(active){
   const target=navTarget(active)
   const distEl=document.getElementById('ordNavDist')
   const arrowEl=document.getElementById('ordArrow')
   const hint=document.getElementById('ordHint')
   if(pos){
    const d=Math.hypot(target.x-pos.x,target.y-pos.y)
    if(distEl)distEl.textContent=d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'
    if(arrowEl)arrowEl.style.transform='rotate('+(Math.atan2(target.y-pos.y,target.x-pos.x)-(pos.a||0))+'rad)'
    if(hint)hint.textContent=d>18?'Privažiuok arčiau taško.':Math.abs(pos.v)>1.5?'Sustok prie taško.':'✓ Vietoje – spausk mygtuką.'
   }else{
    if(distEl)distEl.textContent='—'
    if(hint)hint.textContent=''
   }
   startNav()
  }
  const info=document.getElementById('ordHomeInfo')
  if(info)info.textContent=active?'Aktyvus užsakymas':'Laisvų užsakymų: '+list.length
 }

 function setBalance(cents){
  const el=document.getElementById('balance333')
  if(el){el.hidden=false;el.textContent=(cents/100).toLocaleString('lt-LT',{minimumFractionDigits:2,maximumFractionDigits:2})}
  const hb=document.getElementById('ordHomeBal')
  if(hb)hb.textContent=euro(cents)
 }

 function send(data){if(typeof liveDrivers!=='undefined')liveDrivers.send(data)}

 function refresh(){renderBody();updateBadge();tickUI()}
 function showOrders(){home.hidden=true;orders.hidden=false;refresh()}
 function showHome(){home.hidden=false;orders.hidden=true}

 function handleResult(r){
  if(Number.isFinite(r.balanceCents))setBalance(r.balanceCents)
  const el=document.getElementById('ordMsg')
  if(el)el.textContent=r.ok?'':(reasons[r.reason]||'Nepavyko.')
 }

 function receive(m){
  if(m.orders){list=m.orders.list||[];if(Number.isFinite(m.orders.now))clockOffset=m.orders.now-Date.now();refresh()}
  if(Object.prototype.hasOwnProperty.call(m,'order')){const was=!!active;active=m.order;if(active&&!was)revealNavigation();refresh()}
  if(m.orderResult)handleResult(m.orderResult)
 }

 home.addEventListener('click',e=>{if(e.target.closest('#ordOpen'))showOrders()})
 orders.addEventListener('click',e=>{
  if(e.target.closest('#ordBack'))return showHome()
  const acc=e.target.closest('[data-accept]')
  if(acc)return send({order:{action:'accept',id:acc.dataset.accept}})
  const act=e.target.closest('[data-act]')
  if(act&&active)send({order:{action:act.dataset.act,id:active.id}})
 })
 setInterval(tickUI,1000)
 // Atidarius telefoną su aktyviu užsakymu – iškart rodoma navigacija.
 new MutationObserver(()=>{
  if(phone.hidden)return
  if(active&&orders.hidden)showOrders()
  startNav()
 }).observe(phone,{attributes:true,attributeFilter:['hidden']})

 return {
  receive,
  list:()=>list.slice(),
  active:()=>active,
  accept:id=>send({order:{action:'accept',id}}),
  pickup:id=>send({order:{action:'pickup',id}}),
  deliver:id=>send({order:{action:'deliver',id}})
 }
})()
