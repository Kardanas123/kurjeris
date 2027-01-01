;(()=>{
 if(!navigator.maxTouchPoints&&!matchMedia('(any-pointer: coarse)').matches)return
 const ride=document.getElementById('ride');ride.classList.add('touch29')
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='game/controls/touch.css?v=mobile1';document.head.append(css)
 const root=document.documentElement
 const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
 const full=()=>document.fullscreenElement||document.webkitFullscreenElement
 const request=root.requestFullscreen||root.webkitRequestFullscreen
 const expand=document.createElement('button')
 expand.id='expand336';expand.type='button';expand.textContent='⛶'
 expand.title='Visas ekranas';expand.setAttribute('aria-label',expand.title)
 ride.querySelector('.tools22').prepend(expand)
 const refresh=()=>{expand.hidden=!!full()||!!installed()||!request}
 for(const event of ['fullscreenchange','webkitfullscreenchange','pageshow'])window.addEventListener(event,refresh)
 refresh()
 let pending=false
 async function enterScreen(){
  if(!request||pending||full()||installed())return
  pending=true
  try{
   if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
   else root.webkitRequestFullscreen()
  }catch{}finally{pending=false;refresh()}
 }
 expand.onclick=()=>{tried=true;enterScreen()}
 let tried=false
 document.getElementById('joinForm').addEventListener('submit',()=>{
  tried=true
  enterScreen()
 },true)
 // Restored sessions skip the sign-in form. Touch activation starts on release.
 document.addEventListener('pointerup',e=>{
  if(tried||!driving||tour||!e.isTrusted||e.target.closest('.tools22,#phone,#phoneLaunch,input,dialog'))return
  tried=true
  enterScreen()
 },true)
 const pad=document.createElement('section')
 pad.id='touchPad'
 ride.append(pad)
 const active=new Map()
 function release(id){
  const b=active.get(id)
  if(!b)return
  active.delete(id)
  if([...active.values()].includes(b))return
  b.classList.remove('held')
  window.dispatchEvent(new KeyboardEvent('keyup',{code:b.dataset.code}))
 }
 function resetPad(){for(const id of active.keys())release(id)}
 function group(name,list){
  const row=document.createElement('div')
  row.className=name;pad.append(row)
  for(const [code,label,title] of list){
   const b=document.createElement('button')
   b.type='button';b.dataset.code=code;b.textContent=label
   b.setAttribute('aria-label',title||label);row.append(b)
   b.onpointerdown=e=>{
    if(!driving||panels.paused||$('phone')?.hidden===false||e.button!==0)return
    e.preventDefault();e.stopPropagation()
    b.setPointerCapture(e.pointerId)
    const held=b.classList.contains('held')
    active.set(e.pointerId,b);b.classList.add('held')
    if(!held)window.dispatchEvent(new KeyboardEvent('keydown',{code}))
   }
   b.onpointerup=e=>release(e.pointerId)
   b.onlostpointercapture=b.onpointercancel=e=>release(e.pointerId)
   b.oncontextmenu=e=>e.preventDefault()
  }
 }
 group('steer',[['KeyQ','↰','Kairysis posūkis'],['KeyE','↱','Dešinysis posūkis'],['KeyA','◀','Vairuoti kairėn'],['KeyD','▶','Vairuoti dešinėn']])
 group('pedals',[['Space','Rankinis'],['KeyS','STOP','Stabdis ir atbulinė eiga'],['KeyW','GAS','Akceleratorius']])
 group('extra',[['KeyH','♬','Garso signalas']])
 const tilt = document.createElement('button')
 tilt.type = 'button'
 tilt.id = 'tiltIndicator'
 tilt.hidden = true
 tilt.title = 'Grįžti prie ekrano mygtukų'
 tilt.innerHTML = '<span aria-hidden="true">↑</span> Mygtukai'
 tilt.onclick = () => tiltSteering.buttons()
 pad.querySelector('.steer').append(tilt)
 ride.addEventListener('steeringchange',()=>{
  resetPad()
  tilt.hidden = tiltSteering.state !== 'active'
 })
 ride.addEventListener('steeringpreview',()=>{
  if (!tilt.hidden) tilt.style.setProperty('--tilt', tiltSteering.preview * 60 + 'deg')
 })
 ride.addEventListener('releasecontrols',resetPad)
 for(const event of ['blur','pagehide','orientationchange'])window.addEventListener(event,resetPad)
 document.addEventListener('visibilitychange',resetPad)
 new MutationObserver(()=>{if(!driving||tour)resetPad()}).observe(document.body,{attributes:true,attributeFilter:['class']})
})()
