// Local footprint bounds (metres), elevation, eaves, ridge rise, roof colour, ridge axis.
// Elevations drawn for the supplied street views, ordered west to east on Elektros g.
const elevations18=new Map([
 ['104.9,45.8',['rose',10.35,3.8,0xb14e52,.244]],
 ['141,51.7',['twins',10.45,3.55,0x59606b,.1]],
 ['157.1,44.7',['brick',10.6,3.45,0x555967,.085]],
 ['178.3,54.6',['arches',10.75,3.3,0xc25255,-.033]],
 ['201.1,54.2',['salmon',10,3.1,0xa54a4c,-.19]],
 ['104.6,139.1',['gallery',10.9,3.5,0xbf5258,1.496]],
 ['106.4,193.8',['terrace',10.7,3.25,0xbb5257,1.54]],
 ['102.5,250.6',['corner',11.5,0,0x62656a,1.51]],
 ['422.1,217.7',['bank',15.8,0,0x727176,0]],
 ['346.6,216.9',['mall',15.5,0,0x696b70,0]],
 ['281.8,104.4',['stage',29,0,0xaaa799,0]],
 ['425.6,236.6',['flats',15.6,0,0x858387,0]],
 ['457.1,459.5',['redflats',15.5,0,0x777a79,0]],
 ['499.8,73',['redflats',15.8,0,0x818380,0]],
 ['482.7,358.6',['flats',15.4,0,0x767877,0]],
 ['538.9,342',['flats',15.4,0,0x858382,0]],
 ['596.3,325.2',['flats',15.4,0,0x888580,0]],
 ['653.5,308.9',['flats',15.4,0,0x787777,0]]
])
function elevationLibrary(T,night){
 const cache=new Map()
 function make(name){
 if(cache.has(name))return cache.get(name)
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=1536;canvas.height=768;g.scale(1.28,1.28)
 const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const band=(y,h,c)=>R(0,y,1200,h,c)
 const line=(x,y,u,v,c,w=2)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 const glass=(x,y,w,h,i=0)=>{
 let a=g.createLinearGradient(x,y,x+w*.24,y+h);a.addColorStop(0,'#1b262f');a.addColorStop(.15,['#50616a','#32434f','#55534f','#485361'][i%4]);a.addColorStop(.7,'#253039');a.addColorStop(1,'#141b22')
 R(x,y,w,h,a);R(x+3,y+3,w*.19,h-5,'#c7e4eb1a')
 if(i%3===0)R(x+2,y+2,w-4,h*.3,'#ccc3a491')
 line(x+3,y+h*.63,x+w-2,y+h*.49,'#cde4e52b',3)
 }
 function win(x,y,w,h,i,trim='#eee4ce',arch=false){
 R(x-10,y-9,w+20,h+24,'#3727203d')
 R(x-8,y-8,w+16,h+16,trim)
 if(arch){
 g.beginPath();g.ellipse(x+w*.5,y,w*.5+7,16,0,Math.PI,2*Math.PI);g.lineWidth=9;g.strokeStyle=trim;g.stroke()
 R(x+w*.5-6,y-23,12,16,'#fff1d2')
 }
 R(x-3,y-3,w+6,h+6,'#f8f2df');glass(x,y,w,h,i)
 R(x+w*.49-1,y,3,h,'#e7e2d7');R(x,y+h*.3,w,3,'#e7e2d7')
 R(x-11,y+h+5,w+22,6,'#fff7e2');R(x-8,y+h+11,w+16,5,'#51362055')
 }
 function cornice(y){
 band(y,14,'#897966');band(y-4,9,'#f2e7d4');band(y+7,3,'#cab59c');band(y+14,6,'#35221330')
 }
 function shop(x,w,i){
 R(x,393,w,186,'#323231');glass(x+4,413,w-8,157,i)
 for(let j=1;j<4;j++)R(x+w*j/4,414,3,155,'#827664')
 R(x,457,w,4,'#aaa292');R(x+5,397,w-10,9,['#ac8a67','#785b48','#626968'][i%3])
 R(x+6,482,w*.39,64,'#80684f4d');R(x+w*.68,500,3,29,'#dfd1af')
 }
 function sign(txt,x,y,size,c){
 g.fillStyle=c;g.textAlign='center';g.font='700 '+size+'px Arial';g.fillText(txt,x,y)
 }
 let wall={rose:'#e8bea0',twins:'#e8d9bb',brick:'#917869',arches:'#f5e8cb',salmon:'#e4ac8d',gallery:'#e4d7ba',terrace:'#e2d3b9',corner:'#95705c',stage:'#bcb9af',bank:'#39404a',mall:'#d9d3c7',flats:'#e3dbc5',redflats:'#ded6c0'}[name]
 band(0,600,wall)
 if(cityStyles[name])cityElevation(name,{R,band,win,glass,sign,g})
 else if(name==='stage'){
 for(let j=0;j<20;j++)R(j*60,0,2,600,'#4e4b481c')
 band(0,7,'#efeee7');band(8,6,'#70716d')
 }else if(name==='bank'){
 for(let j=0;j<5;j++)for(let i=0;i<9;i++){
 let x=i*134,y=20+j*114
 R(x,y,131,110,['#353943','#393e47','#40454e','#343a44'][i%4])
 R(x,y,3,110,'#798085');R(x+4,y,125,4,'#61666c')
 R(x,y+76,132,34,'#1a20284d')
 }
 band(0,14,'#c7c7be');band(14,6,'#82878a');band(566,34,'#676760')
 }else if(name==='mall'){
 band(0,18,'#8e8d88');band(29,5,'#ece8dc');band(460,140,'#9b6150')
 for(let i=0;i<17;i++)glass(70+i*43,183,39,58,i)
 R(69,304,452,11,'#443933')
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
 let x=842+i*108,y=143+j*103+(i%2)*50
 g.beginPath();for(let n=0;n<6;n++)g.lineTo(x+60*Math.cos(n*Math.PI/3),y+53*Math.sin(n*Math.PI/3))
 g.fillStyle=['#354b6b','#e2b83d','#efece5','#f8f0db','#8c4840','#464244','#e6c05b','#f2e9da','#999e90'][i+j*3];g.fill()
 }
 sign('GYM+',648,413,49,'#504c44')
 }else if(name.endsWith('flats')){
 for(let j=0;j<5;j++){
 const y=20+j*112;band(y-4,2,'#acaa99')
 for(let i=0;i<12;i++){
 let x=8+i*100;R(x-7,y,2,110,'#abaea3')
 win(x+13,y+15,54,49,i+j,'#d7cdb6')
 if(i%4===1||i%4===2){R(x-5,y+47,98,46,name==='redflats'?'#af5144':'#c6ba9e');R(x-6,y+44,100,6,'#fff1d4');R(x-4,y+92,98,12,'#66584974')}
 }}
 band(0,13,'#fff1dc');band(570,30,'#706c61')
 }else if(name==='twins'){
 band(0,600,'#42464a')
 for(let i=0;i<11;i++){R(i*110,0,8,600,'#272b30');R(i*110+7,0,2,600,'#93999a')}
 for(let j=0;j<3;j++){band(j*198+170,14,'#73706a');band(j*198+181,6,'#171c22')}
 }else{
 let n={rose:12,brick:6,arches:9,salmon:4,gallery:18,terrace:17,corner:15}[name]
 let cell=1200/n
 if(name==='brick'||name==='corner')for(let j=0;j<72;j++){
 band(j*8,1,'#f9d5a530');for(let x=(j%2)*10;x<1200;x+=20)R(x,j*8,1,8,'#41231c40')
 }
 if(name==='rose'||name==='terrace'||name==='gallery'){
 for(let i=0;i<4;i++){R(i*300,0,300,600,['#fff0c52b','#87603f22','#fff1d745','#985a3922'][i]);R(i*300,0,9,585,'#f5e3c9')}
 }
 band(566,34,'#726557')
 for(let i=0;i<n;i++){
 let x=(i+.5)*cell,w=cell*(name==='brick'?.33:.47)
 for(let j=0;j<2;j++){
 let y=j*163+53
 let ochre=name==='arches'&&j===1
 win(x-w/2,y,w,name==='brick'?116:103,i+j,ochre?'#bd7350':name==='brick'?'#675548':'#f6ead1',ochre||name==='rose'&&j===1)
 if(name==='brick'){R(x-w*.5,y+83,w,33,'#202526');R(x-w*.5,y+83,w,3,'#93928c')}
 }
 if(name==='arches'&&i<6)win(x-w*.59,406,w*1.18,121,i,'#c07c5a',true)
 else if(name==='brick')win(x-w/2,403,w,145,i,'#65544b')
 else shop(i*cell+5,cell-10,i)
 }
 cornice(7);cornice(370)
 if(name!=='brick')cornice(182)
 if(name==='arches'){R(0,350,792,12,'#bb7956');R(754,370,23,199,'#f4dfba')}
 }
 let seed=127
 for(let i=0;i<30000;i++){seed=seed*16807%2147483647;let x=seed%1200;seed=seed*16807%2147483647;R(x,seed%600,2,2,seed%2?'#ffffff0d':'#2917070a')}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=T.RepeatWrapping
 let m=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})
 m.onBeforeCompile=shader=>{
 shader.uniforms.night18=night
 shader.fragmentShader='uniform float night18;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float pane18=step(.57,fract(sin(dot(floor(vMapUv*vec2(12.,3.)),vec2(34.56,14.2)))*2411.54));
 totalEmissiveRadiance+=night18*vec3(.62,.36,.15)*pane18*(1.-smoothstep(.033,.10,diffuseColor.g));`)
 }
 cache.set(name,m);return m
 }
 return make
}
