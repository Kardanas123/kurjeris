// Broadcast clock plus the station list. Stations are full in-game recordings hosted by
// gta6.gg; they play through the same server-clock sync, so every driver hears the same
// moment of the same station. A bundled local recording stays as an offline fallback.
const RADIO_FALLBACK={name:'Flash FM',src:'radijas.mp3',logo:'game/radio.avif'}
const STATIONS=[
 {id:'flash-fm',name:'Flash FM',src:'https://audio.gta6.gg/stations/flash-fm.m4a?v=d92b0de75360',logo:'https://gta6.gg/radio/logos/flash-fm.webp'},
 {id:'the-vault-radio',name:'The Vault Radio',src:'https://audio.gta6.gg/stations/the-vault-radio.m4a?v=9837c9d3eecf',logo:'https://gta6.gg/radio/logos/the-vault-radio.webp'},
 {id:'v-rock',name:'V-Rock',src:'https://audio.gta6.gg/stations/v-rock.m4a?v=337e6ad8bb69',logo:'https://gta6.gg/radio/logos/v-rock.webp'},
 {id:'emotion-98-3',name:'Emotion 98.3',src:'https://audio.gta6.gg/stations/emotion-98-3.m4a?v=f21be8cc4f4c',logo:'https://gta6.gg/radio/logos/emotion-98-3.webp'}
]
let radioIndex=0
function radioStation(){return STATIONS[radioIndex]}
const radioLogo=document.createElement('img'),radioNote=document.createElement('span'),indicators=document.createElement('span')
radioLogo.src=radioStation().logo;radioLogo.alt=radioStation().name;radioLogo.id='radioLogo';radioLogo.hidden=true
radioNote.id='radioNote';indicators.id='indicators'
$('ride').append(radioLogo,radioNote,indicators)
const radioBadge=document.createElement('section')
radioBadge.id='now29';radioBadge.hidden=true
radioBadge.innerHTML='<span><small>GROJA:</small><b id="radioStation">'+radioStation().name+'</b></span>'
radioBadge.prepend(radioLogo);$('ride').append(radioBadge)
const radioBadgeName=radioBadge.querySelector('#radioStation')
function placeRadio(){
 radioBadge.style.left=(radar.offsetLeft+radar.offsetWidth/2)+'px'
 radioBadge.style.top=Math.max(2,radar.offsetTop-60)+'px'
}
addEventListener('resize',()=>requestAnimationFrame(placeRadio))
let station=null,noteTimeout
let radioEpoch=null
function radioClock(ms){
 if(!Number.isFinite(ms))return
 radioEpoch=ms-performance.now()
 if(station)alignRadio(station)
}
function alignRadio(a){
 const duration=a.duration
 if(station!==a||radioEpoch===null||!Number.isFinite(duration)||duration<=0||a.seeking)return
 const live=((radioEpoch+performance.now())/1000)%duration
 const diff=Math.abs(live-a.currentTime)
 if(a.tuned&&a.readyState<3)return
 const threshold=a.tuned?3:.45
 a.tuned=true
 if(Math.min(diff,duration-diff)>threshold){
  a.currentTime=live
 }
 a.volume=hud296.radioGain
}
document.addEventListener('visibilitychange',()=>{
 if(station&&!document.hidden)alignRadio(station)
})
function radioStop(){
 const a=station;station=null
 if(a){clearTimeout(a.retryTimer);a.onerror=a.onplaying=a.onloadedmetadata=null;a.pause();a.removeAttribute('src');a.load()}
 $('ride').classList.remove('radioOn');radioBadge.hidden=true;radioLogo.hidden=true
}
function radioMessage(s){
 clearTimeout(noteTimeout);radioNote.textContent=s
 noteTimeout=setTimeout(()=>radioNote.textContent='',2600)
}
function setRadioBadge(entry){
 radioLogo.src=entry.logo||RADIO_FALLBACK.logo;radioLogo.alt=entry.name
 radioBadgeName.textContent=entry.name
}
function radioTune(entry){
 radioMessage('Jungiamasi prie radijo…')
 function open(src,attempt,badge){
  badge=badge||entry
  const a=station=new Audio()
  a.preload='auto';a.loop=true;a.volume=hud296.radioGain;a.muted=env.muted||document.hidden
  function fail(){
   if(station!==a)return
   if(!attempt){
    radioStop();open(src,1,badge);return
   }
   if(src!==RADIO_FALLBACK.src){
    radioStop();radioMessage('Stotis nepasiekiama – jungiamas vietinis įrašas')
    open(RADIO_FALLBACK.src,1,RADIO_FALLBACK);return
   }
   radioStop()
   radioMessage('Radijas nepasiekiamas')
  }
  a.onerror=fail
  a.onloadedmetadata=()=>{
   if(station!==a)return
   if(!Number.isFinite(a.duration)||a.duration<=0){fail();return}
   alignRadio(a)
  }
  a.onplaying=()=>{
   if(station!==a)return
   clearTimeout(a.retryTimer)
   radioNote.textContent=''
   if(!radioBadge.hidden)return
   setRadioBadge(badge)
   radioLogo.hidden=false
   $('ride').classList.add('radioOn');radioBadge.hidden=false;placeRadio()
  }
  // No seeking from "playing": slow seeks would immediately trigger another seek.
  a.retryTimer=setTimeout(fail,attempt?18000:9000)
  a.src=src;a.play().catch(fail)
 }
 open(entry.src,0,entry)
}
function radioToggle(){
 if(station){radioStop();radioMessage('Radijas išjungtas');return}
 radioTune(radioStation())
}
function radioSetIndex(i){
 radioIndex=(i+STATIONS.length)%STATIONS.length
 if(station)radioTune(radioStation())
 else radioMessage('Stotis: '+radioStation().name)
 $('ride').dispatchEvent(new Event('radiochange'))
}
function radioNext(step=1){radioSetIndex(radioIndex+step)}
function radioSelect(id){
 const i=STATIONS.findIndex(s=>s.id===id)
 if(i>=0)radioSetIndex(i)
}
function radioLevel(){
 if(!station)return
 if(!driving||tour)radioStop()
 else station.muted=env.muted||document.hidden
}
function setIndicator(dir){
 car.indicator=car.indicator===dir?0:dir
 car.flashAt=env.elapsed;car.clickPhase=-1;car.turnAngle=0
}
function flashTick(){
 if(!soundBus||env.muted||!volume)return
 const ac=soundBus,t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain()
 o.type='triangle';o.frequency.setValueAtTime(car.clickPhase%2?740:1120,t)
 o.frequency.exponentialRampToValueAtTime(190,t+.036)
 v.gain.setValueAtTime(.32,t);v.gain.exponentialRampToValueAtTime(.001,t+.052)
 o.connect(v).connect(volume);o.start();o.stop(t+.055)
}
function dashboard(cars,dt){
 if(tour)return
 motorSound(cars)
 if(car.indicator){
  const phase=Math.floor((env.elapsed-car.flashAt)/.35)
  if(phase!==car.clickPhase){car.clickPhase=phase;flashTick()}
  car.turnAngle+=car.indicator*(car.yaw||0)*dt
  if(car.turnAngle>.49&&Math.abs(car.steer)<.07)car.indicator=0
 }
 const flash=car.indicator&&car.clickPhase%2===0
 indicators.textContent=flash?(car.indicator<0?'◀':'▶'):''
 const signal=flash ? (car.indicator<0 ? 'left' : 'right') : ''
 if($('ride').dataset.signal!==signal)$('ride').dataset.signal=signal
}
