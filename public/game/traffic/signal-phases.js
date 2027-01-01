// Shared by the simulation and the renderer. Requests come from scheduled walkers.
function signalController56(sites){
 const groups=[],lookup=new Map()
 for(const [x,z,dx,dz,left] of sites){
  const close=groups.filter(g=>g.sites.some(([a,b])=>Math.hypot(a-x,b-z)<48))
  const g=close.shift()||{sites:[]}
  if(!groups.includes(g))groups.push(g)
  for(const old of close){groups.splice(groups.indexOf(old),1);g.sites.push(...old.sites)}
  g.sites.push([x,z,dx,dz,left])
 }
 for(const g of groups){
  const [x,z,ax,az]=g.sites[0]
  g.seed=Math.abs(Math.floor(7*x+z))
  g.starts=new Map()
  g.end=0
  for(const [u,v,dx,dz,left] of g.sites){
   const axis=Math.abs(dx*ax+dz*az)>.707?0:1
   lookup.set(u+','+v,{g,axis})
   g.starts.set(axis,0)
   if(left)g.starts.set(axis+2,0)
  }
  for(const id of [0,2,1,3])if(g.starts.has(id)){
   g.starts.set(id,g.end)
   g.end+=id>=2?12:21
  }
 }
 function at(x,z){
  const key=x+','+z
  if(lookup.has(key))return lookup.get(key).g
  let best=27,group
  for(const g of groups)for(const [a,b] of g.sites){
   const d=Math.hypot(a-x,b-z)
   if(d<best){best=d;group=g}
  }
  if(group)lookup.set(key,{g:group})
  return group
 }
 function clock(g,time){
  // One request per two rotations. Skip the walk stage in the empty rotation.
  const length=2*g.end+16,t=(time+g.seed)%length
  return t<g.end?t:t-g.end
 }
 function aspect(time,x,z,dx,dz,left){
  const g=at(x,z)
  if(!g)return 0
  const [,,ax,az]=g.sites[0],axis=Math.abs(dx*ax+dz*az)>.707?0:1
  const turn=left&&g.starts.has(axis+2)
  const t=clock(g,time)-g.starts.get(axis+(turn?2:0)),end=turn?8:17
  // red, amber, green, red+amber, blinking green (dark half)
  return t<0?0:t<1?3:t<end-3?2:t<end?(t%1<.5?2:4):t<end+3?1:0
 }
 function walk(time,x,z,half,signal){
  const seed=Math.abs(Math.floor(7*x+z)),g=signal&&at(x,z)
  const duration=Math.min(13.7,2*half/1.39)
  const t=g?clock(g,time)-g.end:(time+seed)%29-6
  const side=(Math.floor((time+seed)/(g?2*g.end+16:29))+seed)%2?1:-1
  return {time:t,side,duration}
 }
 return {aspect,walk,at}
}
if(typeof module!=='undefined')module.exports=signalController56
