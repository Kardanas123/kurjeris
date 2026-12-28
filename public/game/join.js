const entry=(()=>{
 const gate=$('gate'),form=$('joinForm'),field=$('nickname'),button=$('joinBtn'),note=$('joinNote')
 let name='',admin=false,flight=0,asking=false
 const menus=document.querySelectorAll('aside,nav,#tourUI')
 function lockMap(locked){for(const elem of menus)elem.inert=locked}
 lockMap(true)
 function loaded(){
  button.disabled=false;button.textContent='Jungtis';field.disabled=false
  try{field.value=localStorage.getItem('driverName')||''}catch{}
 }
 function enter(){
  if(!driving)toggleDrive()
  gate.hidden=true
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const value=field.value.trim().normalize('NFC')
  if(!/^[\p{L}\p{N}_. -]{1,18}$/u.test(value)){note.textContent='Naudok 1–18 raidžių, skaičių, tarpų arba . _ -';return}
  note.textContent='';name=value
  try{localStorage.setItem('driverName',name)}catch{}
  flight=matchMedia('(prefers-reduced-motion: reduce)').matches?0:3.4
  document.body.classList.toggle('arrival',flight>0)
  enter()
 }
 function home(e){
  if(e.code!=='Home'||e.repeat||!ready||asking)return
  if(!driving||admin||flight>0)return
  e.preventDefault();e.stopImmediatePropagation()
  const password=prompt('Administratoriaus slaptažodis')
  if(password===null)return
  asking=true
  liveDrivers.verify(password,ok=>{
   asking=false
   if(!ok){alert('Neteisingas slaptažodis arba nėra ryšio.');return}
   admin=true;panels.unlock()
  })
 }
 window.addEventListener('keydown',home,true)
 function camera(dt){
  if(flight<=0)return
  flight=Math.max(0,flight-dt)
  const t=flight/3.4,k=t*t*(3-2*t)
  range+=225*k*k;tilt-=32*k;azimuth+=1.24*k
  if(!flight)document.body.classList.remove('arrival')
 }
 return {loaded,camera,lock(){if(admin){admin=false;panels.lock()}},get name(){return name},get admin(){return admin},get flying(){return flight>0}}
})()
