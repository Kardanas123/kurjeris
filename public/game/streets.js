for(let [k,p,t] of extras){
 if(k=='road'||k=='building'){lines.set(lineKey(p),t);continue}
 if(k=='crossing'||k=='traffic_signals'){signs.push({p,k});continue}
 if(k!=='parking')continue
 const path=new Path2D()
 let a=Infinity,b=a,d=-a,e=d
 for(const [x,y] of p){
  path.lineTo(x,y)
  a=Math.min(a,x);b=Math.min(b,y);d=Math.max(d,x);e=Math.max(e,y)
 }
 path.closePath()
 const lot={a,b,d,e,k,p,path,t:t||{}}
 lots.push(lot)
 for(let x=Math.floor(a/50);x<=d/50;x++)for(let y=Math.floor(b/50);y<=e/50;y++){
 let id=x*10000+y;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(lot)}
}
const routes=[]
for(let k of ['m','r','s','h','p'])for(let o of types[k]||[]){
 const t=o.t=lines.get(lineKey(o.p))||{};if(k=='h'||k=='p')continue
 o.direction=t.oneway=='-1'?-1:['yes','1','true'].includes(t.oneway)||t.junction=='roundabout'&&t.oneway!='no'?1:0
 o.lanes=clip(parseInt(t.lanes)||0,0,8)
 Object.assign(o,RoadsBuilder.dimensions(o))
 o.length=0;o.segs=[]
 for(let i=1;i<o.p.length;i++){
 let [x,y]=o.p[i-1],[u,v]=o.p[i],l=Math.hypot(u-x,v-y);if(l<.01)continue
 o.segs.push({x,y,l,dx:(u-x)/l,dy:(v-y)/l,start:o.length});o.length+=l}
 routes.push(o)
}


function lateral309(o,d,off,dir=0){
 if(!o.taper)return off
 const t=o.taper,k=d<t[2]/2?0:1,target=t[4+k]
 if(!target)return off
 const f=Math.max(0,1-Math.min(d,t[2]-d)/t[3]),mix=f*f*(3-2*f)
 const [n,m,N,M]=target
 const lane=(off/o.width+.5)*n
 let dest
 if(dir){
  const rank=Math.floor(Math.max(0,dir>0?n-lane:lane))
  const center=Math.min(rank,Math.max(0,(dir>0?N-M:M)-1))+.5
  dest=dir>0?N-center:center
 }else dest=lane<m?Math.min(lane,M):Math.max(M,N-(n-lane))
 return off+mix*((dest/N-.5)*t[k]-off)
}
function width309(o,d){
 const t=o.taper
 if(!t)return o.width
 const k=Math.max(0,1-Math.min(d,t[2]-d)/t[3])
 return o.width+((d<t[2]/2?t[0]:t[1])-o.width)*k*k*(3-2*k)
}

function pave309(g,o){
 if(!o.taper)return g.stroke(o.path)
 const extra=g.lineWidth-o.width
 g.save();g.fillStyle=g.strokeStyle;g.beginPath()
 for(const s of o.segs){
  const n=Math.ceil(s.l/3)
  for(let i=0;i<=n;i++){
   const d=s.l*i/n,x=s.x+d*s.dx,y=s.y+d*s.dy,r=(width309(o,s.start+d)+extra)/2
   g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2)
   if(i===n)continue
   const l=s.l/n,b=(width309(o,s.start+d+l)+extra)/2
   g.moveTo(x+s.dy*r,y-s.dx*r);g.lineTo(x+l*s.dx+s.dy*b,y+l*s.dy-s.dx*b)
   g.lineTo(x+l*s.dx-s.dy*b,y+l*s.dy+s.dx*b);g.lineTo(x-s.dy*r,y+s.dx*r);g.closePath()
  }
 }
 g.fill();g.restore()
}
function closest(x,y){
 let best=Infinity,res=null
 for(let o of cells.get(cell(x,y))||[])if(o.segs)for(let s of o.segs){
 let i=clip((x-s.x)*s.dx+(y-s.y)*s.dy,0,s.l),d=Math.hypot(x-s.x-i*s.dx,y-s.y-i*s.dy)
 if(d<best&&(d<o.width/2+1)){best=d;res={o,s}}}
 return res
}
for(let s of signs)s.link=closest(...s.p)

// One opaque pass per feature class. The same geometry feeds all map views.
function streets(g,X,Y,W,H,z,r,visible,layer,game){
 const asphalt='#575e64',slab='#c9ccca',grass='#97b18b'
 const show=k=>game||on[k]
 const items=arr=>visible.items?.(arr)??arr
 const near=items(routes).filter(o=>visible(o)&&show(o.k)&&o.t.highway!=='proposed')
 g.save()
 g.lineJoin=g.lineCap='round'
 g.setLineDash([])
 g.fillStyle=grass
 g.fillRect(X-W/z/2,Y-H/z/2,W/z,H/z)
 if(show('w')){layer('w',0,0,'#83acbf');layer('v',2,0,'#83acbf')}
 if(show('p'))TerrainBuilder.paths(g,items(types.p||[]),visible,slab)
 if(show('s'))for(const lot of items(lots))if(visible(lot)){
  g.fillStyle='#737c83';g.fill(lot.path,'evenodd')
  if(z>1)ParkingBuilder.paint(g,lot,THREE)
 }
 RoadsBuilder.paint(g,near,asphalt,slab,grass)
 if(z>.52){
 g.lineCap="butt"
 for(let o of near){
 if(o.k!=='s'&&!/^(living_street|service|track)$/.test(o.t.highway)){lanePaint(g,o);approachArrows(g,o)}
 if(o.ring&&o.lanes>1){
  g.save();g.strokeStyle='#fff9e6';g.lineWidth=.14;g.setLineDash([2.4,3.8]);g.stroke(o.path);g.restore()
 }
 }
 stopBars(g,X,Y,W/z/2,H/z/2)
 for(let {p:[x,y],k,link} of signs)if(link&&Math.abs(x-X)<W/z/2+8&&Math.abs(y-Y)<H/z/2+8){
 let {o,s}=link;if(!show(o.k))continue
 g.save();g.translate(x,y);g.rotate(Math.atan2(s.dy,s.dx))
 if(k=='crossing'){g.fillStyle=asphalt;g.fillRect(-1.64,-o.width/2,3.28,o.width);g.fillStyle='#fef8e2cf'
 if(controller56.at(x,y)){
  for(let j=-o.width/2+.1;j<o.width/2-.4;j+=.95)for(const edge of [-1.52,1.08])g.fillRect(edge,j,.44,.44)
 }else for(let j=-o.width/2+.24;j<o.width/2-.35;j+=.88)g.fillRect(-1.48,j,2.96,.41)}
 else if(!game){g.translate(0,o.width/2+.85);g.scale(Math.max(1,4/z),Math.max(1,4/z));g.fillStyle='#192936';g.fillRect(-.46,-1.15,.92,2.3);['#ff6552','#ffcd38','#2dda91'].forEach((col,i)=>{g.fillStyle=col;g.beginPath();g.arc(0,(i-1)*.7,.26,0,7);g.fill()})}
 g.restore()}
 }
 if(!game&&show('h')&&z>.14)layer('h',0,0,'#dfe2e3')
 g.restore()
}
function surface(x,y,collision=false){
 if(x<-8370||x>4770||y<-5070||y>5070)return -1
 let road=false,water=false
 for(let o of cells.get(cell(x,y))||[]){
 if(o.k=='h'){if(detector.isPointInPath(o.collisionPath||o.path,x,y,'evenodd'))return -1}
 else if(o.k=='w'){if(!road&&detector.isPointInPath(o.path,x,y,'evenodd'))water=true}
 else if(o.k=='parking'){if(detector.isPointInPath(o.path,x,y))road=true}else if(!road){detector.lineWidth=o.width;if(detector.isPointInStroke(o.path,x,y)&&(!o.taper||o.segs.some(s=>{const d=clip((x-s.x)*s.dx+(y-s.y)*s.dy,0,s.l);return Math.hypot(x-s.x-d*s.dx,y-s.y-d*s.dy)<=width309(o,s.start+d)/2})))road=true}
 }
 if(water&&!road)return -1
 return collision||road?1:0
}
let driving=false,car,keys={},last=0,frame,oldView,focusX=0,focusY=0
function spawn(sel=oldView?.[3]){
 if(typeof pursuitHUD!=='undefined'&&pursuitHUD.blocked())return
 let x=1814,y=832,a=2.50
 if(sel){
 let o=roads.get(sel).slice().sort((a,b)=>Math.hypot(b.d-b.a,b.e-b.b)-Math.hypot(a.d-a.a,a.e-a.b))[0],p=o.p
 let best=0
 for(let j=1;j<p.length;j++){
 let [u,v]=p[j-1],[r,s]=p[j],len=Math.hypot(r-u,s-v)
 if(len>best&&surface((u+r)/2,(s+v)/2)==1){best=len;x=(u+r)/2;y=(v+s)/2;a=Math.atan2(s-v,r-u)+(o.direction<0?Math.PI:0)}
 }
 }
 if(!sel&&targetSpot){let hit=closest(...targetSpot);if(hit){[x,y]=targetSpot;a=Math.atan2(hit.s.dy,hit.s.dx)+(hit.o.direction<0?Math.PI:0)}}
 ;[x,y]=liveDrivers.spawn(x,y,a)
 car={x,y,a,v:0,side:0,steer:0,grade:0,dist:0};X=x;Y=y;z=clip(H/59,8,18)
}
