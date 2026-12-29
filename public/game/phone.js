const gamePhone = (()=>{
 const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
 const launch=document.createElement('button')
 launch.id='phoneLaunch'
 launch.title='Telefonas (P)'
 launch.setAttribute('aria-label','Telefonas')
 launch.setAttribute('aria-controls','phone')
 launch.setAttribute('aria-expanded','false')
 launch.innerHTML=icon('M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4')+'<kbd>P</kbd>'
 $('ride').append(launch)

 const phone=document.createElement('section')
 phone.id='phone'
 phone.hidden=true
 phone.setAttribute('aria-label','Telefonas')
 phone.setAttribute('role','dialog')
 phone.setAttribute('aria-modal','true')
 phone.innerHTML=`
  <button aria-label="Uždaryti telefoną">${icon('M6 6l12 12M18 6L6 18')}</button>`
 const ride = $('ride')
 const shade = document.createElement('section')
 shade.id = 'phoneShade'
 shade.hidden = true
 shade.onclick = () => close(true)
 ride.append(shade, phone)
 const closeButton = phone.firstElementChild
 function resetControls(){
  keys = {}
  ride.dispatchEvent(new Event('releasecontrols'))
 }
 function close(restoreFocus = false){
  if (phone.hidden) return
  phone.hidden = shade.hidden = true
  tiltSteering.closeSettings()
  resetControls()
  launch.setAttribute('aria-expanded','false')
  if (restoreFocus) launch.focus({preventScroll:true})
 }
 function open(){
  if(!phone.hidden)return
  if(!driving||panels.paused||entry.flying||document.querySelector('dialog[open]'))return
  resetControls()
  phone.hidden = shade.hidden = false
  closeButton.focus({preventScroll:true})
  launch.setAttribute('aria-expanded','true')
 }
 function toggle(){ if (phone.hidden) open(); else close(true) }
 launch.onclick=toggle
 closeButton.onclick=()=>close(true)
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Escape'&&!phone.hidden){
   e.preventDefault()
   e.stopImmediatePropagation()
   close(true)
   return
  }
  if(!phone.hidden&&e.code==='Tab'){
   const buttons=[...phone.querySelectorAll('button,input,select,a[href]')]
    .filter(el=>!el.disabled&&el.getClientRects().length)
   if(e.shiftKey&&document.activeElement===buttons[0]){
    e.preventDefault()
    buttons.at(-1)?.focus()
   }else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){
    e.preventDefault()
    buttons[0]?.focus()
   }
   return
  }
  if(e.target===launch&&['Enter','Space','Tab'].includes(e.code)){
   e.stopPropagation()
   return
  }
  if(e.target.matches?.('input,textarea,select,[contenteditable]'))return
  if(e.code==='KeyP'){
   if(!entry.active)return
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)toggle()
  }
 },true)
 const observer=new MutationObserver(()=>{
  if(!phone.hidden&&(!driving||panels.paused||document.querySelector('dialog[open]')))close()
 })
 observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 observer.observe($('gate'),{attributes:true,attributeFilter:['hidden']})
 observer.observe($('city29'),{attributes:true,attributeFilter:['hidden']})
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 function show(screen){
  for(const app of phone.querySelectorAll('.ordScreen'))app.hidden=app!==screen
  phone.scrollTop=0
  closeButton.focus({preventScroll:true})
 }
 return {open,close,show,icon}
})()
