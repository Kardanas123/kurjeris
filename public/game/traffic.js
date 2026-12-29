const crossings17=new Map()
for(const road of routes)if(road.k!='s'){
 for(const pt of road.p){
 let k=pt.join(),v=crossings17.get(k)
 if(!v)crossings17.set(k,v={n:0,w:0})
 v.n+=pt===road.p[0]||pt===road.p.at(-1)?1:2;v.w=Math.max(v.w,road.width)
 }}
// Use the same directed exits for the paint and for vehicle routing.
const exitsByNode=new Map(),junctionCells=new Map(),rings=[]
for(const o of routes){
 if(o.k==='s'||/^(private|no)$/.test(o.t.access)||/construction|pedestrian|steps|track/.test(o.t.highway))continue
 if(o.t.junction==='roundabout')rings.push(o)
 for(const s of o.segs)for(const d of o.direction?[o.direction]:[-1,1]){
  const key=d===1?[s.x,s.y].join():[s.x+s.dx*s.l,s.y+s.dy*s.l].map(v=>Math.round(v*10)/10).join()
  if(!exitsByNode.has(key))exitsByNode.set(key,[])
  exitsByNode.get(key).push([s.dx*d,s.dy*d,o])
 }
}
// Only join unbranched roads. Preserve hand surveyed areas and roundabouts.
const ends309=new Map()
for(const o of routes)if(o.k!=='s'&&o.length&&o.t.junction!=='roundabout'&&!(o.a>435&&o.d<485&&o.b<204&&o.e> -32)){
 for(const i of [0,1]){
  const key=o.p.at(-i).join()
  if(crossings17.get(key)?.n!==2)continue
  if(!ends309.has(key))ends309.set(key,[])
  ends309.get(key).push([o,i])
 }
}
for(const pair of ends309.values()){
 if(pair.length!==2)continue
 const [[a,i],[b,j]]=pair
 if(a===b||!!a.direction!==!!b.direction||Math.abs(a.width-b.width)<.08)continue
 const u=a.segs.at(-i),v=b.segs.at(-j)
 if((u.dx*v.dx+u.dy*v.dy)*(i===j?-1:1)<.78)continue
 const o=a.width>b.width?a:b
 const other=o===a?b:a,side=o===a?i:j
 const n=o.lanes||(o.direction?1:2),N=other.lanes||(other.direction?1:2)
 const m=o.direction?0:laneSet(o,-1).count,M=o.direction?0:laneSet(other,i===j?1:-1).count
 if(n<N||n===1||N===1)continue
 ;(o.taper??=[o.width,o.width,o.length,Math.min(32,o.length/2)])[side]=Math.min(a.width,b.width);o.taper[4+side]=[n,m,N,M]
}
ends309.clear()
for(const o of rings){
 if(o.ring)continue
 const group=[o];o.ring=true
 const nodes=new Set(o.p.map(p=>p.join()))
 for(const item of group)for(const r of rings)if(!r.ring&&r.p.some(p=>nodes.has(p.join()))){
  group.push(r);r.ring=true;r.p.forEach(p=>nodes.add(p.join()))
 }
 const lanes=Math.max(1,...group.map(r=>r.lanes))
 for(const r of group){r.width=lanes*3.25;r.lanes=lanes}
}
RoadsBuilder.islands(rings)
const roadGraph56=RoadsBuilder.graph(routes)
for(const o of routes)if(o.k!=='s')for(const p of o.p){
 const j=crossings17.get(p.join())
 if(j.n<=2)continue
 const radius=j.w*.64+2.2
 for(let x=Math.floor((p[0]-radius)/12);x<=Math.floor((p[0]+radius)/12);x++)
 for(let z=Math.floor((p[1]-radius)/12);z<=Math.floor((p[1]+radius)/12);z++){
  const key=x*10000+z
  if(!junctionCells.has(key))junctionCells.set(key,[])
  if(!junctionCells.get(key).some(q=>q[0]===p[0]&&q[1]===p[1]))junctionCells.get(key).push([p[0],p[1],radius])
 }
}
function inJunction(x,z,pad=0){
 return junctionCells.get(Math.floor(x/12)*10000+Math.floor(z/12))?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r+pad)
}
for(const p of signs)if(p.k==='crossing'&&inJunction(...p.p))p.link=null
const parkedBays=[]
const blocks=(types.h||[]).filter(h=>h.t.building==='apartments'||Number(h.t['building:levels'])>=4)
for(const o of routes){
 if(o.k!=='r'||o.direction||o.ring||(o.lanes||2)!==2||o.width<5.7||o.length<36||o.t.sidewalk==='no'||/private|no/.test(o.t.access))continue
 for(const s of o.segs){
  if(s.l<32)continue
  const mx=s.x+s.dx*s.l/2,mz=s.y+s.dy*s.l/2
  if(!blocks.some(h=>mx>h.a-75&&mx<h.d+75&&mz>h.b-75&&mz<h.e+75))continue
  const off=o.width/2+1.22
  for(let d=13;d<s.l-11;d+=6.45){
   const x=s.x+s.dx*d-s.dy*off,z=s.y+s.dy*d+s.dx*off
   if(inJunction(x,z,3)||signs.some(p=>Math.hypot(p.p[0]-x,p.p[1]-z)<10))continue
   if(typeof cells!=='undefined'&&(cells.get(cell(x,z))||[]).some(q=>{
    if(q===o)return false
    if(q.segs){detector.lineWidth=q.width+8;return detector.isPointInStroke(q.path,x,z)}
    return (q.k==='h'||q.k==='w')&&x>q.a-4&&x<q.d+4&&z>q.b-4&&z<q.e+4
   }))continue
   const bay={x,z,angle:Math.atan2(s.dx,s.dy),i:parkedBays.length%5,v:0,empty:parkedBays.length%6===4||(Math.abs(d-19.45)<7&&bays334.has([s.x,s.y,s.dx,s.dy].join()))}
   ;(o.bays??=[]).push(bay);parkedBays.push(bay)
  }
 }
}
parkedBays.push(...klaipedos92.bays)
parkedBays.push(...ramygalos65ParkedBays,...autoservisasParkedBays)
function lanePaint(g,o){
 const n=o.lanes,t=o.t
 if(o.k=='s'||n<2||t.lane_markings=='no'||t.junction=='roundabout'||(o.a>435&&o.d<485&&o.b<204&&o.e> -32))return
 const middle=o.direction?-1:laneSet(o,-1).count
 g.save();g.strokeStyle='#fffbeaef'
 for(let s of o.segs){
 const start=crossings17.get([s.x,s.y].join()),end=crossings17.get([Math.round((s.x+s.dx*s.l)*10)/10,Math.round((s.y+s.dy*s.l)*10)/10].join())
 let a=start?.n>2?start.w*.52+1:0,b=s.l-(end?.n>2?end.w*.52+1:0)
 if(b-a<2.8)continue
 g.save();g.translate(s.x,s.y);g.rotate(Math.atan2(s.dy,s.dx))
 function mark(y,w,dash){
 g.setLineDash(dash);g.lineDashOffset=s.start+a;g.lineWidth=w
 g.beginPath()
 const steps=Math.ceil((b-a)/2)
 let open=false
 for(let i=0;i<=steps;i++){
  const d=a+(b-a)*i/steps,w=width309(o,s.start+d),off=Math.abs(y)>o.width/2-.3?Math.sign(y)*(w/2-.24):lateral309(o,s.start+d,y)
  const gap=inJunction(s.x+d*s.dx,s.y+d*s.dy,.65)
  if(gap){open=false;continue}
  if(open)g.lineTo(d,off);else g.moveTo(d,off)
  open=true
 }
 g.stroke()
 }
 const begin=a
 for(let j=1;j<n;j++){
 a=begin
 let shift=o.width*(j/n-.5)
 if(n>=4&&j===middle&&o.width/n>=3){mark(shift-.16,.135,[]);mark(shift+.16,.135,[])}
 else {
 const turns=t['turn:lanes']||t['turn:lanes:forward']||n===3&&!o.direction&&middle===1
 if(!o.direction&&j<middle&&(t['turn:lanes:backward']||n===3)&&s.start+a<21){
  const before=b;b=clip(21-s.start,a,b);mark(shift,.14,[]);a=b;b=before
 }
 const tail=turns?clip(o.length-s.start-21,a,b):b
 let endMark=b;b=tail
 mark(shift,.14,n>=3&&j===middle?[]:[2.8,4.2])
 if(tail<endMark){let prev=a;a=tail;b=endMark;mark(shift,.14,[]);a=prev}
 b=endMark
 }
 }
 a=begin
 if(n>=2)for(let side of [-1,1])mark(side*(o.width*.5-.24),.115,[])
 g.restore()
 }
 g.restore()
}
const lightSites=junctionSignals()
const controller56=signalController56(lightSites.map(({p,link:{s,o},single})=>[...p,s.dx,s.dy,laneSet(o,single).list.includes('left')]))
function stopBars(g,x,y,w,h){
 g.save();g.fillStyle='#fffae9ed'
 for(let {p:[u,v],link:{o,s},single,gap} of lightSites){
 if(Math.abs(x-u)>w+20||Math.abs(y-v)>h+20)continue
 for(let dir of single?[single]:o.direction?[o.direction]:[-1,1]){
 const set=laneSet(o,dir),r=centreProfile(o,v-dir*(gap+1.6))
 const length=r?(dir>0?r[2]-r[1]:r[4]-r[3]):o.width*set.count/set.n
 g.save();g.translate(u,v);g.rotate(Math.atan2(dir*s.dy,dir*s.dx))
 g.fillRect(-gap-1.6,(r?(dir>0?u-r[2]:r[3]-u):o.width*.5-length)+.22,.34,length-.42);g.restore()
 }}
 g.restore()
}
function traffic17(T,scene,height){
 const signals=lightSites
 const matrix=new T.Object3D(),color=new T.Color()
 const posts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),signals.length*32)
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.142,8,6),new T.MeshBasicMaterial(),signals.length*32)
 posts.castShadow=true;scene.add(posts,bulbs)
 posts.frustumCulled=bulbs.frustumCulled=false
 let oldX=Infinity,oldY=Infinity,prior=-1,groups=[]
 function place(mesh,x,y,z,w,h,d,a,col){
 matrix.position.set(x,y,z);matrix.rotation.y=-a;matrix.scale.set(w,h,d);matrix.updateMatrix()
 mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count++,color.setHex(col))
 }
 return focus=>{
 const phase=Math.floor(env.elapsed*4)
 if(Math.hypot(focus.x-oldX,focus.y-oldY)>20){
 oldX=focus.x;oldY=focus.y;prior=-1;posts.count=bulbs.count=0;groups=[]
 for(let {p:[x,z],link:{o,s},gap,single} of signals){
 if(Math.hypot(x-oldX,z-oldY)>165)continue
 for(let dir of single?[single]:o.direction?[o.direction]:[-1,1]){
 let a=Math.atan2(s.dy*dir,s.dx*dir),dx=Math.cos(a),dz=Math.sin(a),w=o.width*.5+.62
 let u=x-dx*gap-dz*w,v=z-dz*gap+dx*w,h=height(u,v)
 place(posts,u,h+2.7,v,.155,5.6,.155,a,0x535953)
 const set=laneSet(o,dir)
 let arm=w-set.offset(0)
 place(posts,u+dz*arm/2,h+5.33,v-dx*arm/2,.13,.14,arm+.25,a,0x535953)
 for(let lane=0;lane<set.count;lane++){
 const off=w-set.offset(lane)
 let u=x-dx*gap-dz*(w-off),v=z-dz*gap+dx*(w-off)
 place(posts,u,h+4.77,v,.36,1.35,.55,a,0x202723)
 const left=set.list[lane]==='left'
 groups.push({x,z,dx,dz,left})
 if(left||set.list[lane]==='right'){
  const d=left?-1:1
  place(posts,u-dz*d*.18,h+5.59,v+dx*d*.18,.12,.08,.54,a,0xf5f2df)
  place(posts,u-dz*d*.45,h+5.59,v+dx*d*.45,.12,.21,.13,a,0xf5f2df)
 }
 for(let j=0;j<3;j++)place(bulbs,u-dx*.205,h+5.17-j*.4,v-dz*.205,1,1,1,a,0)
 }
 }
 }
 posts.instanceMatrix.needsUpdate=bulbs.instanceMatrix.needsUpdate=true
 if(posts.instanceColor)posts.instanceColor.needsUpdate=true
 }
 hud296.data.signals=groups.length
 if(phase===prior||!groups.length)return
 prior=phase
 groups.forEach(({x,z,dx,dz,left},i)=>{
 let active=controller56.aspect(env.elapsed,x,z,dx,dz,left)
 for(let j=0;j<3;j++)bulbs.setColorAt(i*3+j,color.setHex(j===active||active===3&&j<2?[0xff291c,0xffbe18,0x20ff82][j]:0x323734))
 })
 bulbs.instanceColor.needsUpdate=true
 }
}
