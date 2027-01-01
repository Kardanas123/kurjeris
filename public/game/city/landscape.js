function seed18(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function grass18(ctx,source){
 const rand=seed18(170)
 ctx.filter='saturate(94%) brightness(96%)'
 ctx.drawImage(source,0,0,512,512);ctx.filter='none'
 ctx.fillStyle='#64854596';ctx.fillRect(0,0,512,512)
 for(let i=0;i<40000;i++){
 let x=rand()*512,y=rand()*512
 ctx.strokeStyle=['#273e1c4d','#d5d79755','#94af6266','#e1cf882b'][i%4]
 ctx.lineWidth=.6+rand();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*3-1.6,y-1-rand()*3);ctx.stroke()
 }
}
// Explicit road envelopes around the two photographed sections.
function streets18(g,visible,asphalt,paving,grass){
 function area(points,c){
 g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.closePath();g.fillStyle=c;g.fill()
 }
 function path(points,c,w,dash=[]){
 g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
 g.lineWidth=w;g.setLineDash(dash);g.strokeStyle=c;g.stroke()
 }
 g.save();g.lineJoin='round';g.lineCap='butt'
 if(visible({a:35,b:-105,d:146,e:63})){

 // Keep the riverside edge free of random patches.
 if(visible({a:75,b:-68,d:90,e:28}))path([78.5,-59,80,-21,81,1,82.5,23],paving,1.35)
 }
 if(visible({a:97,b:54,d:336,e:105})){
 const pts=[106.2,72.5,117.2,75.8,133.5,79.2,147,81.2,164.4,83,175,83.6,189.4,84.2,200.4,82.8,204.3,82.1,212,80.6,241.7,74.9,257,72.3,262,71.7,272.2,70.7,281,70.4,300,71.5,312.6,73.2,323,75.1,334.3,77.3]
 const edge=x=>{for(let i=2;i<pts.length;i+=2)if(x<=pts[i])return pts[i-1]+(x-pts[i-2])/(pts[i]-pts[i-2])*(pts[i+1]-pts[i-1]);return 77.3}
 let apron=[],bottom=[]
 for(let x=109;x<=333;x++){apron.push(x,edge(x)-(x<205?9.8:8.1));bottom.unshift(x,edge(x)+4.2)}
 area([198,70,217,61,225,61,225,78,198,84],paving)
 area([220,67,230,63,269,64,270,73,222,79],paving)
 area(apron.concat(bottom),paving)
 path(pts,'#c7c1af',5.75);path(pts,asphalt,5.32)
 for(let [a,b] of [[115,199],[207,223],[236,260],[305,327]]){
 let band=[],border=[]
 for(let x=a;x<=b;x+=.5){band.push(x,edge(x)-6.65);border.unshift(x,edge(x)-1.4)}
 area([a,edge(a)-3.4,a+1.6,edge(a+1.6)-6.65,...band.slice(4,-4),b-1.6,edge(b-1.6)-6.65,b,edge(b)-3.4,...border],asphalt)
 for(let x=a+5.2;x<=b-1.7;x+=2.95)path([x,edge(x)-2.15,x-3,edge(x-3)-6.55],'#f4eedb',.13)
 for(let x of [a+1.7,b-2])for(let t=0;t<3;t++)path([x+t*.57,edge(x)-2.42,x-1+t*.57,edge(x)-3.72],'#ece8d6',.25)
 }
 }
 if(visible({a:439,b:-39,d:506,e:207})){
 area([437,138,442,134,455.8,137,455.8,199,433,199],paving)
 area([421,133,425,131,447,136,446,156,422,151],paving)
 const profile=roadSection18
 const strip=(a,b,t)=>profile.flatMap(row=>[row[a]*(1-t)+row[b]*t,row[0]])
 const left=strip(1,1,1),right=strip(4,4,1)
 area(left.concat([...profile].reverse().flatMap(row=>[row[4],row[0]])),asphalt)
 for(let side of [1,4]){
 let p=profile.flatMap(row=>[row[side]+(side===1?-1:1),row[0]])
 path(p,paving,2.1);path(strip(side,side,1),'#d0cdc1',.19)
 }
 area([470,108,475.9,84,476.5,53,475.6,42,472.2,35,468,35,470.6,44,470,78,466,89],asphalt)
 path([465,129.9,449.4,128.2,434,121.6],asphalt,6.6)
 path([465,204.2,423.7,203.5],asphalt,6)
 path([465,204.2,517.5,204.8],asphalt,6)
 path([463.1,36.2,470.3,36.1,478,36.4,486.3,39.9],asphalt,3.8)
 area([474.1,88,496.5,88,496.5,149,474.1,149],grass)
 area([471,139,475,139,475,95,476.5,93.7,491.9,93.7,491.9,144,471,144],asphalt)
 path([465.1,141.4,484.8,141.4],asphalt,4.35)
 for(let y=96.7;y<138.6;y+=2.8){
 path([475.4,y,480.15,y],'#f4f1de',.13)
 path([486.7,y,491.54,y],'#f4f1de',.13)
 }
 const white='#fbf6e5',dash=[2.6,3.8]
 const center=profile.slice(0,3)
 for(let d of [-.16,.16])path(center.flatMap(r=>[r[2]+d,r[0]]),white,.14)
 for(let edge of [2,3])path(profile.slice(2).flatMap(r=>[r[edge],Math.min(r[0],199)]),white,.15)
 for(let y=82;y<139;y+=3){
 let i=profile.findIndex(r=>r[0]>=y),a=profile[i-1],b=profile[i],t=(y-a[0])/(b[0]-a[0])
 path([a[2]+(b[2]-a[2])*t,y,a[3]+(b[3]-a[3])*t,y-2],white,.13)
 }
 path(strip(3,4,.5).slice(0,-2).concat(468.8,199),white,.15,dash)
 path(strip(1,2,.5).slice(0,10),white,.15,dash)
 for(let f of [.333,.666])path([455.9+6.4*f,116,455.6+7.8*f,127,455.4+9.4*f,142,455.4+9.4*f,199],white,.15,dash)
 for(let y of [-39,203.4])path([455.7,y,472,y],white,3.15,[.55,.56])
 }
 g.restore()
}

const roadSection18=[[-32,454.8,461.9,461.9,469],[26,455.7,462.8,462.8,469.9],[75,456.7,463.9,463.9,471.1],[84,456,462.8,464.3,471.3],[110,455.9,462.3,464.7,471.7],[127,455.6,463.4,465.1,472.1],[142,455.4,464.8,465.4,472.2],[207,455.4,464.8,465.4,472.2]]
function mainRoad18(x,y){
 if(x<455||x>473||y< -32||y>207)return false
 for(let j=1;j<roadSection18.length;j++){
 const a=roadSection18[j-1],b=roadSection18[j]
 if(y>b[0])continue
 const t=(y-a[0])/(b[0]-a[0])
 return x>=a[1]+(b[1]-a[1])*t&&x<=a[4]+(b[4]-a[4])*t
 }
 return false
}
// ORT10LT 2024–2026. Local paving, islands and pedestrian connections.
function orthoJunctions(g,visible,asphalt,paving,grass){
 g.save();g.lineJoin='round';g.lineCap='round'
 function draw(a,c,w){
  g.beginPath()
  for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1])
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  else{g.fillStyle=c;g.fill()}
 }
 if(visible({a:-1265,b:118,d:-1075,e:315})){
  draw([-1185,191,-1156,196,-1154,221,-1185,220],asphalt)
  draw([-1244,204,-1214,210,-1199,219,-1184,238,-1178,253],asphalt,6)
  draw([-1211,216,-1184,221,-1184,237],paving)
  draw([-1208,217,-1185,222,-1185,234],grass)
  draw([-1188,193,-1187,166,-1184,125],paving,2.2)
  draw([-1154,190,-1152,158,-1150,123],paving,2.2)
  draw([-1179,234,-1172,234,-1172,271,-1176,244],paving)
  draw([-1178,235,-1173,235,-1173,258],grass)
 }
 if(visible({a:-2890,b:-112,d:-2690,e:78})){
  draw([-2817,-41,-2786,-36,-2786,-10,-2817,-14],asphalt)
  draw([-2804,-49,-2809,-99],paving,6.1)
  draw([-2804,-49,-2809,-99],grass,5.55)
  draw([-2824,-44,-2844,-47,-2875,-52],paving,4.7)
  draw([-2824,-44,-2844,-47,-2875,-52],grass,4.2)
 }
 if(visible({a:414,b:-53,d:492,e:108})){
  for(let d of [-1,1]){
   draw([461.8+d*8.6,-31,462.9+d*8.6,29],paving,2.6)
   draw([461.8+d*9.9,-31,462.9+d*9.9,29],'#6f7372',.34)
  }
  for(const path of [[451,31,432,51,418,75],[451,32,454,76,447,95],[451,56,428,42,416,35],[427,68,451,68]])draw(path,paving,2.6)
 }
 g.restore()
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
function yard34(g,X,Y,W,H,z,lot,slab){
 function patch(x,y,a,fn){
  if(Math.abs(x-X)>W/z/2+95||Math.abs(y-Y)>H/z/2+95)return
  g.save();g.translate(x,y);g.rotate(a)
  const box=(c,...r)=>{g.fillStyle=c;g.fillRect(...r)}
  fn(box);g.restore()
 }
 patch(1814,832,-.637,b=>{
  b(lot,-31,-7,63,20);b(slab,-34,-10,66,2.6);b('#d5b560',-34,-9.6,66,.34)
  for(let i=-28;i<=28;i+=2.8)b('#ece4cf',i,6,.12,5)
  for(let i=-27;i<28;i+=12)b('#46474355',i,-4,4,3)
 })
 patch(701,1401,0,b=>{b(lot,-20,-35,39,45);for(let i=-14;i<18;i+=7)b('#fff7d9',i,-5,.14,9)})
 patch(1886,742.8,.824,b=>{
  for(const sign of [-1,1]){
   g.save();if(sign<0)g.rotate(Math.PI)
   b('#f9f5e1',-13,.18,.45,6.1)
   for(let n=0;n<2;n++){
    const y=1.7+n*3.05
    b('#faf7ea',-24,y-.1,4,.2)
    g.beginPath();g.moveTo(-19.1,y);g.lineTo(-20.5,y-.56);g.lineTo(-20.5,y+.56);g.fill()
    if(sign===1&&n===1||sign===-1&&!n){
     const d=sign;g.beginPath();g.moveTo(-23,y);g.lineTo(-22,y+d*.96);g.lineTo(-21,y+d*.96);g.strokeStyle='#faf7ea';g.lineWidth=.21;g.stroke()
    }
   }
   g.restore()
  }
 })
}

let crossings34
function bridges34(g,X,Y,W,H,asphalt,slab){
 if(!crossings34){
  crossings34=[]
  const roads=[...routes,...(types.p||[])]
  for(const water of types.v||[])for(const road of roads){
   if(road.d<water.a||road.a>water.d||road.e<water.b||road.b>water.e)continue
   for(let i=1;i<water.p.length;i++){
    const [x,y]=water.p[i-1],a=water.p[i][0]-x,b=water.p[i][1]-y
    for(let j=1;j<road.p.length;j++){
     const [u,v]=road.p[j-1],c=road.p[j][0]-u,d=road.p[j][1]-v,det=a*d-b*c
     if(!det)continue
     const s=((u-x)*d-(v-y)*c)/det,t=((u-x)*b-(v-y)*a)/det
     if(s<0||s>1||t<0||t>1)continue
     const length=Math.min(19,9*Math.hypot(a,b)*Math.hypot(c,d)/Math.abs(det))
     crossings34.push({x:x+a*s,y:y+b*s,angle:Math.atan2(d,c),length,w:road.width||2.2,foot:!road.width})
    }
   }
  }
 }
 for(const {x,y,angle,length,w,foot} of crossings34){
  if(Math.abs(x-X)>W/2+20||Math.abs(y-Y)>H/2+20)continue
  g.save();g.translate(x,y);g.rotate(angle)
  g.fillStyle=foot?slab:asphalt;g.fillRect(-length/2,-w/2,length,w)
  for(const sign of [-1,1]){
   const h=sign*(w/2+.24)
   g.fillStyle='#656763';g.fillRect(-length/2,h-.27,length,.54)
   g.fillStyle='#d3d3cc';g.fillRect(-length/2,h-.12,length,.24)
   g.fillStyle='#434a4f'
   for(let i=-length/2;i<=length/2;i+=1.6)g.fillRect(i,h-.21,.24,.42)
  }
  g.restore()
 }
}
