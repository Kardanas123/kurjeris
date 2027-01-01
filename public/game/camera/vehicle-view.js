const mouseCamera=(()=>{
 let dx=0,dy=0
 let free=false,requesting=false,locked=false,yaw=0,pitch=0
 const enabled=()=>driving&&!tour&&entry.active&&!entry.flying&&!panels.paused&&$('phone')?.hidden!==false&&!document.hidden
 const view=target=>target===document.body||target===document.documentElement||target===$('scene')||target===$('ride')
 function release(){
  free=true;dx=dy=0
  if(document.pointerLockElement===document.body)document.exitPointerLock()
 }
 function capture(){
  if(!enabled())return
  free=false
  if(requesting||document.pointerLockElement||!document.body.requestPointerLock)return
  requesting=true
  try{
   document.body.requestPointerLock()?.catch(()=>{requesting=false})
  }catch{requesting=false}
 }
 document.addEventListener('pointerlockchange',()=>{
  requesting=false
  const active=document.pointerLockElement===document.body
  if(locked&&!active)free=true
  locked=active
  if(active&&(free||!enabled()))release()
 })
 document.addEventListener('pointerlockerror',()=>{requesting=false})
 window.addEventListener('blur',release)
 window.addEventListener('contextmenu',e=>{
  if(enabled()&&view(e.target))e.preventDefault()
 })
 window.addEventListener('mousedown',e=>{
  if(!enabled()||!view(e.target)||e.sourceCapabilities?.firesTouchEvents)return
  if(e.button===2){e.preventDefault();release()}
  else if(e.button===0)capture()
 })
 window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&enabled()){release();return}
  if(!free&&!e.repeat&&/^(Key[WASDF]|Arrow(Up|Down|Left|Right))$/.test(e.code))capture()
 })
 window.addEventListener('mousemove',e=>{
  if(free||!enabled()||e.sourceCapabilities?.firesTouchEvents)return
  if(!document.pointerLockElement&&!view(e.target))return
  // Accumulate events between frames. Ignore cursor warps after lock changes.
  if(Math.abs(e.movementX)>600||Math.abs(e.movementY)>600)return
  dx=clip(dx+(e.movementX||0),-380,380)
  dy=clip(dy+(e.movementY||0),-180,180)
 })
 return {
  release,
  get yaw(){return yaw},
  get pitch(){return pitch},
  reset(){yaw=pitch=dx=dy=0},
  update(dt=1/60){
   if(!enabled()){if(locked||requesting)release();dx=dy=0;return}
   if(free)return
   const blend=-Math.expm1(-dt*38)
   const x=clip(dx*blend,-Math.min(70,dt*2600),Math.min(70,dt*2600))
   const y=clip(dy*blend,-Math.min(40,dt*1500),Math.min(40,dt*1500))
   dx-=x;dy-=y
   if(Math.abs(dx)<.01)dx=0
   if(Math.abs(dy)<.01)dy=0
   if(onFoot.person&&!onFoot.seated)onFoot.turn(x)
   else yaw=(yaw-x*.004)%(2*Math.PI)
   pitch=clip(pitch+y*.085,-23,6)
  }
 }
})()
const look295=(()=>{
 let forward=0
 return (dt,fast)=>{
  const {yaw,pitch}=mouseCamera
  azimuth+=yaw
  forward+=(Math.max(0,car.v)-forward)*(1-Math.exp(-dt*2.2))
  const motion=1-Math.exp(-forward/9)
  const autoTilt=42+20*motion
  // Tilt is measured from vertical. Limit how far the mouse can lower the camera.
  const offset=clip(pitch,20-autoTilt,65-autoTilt)
  tilt=autoTilt+(offset>0?offset*1.1:offset)
  const narrowTouch=$('ride')?.classList?.contains('touch29')
   ? clip((.58-window.innerWidth/Math.max(1,window.innerHeight))*26,0,6) : 0
  range=36+fast*4.5+narrowTouch
  const lead=5.8+fast*4.4+motion*.8+loadShift*.45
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
