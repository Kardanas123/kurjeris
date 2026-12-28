// Coordinates use the map's east/south axes in metres. Key by the bounds of each footprint.
const cityStyles={
 council:['#e4d7b8',26,3],court:['#dbcdb2',25,3],college:['#ead7ad',29,3],
 bankhouse:['#cbc3ad',26,3],hospital:['#f0e5c4',30,5],ward:['#e9e7d9',30,5],
 river:['#efcf92',24,2],fins:['#af7357',24,4],brickwork:['#a85543',30,1],
 tower:['#e1ddc8',21,12],clinic:['#9d5845',30,4],museum:['#efeedd',42,0],
 arena:['#b8a98c',30,0],sports:['#bc4941',28,0],hall:['#dbc797',33,0],
 store:['#d95129',24,0],ryo:['#45454a',30,0],babilonas:['#b58461',30,0],market:['#ddcbb1',30,0]
}
for(const [key,name,h,r=0,a=0,c=0x68676a] of [
 ['66.7,349.3','council',12],['110.9,303.4','council',12],['165.7,347.2','court',12.4],['158.8,381.1','court',12],['191.7,353','college',13],
 ['170.6,265.6','college',10,3.8,1.74,0xb64b49],['167.7,307.4','college',10.3,3,.17,0xb45148],
 ['383.2,67.2','river',8,3.6,.53,0xb14d44],['359.7,95.9','redflats',16],['428,140.5','bankhouse',10.4,3.5,1.60,0x806968],
 ['354.4,178','hospital',10],['-34.3,-233.7','museum',20,0,-.297,0xbdbcb6],['-27.9,-83.3','fins',14.3],
 ['-110,-108.2','river',9,3.6,1.67,0xb74744],['-19.7,-4.2','bankhouse',10.5,3.2,-.16,0x898885],
 ['563,-270','brickwork',10],['533.9,-205.2','hospital',16],['334.9,-642.6','ward',15.8],['372.1,-462.5','hospital',14.5],
 ['434.7,-755.7','college',10.5,3,1.78,0xb84948],['476.5,-724.2','hospital',11.5],['412.1,-854.5','hall',7],
 ['-1134.4,399.5','store',9,0,0,0x727274],['-1333.3,60.5','market',10],['-1297.5,-54.1','clinic',14],
 ['-1374,-434.5','arena',6],['-1456.2,-480.8','sports',9],['-3107.7,16.8','ryo',11.7],['-3354.8,-1.4','babilonas',11.3],
 ['-1414.4,96.2','tower',37],['-1379.9,-37.8','tower',37],['-1389.8,33.2','tower',37]
])elevations18.set(key,[name,h,r,c,a])

function cityElevation(name,{R,band,win,glass,g}){
 const [paint,width,floors]=cityStyles[name],trim='#f6eedb'
 band(0,600,paint)
 if(!floors){
  for(let i=0;i<1200;i+=name==='museum'?100:30)R(i,0,2,600,'#23202126')
  band(0,14,'#848384')
  band(522,78,'#615755')
  if(name!=='store'&&name!=='hall'){
   for(let i=0;i<20;i++)glass(i*60,396,57,191,i)
   band(386,16,'#28292a')
  }else band(444,115,'#a3a099')
  if(name==='babilonas')band(36,95,'#675d57')
  if(name==='museum'){band(0,483,paint);R(160,0,21,485,'#34393b')}
  return
 }
 if(name==='brickwork'){
  for(let i=0;i<6;i++){
   let x=i*200
   R(x,0,20,600,'#c57258');R(x+20,0,6,600,'#813a30')
   win(x+67,147,80,305,i,'#d98965',true)
  }
  band(22,16,'#dc946b');return
 }
 let step=580/floors,n=Math.round(width/3.15),s=1200/n
 for(let j=0;j<floors;j++){
  let y=10+j*step,ground=j===floors-1
  if(name==='council'&&!j)band(y,step,'#3f4043')
  if(name==='ward'||name==='clinic')band(y+14,step*.63,'#41474a')
  for(let i=0;i<n;i++){
   let x=i*s,k=i+j*3
   if(ground&&['bankhouse','court','fins'].includes(name)){
    glass(x,y,s-6,step,k);R(x,y,15,step,trim)
   }else if(name==='tower'||name==='ward'||name==='clinic'){
    if(name==='tower'&&i===3)R(x,y,s,step,'#b57663')
    glass(x+9,y+step*.17,s-18,step*.55,k);R(x+s*.5,y+step*.17,4,step*.55,trim)
    R(x,y+step*.74,s,step*.12,trim)
   }else{
    let w=s*(name==='fins'?.76:.5)
    win(x+(s-w)/2,y+.2*step,w,.55*step,k,name==='council'&&!j?'#56565b':trim,name==='river')
   }
   if(name==='fins'){R(x,y,16,step,trim);R(x+16,y,6,step,'#60483e')}
  }
 }
 band(0,10,trim);band(588,12,'#665c54')
}

function landmarkDetails(T,name,p,top,positive,vertex,o,signs){
 const white=0xeee9da,dark=0x393e44,glass=0x30414e,metal=0xa4a5a4,red=0xad503e
 function face(c,...points){
  let tint=new T.Color(c)
  for(let i of points.length===3?[0,1,2]:[0,1,2,0,2,3]){
   let [x,z,y]=points[i];vertex(x,top+y,z,.06,.5,tint)
  }
 }
 function frame(x,z,a=0){
  let cs=Math.cos(a),sn=Math.sin(a)
  return (u,v,y)=>[x+cs*u-sn*v,z+sn*u+cs*v,y]
 }
 // h is the height above the bottom of the part.
 function box(x,z,y,w,d,h,c,a=0){
  let f=frame(x,z,a),q=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>f(u/2,v/2,y)),r=q.map(([u,v])=>[u,v,y+h])
  face(c,...r)
  for(let i=0;i<4;i++){let j=(i+1)%4;face(c,q[i],q[j],r[j],r[i])}
 }
 function ring(x,z,y,r,R,h,c,n=64,start=0){
  let f=(i,s,v)=>[x+s*Math.cos(start+i*2*Math.PI/n),z+s*Math.sin(start+i*2*Math.PI/n),v]
  for(let i=0;i<n;i++)face(c,f(i,r,y),f(i+1,r,y),f(i+1,R,y+h),f(i,R,y+h))
 }
 function unit(x,z,y=0,a=0){
  box(x,z,y,2.7,1.7,1.14,metal,a);box(x,z,y+1.14,2.8,1.8,.12,white,a)
  ring(x,z,y+1.27,.64,0,.03,dark,10)
 }
 function label(text,x,z,y,w,h,a){signs.push([text,frame(x,z,a),top+y,w,h])}
 for(let i=0;i<p.length;i++){
  let [x,z]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)+(positive?Math.PI:0),f=frame((x+u)/2,(z+v)/2,a)
  if(L<.2)continue
  if(['council','court','ward','hospital','museum','ryo','babilonas','store','fins','redflats','flats'].includes(name))box(...f(0,0,-.13),L,.34,.49,white,a)
  if(name==='council'&&L>39){
   box(...f(0,.35,-12.1),5.4,1,12.7,dark,a)
   for(let j=-1;j<2;j++)box(...f(j*1.52,.9,-11.8),1.35,.17,11.9,glass,a)
   box(...f(0,1.6,-8.6),7,3.3,.27,metal,a)
  }
  if(name.endsWith('flats')&&L>10){
   box(...f(0,.85,-12.2),L,1.9,.34,metal,a)
   for(let j=6;j<L;j+=13){
    unit(...f(j-L/2,-3,0),a)
    for(let k=0;k<4;k++){
     box(...f(j-L/2,.32,-3.04*k-2.85),3.7,.83,1.04,name==='redflats'?0xb57770:0xc2b59b,a)
     box(...f(j-L/2,.35,-3.04*k-1.81),3.65,.78,1.49,glass,a)
     for(let q of [-1,0,1])box(...f(j-L/2+q,.75,-3.04*k-1.81),.07,.08,1.5,white,a)
    }
   }
  }
  if(name==='bankhouse'&&L>22)for(let j=4;j<L;j+=9){
   for(let k of [-6.7,-3.55]){
    box(...f(j-L/2,.6,k),3,1.32,.19,dark,a)
    box(...f(j-L/2,1.2,k+.94),3,.08,.08,dark,a)
    for(let m=-5;m<=5;m++)box(...f(j-L/2+m*.29,1.2,k),.055,.06,.95,dark,a)
   }
   box(...f(j-L/2,-4,0),1,1,3.3,metal,a)
  }
 }

 if(name==='court'&&o.a===165.7){
  const f=frame(179.8,367,.17)
  for(let i=-3;i<=3;i++){
   let z=i*3.8
   box(...f(5,z,0),10.5,2.95,1.3,metal,.17)
   face(white,f(0,z-1.5,1.3),f(10.3,z-1.5,1.3),f(10.3,z+.8,3),f(0,z+.8,3))
   face(glass,f(0,z+.8,3),f(10.3,z+.8,3),f(10.3,z+1.5,1.3),f(0,z+1.5,1.3))
   for(let x of [0,10.3])face(white,f(x,z-1.5,1.3),f(x,z+.8,3),f(x,z+1.5,1.3))
  }
  for(let j of [-9,10]){box(...f(-10,j,-12.7),4,4,14,0xdacdb6,.17);box(...f(-10,j,1.31),3.7,3.7,.1,dark,.17)}
 }else if(name==='court'){
  for(let z of [390,398])for(let i of [-1,1])for(let j of [-1,1])box(170+i,z+j,0,1.7,1.7,.3,white,.16)
 }
 if(name==='council')for(let [x,z] of [[121,318],[120,330],[122,359],[122,372],[122,389],[99,359],[108,357],[99,396]])if(z>o.b&&z<o.e)unit(x,z)
 if(name==='museum'){
  let a=-.297,f=frame(-9,-219.55,a)
  box(...f(0,0,0),43,5,.25,dark,a)
  for(let i=-20;i<=20;i+=2){
   for(let j of [-1,1])face(0x899aa1,f(i,2.1*j,.26),f(i+1.85,2.1*j,.26),f(i+1.85,0,1.68),f(i,0,1.68))
   box(...f(i,0,.26),.12,4.4,1.45,white,a)
  }
  label('STASYS',-22,-207.6,-14,8,2,a)
 }
 if(name==='mall'){
  box(374,245,0,16,46,4.7,0x959b9c,-.28)
  box(374,245,4.7,16.3,46.3,.33,0x73787b,-.28)
  for(let i=-2;i<=2;i++)unit(374+i*2.7,245+i*9,5.04,-.28)
 }
 if(name==='river'&&o.a>300){
  let f=frame(418.23,93.5,2.11)
  for(let i=-1;i<=1;i++){
   box(...f(i*4,.24,-8.4),3.2,.36,3.64,red,2.11)
   for(let j=0;j<12;j++){
    let q=t=>f(i*4+1.6*Math.cos(t),.45,-4.76+1.6*Math.sin(t))
    face(red,f(i*4,.45,-4.78),q(j*Math.PI/12),q((j+1)*Math.PI/12))
   }
  }
 }
 if(name==='brickwork'){
  let a=.245,f=frame(589,-253,a)
  box(...f(0,0,0),43,13,6,0xb65a41,a)
  for(let j of [-1,1]){
   face(0xc36151,f(-22,7*j,6),f(22,7*j,6),f(22,0,10),f(-22,0,10))
   face(red,f(-21,12*j,.1),f(21,12*j,.1),f(21,6*j,3),f(-21,6*j,3))
   face(red,f(22*j,-7,6),f(22*j,7,6),f(22*j,0,10))
   for(let i=-3;i<=3;i++)box(...f(i*5,6.54*j,1.25),1.6,.15,3.4,glass,a)
   let [x,z]=f(-18,8.2*j,0)
   for(let k=0;k<3;k++){
    let y=k*6.2,s=7-k*.67
    box(x,z,y,s,s,6.2,0xb76248,a);box(x,z,y+5.68,s+.64,s+.64,.55,0xd78766,a)
    for(let i=0;i<4;i++){
     let b=a+i*Math.PI/2,t=frame(x,z,b)
     box(...t(0,s/2,y+1),2,.15,3.4,dark,b)
     for(let l=0;l<10;l++){
      let q=u=>t(Math.cos(u),s/2+.08,y+4.4+Math.sin(u))
      face(dark,t(0,s/2+.08,y+4.4),q(l*.31416),q((l+1)*.31416))
     }
    }
   }
   ring(x,z,18.6,5,.12,6,0xad4b3b,4,a+Math.PI/4)
   box(x,z,24,.16,.16,3.5,dark,a);box(x,z,26,.17,1.66,.16,dark,a)
  }
 }
 if(name==='ward'){
  for(let [x,z] of [[447,-491],[481,-485],[478,-519]]){
   let f=frame(x,z,.055)
   box(x,z,-.2,24,26,17.4,0xe5dcbf,.055)
   box(x,z,17.2,23.5,25.5,.25,0x67696a,.055)
   for(let i=0;i<4;i++){
    let a=.055+i*Math.PI/2,t=frame(x,z,a),s=i%2?12:13
    for(let j=0;j<5;j++)for(let k=-3;k<=3;k++){
     box(...t(k*3.2,s,j*3.23+1),2.28,.15,1.84,white,a)
     box(...t(k*3.2,s+.09,j*3.23+1.15),1.99,.1,1.54,glass,a)
    }
   }
   box(...f(12,0,-15.8),1.4,4,33.5,dark,.055)
   for(let j=0;j<10;j++)box(...f(12,0,-15+j*3.18),2.2,4.1,.29,white,.055)
   for(let j=-1;j<2;j++)unit(...f(j*7,3,17.46))
  }
 }
 if(name==='hall'){
  let f=frame(481,-796,.676)
  for(let i=0;i<24;i++){
   let q=(x,k)=>f(x,20*Math.cos(k*Math.PI/24),.03+9*Math.sin(k*Math.PI/24))
   face(0xe4e0d5,q(-51,i),q(51,i),q(51,i+1),q(-51,i+1))
   for(let x of [-51,51])face(0xdac6a0,f(x,0,0),q(x,i),q(x,i+1))
  }
  for(let i=-7;i<=7;i++)box(...f(i*6,7,8.3),1.6,1.9,.55,metal,.676)
 }
 if(name==='arena'){
  const x=-1296,z=-370
  ring(x,z,0,60,60,12,0xc0ad8e,96)
  ring(x,z,12,60,55,.4,0x716964,96)
  ring(x,z,12.4,55,55,4,glass,96)
  ring(x,z,16.4,57,57,.48,dark,96)
  for(let j=0;j<6;j++)ring(x,z,16.88+1.2*j-.1*j*j,57-j*9.5,57-(j+1)*9.5,1.1-.2*j,0x626267,96)
  for(let i=0;i<72;i++){
   let a=i*Math.PI/36,f=frame(x,z,a)
   box(...f(55,0,12.4),.28,.28,4,metal,a)
   box(...f(60,0,0),.09,.12,12,0xab9a80,a)
   for(let j=0;j<6;j++){
    let q=(u,v)=>f(57-u*9.5,v,16.93+1.2*u-.1*u*u)
    face(0x494950,q(j,-.07),q(j,.07),q(j+1,.07),q(j+1,-.07))
   }
   if(i%3===0)box(...f(41,0,18.43),2,1.2,.35,metal,a)
  }
  for(let a of [-.3,1.27]){
   let f=frame(x,z,a)
   box(...f(59,0,-6),7,20,24,white,a)
   box(...f(62.6,0,-6),.35,6,24,glass,a)
   box(...f(59,0,18),7.4,20.4,.4,metal,a)
  }
  let f=frame(x,z,.64)
  label('Kalnapilio',...f(60.4,0,7),20,6,.64-Math.PI/2)
 }
 if(name==='store'){
  for(let i=-2;i<=2;i++)for(let j=-4;j<=4;j++)box(-1099+9*i,457+10*j,0,2.1,1.3,.36,0xb1bdc0)
  for(let i=0;i<19;i++)box(-1132+i*3.8,490,0,3.53,22,1.35,0xd4d6ce)
  for(let i=0;i<12;i++)box(-1122,447+i*3,0,10,2.74,1.2,0xd4d6ce)
  box(-1129,438,-5.4,5,45,.4,metal)
  box(-1128,438,-9,2,43,3.6,glass)
  label('SENUKAI',-1129.3,440,-2.7,25,4,Math.PI/2)
 }
 if(name==='ryo'){
  let a=.157,f=frame(-2982,97,a)
  for(let i=-4;i<=4;i++)box(...f(i*23,2,0),.45,107,.1,white,a)
  for(let j=-2;j<=2;j++)box(...f(0,j*22,.1),208,.45,.1,white,a)
  for(let i=-3;i<=3;i++)for(let j of [-1,1]){
   unit(...f(i*27,j*33,.22),a)
   box(...f(i*27+5,j*33,.2),8,1,1,metal,a)
  }
  for(let u of [-82,-23,48]){
   box(...f(u,-56,-11.8),21,9,6,glass,a)
   box(...f(u,-60,-6),25,9,2,dark,a)
  }
  box(...f(-104,6,-11.9),17,94,12.2,0xd2c7af,a)
  label('RYO',...f(-23,-62,0),26,9,a+Math.PI)
 }
 if(name==='babilonas'){
  ring(-3235,75,0,63,63,5,dark,8,.12)
  ring(-3235,75,5,63,0,.55,0x787777,8,.12)
  box(-3161,22,-11.4,42,26,25,0x363639,.13)
  for(let i=-6;i<=6;i++)box(-3159+i*2.7,8.6+i*.35,-8,2.46,.65,17,glass,.13)
  for(let i=0;i<=10;i++){
   let f=frame(-3276,25,-.6+i*.29)
   box(...f(15,0,-11.7),1,1,11.9,white)
  }
  label('BABILONAS',-3217,-.1,1.7,42,5,.08+Math.PI)
 }
}

function buildingSigns(T){
 const cache=new Map()
 return text=>{
  if(cache.has(text))return cache.get(text)
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=1024;c.height=256
  let beer=text==='Kalnapilio'
  if(beer){g.fillStyle='#146339';g.fillRect(0,0,1024,256)}
  g.fillStyle=text==='RYO'?'#ed2234':'white'
  g.font=(beer?'italic ':'')+'900 '+(beer?174:225)+'px Arial'
  g.textAlign='center';g.fillText(text,512,beer?154:209,996)
  if(beer){g.font='bold 76px Arial';g.fillText('A R E N A',512,235)}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  let mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,alphaTest:.3})
  cache.set(text,mat);return mat
 }
}
