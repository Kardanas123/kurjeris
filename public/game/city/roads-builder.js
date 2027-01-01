const RoadsBuilder=(()=>{
 function dimensions(o){
  const service=o.k==='s'||o.t.highway==='service'
  const lanes=o.lanes||(service||o.t.junction==='roundabout'?1:o.direction&&o.k!=='m'?1:2)
  return {lanes,width:service?3.5:lanes*3.25}
 }
 function islands(roads){
  const remaining=new Set(roads)
  for(const first of remaining){
   remaining.delete(first)
   const chain=[...first.p],members=[first]
   while(chain.at(-1).join()!==chain[0].join()){
    const end=chain.at(-1).join()
    const next=[...remaining].find(o=>o.p[0].join()===end||o.p.at(-1).join()===end)
    if(!next)break
    remaining.delete(next);members.push(next)
    chain.push(...(next.p[0].join()===end?next.p:[...next.p].reverse()).slice(1))
   }
   if(chain.length>3&&chain.at(-1).join()===chain[0].join())for(const o of members)o.island56=chain
  }
 }
 function graph(routes){
  const nodes=new Map(),edges=[]
  function node(p,t){
   const id=p.join()+':'+(t.layer||0)
   if(!nodes.has(id))nodes.set(id,{p,arms:[]})
   return nodes.get(id)
  }
  for(const o of routes){
   o.nodes56=o.p.map(p=>node(p,o.t))
   for(let i=1;i<o.p.length;i++){
    const a=o.nodes56[i-1],b=o.nodes56[i]
    if(a===b)continue
    const x=b.p[0]-a.p[0],z=b.p[1]-a.p[1],l=Math.hypot(x,z)
    edges.push({a,b,o})
    for(const [v,k] of [[a,1],[b,-1]])v.arms.push({angle:Math.atan2(k*z,k*x),w:o.width/2,l})
   }
  }
  for(const v of nodes.values())if(v.arms.length>=3)v.arms.sort((a,b)=>a.angle-b.angle)
  return {nodes,edges}
 }
 // Intersect adjacent parallel offsets at a bend. Limit the miter on hairpins.
 function joinShift(a,b,offset){
  if(!a||!b)return 0
  const dot=a.dx*b.dx+a.dy*b.dy
  if(dot<-.85)return 0
  const shift=offset*(a.dx*b.dy-a.dy*b.dx)/(1+dot)
  const limit=Math.min(a.l,b.l)*.45
  return Math.max(-limit,Math.min(limit,shift))
 }
 function junction(g,v){
  const [x,z]=v.p
  const p=new Path2D()
  for(let i=0;i<v.arms.length;i++){
   const a=v.arms[i],b=v.arms[(i+1)%v.arms.length]
   const gap=(b.angle-a.angle+2*Math.PI)%(2*Math.PI)
   if(gap<.3||gap>Math.PI-.03)continue
   const c=Math.cos(gap),s=Math.sin(gap)
   const u=(b.w+a.w*c)/s,w=(a.w+b.w*c)/s
   if(u<0||w<0||u>a.l||w>b.l)continue
   const r=Math.min(a.l-u,b.l-w,3,a.w,b.w)
   const point=(arm,d,side)=>[x+d*Math.cos(arm.angle)-side*arm.w*Math.sin(arm.angle),z+d*Math.sin(arm.angle)+side*arm.w*Math.cos(arm.angle)]
   p.moveTo(x,z);p.lineTo(...point(a,u+r,1))
   p.quadraticCurveTo(...point(a,u,1),...point(b,w+r,-1));p.closePath()
  }
  g.fill(p)
 }
 function paint(g,local,asphalt,slab,grass){
  g.save();g.lineCap=g.lineJoin='round'
  const seen=new Set()
  for(const o of local)if(o.island56&&!seen.has(o.island56)){
   seen.add(o.island56)
   g.beginPath();for(const pt of o.island56)g.lineTo(...pt)
   g.closePath();g.fillStyle=grass;g.fill()
  }
  for(const service of [true,false])for(const o of local){
   if((o.k==='s')!==service)continue
   g.strokeStyle=/^(dirt|ground|unpaved|earth)$/.test(o.t.surface)||o.t.highway==='track'?'#ac8966':o.t.surface==='paving_stones'?slab:asphalt
   g.lineWidth=o.width;pave309(g,o)
   g.fillStyle=asphalt
   for(const v of o.nodes56)if(v.arms.length>=3&&!seen.has(v)){
    seen.add(v);junction(g,v)
   }
  }
  g.restore()
 }
 return {dimensions,graph,paint,islands,joinShift}
})()
