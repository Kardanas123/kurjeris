// Positive lateral offset points left. Use only a parallel through lane.
module.exports=function passMoving(c,cars,players,services,walkers,time,desired){
 const e=c.e,shift=e.offsets[c.track]-e.offsets[1-c.track]
 if(!Number.isFinite(shift)||Math.abs(shift)<2.6||c.v<6||e.planned||e.stop||e.o.ring||c.turn||c.merge||c.overtake||c.indicator||time<c.cool331||e.o.taper||c.s<6)return
 const len=Math.max(16,1.65*c.v)
 if(e.len-c.s<len+13)return
 let slower=false,busy=false
 function check(x,z,v=0,auto=false){
  const u=x-c.x,w=z-c.z,s=e.dx*u+e.dz*w,h=e.dz*u-e.dx*w
  if(s< -55||s>64)return
  if(Math.abs(h-shift)<2.45&&s> -9-Math.max(0,v-c.v)*3&&s<Math.max(len+6,10+(c.v-v)*2))busy=true
  if(auto&&s>11&&s<Math.max(33,c.v*2.35)&&Math.abs(h)<1.9&&v>3&&v<desired-1.6)slower=true
 }
 for(const q of cars)if(c!==q&&!q.cleared){
  check(q.x,q.z,q.v,!q.wreck&&q.e?.dx*e.dx+q.e?.dz*e.dz>.94)
  if(q.merge)check(q.x+q.e.dz*q.merge.shift*(1-q.merge.k),q.z-q.e.dx*q.merge.shift*(1-q.merge.k),q.v)
 }
 for(const q of players)check(q.x,q.y,Math.abs(q.v))
 for(const q of services)check(q.x,q.z,q.v)
 for(const [x,z] of walkers)check(x,z)
 if(busy||!c.track&&!slower||c.track&&(!c.back331||slower))return
 c.indicator=-Math.sign(shift)
 if(!c.request331||time-c.request331.last>.2)c.request331={since:time}
 c.request331.last=time
 if(time-c.request331.since<.72)return
 c.track=1-c.track;c.back331=!!c.track
 c.merge={shift,run:0,len,k:0,rolling:true}
 c.signal=c.indicator;c.changing=time+1.6;c.cool331=time+4.8;c.request331=null
}
