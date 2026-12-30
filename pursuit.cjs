// Police pursuit. Positions use the same X/Z plane as traffic29.
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const offset=(p,a,r)=>({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r})
const key=(x,z)=>Math.floor(x/40)*10000+Math.floor(z/40)
function streetMap({roads=[],buildings=[]}){
 const blocks=new Map(),starts=new Map()
 for(const b of buildings){
  for(let i=Math.floor(b.a/40);i<=Math.floor(b.d/40);i++)
   for(let j=Math.floor(b.b/40);j<=Math.floor(b.e/40);j++){
    const k=i*10000+j
    if(!blocks.has(k))blocks.set(k,[])
    blocks.get(k).push(b)
   }
 }
 for(const road of roads)for(let i=1;i<road.p.length;i++){
  const [x,z]=road.p[i-1],[u,v]=road.p[i]
  const n=Math.ceil(Math.hypot(x-u,z-v)/6)
  for(let j=0;j<n;j++){
   const p={x:x+(u-x)*j/n,z:z+(v-z)*j/n},k=key(p.x,p.z)
   if(!starts.has(k))starts.set(k,[])
   starts.get(k).push(p)
  }
 }
 function solid(x,z){
  const cell=blocks.get(key(x,z))
  if(!cell)return false
  for(const {a,b,d,e,p} of cell){
   if(x<a||x>d||z<b||z>e)continue
   let inside=false
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [u,v]=p[i],[r,s]=p[j]
    if((v>z)!==(s>z)&&x<u+(r-u)*(z-v)/(s-v))inside=!inside
   }
   if(inside)return true
  }
  return false
 }
 function clear(a,b){
  const n=Math.max(1,Math.ceil(dist(a,b)/1.4))
  for(let i=1;i<=n;i++)if(solid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
  return true
 }
 function start(p,angle,occupied){
  const ideal=offset(p,angle,43)
  let best,score=Infinity
  function consider(q){
   const d=dist(q,ideal)
   if(d>=score||dist(p,q)<27||dist(p,q)>65||occupied(q)||!clear(p,q))return
   best=q;score=d
  }
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const list=starts.get(key(p.x,p.z)+i*10000+j)
   if(list)for(const q of list)consider(q)
  }
  if(!best)for(let i=0;i<24;i++)consider(offset(p,angle+i*Math.PI/12,32))
  // A courtyard may have no unobstructed approach from the road.
  if(!best)for(const radius of [21,13])for(let i=0;i<24;i++){
   const q=offset(p,angle+i*Math.PI/12,radius)
   if(!occupied(q)&&clear(p,q))return q
  }
  return best
 }
 return {start,clear}
}

// Speeds in m/s, yaw and roll in radians. Integrate impacts independently
// of steering so a sliding patrol cannot instantly turn back onto its route.
function impact(u,closing,lateral){
 if(u.disabled>0||closing<3)return
 u.v*=clamp(1-closing/40,.18,.9)
 u.slide=clamp(lateral*.42,-12,12)
 u.spin=clamp(lateral*.09,-2.5,2.5)
 u.disabled=clamp(closing*.025,.2,1.1)
 if(closing>=24||Math.abs(lateral)>=15){
  const launch=clamp(closing*.16,3.8,6.2)
  u.flight=2*launch/9.81
  u.duration=u.flight
  u.direction=Math.sign(lateral)||1
  u.disabled=u.flight+1.6
 }
}
function coast(u,dt,streets){
 u.disabled=Math.max(0,u.disabled-dt)
 u.a+=u.spin*dt
 const next=offset(offset(u,u.a,u.v*dt),u.a+Math.PI/2,u.slide*dt)
 if(streets.clear(u,next))Object.assign(u,next)
 else u.v=u.slide=0
 u.v=Math.max(0,u.v-dt*(u.flight>0?2:10))
 u.slide*=Math.exp(-dt*2)
 u.spin*=Math.exp(-dt*1.6)
 if(u.flight>0){
  u.flight=Math.max(0,u.flight-dt)
  const elapsed=u.duration-u.flight
  u.air=4.905*elapsed*u.flight
  u.roll=u.direction*2*Math.PI*elapsed/u.duration
  if(!u.flight){u.roll=0;u.v*=.4}
 }
}
function plan(h,p,dir,v,dt,streets){
 const turn=dir-(h.heading??dir)
 h.heading=dir
 h.straight=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))>dt*.19?0:(h.straight||0)+dt
 h.slow=v<7?(h.slow||0)+dt:0
 const clearLane=sign=>{
  const edge=offset(p,dir+Math.PI/2,sign*5)
  const end=offset(edge,dir,14+v*1.4)
  return streets.clear(p,edge)&&streets.clear(edge,end)&&streets.clear(end,offset(p,dir,14+v*1.4))
 }
 const ready=h.straight>2&&v>=8&&v<38&&h.distance<24
 if(h.pass){
  const u=h.pass.unit
  if(!ready||u.disabled>0||h.age>h.pass.until||!streets.clear(u,p)||!clearLane(h.pass.sign)){
   h.pass=null
   h.retry=h.age+9
  }
 }else if(ready&&h.age>(h.retry||10)){
  const u=h.units.find((b,i)=>i>0&&!b.disabled&&dist(b,p)<36&&streets.clear(b,p)&&Math.cos(b.a-dir)>.8)
  if(!u)return
  const side=(u.z-p.z)*Math.cos(dir)-(u.x-p.x)*Math.sin(dir)
  for(const sign of [Math.sign(side)||1,-Math.sign(side)||-1]){
   if(clearLane(sign)&&streets.clear(u,offset(p,dir+Math.PI/2,sign*5))){
    h.pass={unit:u,sign,until:h.age+8}
    break
   }
  }
 }
}

module.exports=function pursuit(map){
 let streets,serial=0,round=0
 const targets=new Map()
 const fresh=(s,now)=>s.readyState===1&&s.pos&&now-s.last<2500
 const point=s=>({x:s.pos[0],z:s.pos[1]})
 function begin(clients,now){
  streets??=streetMap(map)
  round++
  targets.clear()
  for(const s of clients)if(fresh(s,now)){
   const p=point(s)
   targets.set(s.player.id,{round,p,trail:[p],units:[],age:0,held:0,away:0,last:now,next:0})
  }
  return targets.size
 }
 function accept(s,pos,now){
  const h=targets.get(s.player.id)
  if(!h)return true
  if(h.result){
   if(h.result==='caught'&&!h.respawned){
    if(!pos||Math.hypot(pos[0]-1814,pos[1]-832)>25)return false
    h.respawned=true
   }
   return true
  }
  const p=h.accepted||h.p
  // Bound displacement even if a client tries to bypass a disabled reset.
  if(!pos||Math.hypot(pos[0]-p.x,pos[1]-p.z)>5+Math.min(110,Math.max(0,now-(h.at??h.last))*.11)){
   if(s.readyState===1&&now-(s.correctedAt||0)>200){
    s.send(JSON.stringify({pursuitFix:[p.x,p.z]}));s.correctedAt=now
   }
   return false
  }
  h.accepted={x:pos[0],z:pos[1]};h.at=now
  return true
 }
 function drive(u,h,p,a,speed,dt,i){
  const d=dist(u,p),v=Math.abs(speed),dir=a+(speed<0?Math.PI:0)
  const along=(u.x-p.x)*Math.cos(dir)+(u.z-p.z)*Math.sin(dir)
  const side=(u.z-p.z)*Math.cos(dir)-(u.x-p.x)*Math.sin(dir)
  const visible=streets.clear(u,p)
  if(u.disabled>0){coast(u,dt,streets);return}
  const pass=h.pass?.unit===u?h.pass:null
  const flank=h.slow>1.5&&h.units.length>=3&&h.distance<10&&(i===1||i===2)
  if(pass&&along>9+v*.25)pass.merge=true
  const lane=pass&&!pass.merge?pass.sign*5:flank?(i===1?3.6:-3.6):0
  const ram=!h.pass&&!h.slow&&!i&&visible&&h.age>(h.cool||0)&&v>6&&v<32&&h.straight>1.5&&Math.abs(side)<2
  const ahead=pass?(pass.merge?6:18+v*.3):flank?0:ram?-3:-5.2-v*.18-i*(7+v*.25)
  let goal=offset(offset(p,dir,ahead),dir+Math.PI/2,lane)
  if(!visible)goal=h.trail.findLast(q=>streets.clear(u,q))||u
  else if(!streets.clear(u,goal)||!streets.clear(p,goal))goal=p
  const delta=ahead-along
  const top=d>25||pass?73:Math.max(42,v+6)
  let wanted=clamp(v+delta*1.15,0,top)
  if(!visible||Math.abs(side-lane)>7||along>ahead+15)
   wanted=Math.min(top,Math.sqrt(24*dist(u,goal)))
  if(ram&&along<0)wanted=Math.max(wanted,v+5)
  if(pass?.merge)wanted=Math.max(v-3,Math.min(wanted,v+2))
  if(visible&&v>2&&along<ahead+15&&Math.abs(side-lane)<=7){
   const q=offset(goal,dir,Math.max(4,v*.34,3-delta))
   if(streets.clear(u,q))goal=q
  }
  if(pass||(flank&&v>2)){
   const approach=offset(offset(u,dir,Math.max(7,v*.55)),dir+Math.PI/2,lane-side)
   if(visible&&streets.clear(u,approach)){
    goal=approach
    if(!pass?.merge)wanted=Math.min(wanted,v+(Math.abs(side)<3?1:flank?4:10))
   }
  }
  // After an aborted pass, yield outside the player's path.
  if(!pass&&!flank&&along>0&&v>5&&Math.cos(u.a-dir)>.4){
   const exit=offset(offset(u,dir,12),dir+Math.PI/2,(Math.sign(side)||1)*5-side)
   if(streets.clear(u,exit))goal=exit
   wanted=Math.max(0,v-4)
  }
  // Brake behind a teammate instead of pushing the entire convoy forward.
  for(const b of h.units)if(b!==u){
   const gap=(b.x-u.x)*Math.cos(u.a)+(b.z-u.z)*Math.sin(u.a)
   const lateral=(b.z-u.z)*Math.cos(u.a)-(b.x-u.x)*Math.sin(u.a)
   if(gap>0&&gap<6+u.v*.45&&Math.abs(lateral)<2.4)
    wanted=Math.min(wanted,Math.max(0,b.v*Math.cos(b.a-u.a)+(gap-6)*1.5))
  }
  const facing=Math.atan2(goal.z-u.z,goal.x-u.x)
  const turn=Math.atan2(Math.sin(facing-u.a),Math.cos(facing-u.a))
  const limit=Math.min(3.4,12/Math.max(1,u.v))
  u.yaw+=(clamp(turn*3,-limit,limit)-(u.yaw||0))*(1-Math.exp(-dt*7))
  u.a+=u.yaw*dt
  wanted*=clamp(1-Math.abs(turn)*.55,.04,1)
  u.v+=clamp(wanted-u.v,-13*dt,8*dt)
  const next=offset(u,u.a,u.v*dt)
  if(!streets.clear(u,next)){
   impact(u,u.v,u.v*Math.sin(turn))
   u.v=0
   return
  }
  // Swept contact in the player's frame, including a fast head-on pass.
  const x=along+Math.cos(u.a-dir)*u.v*dt
  const z=side+Math.sin(u.a-dir)*u.v*dt
  const t=clamp(-along/(x-along||.001),0,1)
  if(visible&&Math.min(Math.abs(along),Math.abs(x),Math.abs(along+t*(x-along)))<4.6&&
     Math.min(Math.abs(side),Math.abs(z))<2.25){
   const relative=u.v*Math.cos(u.a-dir)-v
   const lateral=u.v*Math.sin(u.a-dir)
   const closing=Math.max(0,-Math.sign(along)*relative,-Math.sign(side)*lateral)
   impact(u,closing,-lateral)
   if(v>1&&closing>2&&h.age>=(h.cool||0)){
    if(pass)h.pass.until=h.age
    h.ram={id:(h.ram?.id||0)+1,retain:clamp(1-closing*.027,.5,.9),push:-Math.sign(side)*Math.sign(speed)*Math.min(3,v*.22)}
    h.cool=h.age+7
   }
   if(dist(next,p)<d){u.v=Math.min(u.v,v);return}
  }
  for(const b of h.units){
   if(b===u||dist(b,next)>=3.6||dist(b,next)>=dist(b,u)||b.air>.8)continue
   const angle=Math.atan2(b.z-u.z,b.x-u.x)
   const closing=u.v*Math.cos(u.a-angle)-b.v*Math.cos(b.a-angle)
   impact(u,closing,closing*Math.sin(angle-u.a))
   impact(b,closing,closing*Math.sin(b.a-angle))
   u.v=Math.min(u.v,b.v)
   return
  }
  Object.assign(u,next)
 }
 function tick(clients,now,dt){
  if(!targets.size)return
  const online=new Map()
  for(const s of clients)if(fresh(s,now))online.set(s.player.id,s)
  for(const [id,h] of targets){
   const s=online.get(id)
   if(h.result||!s){
    if(now-h.last>(h.result?3500:60000)){
     if(h.result==='caught'&&!h.respawned&&s&&now-h.last<15000)continue
     targets.delete(id)
    }
    continue
   }
   const p=point(s),a=s.pos[2],speed=s.pos[3]
   h.age+=dt;h.last=now
   if(dist(h.trail.at(-1),p)>2){
    h.trail.push(p)
    if(h.trail.length>95)h.trail.shift()
   }
   if(h.units.length<6&&h.age>=h.next&&!h.away){
    const i=h.units.length
    const angle=a+[Math.PI,2.85,-2.85,2.6,-2.6,Math.PI][i]
    const q=streets.start(p,angle,q=>[...targets.values()].some(t=>t.units.some(u=>dist(q,u)<8))||
     [...online.values()].some(t=>dist(q,point(t))<10))
    if(q){
     h.units.push({...q,id:--serial,yaw:0,a:Math.atan2(p.z-q.z,p.x-q.x),v:Math.min(68,Math.abs(speed)+10)})
     h.next=h.age+8+i*2
    }else h.next=h.age+1
   }
   plan(h,p,a+(speed<0?Math.PI:0),Math.abs(speed),dt,streets)
   h.units.forEach((u,i)=>drive(u,h,p,a,speed,dt,i))
   h.distance=Math.min(999,...h.units.filter(u=>!u.disabled).map(u=>dist(u,p)))
   const near=h.units.filter(u=>!u.disabled&&dist(u,p)<7.5&&streets.clear(u,p)).length
   let rate=0
   if(near&&dist(h.p,p)<1.5){
    if(Math.abs(speed)<1.8)rate=1
    else if(Math.abs(speed)<(near>1?6:3.5))rate=.55
   }
   h.held=rate?h.held+dt*rate:0
   h.rate=rate
   h.away=h.distance>145?h.away+dt:0
   h.p=p
   if(h.held>=1||h.away>=8){
    h.result=h.held>=1?'caught':'escaped'
    h.units=[]
   }
  }
 }
 function packet(s,out){
  const h=targets.get(s.player.id)
  if(h)out.pursuit={round:h.round,result:h.result,seconds:Math.floor(h.age),
   count:h.units.length,distance:Math.round(h.distance??0),ram:h.ram,rate:h.rate,hold:+(Math.min(1,h.held)).toFixed(2),away:+(h.away/8).toFixed(2)}
  else if(s.inPursuit)out.pursuit=null
  s.inPursuit=!!h
  if(!s.pos||!out.patrols||!targets.size)return
  const p=point(s),near=[]
  for(const target of targets.values())for(const u of target.units){
   const d=dist(u,p)
   if(d<175)near.push({u,rank:d-(target===h?200:0)})
  }
  near.sort((a,b)=>a.rank-b.rank)
  for(const {u} of near.slice(0,18)){
   out.patrols.push([u.id,+u.x.toFixed(2),+u.z.toFixed(2),+(Math.PI/2-u.a).toFixed(3),true,true,+u.v.toFixed(1),false,0,+(u.roll||0).toFixed(3),+(u.air||0).toFixed(2)])
  }
 }
 return {begin,accept,tick,packet}
}

