const {strike}=require('../physics/impact.cjs')
const traffic=require('../traffic/index.cjs')
module.exports=function world(hub){
 const step=traffic(),start=performance.now()
 let last=0,base=408,mode=0,auto=1,change=55,next=0,bolt=-50,frame=0,cars=[]
 const seconds=()=>(performance.now()-start)/1000
 const sky={water:0,mist:0,wet:0,storm:0,cloud:.1}
 function beep(x,y,except){
  const msg=JSON.stringify({beep:[x,y]})
  for(const s of hub.clients)if(s!==except&&s.readyState===1&&s.pos&&Math.hypot(s.pos[0]-x,s.pos[1]-y)<95)s.send(msg)
 }
 function command(s,p){
  if(Number.isInteger(p?.impact)){
   if(s.pos&&seconds()>=(s.hitAt||0)){
    const c=cars.find(c=>c.id===p.impact)
    if(c&&(strike(c,s.pos,seconds(),p)||(s.recent&&Date.now()-s.recentAt<300&&strike(c,s.recent,seconds(),p))))s.hitAt=seconds()+.16
   }
   return true
  }
  if(p?.horn===true){
   if(s.pos&&seconds()>=(s.hornAt||0)){s.hornAt=seconds()+.48;beep(s.pos[0],s.pos[1],s)}
   return true
  }
  return false
 }
 function setWorld(minutes,weather){base=minutes-seconds();mode=weather}
 function tick(drivers){
  const t=seconds(),dt=Math.min(.14,t-last);last=t
  if(t>change){const r=Math.random();auto=r<.57?1:r<.89?2:3;change=t+45+Math.random()*90}
  const weather=mode||auto,wet=+(weather===2||weather===3)
  const target={water:wet,wet,cloud:wet?.95:.19,storm:+(weather===3),mist:+(weather===4)}
  for(const k in sky)sky[k]+=(target[k]-sky[k])*(1-Math.exp(-dt/(k==='water'?(wet?5:34):2)))
  if(weather===3&&t>=next){bolt=t;next=t+8+Math.random()*9}
  const state={t,minutes:(base+t)%1440,mode,auto,bolt}
  for(const k in sky)state[k]=+sky[k].toFixed(3)
  cars=step(drivers.map(([id,x,y,a,v,indicator])=>({id,x,y,a,v,indicator})),t,dt,beep,state.minutes)
  const sendCars=frame++%2===0
  const totals=frame%15===1?{drivers:drivers.length,clients:hub.clients.size,cars:cars.length,parked:cars.filter(c=>c.park?.phase===2).length,crashes:cars.filter(c=>c.wreck).length,services:(cars.tows?.length||0)+(cars.patrols?.length||0),tickMs:+((seconds()-t)*1000).toFixed(2)}:undefined
  return s=>{
   const server=s.player?.isAdmin?totals:undefined
   if(!s.pos||!sendCars)return {state:sendCars?state:undefined,server}
   const [x,y]=s.walker||s.pos,npcs=[]
   for(const c of cars){
    if((x-c.x)**2+(y-c.z)**2>145**2)continue
    const turn=c.turn?.bend>0&&c.turn.d<30?c.turn:null
    npcs.push([c.id,c.i,Math.round(c.x*100),Math.round(c.z*100),Math.round(c.angle*1000),Math.round(c.v*10),c.indicator||0,
     turn?[...turn.e.b,turn.e.dx,turn.e.dz,turn.e.stop||0,turn.d].map(n=>+n.toFixed(2)):null,...(c.wreck?[[Math.round(c.wreck.h*100),Math.round(c.wreck.roll*1000),+(c.v<.6&&(c.wreck.minor?t-c.wreck.parked>1:t-c.wreck.born>2)),c.id%5<2?1:0,0,t-c.wreck.born<.65?Math.round(c.wreck.power):0]]:c.push?[null,c.push]:[])])
    const row=npcs[npcs.length-1]
    if(c.park&&!c.wreck)row[11]=c.park.phase
    else if(row.length===8&&!turn)row.pop()
    if(c.vetra)row[12]=c.vetra.summoned?2:1
    if(c.trailer)npcs[npcs.length-1][10]=Math.round(c.trailer.a*1000)
   }
   return {server,state,npcs,patrols:(cars.patrols||[]).filter(([,u,v])=>(x-u)**2+(y-v)**2<175**2),tows:(cars.tows||[]).filter(([,u,v])=>(x-u)**2+(y-v)**2<175**2)}
  }
 }
 function summonVetra(ws){
  const [x,y,a]=ws.pos
  const players=[]
  for(const client of hub.clients)if(client.pos&&client.readyState===1)
   players.push({x:client.pos[0],y:client.pos[1]})
  return step.summonVetra({x,y,a},players)
 }
 return {command,setWorld,tick,summonVetra}
}
