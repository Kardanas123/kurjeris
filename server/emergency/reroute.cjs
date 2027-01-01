// Find a legal return path to the incident before the truck commits to a U-turn.
module.exports=function reroute(edges,route,parking){
 const exits=new Map()
 for(const e of edges){
  const k=e.a.join()
  if(!exits.has(k))exits.set(k,[])
  exits.get(k).push(e)
 }
 return function search(u,row){
  const road=row.e,rev=exits.get(road.b.join())?.find(e=>e.b.join()===road.a.join())
  if(!rev)return
  const queue=[rev],previous=new Map([[rev,null]])
  let finish
  for(let i=0;i<queue.length&&i<2000;i++){
   const e=queue[i]
   const s=Math.max(0,Math.min(e.len,(u.c.x-e.a[0])*e.dx+(u.c.z-e.a[1])*e.dz))
   if(u.leave||i>0&&s>8&&Math.hypot(u.c.x-e.a[0]-s*e.dx,u.c.z-e.a[1]-s*e.dz)<15){finish=e;break}
   for(const n of exits.get(e.b.join())||[]){
    if(previous.has(n)||n.b.join()===e.a.join()||n.a.join()===road.a.join()&&n.b.join()===road.b.join())continue
    previous.set(n,e);queue.push(n)
   }
  }
  if(!finish)return
  const path=[]
  for(let n=finish;n;n=previous.get(n))path.unshift(n)
  let r
  if(u.leave)r=route({e:rev,s:0,x:rev.a[0],z:rev.a[1]})
  else r=route({...u.c,e:finish})
  const tail=r.path.filter(p=>p.start>=r.path.find(q=>q.e===finish&&q.start<=0&&q.start+finish.len>=0)?.start)
  if(!tail.length)return
  r.path.splice(0,r.path.length,...tail)
  let start=tail[0].start
  for(let i=path.length-2;i>=0;i--){
   start-=path[i].len;r.path.unshift({e:path[i],start})
  }
  r.start=start
  return {r,rev,d:start+rev.len-(u.d-row.start),park:parking(r,u.c,false)}
 }
}
