const citySync=(()=>{
 let state,stamp=0,bolt,previous=0
 const cars=new Map()
 function receive(m){
  if(m.beep&&driving&&!tour){
   const d=Math.hypot(car.x-m.beep[0],car.y-m.beep[1])
   if(d<95)horn(false,.82*(1-d/95)**1.5)
  }
  if(m.state){state=m.state;stamp=performance.now()}
  if(m.server)hud296.data.server=m.server
  if(m.patrols)citySync.patrols=m.patrols
  if(m.tows)citySync.tows=m.tows
  if(!m.npcs)return
  const seen=new Set()
  for(const [id,i,u,v,r,s,indicator,turn,wreck,push,trailer,parking,vetra] of m.npcs){
   const x=u/100,z=v/100,angle=r/1000
   seen.add(id)
   let c=cars.get(id)
   if(!c){c={id,i,x,z,angle};cars.set(id,c)}
   Object.assign(c,{vetra,parking,received:performance.now(),tx:x,tz:z,ta:angle,trailerTarget:trailer==null?angle:trailer/1000,v:s/10,indicator,turn,wreck,push})
  }
  for(const id of cars.keys())if(!seen.has(id))cars.delete(id)
 }
 function clock(dt){
  if(!state){env.elapsed+=dt;return}
  const delta=Math.min(.85,(performance.now()-stamp)/1000)
  env.elapsed=state.t+delta;env.minutes=(state.minutes+delta)%1440
  env.override=state.mode
  for(const k of ['auto','wet','cloud','storm','water','mist'])env[k]=state[k]
  if(state.bolt!==bolt){bolt=state.bolt;if(env.elapsed-bolt<.5)env.delay=.9}
  env.flash=Math.max(0,1-(env.elapsed-bolt)*3.1)
 }
 function nearby(focus){
  const now=performance.now(),k=1-Math.exp(-(now-previous)/88)
  previous=now
  const result=[]
  for(const c of cars.values()){
   const f=Math.hypot(c.tx-c.x,c.tz-c.z)>8?1:k
   const lead=c.wreck||c.parking?0:Math.min(.15,(now-c.received)/1000)*c.v
   c.x+=(c.tx+Math.sin(c.ta)*lead-c.x)*f;c.z+=(c.tz+Math.cos(c.ta)*lead-c.z)*f
   if(c.i===6){c.trailerAngle??=c.angle;const diff=c.trailerTarget-c.trailerAngle;c.trailerAngle+=Math.atan2(Math.sin(diff),Math.cos(diff))*f}
   if(c.wreck){
    c.air=(c.air||0)+(c.wreck[0]/100-(c.air||0))*f
    c.roll=(c.roll||0)+(c.wreck[1]/1000-(c.roll||0))*f
   }
   c.angle+=Math.atan2(Math.sin(c.ta-c.angle),Math.cos(c.ta-c.angle))*f
   if(Math.hypot(c.x-focus.x,c.z-focus.y)<135)result.push(c)
  }
  return result
 }
 function summonedVetra(){
  for(const c of cars.values())if(c.vetra===2)return c
 }
 return {receive,clock,nearby,summonedVetra,clear:()=>{cars.clear();citySync.tows=[];citySync.patrols=[]}}
})()
