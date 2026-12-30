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
  const pass=i===1||i===4, flank=i===2||i===3
  const sign=i===1||i===3?1:-1
  // Stay wide until the rear bumper has cleared the target.
  if(along>7)u.passed=true
  if(along<0)u.passed=false
  const wide=pass&&!u.passed
  const lane=wide?5:flank?3.5:0
  const ahead=pass?(wide?10:4.2):flank?0:i===5?-9:-3.9
  let goal=p
  if(!visible)goal=h.trail.findLast(q=>streets.clear(u,q))||u
  else if(v>2||i){
   const q=offset(offset(p,dir,ahead),dir+Math.PI/2,sign*lane)
   if(streets.clear(u,q)&&streets.clear(p,q))goal=q
  }
  const closing=pass&&!wide&&Math.abs(side)<1.9
  const delta=ahead-along
  const sprint=wide||d>24||(h.age+i*2)%7<3
  const top=sprint?76:Math.max(46,v+3)
  let wanted=Math.min(top,Math.max(0,v+delta*1.6))
  if(!visible||Math.abs(side)>7||along>12||v<2)
   wanted=Math.min(top,dist(u,goal)*2+v)
  else if(closing)wanted=Math.max(0,v-9)
  else if(!i&&along<0)wanted=Math.min(top,v+8)
  // Steer towards a moving point so a parallel escort keeps its heading.
  if(visible&&v>2&&along<12&&Math.abs(side)<=7){
   const q=offset(goal,dir,Math.max(4,v*.29,2-delta))
   if(streets.clear(u,q))goal=q
  }
  const facing=Math.atan2(goal.z-u.z,goal.x-u.x)
  const turn=Math.atan2(Math.sin(facing-u.a),Math.cos(facing-u.a))
  const limit=dt*clamp(28/(u.v+2),.85,4.6)
  u.a+=clamp(turn,-limit,limit)
  wanted*=clamp(1-Math.abs(turn)*.44,.05,1)
  u.v+=clamp(wanted-u.v,-32*dt,15*dt)
  const next=offset(u,u.a,u.v*dt)
  if(!streets.clear(u,next)){u.v=0;return}
  // Swept contact in the player's frame, including a fast head-on pass.
  const x=along+Math.cos(u.a-dir)*u.v*dt
  const z=side+Math.sin(u.a-dir)*u.v*dt
  const t=clamp(-along/(x-along||.001),0,1)
  if(visible&&Math.min(Math.abs(along),Math.abs(x),Math.abs(along+t*(x-along)))<4.6&&
     Math.min(Math.abs(side),Math.abs(z))<2.25){
   if(v>1&&h.age>=(h.cool||0)){
    h.ram={id:(h.ram?.id||0)+1,retain:along>1 ? .42 : .78,push:-Math.sign(side)*Math.sign(speed)*Math.min(3,v*.22)}
    h.cool=h.age+(along<0?2.6:1.2)
   }
   if(dist(next,p)<d){u.v=Math.min(u.v,v);return}
  }
  if(h.units.some(b=>b!==u&&dist(b,next)<3.1&&dist(b,next)<dist(b,u))){
   u.v=Math.max(0,u.v-32*dt);return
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
    const angle=a+[Math.PI,2,-2,.6,-.6,Math.PI][i]
    const q=streets.start(p,angle,q=>[...targets.values()].some(t=>t.units.some(u=>dist(q,u)<8))||
     [...online.values()].some(t=>dist(q,point(t))<10))
    if(q){
     h.units.push({...q,id:--serial,a:Math.atan2(p.z-q.z,p.x-q.x),v:Math.min(68,Math.abs(speed)+10)})
     h.next=h.age+6+i*2
    }else h.next=h.age+1
   }
   h.units.forEach((u,i)=>drive(u,h,p,a,speed,dt,i))
   h.distance=Math.min(999,...h.units.map(u=>dist(u,p)))
   const near=h.units.filter(u=>dist(u,p)<7.5&&streets.clear(u,p)).length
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
   out.patrols.push([u.id,+u.x.toFixed(2),+u.z.toFixed(2),+(Math.PI/2-u.a).toFixed(3),true,true,+u.v.toFixed(1),false,0])
  }
 }
 return {begin,accept,tick,packet}
}

