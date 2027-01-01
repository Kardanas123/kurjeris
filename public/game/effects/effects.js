const perf={scale:1,frames:0,stamp:0,good:0}
function frameRate(t){
 if(!perf.stamp||t-perf.stamp>2600){perf.stamp=t;perf.frames=0;return}
 perf.frames++
 if(t-perf.stamp<1200)return
 let fps=1000*perf.frames/(t-perf.stamp)
 perf.frames=0;perf.stamp=t
 if(fps<42){perf.scale=Math.max(.68,perf.scale-.08);perf.good=0}
 else if(fps>56&&++perf.good>3){perf.scale=Math.min(1,perf.scale+.04);perf.good=0}
 hudText('fps',Math.round(fps)+' FPS')
}
const radar=document.createElement('canvas'),mini=radar.getContext('2d')
radar.id='radar';radar.width=radar.height=320;$('ride').append(radar)
const radarArrow=new Path2D('M0 -26 L18 19 L0 11 L-18 19 Z')
const chart=document.createElement('canvas'),mc=chart.getContext('2d')
chart.width=chart.height=600
let mx=Infinity,my=Infinity,radarTime=-1
function drawVetraMarker(ctx,heading,focus=car){
 const vetra=citySync.summonedVetra()
 if(!vetra)return
 const x=vetra.x-focus.x,z=vetra.z-focus.y
 const scale=Math.min(1,138/(Math.hypot(x,z)||1))
 ctx.save()
 ctx.translate(x*scale,z*scale)
 ctx.rotate(heading)
 ctx.beginPath()
 ctx.moveTo(0,-11);ctx.lineTo(10,0);ctx.lineTo(0,11);ctx.lineTo(-10,0)
 ctx.closePath()
 ctx.fillStyle='#b9ff40'
 ctx.strokeStyle='#152833'
 ctx.lineWidth=4
 ctx.stroke()
 ctx.fill()
 ctx.font='bold 22px system-ui'
 ctx.textAlign='center'
 ctx.lineJoin='round'
 const screenY=(z*Math.cos(heading)-x*Math.sin(heading))*scale
 const screenX=(x*Math.cos(heading)+z*Math.sin(heading))*scale
 const labelY=screenY>78?-17:32
 const textLimit=Math.sqrt(139**2-(screenY+labelY)**2)-31
 const labelX=clip(screenX,-textLimit,textLimit)-screenX
 ctx.strokeText('Vėtra',labelX,labelY)
 ctx.fillText('Vėtra',labelX,labelY)
 ctx.restore()
}
let radarSource=null
function updateRadar(){
 if(panels.mapOpen)return
 const source=typeof activePNVZ==='undefined'?null:activePNVZ
 const focus=onFoot.person||car
 if(Math.hypot(focus.x-mx,focus.y-my)>120||radarSource!==source){
 radarSource=source
 mx=focus.x;my=focus.y
 if(source){mc.setTransform(1,0,0,1,0,0);mc.fillStyle="#98b781";mc.fillRect(0,0,600,600);source.radar(mc,mx,my)}
 else {
 paintGround(mc,mx,my,1,600,600,1)
 mc.fillStyle="#d7dada"
 for(const o of types.h)if(o.a<mx+300&&o.d>mx-300&&o.b<my+300&&o.e>my-300){mc.save();mc.translate(300-mx,300-my);mc.fill(o.path,"evenodd");mc.restore()}
 }
 }
 mini.setTransform(1,0,0,1,160,160)
 mini.rotate(-follow-Math.PI/2)
 mini.drawImage(chart,mx-focus.x-300,my-focus.y-300)
 ordersClient.updateNavigation(car,chart,mx,my)
 mini.save();mini.translate(-focus.x,-focus.y)
 ordersClient.drawRoute(mini,car,.65)
 mini.restore()
 liveDrivers.radar(mini,focus)
 if(onFoot.person){
  const x=car.x-focus.x,y=car.y-focus.y,k=Math.min(1,138/(Math.hypot(x,y)||1))
  mini.save();mini.translate(x*k,y*k);mini.rotate(car.a)
  mini.fillStyle='#ffcb6e';mini.strokeStyle='#152833';mini.lineWidth=3
  mini.fillRect(-10,-6,20,12);mini.strokeRect(-10,-6,20,12);mini.restore()
 }
 mini.fillStyle='#152833';mini.beginPath();mini.arc(0,-132,20,0,7);mini.fill()
 mini.save();mini.translate(0,-132);mini.rotate(follow+Math.PI/2);mini.fillStyle='white';mini.font='bold 24px system-ui';mini.textAlign='center';mini.fillText('N',0,8);mini.restore()
 const sx=1814-focus.x,sy=832-focus.y,sd=Math.hypot(sx,sy),sk=Math.min(1,146/(sd||1))
 mini.save();mini.translate(sx*sk,sy*sk);mini.rotate(follow+Math.PI/2);spawnFlag(mini,sd>146?14:17);mini.restore()
 drawVetraMarker(mini,follow+Math.PI/2,focus)
 mini.rotate(focus.a+Math.PI/2)
 mini.fillStyle='#50ffd3';mini.strokeStyle='#152833';mini.lineWidth=6;mini.lineJoin='round'
 mini.stroke(radarArrow);mini.fill(radarArrow)
}
