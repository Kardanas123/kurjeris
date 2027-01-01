const look295=(()=>{
 let forward=0,held=false,lastX=0,lastY=0,yaw=0,pitch=0
 let heightSetting=0,heightBlend=0
 const enabled=()=>driving&&!tour&&!panels.paused&&!entry.flying
 window.addEventListener('wheel',e=>{
  if(!enabled()||e.defaultPrevented||e.ctrlKey||e.metaKey||!e.deltaY)return
  if(e.target.closest?.('button,input,select,textarea,dialog,label,[contenteditable],#phone'))return
  e.preventDefault()
  const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?120:1)
  heightSetting=clip(heightSetting+clip(pixels/1200,-.15,.15),-1,1)
 },{passive:false})
 window.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault()})
 window.addEventListener('pointerdown',e=>{
  if(e.button!==2||!enabled()||e.target.closest?.('button,input,dialog,label'))return
  e.preventDefault();held=true;lastX=e.clientX;lastY=e.clientY
 })
 window.addEventListener('pointermove',e=>{
  if(!held)return
  if(!(e.buttons&2)||!enabled()){held=false;return}
  yaw-=(e.clientX-lastX)*.007
  pitch=clip(pitch+(e.clientY-lastY)*.14,-23,14)
  lastX=e.clientX;lastY=e.clientY
 })
 for(const key of ['pointerup','pointercancel','blur'])window.addEventListener(key,()=>{held=false})
 return (dt,fast)=>{
  if(!held){
   yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))*Math.exp(-dt*5)
   pitch*=Math.exp(-dt*5)
  }
  azimuth+=yaw
  forward+=(Math.max(0,car.v)-forward)*(1-Math.exp(-dt*2.2))
  const motion=1-Math.exp(-forward/9)
  const autoTilt=42+20*motion
  // Tilt is measured from vertical. Keep the whole wheel range usable at any speed.
  heightBlend+=(heightSetting-heightBlend)*(-Math.expm1(-dt*10))
  const target=heightBlend<0?76:24
  tilt=clip(autoTilt+(target-autoTilt)*Math.abs(heightBlend)+pitch,20,76)
  const narrowTouch=$('ride')?.classList?.contains('touch29')
   ? clip((.58-window.innerWidth/Math.max(1,window.innerHeight))*26,0,6) : 0
  range=36+fast*4.5+narrowTouch
  const lead=(5.8+fast*4.4+motion*.8+loadShift*.45)*(1-.24*Math.max(0,heightBlend))
  X=car.x+Math.cos(follow-yaw)*lead
  Y=car.y+Math.sin(follow-yaw)*lead
 }
})()
function wind295(ac,source,output){
 const wind=source(),band=ac.createBiquadFilter(),gain=ac.createGain()
 band.type='bandpass';band.Q.value=.75;band.frequency.value=350;gain.gain.value=0
 wind.connect(band).connect(gain).connect(output);wind.start()
 return ()=>{
  const t=ac.currentTime,speed=clip(Math.abs(car.v)/34,0,1)
  const gust=.54+.28*Math.sin(t*.89)+.18*Math.cos(t*.32)
  band.frequency.setTargetAtTime(240+gust*210+speed*400,t,.4)
  gain.gain.setTargetAtTime(.022+gust*.032+speed*.064+env.storm*.052,t,.32)
 }
}
