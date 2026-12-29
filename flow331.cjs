// Positive lateral offset points left. Use only a parallel through lane.
module.exports=function passMoving(c,cars,players,services,walkers,time,desired){
 const e=c.e,shift=e.offsets[c.track]-e.offsets[1-c.track]
 if(!Number.isFinite(shift)||Math.abs(shift)<2.6||c.v<6||e.planned||e.stop||e.o.ring||c.turn||c.merge||c.overtake||c.indicator||time<c.cool331||e.o.taper||c.s<6)return
 const sport=!!c.vetra
 if(sport&&(Math.abs(shift)>4.4||(!c.track&&shift<0)))return
 const len=Math.max(16,(sport?1.38:1.65)*c.v)
 let clear=e.len-c.s
 // The street graph splits even a straight road into short segments.
 // Cross a seam only when both through lanes continue in place.
 if(sport)for(let n=e.next;n&&clear<len+13;n=n.next){
  if(n.stop||n.planned||n.o.taper||n.o.ring||n.o.n!==e.o.n||n.dx*e.dx+n.dz*e.dz<.998||
     n.offsets.some((v,i)=>Math.abs(e.offsets[i]-v)>.1))break
  clear+=n.len
 }
 if(clear<len+13)return
 let slower=false,busy=false
 function check(x,z,v=0,auto=false){
  const u=x-c.x,w=z-c.z,s=e.dx*u+e.dz*w,h=e.dz*u-e.dx*w
  if(s< (sport?-105:-55)||s>(sport?95:64))return
  if(Math.abs(h-shift)<2.45&&s> -(sport?14:9)-Math.max(0,v-c.v)*3&&s<Math.max(len+6,10+(c.v-v)*(sport?3:2)))busy=true
  if(auto&&s>11&&s<Math.max(sport?43:33,c.v*(sport?3:2.35))&&Math.abs(h)<1.9&&v>3&&v<desired-1.6)slower=true
 }
 for(const q of cars)if(c!==q&&!q.cleared){
  check(q.x,q.z,q.v,!q.wreck&&q.e?.dx*e.dx+q.e?.dz*e.dz>.94)
  if(sport&&q.trailer)for(const d of [2,6,10])check(q.trailer.x-d*Math.sin(q.trailer.a),q.trailer.z-d*Math.cos(q.trailer.a),q.v)
  if(q.merge)check(q.x+q.e.dz*q.merge.shift*(1-(q.merge.k||0)),q.z-q.e.dx*q.merge.shift*(1-(q.merge.k||0)),q.v)
 }
 for(const q of players){
  if(!sport){check(q.x,q.y,Math.abs(q.v));continue}
  const aligned=Math.cos(q.a)*e.dx+Math.sin(q.a)*e.dz
  check(q.x,q.y,Math.abs(q.v),aligned>.94&&q.v>0)
  if(q.indicator)check(q.x-q.indicator*e.dz*3,q.y+q.indicator*e.dx*3,Math.abs(q.v))
 }
 for(const q of services)check(q.x,q.z,q.v)
 for(const [x,z] of walkers)check(x,z)
 if(busy||!c.track&&!slower||c.track&&(!c.back331||slower))return
 c.indicator=-Math.sign(shift)
 if(!c.request331||time-c.request331.last>.2)c.request331={since:time}
 c.request331.last=time
 if(time-c.request331.since<(sport?.43:.72))return
 c.track=1-c.track;c.back331=!!c.track
 c.merge={shift,run:0,len,k:0,rolling:true}
 c.signal=c.indicator;c.changing=time+1.6;c.cool331=time+(sport?3.4:4.8);c.request331=null
}
