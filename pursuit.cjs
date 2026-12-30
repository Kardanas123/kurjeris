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
  const d=dist(u,p),heat=h.units.length
  // Follow the player's actual route around corners. Cut to a predicted
  // interception point only if no building blocks the approach.
  const trail=h.trail
  let goal=p
  if(!streets.clear(u,p)){
   goal=trail.findLast(q=>streets.clear(u,q))||u
  }else if(d>8||i){
   const lead=clamp(speed*Math.min(1.35,d/32),-6,32)
   let q=offset(p,a,lead+(i%3===1?5:i%3===2?-4:0))
   if(i)q=offset(q,a+Math.PI/2,(i%2?1:-1)*Math.min(3.2,d*.24))
   if(streets.clear(u,q)&&streets.clear(p,q))goal=q
  }
  const facing=Math.atan2(goal.z-u.z,goal.x-u.x)
  const turn=Math.atan2(Math.sin(facing-u.a),Math.cos(facing-u.a))
  const limit=dt*clamp(16/(u.v+2),.65,3.8)
  u.a+=clamp(turn,-limit,limit)
  const top=Math.min(60,33+heat*2.7+h.age*.045)
  const wanted=Math.min(top,Math.abs(speed)+Math.max(0,d-4)*1.25,dist(u,goal)*3)
    *clamp(1-Math.abs(turn)*.52,.08,1)
  u.v+=clamp(wanted-u.v,-21*dt,(8+heat*.55)*dt)
  const next=offset(u,u.a,u.v*dt)
  if((dist(next,p)<3.7&&dist(next,p)<d)||!streets.clear(u,next)||
    h.units.some(v=>v!==u&&dist(v,next)<4.7&&dist(v,next)<dist(v,u))){
   u.v=0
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
    const angle=a+[Math.PI,2,-2,.6,-.6,Math.PI][i]
    const q=streets.start(p,angle,q=>[...targets.values()].some(t=>t.units.some(u=>dist(q,u)<8))||
     [...online.values()].some(t=>dist(q,point(t))<10))
    if(q){
     h.units.push({...q,id:--serial,a:Math.atan2(p.z-q.z,p.x-q.x),v:Math.min(24,Math.abs(speed)+7)})
     h.next=h.age+Math.max(12,24-i*3)
    }else h.next=h.age+1
   }
   h.units.forEach((u,i)=>drive(u,h,p,a,speed,dt,i))
   h.distance=Math.min(999,...h.units.map(u=>dist(u,p)))
   const pinned=Math.abs(speed)<1.8&&dist(h.p,p)<.65&&h.units.some(u=>dist(u,p)<6.2&&streets.clear(u,p))
   h.held=pinned?h.held+dt:0
   h.away=h.distance>95?h.away+dt:0
   h.p=p
   if(h.held>=3||h.away>=4){
    h.result=h.held>=3?'caught':'escaped'
    h.units=[]
   }
  }
 }
 function packet(s,out){
  const h=targets.get(s.player.id)
  if(h)out.pursuit={round:h.round,result:h.result,seconds:Math.floor(h.age),
   count:h.units.length,distance:Math.round(h.distance??0),hold:+(h.held/3).toFixed(2),away:+(h.away/4).toFixed(2)}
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
