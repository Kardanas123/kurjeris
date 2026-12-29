const tiltSteering = (() => {
 const limits = {low:40, medium:30, high:20}
 const staleAfter = 600
 const ride = $('ride')
 let preference = 'buttons', sensitivity = 'medium'
 try {
  preference = localStorage.getItem('steeringMode') === 'tilt' ? 'tilt' : 'buttons'
  const saved = localStorage.getItem('steeringSensitivity')
  if (Object.hasOwn(limits, saved)) sensitivity = saved
 } catch {}
 let state = 'buttons', center = null, sample = null, filtered = 0, attempt = 0
 let resumePending = preference === 'tilt'
 const angle = () => screen.orientation?.angle ?? window.orientation ?? 0

 function save() {
  try {
   localStorage.setItem('steeringMode', preference)
   localStorage.setItem('steeringSensitivity', sensitivity)
  } catch {}
 }

 function stateChange(next) {
  state = next
  ride.classList.toggle('tilt-driving', next === 'active')
  ride.dispatchEvent(new Event('steeringchange'))
 }

 function stop(next = 'buttons') {
  ++attempt
  removeEventListener('deviceorientation', read)
  sample = center = null
  filtered = 0
  stateChange(next)
 }

 function read(event) {
  if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return
  const rad = Math.PI / 180
  const pitch = event.beta * rad, roll = event.gamma * rad, rotation = angle() * rad
  const lateral = Math.cos(pitch) * Math.sin(roll) * Math.cos(rotation) + Math.sin(pitch) * Math.sin(rotation)
  const value = Math.asin(Math.max(-1, Math.min(1, lateral))) / rad
  sample = {value, at:performance.now(), angle:angle()}
  if (center !== null) {
   const delta = value - center
   const target = Math.sign(delta) * Math.min(1, Math.max(0, Math.abs(delta) - 3) / (limits[sensitivity] - 3))
   filtered += (target - filtered) * .32
  }
  ride.dispatchEvent(new Event('steeringpreview'))
 }

 const fresh = () => sample && sample.angle === angle() && performance.now() - sample.at < staleAfter

 async function enable() {
  resumePending = false
  stop('waiting')
  const id = attempt
  try {
   if (!window.isSecureContext || !window.DeviceOrientationEvent) throw new Error()
   if (typeof DeviceOrientationEvent.requestPermission === 'function' &&
       await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error()
   if (id !== attempt) return
   addEventListener('deviceorientation', read)
   setTimeout(() => {
    if (id === attempt && state === 'waiting' && !fresh()) stop('unavailable')
   }, 1800)
  } catch {
   if (id === attempt) stop('unavailable')
  }
 }

 function buttons() {
  resumePending = false
  preference = 'buttons'
  save()
  stop()
 }

 function calibrate() {
  if (!fresh()) return
  center = sample.value
  filtered = 0
  stateChange('calibrated')
 }

 function apply() {
  if (state !== 'calibrated' || !fresh()) return
  preference = 'tilt'
  save()
  stateChange('active')
 }

 function suspend() {
  if (state !== 'buttons' && state !== 'unavailable') stop('recenter')
 }

 function closeSettings() {
  if (state === 'waiting' || state === 'calibrated') stop('recenter')
  filtered = 0
 }

 screen.orientation?.addEventListener('change', suspend)
 addEventListener('orientationchange', suspend)
 addEventListener('pagehide', suspend)
 addEventListener('blur', suspend)
 document.addEventListener('visibilitychange', () => { if (document.hidden) suspend() })
 setInterval(() => {
  if ((state === 'active' || state === 'calibrated' || state === 'waiting') && sample && !fresh()) stop('unavailable')
 }, 250)

 return {
  enable, buttons, calibrate, apply, closeSettings,
  get state() { return state },
  get resumePending() { return resumePending },
  get ready() { return !!fresh() },
  get preview() { return filtered },
  get sensitivity() { return sensitivity },
  set sensitivity(value) {
   if (Object.hasOwn(limits, value)) { sensitivity = value; save() }
  },
  get turn() {
   return state === 'active' && !document.hidden && $('phone')?.hidden && fresh() ? filtered : 0
  }
 }
})()
