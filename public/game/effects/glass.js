const glass301=(()=>{
 let kick=0,stamp=0
 function bump(force){
  const next=clip((force-1.6)/17,0,1)
  if(next>kick){kick=next;stamp=performance.now()}
 }
 function update(camera){
  const now=performance.now(),age=(now-stamp)/1000
  if(kick&&!tour){
   const f=kick*Math.exp(-age*4.8)
   camera.rotateX(.056*f*Math.sin(age*87));camera.rotateY(.046*f*Math.sin(age*63))
   camera.rotateZ(.076*f*Math.sin(age*52));kick=f<.006?0:kick
  }
 }
 return {bump,update}
})()
