// Local radio. Keep playback inside the key gesture, seek once metadata arrives.
const radioLogo=document.createElement('img'),radioNote=document.createElement('span'),indicators=document.createElement('span')
radioLogo.src='game/radio.avif';radioLogo.alt='Flash FM';radioLogo.id='radioLogo';radioLogo.hidden=true
radioNote.id='radioNote';indicators.id='indicators'
$('ride').append(radioLogo,radioNote,indicators)
const radioBadge=document.createElement('section')
radioBadge.id='now29';radioBadge.hidden=true
radioBadge.innerHTML='<span><small>GROJA:</small>Flash FM</span>'
radioBadge.prepend(radioLogo);$('ride').append(radioBadge)
function placeRadio(){
 radioBadge.style.left=(radar.offsetLeft+radar.offsetWidth/2)+'px'
 radioBadge.style.top=Math.max(2,radar.offsetTop-60)+'px'
}
addEventListener('resize',()=>requestAnimationFrame(placeRadio))
let station=null,noteTimeout,previousFraction=-1
function radioStop(){
 const a=station;station=null
 if(a){a.pause();a.removeAttribute('src');a.load()}
 $('ride').classList.remove('radioOn');radioBadge.hidden=true;radioLogo.hidden=true
}
function radioMessage(s){
 clearTimeout(noteTimeout);radioNote.textContent=s
 noteTimeout=setTimeout(()=>radioNote.textContent='',2600)
}
function radioToggle(){
 if(station){radioStop();radioMessage('Radijas išjungtas');return}
 radioNote.textContent=''
 function open(path){
  const a=station=new Audio()
  a.loop=true;a.volume=0;a.muted=env.muted
  function fail(){
   if(station!==a)return
   radioStop()
   radioMessage('Radijas nepasiekiamas')
  }
  a.onerror=fail
  a.onloadedmetadata=()=>{
   if(station!==a)return
   if(!Number.isFinite(a.duration)||a.duration<=0){fail();return}
   let f=Math.random()
   if(Math.abs(f-previousFraction)<.12)f=(f+.43)%1
   previousFraction=f
   a.currentTime=f*a.duration*.98
  }
  a.onplaying=()=>{
   if(station!==a||!radioBadge.hidden)return
   a.volume=hud296.radioGain;radioLogo.hidden=false
   $('ride').classList.add('radioOn');radioBadge.hidden=false;placeRadio()
  }
  a.src=path;a.play().catch(fail)
 }
 open('radijas.mp3')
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
 motorSound(cars.filter(c=>c.parking!==2))
 if(car.indicator){
  const phase=Math.floor((env.elapsed-car.flashAt)/.35)
  if(phase!==car.clickPhase){car.clickPhase=phase;flashTick()}
  car.turnAngle+=car.indicator*(car.yaw||0)*dt
  if(car.turnAngle>.49&&Math.abs(car.steer)<.07)car.indicator=0
 }
 const flash=car.indicator&&car.clickPhase%2===0
 indicators.textContent=flash?(car.indicator<0?'◀':'▶'):''
}
