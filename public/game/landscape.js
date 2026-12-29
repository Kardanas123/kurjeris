function seed18(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function crown18(size){
 const c=document.createElement('canvas'),g=c.getContext('2d'),rand=seed18(63849)
 c.width=c.height=size;g.scale(size/320,size/320)
 const clusters=[]
 for(let i=0;i<55;i++){
 let a=i*2.39996,r=106*Math.sqrt(i/55)
 clusters.push([160+r*Math.cos(a),160+r*Math.sin(a),26+rand()*19])
 }
 for(let [x,y,r] of clusters){
 g.fillStyle='#283421'
 g.beginPath();g.arc(x,y,r*.79,0,7);g.fill()
 }
 for(let [x,y,r] of clusters.sort((p,q)=>q[1]-p[1])){
 for(let j=0;j<125;j++){
 let a=rand()*6.283,d=r*Math.sqrt(rand()),u=x+d*Math.cos(a),v=y+d*Math.sin(a)
 let bright=26+(1-v/320)*27+(y-v)*.52+rand()*24
 g.fillStyle='hsl('+(74+rand()*20)+' 28% '+bright+'%)'
 g.beginPath();g.ellipse(u,v,2.1+rand()*4,1.4+rand()*2.9,a,0,7);g.fill()
 }}
 return c
}
const treeTop18=crown18(320)
function treeModel18(T,scene){
 let foliage=new T.CanvasTexture(treeTop18);foliage.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:foliage,alphaTest:.39,side:T.DoubleSide})
 const wood=new T.MeshLambertMaterial({flatShading:true})
 const trunk=new T.InstancedMesh(new T.CylinderGeometry(.54,1,1,6),wood,3200)
 const canopy=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,9800)
 scene.add(trunk,canopy)
 for(let m of [trunk,canopy]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false}
 const dummy=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
 function branch(x,y,z,u,v,w,r){
 dir.set(u-x,v-y,w-z)
 dummy.position.set((x+u)/2,(y+v)/2,(z+w)/2);dummy.scale.set(r,dir.length(),r)
 dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix()
 trunk.setMatrixAt(trunk.count,dummy.matrix);trunk.setColorAt(trunk.count++,col.setHex(0x655041))
 }
 function draw(x,z,r,h,m){
 let rand=seed18(Math.floor(x*723+z*131)),tall=rand()<.22,wide=r*(tall?.68:1.04),H=2.3+r*(tall?2.16:1.39)
 let c=[0x8caa78,0xb7c888,0xacc877,0x96b474,0xcac88a,0x7ea176][Math.floor(rand()*6)]
 branch(x,h-.4,z,x+.15,h+H,z-.09,.105+r*.052)
 let N=m<64?10:7
 for(let k=0;k<N;k++){
 const a=k*2.4+x,b=k/(N-1),d=wide*(.7-.41*b)*(.8+rand()*.32)
 let u=x+Math.sin(a)*d,v=h+H+(b-.46)*r*(tall?2.25:1.14),w=z+Math.cos(a)*d
 if(k<7)branch(x+.06,h+H*.41+b*.94,z,u,v,w,r*.034)
 let size=wide*(1.13+rand()*.44)
 for(let j=0;j<(m<80?3:2);j++){
 dummy.position.set(u,v,w);dummy.rotation.set(j===2?-.74:j?-.27:-1.07-rand()*.52,a+j*1.9,rand()*.63-.3,'YXZ')
 dummy.scale.set(size,size*(j&&tall?1.54:1.08),1);dummy.updateMatrix()
 canopy.setMatrixAt(canopy.count,dummy.matrix);canopy.setColorAt(canopy.count++,col.setHex(c).multiplyScalar(.69+b*.58))
 }
 }}
 function shrub(x,z,h,size){
  if(canopy.count+3>canopy.instanceMatrix.count)return
  for(let i=0;i<3;i++){
   dummy.position.set(x,h+size*.28,z)
   dummy.rotation.set(i===2?-1.27:-.18,x+i*1.57,0,'YXZ')
   dummy.scale.set(size*1.45,size*(i===2?1.26:.78),1);dummy.updateMatrix()
   canopy.setMatrixAt(canopy.count,dummy.matrix)
   canopy.setColorAt(canopy.count++,col.setHex(i===2?0xaac774:0x799654))
  }
 }
 return {trunk,canopy,draw,shrub}
}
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
