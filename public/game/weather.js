let world=null,tilt=41,azimuth=.58,range=24,boost=3,zoomBefore=34
const env={auto:1,cover:.08,change:50,water:0,mist:0,cloud:0,humidity:.18,minutes:408,elapsed:0,wet:0,storm:0,override:0,next:0,flash:0,delay:0,muted:false,night:0,day:1}
let windUpdate=null,soundBus=null,rainGain,volume,rumble,follow=0,camSpeed=0
// Browser autoplay policies require a real gesture, including on auto-login.
function unlockGameAudio(event){
 if(event.repeat||soundBus?.state==='running')return
 allowSound()
}
for(const type of ['pointerdown','touchend','keydown','click'])
 window.addEventListener(type,unlockGameAudio,{capture:true,passive:true})
function allowSound(){
 try{
 if(!soundBus){
 let ac=soundBus=new AudioContext(),noise=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 volume=ac.createGain();volume.gain.value=0;volume.connect(ac.destination)
 function source(){let s=ac.createBufferSource();s.buffer=noise;s.loop=true;return s}
 windUpdate=wind295(ac,source,volume)
 let s=source(),bp=ac.createBiquadFilter();bp.type='lowpass';bp.frequency.value=1550;bp.Q.value=.45
 rainGain=ac.createGain();rainGain.gain.value=0;s.connect(bp).connect(rainGain).connect(volume);s.start()
 rumble=()=>{
  for(let i=0;i<3;i++){
   let start=ac.currentTime+[0,.14,.56][i],n=source(),f=ac.createBiquadFilter(),v=ac.createGain()
   f.type='lowpass';f.frequency.setValueAtTime([950,235,150][i],start);f.frequency.exponentialRampToValueAtTime(58,start+[.42,1.8,3.8][i])
   v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime([.68,1.45,1.1][i],start+[.012,.11,.21][i]);v.gain.exponentialRampToValueAtTime(.001,start+[1.1,3.2,4.6][i])
   n.connect(f).connect(v).connect(volume);n.start(start,Math.random()*3);n.stop(start+5)
  }
 }
 }
 if(soundBus.state==='suspended'||soundBus.state==='interrupted')soundBus.resume().then(audioLevel).catch(()=>{})
 audioLevel()
 }catch{}
}
function audioLevel(){
 radioLevel()
 if(volume)volume.gain.setTargetAtTime(!env.muted&&driving&&!tour&&!document.hidden?.52*hud296.level:0,soundBus.currentTime,.055)
}
function hudText(id,value){let b=$(id);if(b.textContent!==value)b.textContent=value}
function updateWeather(dt){
 if(tour)return
 let e=env;citySync.clock(dt);windUpdate?.()
 let mode=e.override||e.auto,wet=+(mode===2||mode===3),storm=+(mode===3)
 let sun=Math.sin((e.minutes-360)*Math.PI/720),p=clip((sun+.24)/.54,0,1)
 e.day=p*p*(3-2*p);e.night=1-e.day
 if(e.delay>0){e.delay-=dt;if(e.delay<=0&&rumble&&!e.muted)rumble()}
 if(rainGain&&Math.abs(rainGain.gain.value-(.043*e.wet+.029*e.storm))>.0001)rainGain.gain.setTargetAtTime(.043*e.wet+.029*e.storm,soundBus.currentTime,.55)
 let clock=String(Math.floor(e.minutes/60)).padStart(2,'0')+':'+String(Math.floor(e.minutes%60)).padStart(2,'0')
 let w=['','Giedra','Lietus','Perkūnija','Rūkas'][mode]
 if($('clock15').textContent!==clock)$('clock15').textContent=clock
 hudText('weather15',(e.mist>.35&&!e.override?'Rūkas · '+w:w)+(e.override?'':''))

}
function soundToggle(){allowSound();env.muted=!env.muted;audioLevel()}
$('weather15').disabled=$('clock15').disabled=true

document.addEventListener('visibilitychange',()=>{last=performance.now();keys={};if(!document.hidden&&soundBus)allowSound();else audioLevel()})
function atmosphere(T,scene,van,key,sky,renderer,body,lens){
 const beams=[]

 for(let s of [-1,1]){

 const beam=new T.SpotLight(0xffedbe,0,29,.28,.7,1.3)
 beam.position.set(2.2,.742,s*.64);beam.target.position.set(16,-.72,s*1.72)
 body.add(beam,beam.target);beams.push(beam)
 }
 const rainCount=compact32?480:840,pos=new Float32Array(rainCount*6),geo=new T.BufferGeometry()
 const attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xeeeeeb,transparent:true,opacity:.38,depthWrite:false}))
 rain.layers.set(1);rain.frustumCulled=false;scene.add(rain)
 let sun=new T.Color(),up=new T.Color(),low=new T.Color(),dark=new T.Color(0x7797d9),warm=new T.Color(0xff9446),noon=new T.Color(0xffedcd)
 let lightPos=new T.Vector3(),glow=new T.Color(0x5577a1),haze=new T.Color(0xc9dcd9)
 return (x,h,y)=>{
 const e=env,day=tour?1:e.day,night=1-day,wet=tour?0:e.wet,storm=tour?0:e.storm,flash=tour?0:e.flash
 const sunPhase=tour?1:Math.sin((e.minutes-360)*Math.PI/720)
 const twilight=Math.max(0,1-Math.abs(sunPhase-.17)*2.65)*(1-wet*.16)
 warm.set(e.minutes<720?0xffad59:0xff9446);key.color.copy(dark).lerp(noon,day).lerp(warm,twilight)
 light331(day,wet,twilight,flash)
 key.color.lerp(glow,wet*.12*(1-twilight))
 key.intensity=(.27+3.15*day+twilight*1.28)*(1-.18*e.cloud)*(1-wet*(.62-.26*twilight))+flash*5.2
 sky.color.set(0xe5f0ff).lerp(dark,night*.78).lerp(glow,wet*.15)
 sky.color.lerp(warm,twilight*.48);sky.groundColor.set(0xb6a79b).lerp(dark,night*.67)
 sky.intensity=.42+1.14*day+flash*3.1-.25*twilight
 scene.fog.color.copy(haze).lerp(warm,twilight*(e.minutes<720?.48:.73)).lerp(glow,wet*.15).multiplyScalar(.11+.89*day+.16*e.mist)
 for(let beam of beams)beam.intensity=(night+wet*.23)*67;lens.color.set(day>.75&&wet<.5?0xc1d4df:0xfff9dd)
 rain.visible=wet>.025
 if(rain.visible){
 let N=Math.floor(rainCount*wet*(.66+.34*storm))
 geo.setDrawRange(0,N*2);rain.material.opacity=.23+storm*.10
 const t=e.elapsed,gust=4+storm*4+3*Math.sin(t*1.4)+2*Math.cos(t*.8),drift=t*(4+storm*4)-2.14*Math.cos(t*1.4)+2.5*Math.sin(t*.8)
 for(let i=0;i<N;i++){
 let n=i*6,xx=((i*43.1817+drift-X)%62+93)%62-31+X,yy=((i*19.2731-Y)%62+93)%62-31+Y,alt=((i*7.713-e.elapsed*(17+i%8))%25+25)%25
 pos[n]=xx;pos[n+1]=h+alt;pos[n+2]=yy;pos[n+3]=xx-gust*.023;pos[n+4]=h+alt+.34+.16*storm;pos[n+5]=yy+.05*Math.sin(t)
 }
 attr.needsUpdate=true
 }
 }
}

