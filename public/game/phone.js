;(()=>{
 const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
 const launch=document.createElement('button')
 launch.id='phoneLaunch'
 launch.title='Telefonas (P)'
 launch.setAttribute('aria-label','Telefonas')
 launch.setAttribute('aria-controls','phone')
 launch.setAttribute('aria-expanded','false')
 launch.innerHTML=icon('M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4')+'<kbd>P</kbd>'
 $('audio15').after(launch)

 const phone=document.createElement('section')
 phone.id='phone'
 phone.hidden=true
 phone.setAttribute('aria-label','Telefonas')
 phone.innerHTML=`
  <button aria-label="Uždaryti telefoną">${icon('M6 6l12 12M18 6L6 18')}</button>`
 $('ride').append(phone)
 function close(){
  phone.hidden=true
  launch.setAttribute('aria-expanded','false')
 }
 function toggle(){
  if(!phone.hidden)return close()
  if(!driving||panels.paused||entry.flying||document.querySelector('dialog[open]'))return
  phone.hidden=false
  launch.setAttribute('aria-expanded','true')
 }
 launch.onclick=e=>{if(e.detail)launch.blur();toggle()}
 phone.querySelector('button').onclick=close
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches?.('input,textarea,select,[contenteditable]'))return
  if(e.code==='KeyP'||(!phone.hidden&&e.code==='Escape')){
   if(!entry.active)return
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)toggle()
  }else if((e.target===phone.firstElementChild||e.target===launch)&&['Enter','Space','Tab'].includes(e.code)){
   e.stopPropagation()
  }
 },true)
 const observer=new MutationObserver(()=>{
  if(!phone.hidden&&(panels.paused||document.querySelector('dialog[open]')))close()
 })
 observer.observe($('gate'),{attributes:true,attributeFilter:['hidden']})
 observer.observe($('city29'),{attributes:true,attributeFilter:['hidden']})
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
})()
