const entry=(()=>{
 const gate=$('gate'),form=$('joinForm'),field=$('nickname'),password=$('accountPassword')
 const button=$('joinBtn'),mode=$('joinMode'),note=$('joinNote'),logout=$('logoutBtn')
 const menus=document.querySelectorAll('aside,nav,#tourUI,#ride')
 let player=null,admin=false,flight=0,register=false

 function lockMap(locked){for(const elem of menus)elem.inert=locked}
 lockMap(true)

 function updateForm(busy){
  for(const control of [field,password,button,mode])control.disabled=busy
  button.textContent=busy?'Palauk…':register?'Registruotis':'Prisijungti'
  mode.textContent=register?'Jau turiu paskyrą':'Sukurti paskyrą'
  password.autocomplete=register?'new-password':'current-password'
 }

 function setAdmin(value){
  if(admin===value)return
  admin=value
  if(admin)panels.unlock()
  else panels.lock()
 }

 function enter(account){
  player=account
  garage33.load(account.id);$('nick331').textContent=account.nickname
  const balance=$('balance333')
  balance.hidden=!Number.isSafeInteger(account.balanceCents)
  balance.textContent=balance.hidden?'':(account.balanceCents/100).toLocaleString('lt-LT',{minimumFractionDigits:2,maximumFractionDigits:2})
  setAdmin(account.isAdmin)
  lockMap(false)
  gate.hidden=true
  logout.hidden=false
  $('logoutNote').textContent=''
  if(!driving){
   flight=matchMedia('(prefers-reduced-motion: reduce)').matches?0:3.4
   document.body.style.setProperty('--cloud334','1')
   document.body.classList.toggle('arrival',flight>0)
   toggleDrive()
  }
  liveDrivers.start()
 }

 async function request(path,body){
  const options=body===undefined?{}:{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }
  const response=await fetch(new URL('api/'+path,location.href),options)
  const data=await response.json()
  if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status})
  return data
 }

 async function loaded(){
  try{field.value=localStorage.getItem('driverName')||''}catch{}
  try{enter(await request('me'))}
  catch(err){
   if(err.status!==401)note.textContent='Paskyros paslauga laikinai nepasiekiama.'
  }finally{updateForm(false)}
 }

 function signedOut(message){
  garage33.reset()
  player=null
  setAdmin(false)
  if(panels.mapOpen)panels.closeMap()
  mouseCamera.release()
  onFoot.reset()
  liveDrivers.stop()
  keys={}
  hornEnd?.()
  lockMap(true)
  gate.hidden=false
  logout.hidden=true
  password.value=''
  register=false
  updateForm(false)
  note.textContent=message
 }

 mode.onclick=()=>{
  register=!register
  updateForm(false)
  note.textContent=register?'Slaptažodžiui naudok bent 8 simbolius.':''
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(button.disabled)return
  updateForm(true)
  note.textContent=''
  try{
   const account=await request(register?'register':'login',{nickname:field.value,password:password.value})
   password.value=''
   try{localStorage.setItem('driverName',account.nickname)}catch{}
   enter(account)
  }catch(err){
   note.textContent=err.status?err.message:'Nepavyko susisiekti su serveriu.'
  }finally{updateForm(false)}
 }
 logout.onclick=async()=>{
  logout.disabled=true
  try{
   await request('logout',{})
   signedOut('')
  }catch{
   $('logoutNote').textContent='Nepavyko atsijungti. Bandyk dar kartą.'
  }finally{logout.disabled=false}
 }

 window.addEventListener('keydown',e=>{
  if(e.code!=='Home'||e.repeat||!player||!admin)return
  if(panels.showAdmin()){
   e.preventDefault()
   e.stopImmediatePropagation()
  }
 },true)

 function camera(dt){
  if(flight<=0)return
  document.body.style.setProperty('--cloud334',Math.min(1,flight/2.5)**2)
  flight=Math.max(0,flight-dt)
  const t=flight/3.4,k=t*t*(3-2*t)
  range+=270*k*k;tilt-=32*k;azimuth+=1.24*k
  if(!flight)document.body.classList.remove('arrival')
 }
 return {
  loaded,camera,signedOut,
  async sessionEnded(){
   if(logout.disabled)return
   const account=player
   try{await request('me')}
   catch(err){if(err.status===401&&player===account)signedOut('Sesija baigėsi. Prisijunk iš naujo.')}
  },
  updatePlayer(account){if(player){player=account;setAdmin(account.isAdmin)}},
  clearPermissions(){setAdmin(false)},
  get active(){return !!player},
  get admin(){return admin},
  get flying(){return flight>0}
 }
})()

// All city surfaces are rendered from vector data. No texture download gate.
addEventListener('cityReady35',()=>{draw();entry.loaded()},{once:true})
