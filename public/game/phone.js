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

 const phone=document.createElement('dialog')
 phone.id='phone'
 phone.hidden=true
 phone.setAttribute('aria-label','Telefonas')
 phone.innerHTML=`
  <button type="button" aria-label="Uždaryti telefoną" autofocus>${icon('M6 6l12 12M18 6L6 18')}</button>`
 const ride = $('ride')
 ride.tabIndex = -1
 ride.append(phone)
 const closeButton = phone.firstElementChild
 const hasOtherDialog = () => document.querySelector('dialog[open]:not(#phone)')
 function resetControls(){
  keys = {}
  hornEnd?.()
  ride.dispatchEvent(new Event('releasecontrols'))
 }
 function close(){
  if (phone.hidden) return
  phone.close()
  phone.hidden = true
  tiltSteering.closeSettings()
  resetControls()
  launch.setAttribute('aria-expanded','false')
  if (driving && !panels.paused && !hasOtherDialog()) ride.focus({preventScroll:true})
 }
 function open(){
  if(!phone.hidden)return
  if(!driving||panels.paused||entry.flying||hasOtherDialog())return
  resetControls()
  phone.hidden = false
  phone.showModal()
  launch.setAttribute('aria-expanded','true')
 }
 function toggle(){ if (phone.hidden) open(); else close() }
 launch.onclick=toggle
 closeButton.onclick=close
 phone.oncancel=e=>{e.preventDefault();close()}
 function onBackdrop(e){
  if(e.target!==phone)return false
  const {left,right,top,bottom}=phone.getBoundingClientRect()
  return e.clientX<left||e.clientX>=right||e.clientY<top||e.clientY>=bottom
 }
 let pressedBackdrop=false
 phone.onpointerdown=e=>{pressedBackdrop=onBackdrop(e)}
 phone.onclick=e=>{
  if(pressedBackdrop&&onBackdrop(e))close()
  pressedBackdrop=false
 }
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Escape'&&!phone.hidden){
   e.preventDefault()
   e.stopImmediatePropagation()
   close()
   return
  }
  if(e.target===launch&&['Enter','Space'].includes(e.code)){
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
  if(!phone.hidden&&(!driving||panels.paused||hasOtherDialog()))close()
 })
 observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 observer.observe($('gate'),{attributes:true,attributeFilter:['hidden']})
 observer.observe($('city29'),{attributes:true,attributeFilter:['hidden']})
 for(const dialog of document.querySelectorAll('dialog:not(#phone)'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 function show(screen){
  for(const app of phone.querySelectorAll('.ordScreen'))app.hidden=app!==screen
  phone.scrollTop=0
  closeButton.focus({preventScroll:true})
 }
 return {open,close,show,icon}
})()
