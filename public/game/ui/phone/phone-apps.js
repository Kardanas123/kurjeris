;(() => {
 const phone = $('phone'), home = $('ordHome'), ride = $('ride')
 const dock = home.querySelector('.ordDock')
 const paths = {
  wallet:'M3 5h16v15H3zM19 10h-6v5h6M3 5l13-3',
  radio:'M3 8h18v13H3zM4 8l15-6M7 12v5m4-5v5m6-4h1',
  car:'M3 17v-6l3-6h12l3 6v6H3zm0 0v3m18-3v3M4 11h16M6 14h2m8 0h2',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21v-2a8 6 0 0 1 16 0v2z',
  weather:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  settings:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6'
 }

 function app(id, label, content, fill) {
  const page = document.createElement('section')
  page.className = 'ordScreen phoneApp'
  page.hidden = true
  page.innerHTML = `<header class="ordHead"><button type="button" class="ordBack" aria-label="Atgal">‹</button><h2>${label}</h2></header>${content}`
  page.querySelector('button').onclick = () => gamePhone.show(home)
  phone.append(page)
  const button = document.createElement('button')
  button.type = 'button'
  button.innerHTML = '<b>'+gamePhone.icon(paths[id])+'</b>'+label
  function open(){
   gamePhone.open()
   if (phone.hidden) return
   gamePhone.show(page)
   fill?.(page)
  }
  button.onclick = open
  dock.append(button)
  return {page,open}
 }

 app('wallet','Piniginė','<p>Balansas <strong id="phoneBalance"></strong></p>', () => {
  $('phoneBalance').textContent = $('ordHomeBal').textContent
 })
 app('radio','Radijas','<p>Flash FM</p><button id="phoneRadio">Įjungti radiją</button><div id="phoneRadioVolume"></div>')
 const radioButton = $('phoneRadio')
 function updateRadio() {
  radioButton.textContent = station ? 'Išjungti radiją' : 'Įjungti radiją'
  radioButton.setAttribute('aria-pressed',String(!!station))
 }
 radioButton.onclick = () => { allowSound(); radioToggle(); updateRadio() }
 new MutationObserver(updateRadio).observe(ride,{attributes:true,attributeFilter:['class']})
 const mixer = $('mixer296')
 const radioInput = mixer.querySelectorAll('input')[1]
 const radioLabel = radioInput.previousElementSibling
 radioLabel.textContent = 'Radijo garsumas'
 $('phoneRadioVolume').append(radioLabel,radioInput,$('phoneRadioLevel'))

 const garageRefreshers=[]
 function refreshGarage(){for(const refresh of garageRefreshers)refresh()}
 const carApp = app('car','Garažas',`
  <div class="garageGrid" id="garageGrid"></div>
  <p class="garageStatus" id="garageStatus" role="status" aria-live="polite"></p>`,()=>refreshGarage())
 const garageVisible=()=>!phone.hidden&&!carApp.page.hidden&&!panels.paused
 const garageGrid=$('garageGrid'),garageStatus=$('garageStatus')
 const carColors=[0x828f9b,0x828f9b,0x828f9b,0x828f9b,0xd94b3a,0xe6e1d4,0x2f6fb0,0x3fae7a]
 const carGlyph=color=>`<svg viewBox="0 0 128 64" aria-hidden="true" focusable="false"><circle cx="34" cy="46" r="11" fill="#0b1420"/><circle cx="34" cy="46" r="4.5" fill="#54687a"/><circle cx="94" cy="46" r="11" fill="#0b1420"/><circle cx="94" cy="46" r="4.5" fill="#54687a"/><path fill="#${(color>>>0).toString(16).padStart(6,'0')}" d="M8 46C8 39 12 33 20 31L30 29C39 17 52 13 64 13S89 17 98 29L108 31C116 33 120 39 120 46V47H8Z"/><path fill="#0b1420" fill-opacity=".5" d="M33 30C41 20 52 17 64 17S87 20 95 30Z"/></svg>`
 const garageIndices=[0,...Array.from({length:Math.max(0,garageCars.length-4)},(_,k)=>k+4)]
 function bindCarCard(card,index){
  const badge=card.querySelector('.garageBadge')
  function refresh(){
   const active=garage33.id===index
   card.classList.toggle('garageActive',active)
   card.setAttribute('aria-pressed',String(active))
   badge.textContent=active?'Dabartinis':index===0?'Pagrindinis':''
   badge.hidden=!badge.textContent
   if(!card.disabled)garageStatus.textContent=''
  }
  card.onclick=async()=>{
   if(!garageVisible()||!driving||card.disabled||garage33.id===index)return
   const account=entry.active
   if(index>=4){
    card.disabled=true
    garageStatus.textContent='Įkeliamas automobilio modelis…'
    try{
     await prepareGarageModel(THREE,index)
    }catch{
     garageStatus.textContent='Nepavyko įkelti automobilio modelio. Bandyk dar kartą.'
     card.disabled=false
     return
    }
    card.disabled=false
    if(!garageVisible()||!driving||entry.active!==account)return
   }
   garageStatus.textContent=''
   garage33.toggleSpecial(index)
   refreshGarage()
  }
  return refresh
 }
 for(const index of garageIndices){
  const [name,description,handling]=garageCars[index]
  const card=document.createElement('button')
  card.type='button'
  card.className='garageCard'
  card.setAttribute('aria-pressed','false')
  card.innerHTML=`<span class="garagePreview">${carGlyph(carColors[index]??0x828f9b)}<b class="garageBadge" hidden></b></span><span class="garageName"></span><span class="garageDesc"></span><span class="garageChips"><i></i><i></i></span><span class="garageMeta"></span>`
  card.querySelector('.garageName').textContent=name
  card.querySelector('.garageDesc').textContent=description
  const chips=card.querySelectorAll('.garageChips i')
  chips[0].textContent=Math.round(handling.powerKW)+' kW'
  chips[1].textContent=handling.layout.toUpperCase()
  card.querySelector('.garageMeta').textContent=Math.round(handling.topSpeedKmh??handling.maxSpeed*3.6)+' km/h · '+Math.round(handling.mass)+' kg'
  garageGrid.append(card)
  garageRefreshers.push(bindCarCard(card,index))
 }

 const profile = app('profile','Profilis','<p id="phoneName"></p><p id="phoneOnline"></p>', () => {
  $('phoneName').textContent = $('nick331').textContent
  $('phoneOnline').textContent = $('online296').textContent
 })
 profile.page.append($('logoutBtn'),$('logoutNote'))
 app('weather','Orai','<p id="phoneWeather"></p><p id="phoneTime"></p>', () => {
  $('phoneWeather').textContent = $('weather15').textContent
  $('phoneTime').textContent = $('clock15').textContent
 })

 const settings = app('settings','Nustatymai',`
  <fieldset id="phoneSteering" hidden>
   <legend>Vairavimo būdas</legend>
   <label><input type="radio" name="steering" value="buttons" checked> Ekrano mygtukai</label>
   <label><input type="radio" name="steering" value="tilt"> Įrenginio pakreipimas</label>
   <div id="phoneTiltSetup" hidden>
    <label for="phoneSensitivity">Vairo jautrumas</label>
    <select id="phoneSensitivity"><option value="low">Mažas</option><option value="medium">Vidutinis</option><option value="high">Didelis</option></select>
    <meter id="phoneTiltMeter" min="-1" max="1" value="0" aria-label="Vairo padėtis"></meter>
    <button id="phoneCenter">Nustatyti vairo centrą</button>
    <button id="phoneApplyTilt">Taikyti</button>
   </div>
   <p id="phoneTiltStatus" role="status"></p>
  </fieldset>`)
 settings.page.append(mixer)
 mixer.hidden = false
 settings.page.append($('ordSound'))
 $('ordSound').querySelector('b').remove()
 $('audio15').onclick = settings.open
 $('audio15').setAttribute('aria-controls','phone')
 $('audio15').removeAttribute('aria-expanded')
 const fullscreen = $('expand336')
 if (fullscreen) {
  fullscreen.textContent = 'Visas ekranas'
  settings.page.append(fullscreen)
 }
 const steering = $('phoneSteering')
 if (!ride.classList.contains('touch29')) return
 steering.hidden = false
 const [buttons,tilt] = steering.querySelectorAll('input')
 const sensitivity = $('phoneSensitivity')
 sensitivity.value = tiltSteering.sensitivity
 sensitivity.onchange = () => { tiltSteering.sensitivity = sensitivity.value }
 buttons.onchange = () => tiltSteering.buttons()
 tilt.onchange = () => tiltSteering.enable()
 $('phoneCenter').onclick = () => tiltSteering.calibrate()
 $('phoneApplyTilt').onclick = () => tiltSteering.apply()
 function syncSteering() {
  const state = tiltSteering.state
  const settingUp = ['waiting','calibrated','active'].includes(state)
  tilt.checked = settingUp
  buttons.checked = !settingUp
  $('phoneTiltSetup').hidden = !settingUp
  $('phoneCenter').disabled = !tiltSteering.ready
  $('phoneApplyTilt').disabled = state !== 'calibrated' || !tiltSteering.ready
  $('phoneTiltMeter').value = tiltSteering.preview
  const message = {
   buttons:tiltSteering.resumePending ? 'Norėdamas tęsti vairavimą pakreipimu, pasirink pakreipimą ir nustatyk centrą.' : '',
   waiting:tiltSteering.ready ? 'Laikyk įrenginį patogiai ir nustatyk vairo centrą.' : 'Laukiama judesio jutiklio duomenų…',
   calibrated:'Pakreipk įrenginį ir stebėk vairo padėtį. Baigęs spausk „Taikyti“.',
   active:'Vairavimas pakreipimu įjungtas.',
   recenter:'Vėl pasirink pakreipimą ir nustatyk vairo centrą.',
   unavailable:'Pakreipimas nepasiekiamas. Vairuok mygtukais.'
  }[state]
  if ($('phoneTiltStatus').textContent !== message) $('phoneTiltStatus').textContent = message
 }
 ride.addEventListener('steeringchange',syncSteering)
 ride.addEventListener('steeringpreview',syncSteering)
 syncSteering()
})()
