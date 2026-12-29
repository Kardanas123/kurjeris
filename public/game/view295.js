let orbit38=0
const look295=(()=>{
 let forward=0,held=false,lastX=0,lastY=0,yaw=0,pitch=0
 const enabled=()=>driving&&!tour&&!panels.paused&&!entry.flying
 window.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault()})
 function release(){
  held=false
  if(document.pointerLockElement===$('scene'))document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement)held=false
  else if(!held&&document.pointerLockElement===$('scene'))release()
 })
 window.addEventListener('pointerdown',e=>{
  if(e.button!==2||!enabled()||e.target.closest?.('button,input,dialog,label'))return
  e.preventDefault();held=true;lastX=e.clientX;lastY=e.clientY
  try{$('scene').requestPointerLock?.()?.catch(()=>{})}catch{}
 })
 window.addEventListener('pointermove',e=>{
  if(!held)return
  if((!(e.buttons&2)&&!document.pointerLockElement)||!enabled()){release();return}
  const locked=document.pointerLockElement===$('scene')
  yaw-=(locked?e.movementX:e.clientX-lastX)*.006
  pitch=clip(pitch-(locked?e.movementY:e.clientY-lastY)*.18,-89,134)
  lastX=e.clientX;lastY=e.clientY
 })
 for(const key of ['mouseup','pointerup','pointercancel','blur'])window.addEventListener(key,release,true)
 return (dt,fast)=>{
  if(held&&!enabled())release()
  orbit38+=((held?1:0)-orbit38)*(1-Math.exp(-dt*9))
  if(orbit38<.001)orbit38=0
  if(!held){
   yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))*Math.exp(-dt*5)
   pitch*=Math.exp(-dt*5)
  }
  azimuth+=yaw
  forward+=(Math.max(0,car.v)-forward)*(1-Math.exp(-dt*2.2))
  tilt=clip(Math.min(59,42+18*(1-Math.exp(-forward/9)))+pitch,3,174)
  range=(36+fast*2)*(1-orbit38)+8.5*orbit38
  const lead=(5.4+fast*7+loadShift*.7)*(1-orbit38)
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
