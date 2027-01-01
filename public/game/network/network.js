const liveDrivers=(()=>{
 const status=document.createElement('span')
 status.id='online296'
 document.querySelector('.tools22').append(status)
 const peers=new Map()
 let self,ws,last,backoff=1000,retry,connected=false
 const labels=new Map()
 const crew=document.createElement('div')
 crew.id='carCrew';crew.hidden=true
 $('ride').append(crew)
 function occupants(){
  const local=onFoot.person
  const id=local?Math.abs(local.seat||0):self
  const names=[]
  function add(walker,owner,name){
   if(!id)return
   if((!walker&&id===owner)||walker?.seat===-id)names.unshift('Vairuotojas · '+name)
   if(walker?.seat===id)names.push('Keleivis · '+name)
  }
  add(local,self,$('nick331').textContent)
  for(const p of peers.values())add(p.walker,p.id,p.name)
  const text=names.join('\n')
  if(crew.textContent!==text)crew.textContent=text
  crew.hidden=tour||names.length<2
 }
 function tags(camera,T,height){
  occupants()
  for(const [id,l] of labels)if(!peers.has(id)){l.remove();labels.delete(id)}
  for(const p of peers.values()){
   let l=labels.get(p.id)
   if(!l){
    l=document.createElement('b');l.className='driverTag';l.style.borderColor=p.color
    $('ride').append(l);labels.set(p.id,l)
   }
   if(l.textContent!==p.name)l.textContent=p.name
   const focus=onFoot.person||car
   const x=p.walker?.x??p.x,z=p.walker?.y??p.z
   const pt=new T.Vector3(x,height(x,z)+(p.walker?2.3:3.6),z).project(camera)
   l.hidden=!p.walker||p.walker.seat!=null||tour||Math.hypot(x-focus.x,z-focus.y)>100||Math.max(Math.abs(pt.x),Math.abs(pt.y),Math.abs(pt.z))>1
   if(!l.hidden)l.style.transform='translate('+((pt.x+1)*W/2)+'px,'+((1-pt.y)*H/2-9)+'px)'
  }
 }
 function connect(){
  if(!entry.active||ws)return
  status.textContent='Jungiamasi…'
  const url=new URL('ws',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  const socket=ws=new WebSocket(url),codec=delta34()
  socket.onopen=()=>socket.send('{"delta34":true,"contacts":true}')
  last=performance.now()
  socket.onmessage=e=>{
   if(ws!==socket)return
   last=performance.now()
   const raw=JSON.parse(e.data)
   if(raw.pong55!=null){
    if(raw.pong55===socket.probe)hud296.data.rtt=Math.round(last-socket.probe)
    return
   }
   const msg=codec.unpack(raw);hud296.packet(e.data,msg.players?.length)
   if('driver' in msg){onFoot.confirm(msg.driver,true,msg.reason);return}
   if(msg.parked&&car){
    const [x,y,a]=msg.parked
    Object.assign(car,{x,y,a,v:0,guestSpeed:0});return
   }
   if('shareVehicle' in msg){$('shareVehicle').checked=msg.shareVehicle;return}
   if('passenger' in msg){onFoot.confirm(msg.passenger);return}
   if('pursuit' in msg)pursuitHUD.receive(msg.pursuit)
   if(msg.chaseStatus){panels.chaseStatus(msg.chaseStatus);return}
   if(msg.pursuitFix&&car){
    const [x,y]=msg.pursuitFix
    stopVehicle(car)
    Object.assign(car,{x,y});resetCam();world?.invalidate();return
   }
   if(msg.vetraResult){panels.vetraResult(msg.vetraResult);return}
   if('saved' in msg){panels.saved(msg.saved);return}
   if(msg.player){
    if(msg.id){$('shareVehicle').checked=false;pursuitHUD.receive(null);socket.walking=msg.walking;socket.visual56=msg.visual56;socket.fast=msg.fast55;hud296.data.rtt=null;self=msg.id;backoff=1000;connected=true}
    entry.updatePlayer(msg.player)
    return
   }
   if(msg.contact){
    if(!driving||!car||onFoot.person||entry.flying||panels.paused)return
    const [nx,nz,push,dv,spin]=msg.contact,c=Math.cos(car.a),s=Math.sin(car.a)
    const lateral=c*nz-s*nx,tune=car.handling||handling297
    for(let i=0,n=Math.ceil(push/.24);i<n;i++){
     const x=car.x+nx*push/n,y=car.y+nz*push/n
     if(vehiclePoseBlocked(x,y,c,s,tune))break
     car.x=x;car.y=y
    }
    const speedBound=Math.max(75,Math.abs(car.v),tune.maxSpeed)
    car.v=clip(car.v+(nx*c+nz*s)*dv,-speedBound,speedBound)
    car.side=clip(car.side+lateral*dv,-32,32)
    if(dv>1){
     car.spin296=spin;car.kick296=clip(lateral*dv*.035,-.34,.34)
     car.skid296=clip((dv-2)/18,0,1)
     glass301.bump(dv);roadSound(true,Math.min(1,dv/8))
    }
    return
   }
   if(msg.flip){
    const [a,b,time,...motions]=msg.flip
    for(const id of [a,b]){
     const target=id===self?car:peers.get(id)
     const motion=motions.length?motions[id===a?0:1]:[(id===a?1:-1)*Math.sign(time),0,.45,1.5]
     if(!target||!motion||target===car&&onFoot.person)continue
     const [dir,forward,power,duration]=motion
     target.flip={start:performance.now(),duration:duration*1000,dir,forward,power}
    }
    return
   }
   if(msg.radioMs)radioClock(msg.radioMs)
   citySync.receive(msg)
   if(msg.orders||msg.orderResult||'order' in msg){ordersClient.receive(msg);return}
   if(msg.beep)return
   if(!Array.isArray(msg.players))return
   const seen=new Set()
   for(const [id,x,z,a,v,indicator,name,vehicle=0,color56=0x777b86,flags56=0,walker,shared=false] of msg.players){
    if(id===self){
     if(car&&onFoot.person&&msg.players.some(row=>row[10]?.[5]===-self))Object.assign(car,{x,y:z,a,guestSpeed:v})
     continue
    }
    seen.add(id)
    let p=peers.get(id)
    if(!p){
     p={id,x,z,a,i:0,color:'hsl('+((id*137)%360)+',85%,62%)'}
     peers.set(id,p)
    }
    Object.assign(p,{tx:x,tz:z,ta:a,v,indicator,name,vehicle,color56,flags56,shared})
    if(walker){
     const [wx,wy,wa,speed,progress,seat,roll]=walker
     p.walker??={x:wx,y:wy,a:wa}
     Object.assign(p.walker,{tx:wx,ty:wy,ta:wa,v:speed,progress,seat,roll})
    }else p.walker=null
   }
   for(const id of peers.keys())if(!seen.has(id))peers.delete(id)
   if(driving&&panels.mapOpen)panels.blips()
   const label='● '+msg.players.length+' / 32'
   if(status.textContent!==label)status.textContent=label
  }
  socket.onclose=async event=>{
   if(ws!==socket)return
   const checkSession=!connected||event.code===4001
   ws=null;connected=false
   $('shareVehicle').checked=false;peers.clear();if(driving&&panels.mapOpen)panels.blips();citySync.clear();entry.clearPermissions()
   status.textContent='Jungiamasi…'
   if(checkSession)await entry.sessionEnded()
   if(!entry.active||ws)return
   retry=setTimeout(connect,backoff);backoff=Math.min(10000,backoff*2)
  }
 }
 function start(){
  clearTimeout(retry)
  connect()
 }
 function stop(){
  pursuitHUD.receive(null)
  clearTimeout(retry)
  const socket=ws
  ws=null;connected=false;self=null;backoff=1000
  socket?.close()
  peers.clear();citySync.clear();status.textContent=''
 }
 setInterval(()=>{
  if(!ws)return
  if(performance.now()-last>6000){ws.close();return}
  if(connected&&ws.readyState===1&&ws.bufferedAmount<1024){
    const tick=performance.now()
    if(ws.fast&&hud296.measuring&&!document.hidden&&tick-(ws.probe??-2000)>=1500){
     ws.probe=Math.floor(tick);ws.send(JSON.stringify({ping55:ws.probe}))
    }
    if(!ws.fast||hud296.data.players<2){
     if(tick-ws.checked<55)return
    }
    ws.checked=tick
    const pos=JSON.stringify(driving&&car?[+car.x.toFixed(2),+car.y.toFixed(2),+car.a.toFixed(4),+(car.v||0).toFixed(2),car.indicator||0,garage33.id,...(ws.visual56?[vehicle56.color,vehicle56.flags(),...(ws.walking?onFoot.packet():[])]:[])]:null),now=performance.now()
    if(pos!==ws.previous||now-ws.posAt>1000){ws.send(pos);ws.previous=pos;ws.posAt=now}
   }
 },30)
 function radar(ctx,focus=car){
  ctx.save()
  for(const p of peers.values()){
   const x=(p.walker?.x??p.x)-focus.x,y=(p.walker?.y??p.z)-focus.y,k=Math.min(1,149/(Math.hypot(x,y)||1))
   ctx.beginPath();ctx.arc(x*k,y*k,9,0,Math.PI*2)
   ctx.lineWidth=4;ctx.strokeStyle='#112531';ctx.stroke();ctx.fillStyle=p.color;ctx.fill()
  }
  ctx.restore()
 }
 function roll(obj,p){
  if(!p.flip)return
  const t=(performance.now()-p.flip.start)/p.flip.duration
  if(t>=1){delete p.flip;return}
  const {dir,forward,power,duration}=p.flip
  // Rotate around the cabin centre. Use the projected hull as the ground limit.
  const u=Math.min(1,t/.78),settle=Math.max(0,(t-.78)/.22)
  const progress=u+(.22+.12*power)*u*(1-u)
  const rebound=Math.sin(settle*Math.PI*2)*(1-settle)**2
  const angle=dir*(2*Math.PI*progress+.21*rebound)
  const pitch=forward*((.12+.14*power)*Math.sin(2*Math.PI*u)*(1-u)+.09*rebound)
  const half=.74
  const support=Math.abs(Math.sin(pitch))*2.13+Math.abs(Math.cos(pitch))*
   (half*Math.abs(Math.cos(angle))+.9*Math.abs(Math.sin(angle)))
  const air=duration*.00078
  const rise=4.905*air*air*u*(1-u)
  const bounce=.13*4*settle*(1-settle)
  obj.position.y+=Math.max(support,half+rise)+bounce
  obj.rotateZ(pitch)
  obj.rotateX(angle)
  obj.translateY(-half)
 }
 function world(T,scene,height,van,paint,skin33){
  const model=van.clone(true),models=new Map()
  const marker=new T.ConeGeometry(.38,.62,4)
  let prev=performance.now()
  return ()=>{
   const now=performance.now(),elapsed=(now-prev)/1000,k=1-Math.exp(-elapsed/.055)
   prev=now
   for(const [id,m] of models)if(!peers.has(id)){
    m.driver?.dispose();scene.remove(m.obj);m.body.dispose();m.brake?.dispose();m.front?.dispose();m.pin.dispose();models.delete(id)
   }
   const nearby=[]
   for(const p of peers.values()){
    const f=Math.hypot(p.tx-p.x,p.tz-p.z)>12?1:k
    p.x+=(p.tx-p.x)*f;p.z+=(p.tz-p.z)*f
    p.a+=Math.atan2(Math.sin(p.ta-p.a),Math.cos(p.ta-p.a))*f
    p.angle=Math.PI/2-p.a
    let m=models.get(p.id)
    if(!m){
     const obj=model.clone(true),body=paint.clone(),pin=new T.MeshBasicMaterial({color:p.color})
     let brake,front
     function copy(mat){
      if(mat===paint)return body
      if(mat?.name==='brake56')return brake??=mat.clone()
      if(mat?.name==='front56')return front??=mat.clone()
      return mat
     }
     obj.traverse(n=>{if(n.material)n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)})
     const arrow=new T.Mesh(marker,pin)
     arrow.rotation.z=Math.PI;arrow.position.y=2.65;obj.add(arrow)
     scene.add(obj);m={obj,body,pin,brake,front};models.set(p.id,m)
    }
    const focus=onFoot.person||car,w=p.walker
    if(w){
     w.x+=(w.tx-w.x)*k;w.y+=(w.ty-w.y)*k
     w.a+=Math.atan2(Math.sin(w.ta-w.a),Math.cos(w.ta-w.a))*k
    }
    const showWalker=w&&!tour&&Math.hypot(w.x-focus.x,w.y-focus.y)<150
    const rider=onFoot.passenger(p.id),guest=onFoot.passenger(-p.id)
    if(showWalker||rider||guest)m.driver??=walkingDriver(T,scene,height)
    m.obj.visible=!tour&&Math.hypot(p.x-focus.x,p.z-focus.y)<150&&!behind39(p.x,p.z,32)
    if(!m.obj.visible)m.driver?.update(showWalker?w:null,m.obj,p.vehicle,now)
    if(!m.obj.visible)continue
    m.distance=(m.distance||0)+p.v*Math.min(elapsed,.1)
    skin33(m.obj,p.vehicle,m.distance)
    m.body.color.setHex(p.color56)
    m.front?.color.setHex(p.flags56&1?0xfff6df:0xbaceda)
    if(m.brake){
     m.brake.emissive.setHex(p.flags56&2?0xf82714:env.night>.45?0xb60d03:0x360000)
     m.brake.emissiveIntensity=p.flags56&2?1.8:.42
    }
    m.obj.position.set(p.x,height(p.x,p.z)+.017,p.z)
    m.obj.rotation.set(0,-p.a,0);roll(m.obj,p)
    m.driver?.update(showWalker?w:null,m.obj,p.vehicle,now,rider,guest)
    nearby.push(p)
   }
   return nearby
  }
 }
 function spawn(x,y,a){
  for(const d of [0,-6,6,-12,12,-18,18]){
   const u=x+d*Math.cos(a),w=y+d*Math.sin(a)
   if((!d||surface(u,w)===1)&&![...peers.values()].some(p=>Math.hypot(u-p.x,w-p.z)<5))return [u,w]
  }
  return [x,y]
 }
 function send(data){
  if(!connected||ws?.readyState!==1)return false
  ws.send(JSON.stringify(data));return true
 }
 return {roll,world,radar,spawn,start,stop,tags,send,get id(){return connected?self:0},players:()=>peers.values()}
})()
