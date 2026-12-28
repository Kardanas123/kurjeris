// Static details, shared by all clients. Only upload instances on area changes.
const compact32=matchMedia('(pointer:coarse)').matches
function bays32(g,l){
 const x=(l.a+l.d)/2,z=(l.b+l.e)/2,c=Math.cos(l.angle),s=Math.sin(l.angle)
 const span=Math.min(100,Math.hypot(l.d-l.a,l.e-l.b)/2)
 if(span<7)return
 g.save();g.clip(l.path);g.translate(x,z);g.rotate(l.angle)
 g.strokeStyle='#eee8d7b0';g.lineWidth=.11;g.beginPath()
 if(!l.stripes32){
  let A=Infinity,B=-Infinity,C=A,D=B
  for(const [u,v] of l.p){
   const a=(u-x)*c+(v-z)*s,b=(v-z)*c-(u-x)*s
   A=Math.min(A,a);B=Math.max(B,a);C=Math.min(C,b);D=Math.max(D,b)
  }
  l.stripes32=[A,B,C,D]
 }
 const [a,b,u,v]=l.stripes32
 if(v-u>9)for(let y of v-u>15?[u+.45,v-.45]:[u+.45]){
  const dir=y===u+.45?1:-1
  for(let i=a+1.6;i<b-1;i+=2.65){g.moveTo(i,y);g.lineTo(i,y+4.8*dir)}
 }
 g.stroke();g.restore()
}
function wear32(g,o){
 if(o.k==='s'||o.ring||o.length<22)return
 g.save()
 const rnd=seed18(1+Math.abs(Math.floor(o.a*71+o.b*91)))
 for(const s of o.segs){
  for(let d=11+rnd()*17;d<s.l-6;d+=24+rnd()*23){
   const x=s.x+s.dx*d,z=s.y+s.dy*d
   if(inJunction(x,z))continue
   g.save();g.translate(x,z);g.rotate(Math.atan2(s.dy,s.dx))
   g.translate(0,(rnd()-.5)*width309(o,s.start+d)*.66)
   if(rnd()<.42){
    g.fillStyle='#25242a40';g.fillRect(-1,-.54,2.4+rnd(),1.24)
    g.fillStyle='#99908739';g.fillRect(-.9,-.47,2.17,1.08)
   }
   g.beginPath();g.moveTo(-2,0)
   for(let j=1;j<=9;j++)g.lineTo(j*.44-2,rnd()*.48-.24)
   g.lineWidth=.085;g.strokeStyle='#19192087';g.stroke();g.restore()
  }
 }
 g.restore()
}
const gardens32=[]
for(const o of blocks){
 if(o.t.building!=='apartments'||Math.max(o.d-o.a,o.e-o.b)<22)continue
 const seed=Math.abs(Math.floor(o.a*11+o.b*23)),wide=o.d-o.a>o.e-o.b
 for(const sign of [1,-1]){
  const x=(o.a+o.d)/2+(wide?0:sign*((o.d-o.a)/2+12))
  const z=(o.b+o.e)/2+(wide?sign*((o.e-o.b)/2+12):0)
  let free=true
  for(let i=-6;i<=6&&free;i+=2)for(let j=-5;j<=5;j+=2){
   if(surface(x+i,z+j)!==0||closest(x+i,z+j)){free=false;break}
  }
  if(!free||gardens32.some(p=>Math.hypot(x-p.x,z-p.z)<18))continue
  gardens32.push({x,z,seed});break
 }
}
function gardenPaint32(g,X,Z,w,h){
 g.save();g.lineCap='round'
 for(const {x,z,seed} of gardens32){
  if(Math.abs(x-X)>w+10||Math.abs(z-Z)>h+10)continue
  g.save();g.translate(x,z)
  g.fillStyle=seed%3===0?'#c5a475bf':'#716e5740'
  g.beginPath();g.roundRect(-4,-3,8,6,1);g.fill()
  g.strokeStyle='#c8ad828a';g.lineWidth=.92;g.beginPath();g.moveTo(-6,4);g.quadraticCurveTo(2,3,6,-4);g.stroke()
  g.restore()
 }
 g.restore()
}
function district32(T,scene,height,put){
 const solid=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),compact32?950:2700)
 const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(.55,0),solid.material,compact32?240:640)
 const lamps=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffe6b6}),96)
 for(const m of [solid,leaves,lamps]){m.frustumCulled=false;m.count=0;scene.add(m)}
 let last=Infinity,z0=Infinity
 return (x,z)=>{
  lamps.visible=env.night>.24&&!tour
  if(Math.hypot(x-last,z-z0)<30)return
  last=x;z0=z;solid.count=leaves.count=lamps.count=0
  for(const p of gardens32){
   if(Math.hypot(p.x-x,p.z-z)>(compact32?108:168))continue
   const box=(a,b,c,w,h,d,col,pitch=0)=>put(solid,p.x+a,height(p.x+a,p.z+c)+b,p.z+c,w,h,d,0,col,pitch)
   for(let i=-5;i<=5;i++){
    box(i,.52,-4,.09,1.05,.09,0x444c48)
    if(i%2)put(leaves,p.x+i,height(p.x+i,p.z-4.6)+.5,p.z-4.6,1.9,1.45,1.1,i,i%3?0x506335:0x70863f)
   }
   for(let h of [.37,.91])box(0,h,-4,10,.08,.08,0x536052)
   box(-4,1.55,3,.1,3.1,.1,0x353c3d)
   box(-4,3.23,3,.45,.16,.45,0x2a3337)
   put(lamps,p.x-4,height(p.x-4,p.z+3)+3.06,p.z+3,.37,.22,.37,0)
   if(p.seed%3===0){
    for(let i of [-1,1]){
     box(i,1.22,0,.14,2.44,.14,0x337c96)
     for(let q of [-.32,.32])box(i*.49+q,1.43,0,.035,1.74,.035,0x42392f)
     box(i*.49,.56,0,.78,.1,.38,0xde6635)
    }
    box(0,2.42,0,2.34,.16,.18,0xf4af42)
    box(2.6,.81,0,.8,.14,3,0xe05a35,.49)
    for(let i=0;i<5;i++)box(2.6,.16+i*.3,-1.55,.8,.1,.38,0x32708e)
   }else if(p.seed%3===1){
    for(let i of [-2,1.2]){
     box(i,1.32,-.7,3.14,2.64,4.4,0xb7ac94)
     box(i,2.69,-.7,3.2,.17,4.55,0x606465)
     box(i,1.16,1.53,2.75,2.32,.08,i<0?0x456553:0x795b48)
     box(i,1.16,1.59,.05,2.32,.05,0x373c40)
    }
   }else{
    for(let i=-1;i<=1;i++){
     box(i*1.65,.58,-2,1.43,1.15,1,0x334a43)
     box(i*1.65,1.2,-2,1.5,.15,1.1,[0x417bab,0xe4b538,0x469565][i+1])
    }
    for(let i of [-1,1])box(i,.25,2,.15,.5,.5,0x4f5151)
    box(0,.52,2,2.7,.12,.58,0x946139)
   }
  }
  for(const m of [solid,leaves,lamps]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}