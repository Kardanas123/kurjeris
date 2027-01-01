const pursuitHUD=(()=>{
 const box=document.createElement('section')
 box.hidden=true
 box.style.cssText='position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(360px,68vw);box-sizing:border-box;padding:10px 15px;border-radius:12px;background:#071423ee;color:white;box-shadow:0 6px 24px #02061755;pointer-events:none;z-index:45;font:600 12px system-ui;text-align:center'
 box.innerHTML=`<div style="display:flex;justify-content:space-between;font:bold 11px system-ui;letter-spacing:1px"><span style="color:#67efcd">PABĖGO</span><span id="chaseClock"></span><span style="color:#ff9797">PAGAVO</span></div>
 <div style="height:6px;border-radius:6px;background:linear-gradient(90deg,#14d4ae,#337991 40%,#526174 50%,#ad4d58 65%,#ff424f);position:relative;margin:10px 3px">
 <i style="position:absolute;background:white;left:50%;top:-5px;height:16px;width:4px;box-shadow:0 0 6px #000;border-radius:4px;transition:left .16s linear"></i></div>
 <div id="chaseInfo"></div>`
 document.body.append(box)
 const marker=box.querySelector('i'),info=box.querySelector('#chaseInfo'),clock=box.querySelector('#chaseClock')
 let active=false,round=null,done=false,notice=0,lastRam=0
 function blocked(){
  if(!active)return false
  notice=performance.now()+1800
  info.textContent='Gaudynės vyksta · grįžti ar teleportuotis negalima'
  return true
 }
 function receive(h){
  if(!h){active=false;round=null;done=false;box.hidden=true;return}
  if(round!==h.round){
   round=h.round;lastRam=0;done=false;notice=0
   if(typeof onFoot!=='undefined'&&onFoot.person)resetCam()
   panels.exitViews()
  }
  active=!h.result
  box.hidden=false
  const caught=h.result==='caught'
  if(h.result){
   marker.style.left=caught?'100%':'0%'
   clock.textContent=caught?'PAGAVO':'PABĖGAI'
   info.textContent=(caught?'Grąžinta į pradžią':'Policija atsiliko')+' · '+h.seconds+' s'
   if(caught&&!done){
    panels.exitViews()
    targetSpot=null;keys={};spawn('');resetCam();world?.invalidate()
   }
   done=true
   return
  }
  if(h.ram&&h.ram.id>lastRam){
   lastRam=h.ram.id
   car.v*=h.ram.retain
   car.side=(car.side||0)+h.ram.push
  }
  clock.textContent=Math.floor(h.seconds/60)+':'+String(h.seconds%60).padStart(2,'0')
  const pos=h.hold>0?65+35*h.hold:h.away>0?20*(1-h.away):65-45*Math.min(1,h.distance/145)
  marker.style.left=clip(pos,0,100)+'%'
  if(performance.now()<notice)return
  const hint=h.hold?'Judėk! '+Math.ceil((1-h.hold)/(h.rate||1))+' s':h.away?'Išsilaikyk '+Math.ceil(8*(1-h.away))+' s':h.distance+' m / 145 m'
  info.textContent='Ekipažai: '+h.count+'   ·   '+hint
 }
 return {receive,blocked,get active(){return active}}
})()

