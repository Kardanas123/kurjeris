// Road vertices shared by several streets are intersections. Snap both ends
// to segments so a long street doesn't force a detour via its nearest vertex.
function courierRouter(roads){
 const nodes=new Map(),edges=[]
 function vertex([x,y]){
  const key=x+','+y
  if(!nodes.has(key))nodes.set(key,{x,y,out:[]})
  return nodes.get(key)
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 for(const road of roads){
  let a=vertex(road.p[0])
  for(const point of road.p.slice(1)){
   const b=vertex(point),length=distance(a,b)
   if(!length)continue
   const edge={a,b,length,name:road.n,dir:road.direction||0}
   edges.push(edge)
   if(edge.dir>=0)a.out.push({to:b,edge})
   if(edge.dir<=0)b.out.push({to:a,edge})
   a=b
  }
 }
 function snap(p){
  let best=Infinity,hit
  for(const edge of edges){
   const {a,b,length}=edge
   const t=Math.max(0,Math.min(1,((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(length*length)))
   const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,d=(p.x-x)**2+(p.y-y)**2
   if(d<best){best=d;hit={x,y,t,edge}}
  }
  return hit
 }
 return function route(pos,target){
  const start=snap(pos),end=snap(target)
  if(!start||!end)return null
  const queue=[],cost=new Map()
  // A* frontier, lowest estimated total distance last.
  function offer(to,prev,edge){
   const d=prev?prev.d+distance(prev.to,to):0
   if(d>=(cost.get(to)??Infinity))return
   cost.set(to,d)
   const score=d+distance(to,end)
   let lo=0,hi=queue.length
   while(lo<hi){
    const mid=(lo+hi)>>1
    if(queue[mid].score>score)lo=mid+1
    else hi=mid
   }
   queue.splice(lo,0,{to,prev,d,score,name:edge?.name})
  }
  offer(start)
  while(queue.length){
   const step=queue.pop(),p=step.to
   if(step.d>cost.get(p))continue
   if(p===end){
    const path=[]
    for(let s=step;s;s=s.prev){
     if(!s.prev||s.d>s.prev.d)path.push({x:s.to.x,y:s.to.y,name:s.name,left:step.d-s.d})
    }
    return path.reverse()
   }
   if(p===start){
    const {a,b,dir}=start.edge
    if(start.edge===end.edge&&(end.t-start.t)*dir>=0)offer(end,step,start.edge)
    if(dir<=0||start.t===0)offer(a,step,start.edge)
    if(dir>=0||start.t===1)offer(b,step,start.edge)
   }else{
    const {a,b,dir}=end.edge
    if((p===a&&(dir>=0||end.t===0))||(p===b&&(dir<=0||end.t===1)))offer(end,step,end.edge)
    for(const {to,edge} of p.out)offer(to,step,edge)
   }
  }
  return null
 }
}

function courierNavigation(roads){
 let route,target,path,last
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 function setTarget(next){
  target=next
  path=last=null
 }
 function update(pos){
  if(!target||!pos)return
  if(last&&distance(last,pos)<1)return
  // Only match the beginning of the remaining route, including on loops.
  let best=Infinity,index,point
  if(path)for(let i=1;i<path.length&&path[0].left-path[i-1].left<45;i++){
   const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y
   const t=Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.y-a.y)*dy)/(dx*dx+dy*dy)))
   const p={x:a.x+t*dx,y:a.y+t*dy,left:a.left-t*(a.left-b.left)}
   const d=distance(pos,p)
   if(d<best){best=d;index=i;point=p}
  }
  if(best<14){
   path=path.slice(index)
   if(distance(point,path[0])>.1)path.unshift(point)
  }else{
   if(last&&distance(last,pos)<8)return
   route??=courierRouter(roads)
   path=route(pos,target)
  }
  last={x:pos.x,y:pos.y}
 }
 function guidance(pos){
  const direct=distance(pos,target)
  if(direct<=18)return {symbol:'✓',label:'Atvykote',meters:direct}
  if(!path)return {symbol:'◎',label:'Iki tikslo tiesiai',meters:direct}
  const meters=distance(pos,path[0])+path[0].left+distance(path.at(-1),target)
  for(let i=1;i<path.length-1;i++){
   const a=path[i-1],b=path[i],c=path[i+1]
   const angle=Math.atan2(c.y-b.y,c.x-b.x)-Math.atan2(b.y-a.y,b.x-a.x)
   const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
   if(Math.abs(turn)<.65)continue
   const right=turn>0,u=Math.abs(turn)>2.65
   return {meters,symbol:u?'↶':right?'↱':'↰',label:'Už '+Math.round(meters-b.left-distance(path.at(-1),target))+' m '+(u?'apsisuk':right?'į dešinę':'į kairę'),street:c.name}
  }
  return {meters,symbol:'↑',label:'Važiuok iki tikslo',street:path[1]?.name}
 }
 // Context is in world coordinates. Keep line and pin widths in screen pixels.
 function draw(g,pos,scale){
  if(!target)return
  g.save()
  g.beginPath();g.moveTo(pos.x,pos.y)
  if(path)for(const p of path)g.lineTo(p.x,p.y)
  else g.setLineDash([6/scale,6/scale])
  g.lineTo(target.x,target.y)
  g.lineCap=g.lineJoin='round'
  g.strokeStyle='#f6fbff';g.lineWidth=9/scale;g.stroke()
  g.strokeStyle='#1474ff';g.lineWidth=5/scale;g.stroke()
  g.setLineDash([])
  g.beginPath();g.arc(target.x,target.y,7/scale,0,Math.PI*2)
  g.fillStyle='#ff534e';g.fill();g.strokeStyle='white';g.lineWidth=3/scale;g.stroke()
  g.restore()
 }
 return {setTarget,update,guidance,draw}
}
if(typeof module!=='undefined')module.exports={courierRouter,courierNavigation}
