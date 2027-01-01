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

 const carApp = app('car','Garažas','<button type="button" id="phoneVetra">Vairuoti „Vėtrą“</button><output id="phoneVetraStatus" aria-live="polite"></output><button type="button" id="phoneSilas">Vairuoti „Šilą R“</button><output id="phoneSilasStatus" aria-live="polite"></output><button id="phoneReturn">Grąžinti automobilį</button><div id="phoneReturnConfirm" hidden><p>Grąžinti automobilį į pradinę vietą?</p><button id="phoneReturnYes">Grąžinti</button><button id="phoneReturnNo">Atšaukti</button></div>',()=>refreshGarage())
 const garageVisible=()=>!phone.hidden&&!carApp.page.hidden&&!panels.paused
 const closeGarage=()=>{ $('phoneReturnConfirm').hidden=true; gamePhone.close() }
 const refreshVetra=panels.bindGarage($('phoneVetra'),$('phoneVetraStatus'),garageVisible,closeGarage)
 const refreshSilas=panels.bindGarage($('phoneSilas'),$('phoneSilasStatus'),garageVisible,closeGarage,5)
 const garageRefreshers=[refreshVetra,refreshSilas]
 for(let index=6;index<garageCars.length;index++){
  const button=document.createElement('button'),status=document.createElement('output')
  button.type='button'
  status.setAttribute('aria-live','polite')
  $('phoneReturn').before(button,status)
  garageRefreshers.push(panels.bindGarage(button,status,garageVisible,closeGarage,index))
 }
 function refreshGarage(){for(const refresh of garageRefreshers)refresh()}
 $('phoneReturn').onclick = () => { $('phoneReturnConfirm').hidden = false }
 $('phoneReturnNo').onclick = () => { $('phoneReturnConfirm').hidden = true }
 $('phoneReturnYes').onclick = () => {
  $('phoneReturnConfirm').hidden = true
  if (!driving || panels.paused) return
  gamePhone.close()
  if(pursuitHUD.blocked())return
  spawn()
  resetCam()
 }
 carApp.page.querySelector('.ordBack').addEventListener('click',() => { $('phoneReturnConfirm').hidden = true })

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
