// One shared visitor. Times are simulation seconds, speeds are metres per second.
function visitor(random=Math.random){
 let remaining=45+random()*65,active=false
 return function visit(dt,cars,players,roads,locate){
  if(cars.some(c=>c.vetra)){active=true;return}
  if(active){remaining=180+random()*180;active=false}
  if(!players.length||cars.length>=180)return
  remaining-=dt
  if(remaining>0)return
  remaining=5
  const p=players[Math.floor(random()*players.length)]
  let best,score=-Infinity
  for(const e of roads){
   const u=p.x-e.a[0],w=p.y-e.a[1]
   const ahead=u*e.dx+w*e.dz,side=Math.abs(u*e.dz-w*e.dx)
   if(side>88||ahead<118||ahead>e.len+218)continue
   const s=Math.min(e.len-3,Math.max(3,ahead-161))
   const c={e,s,v:e.limit*.85,track:0,i:0,indicator:0}
   locate(c)
   if(Math.hypot(c.x-p.x,c.z-p.y)>218||players.some(q=>Math.hypot(c.x-q.x,c.z-q.y)<146)||
      cars.some(q=>Math.hypot(c.x-q.x,c.z-q.z)<16))continue
   const aligned=Math.cos(p.a)*e.dx+Math.sin(p.a)*e.dz>.94
   const rank=(aligned&&side<10?70:0)+(e.offsets[0]-e.offsets[1]>2.6?25:0)-side+random()*22
   if(rank>score){best=c;score=rank}
  }
  if(best){
   active=true;best.vetra={fast:random()<.72}
   return best
  }
 }
}
// Keep the driver's temperament for this visit. Road geometry determines
// where the coupe brakes and where it can hold its cruising speed.
function pace(c,incident){
 const sport=c.vetra.fast&&!incident
 function cruise(edge){
  if(edge.o.ring)return Math.min(6.6,edge.limit)
  if(sport&&edge.o.k==='m'&&!edge.o.taper)return Math.min(26,edge.limit*1.78)
  return edge.limit*.97
 }
 let target=cruise(c.e)
 for(let edge=c.e,distance=edge.len-c.s;edge&&distance<120;edge=edge.next){
  const next=edge.next
  let exitSpeed=next?cruise(next):6
  if(next){
   const dot=edge.dx*next.dx+edge.dz*next.dz
   if(dot<.975)exitSpeed=Math.min(exitSpeed,6+20*Math.max(0,dot)**3)
  }
  // The traffic controller applies the actual red-light stop separately.
  target=Math.min(target,Math.sqrt(exitSpeed**2+4.8*Math.max(0,distance-8)))
  if(!next)break
  distance+=next.len
 }
 return target
}

// Reverse the initial part of a lane change if the destination closes.
// Mirroring the smoothstep progress preserves the current lateral position.
function guard(c,cars,players,services,walkers,time){
 const m=c.merge
 if(!m?.rolling||m.returning||m.k>=.5)return
 const {dx,dz}=c.e
 let danger=false,homeFree=true
 function check(x,z,v){
  const u=x-c.x,w=z-c.z,s=dx*u+dz*w,h=dz*u-dx*w
  if(s< -12-Math.max(0,v-c.v)*1.6||s>10+Math.max(0,c.v-v)*1.6)return
  if(Math.abs(h-m.shift*(1-m.k))<2.1)danger=true
  if(Math.abs(h+m.shift*m.k)<2.1)homeFree=false
 }
 for(const q of cars)if(q!==c)check(q.x,q.z,q.v)
 for(const q of players)check(q.x,q.y,q.v)
 for(const q of services)check(q.x,q.z,q.v)
 for(const [x,z] of walkers)check(x,z,0)
 if(!danger||!homeFree)return
 m.returning=true;m.run=m.len-m.run;m.k=1-m.k;m.shift=-m.shift
 c.track=1-c.track;c.back331=!!c.track
 c.signal=-Math.sign(m.shift);c.changing=time+1;c.cool331=time+4
}
// Use a lane that stays clear of the caller and continues past them.
function summon(p,players,cars,edges,locate,phase){
 let best,score=Infinity
 const services=[...(cars.tows||[]),...(cars.patrols||[])]
 const parked=cars.filter(c=>c.wreck||c.park?.phase===2)
 for(const edge of edges){
  if(!edge.next||edge.len<8||edge.o.ring||edge.o.taper||edge.limit<8)continue
  const dx=p.x-edge.a[0],dz=p.y-edge.a[1],ahead=dx*edge.dx+dz*edge.dz
  if(ahead<20||ahead>edge.len+100||Math.abs(dx*edge.dz-dz*edge.dx)>42)continue
  const s=Math.max(2,Math.min(edge.len-4,ahead-64))
  if(edge.stop&&edge.len-s<edge.stop+12)continue
  const tracks=edge.offsets[0]-edge.offsets[1]>=2.6?[0,1]:[0]
  for(const track of tracks){
   const start={e:edge,s,track,i:0,indicator:0,v:Math.min(14,edge.limit),vetra:{fast:true,summoned:true}}
   locate(start)
   const distance=Math.hypot(start.x-p.x,start.z-p.y)
   if(distance<24||distance>100)continue
   if(players.some(q=>Math.hypot(q.x-start.x,q.y-start.z)<22)||
      cars.some(q=>Math.hypot(q.x-start.x,q.z-start.z)<18)||
      services.some(q=>Math.hypot(q[1]-start.x,q[2]-start.z)<20))continue

   let nearest=Infinity,at=-1,alignment=0,after=-1,signals=0,blocked=false
   for(let e=edge,run=-s;e&&run<130;run+=e.len,e=e.next){
    const from=Math.max(0,-run),end=Math.min(e.len,130-run)
    const steps=Math.max(1,Math.ceil((end-from)/2))
    for(let i=0;i<=steps;i++){
     const along=from+(end-from)*i/steps
     const sample={e,s:along,track}
     locate(sample)
     const gap=Math.hypot(sample.x-p.x,sample.z-p.y),travel=run+along
     // Leave room for the traffic brake envelope around stationary vehicles.
     if(gap<2.8||parked.some(q=>Math.hypot(q.x-sample.x,q.z-sample.z)<2.8)){
      blocked=true
      break
     }
     if(gap<nearest){
      nearest=gap;at=travel;after=travel
      alignment=Math.cos(p.a)*Math.sin(sample.angle)+Math.sin(p.a)*Math.cos(sample.angle)
     }else after=travel
     if(nearest<=8&&after-at>=13)break
    }
    if(blocked||nearest<=8&&after-at>=13)break
    if(e.stop)signals+=phase(e.dx,e,track)===2?3:16
   }
   if(blocked||at<16||nearest>8||after-at<13)continue
   const rank=nearest+(1-alignment)*5+Math.abs(distance-60)*.15+signals
   if(rank>=score)continue
   start.vetra.hold=at+13
   best=start;score=rank
  }
 }
 return best
}

// Reserve enough of a straight two-way segment for both lane changes and
// enough distance to the next oncoming car for the entire manoeuvre.
function oppositePass(c,cars,players,walkers,target,time,clear){
 const e=c.e,state=c.vetra,pass=state.pass
 if(!pass&&(!clear||!state.fast||!e.oppositePass||c.track||c.turn||c.merge||
    c.overtake||c.indicator||c.changing>time||state.passAfter>time||c.s<13||c.v<7))return

 const shift=pass?.shift??(e.offsets[0]+e.o.sets[-e.dir].tracks[0])
 if(shift<2.8||shift>4.5)return
 const occupants=[]
 function add(x,z,speed,source,player=false){
  const dx=x-c.x,dz=z-c.z
  const forward=dx*e.dx+dz*e.dz
  const lateral=dx*e.dz-dz*e.dx+(pass?.offset||0)
  if(forward> -28&&forward<520)occupants.push({forward,lateral,speed,source,player})
 }
 for(const q of cars)if(q!==c){
  add(q.x,q.z,q.wreck?0:q.v*(q.e.dx*e.dx+q.e.dz*e.dz),q)
  if(q.trailer)for(const d of [4,9])add(q.trailer.x-d*Math.sin(q.trailer.a),q.trailer.z-d*Math.cos(q.trailer.a),0,q)
 }
 for(const q of players)add(q.x,q.y,q.v*(Math.cos(q.a)*e.dx+Math.sin(q.a)*e.dz),q,true)
 for(const [x,z] of walkers)add(x,z,0,null)
 const home=occupants.filter(q=>Math.abs(q.lateral)<2.25)
 const opposing=occupants.filter(q=>Math.abs(q.lateral-shift)<2.35)
 if(pass){
  if(pass.returning){c.indicator=1;return}
  const leader=home.find(q=>q.source?.id===pass.leader&&q.player===pass.player)
  const returnClear=home.every(q=>q.forward< -12||q.forward>Math.max(17,c.v*1.35))
  const danger=opposing.some(q=>q.forward> -7&&q.forward<Math.max(20,(c.v-q.speed)*2.1))
  const endOfStraight=e.len-c.s<48
  const leaderPullingAway=leader&&leader.forward>20&&leader.speed>=target-2
  if(returnClear&&(!leader||leader.forward< -12||danger||!clear||endOfStraight||leaderPullingAway)){
   pass.returning=true;c.indicator=1
  }
  return
 }

 const leader=home.filter(q=>q.forward>0).sort((a,b)=>a.forward-b.forward)[0]
 if(!leader||leader.forward<12||leader.forward>32||leader.speed<2||
    target-leader.speed<6||leader.source?.trailer)return
 const closing=Math.max(4,(c.v+target)*.5-leader.speed)
 const duration=2.2+(leader.forward+14)/closing
 const travel=duration*target
 if(e.len-c.s<travel+20)return
 if(home.some(q=>q!==leader&&q.forward>0&&q.forward+Math.max(0,q.speed)*duration<travel+22))return
 if(opposing.some(q=>q.forward> -10&&q.forward<Math.max(28,travel+Math.max(0,-q.speed)*duration+48)))return
 c.indicator=-1
 const request=state.passRequest
 if(!request||request.leader!==leader.source.id||time-request.last>.2){
  state.passRequest={leader:leader.source.id,since:time,last:time}
  return
 }
 request.last=time
 if(time-request.since<.56)return
 state.pass={shift,offset:0,progress:0,leader:leader.source.id,player:leader.player}
 state.passRequest=null
}

function steerPass(c,travel,time,dt){
 const pass=c.vetra.pass
 pass.progress=Math.max(0,Math.min(1,pass.progress+(pass.returning?-1:1)*travel/19))
 const k=pass.progress**2*(3-2*pass.progress)
 const maxDelta=dt*3.8
 pass.offset+=Math.max(-maxDelta,Math.min(maxDelta,pass.shift*k-pass.offset))
 c.x+=Math.cos(c.angle)*pass.offset
 c.z-=Math.sin(c.angle)*pass.offset
 c.indicator=pass.returning?1:pass.offset<pass.shift-.01?-1:0
 if(pass.returning&&pass.offset<.001){
  c.vetra.pass=null
  c.vetra.passAfter=time+5
 }
}

function oncomingSpawn(c,candidate){
 const e=c.e,dx=candidate.x-c.x,dz=candidate.z-c.z
 const forward=dx*e.dx+dz*e.dz
 if(forward<0||forward>240)return false
 const lateral=dx*e.dz-dz*e.dx+c.vetra.pass.offset
 return Math.abs(lateral-c.vetra.pass.shift)<2.6&&
  candidate.e.dx*e.dx+candidate.e.dz*e.dz<-.85
}

module.exports={visitor,pace,guard,summon,oppositePass,steerPass,oncomingSpawn}
