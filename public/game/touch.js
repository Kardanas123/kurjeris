;(()=>{
 if(!navigator.maxTouchPoints&&!matchMedia('(any-pointer: coarse)').matches)return
 const ride=document.getElementById('ride');ride.classList.add('touch29')
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='game/touch.css';document.head.append(css)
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
    if(!driving||tour||e.button!==0)return
    e.preventDefault();e.stopPropagation()
    b.setPointerCapture(e.pointerId)
    const held=b.classList.contains('held')
    active.set(e.pointerId,b);b.classList.add('held')
    if(!held&&code!=='KeyR')window.dispatchEvent(new KeyboardEvent('keydown',{code}))
   }
   b.onpointerup=e=>{if(code==='KeyR'&&active.has(e.pointerId))window.dispatchEvent(new KeyboardEvent('keydown',{code}));release(e.pointerId)}
   b.onlostpointercapture=b.onpointercancel=e=>release(e.pointerId)
   b.oncontextmenu=e=>e.preventDefault()
  }
 }
 group('steer',[['KeyQ','↰','Kairysis posūkis'],['KeyE','↱','Dešinysis posūkis'],['KeyA','◀','Vairuoti kairėn'],['KeyD','▶','Vairuoti dešinėn']])
 group('pedals',[['Space','Rankinis'],['KeyS','STOP','Stabdis ir atbulinė eiga'],['KeyW','GAS','Akceleratorius']])
 group('extra',[['KeyR','FM','Radijas'],['KeyH','H','Garso signalas'],['KeyF','↻','Grąžinti automobilį']])
 for(const event of ['blur','pagehide','orientationchange'])window.addEventListener(event,resetPad)
 document.addEventListener('visibilitychange',resetPad)
 new MutationObserver(()=>{if(!driving||tour)resetPad()}).observe(document.body,{attributes:true,attributeFilter:['class']})
})()
