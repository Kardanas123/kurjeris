const $=id=>document.getElementById(id),c=$('map'),g=c.getContext('2d'),on={},roads=new Map(),types={},colors={B:'#008476',h:'#415363',m:'#ea814a',r:'#647a89',s:'#a4adb3',p:'#b49d83',w:'#84c8e2',g:'#c4dfbc',t:'#645c69',l:'#142c40'}
const apartmentProfiles=new Map(apartmentData.profiles.map(([points,front,sections,height])=>
 [JSON.stringify(points),{front,sections,height}]))
const extraWalks=apartmentData.links.map(points=>['p','',points])
for(let [k,n,p] of data.concat(ramygalos65Paths,extraWalks)){
 let path=new Path2D(),a=Infinity,b=a,d=-a,e=d
 for(let [x,y] of p){path.lineTo(x,y);a=Math.min(a,x);b=Math.min(b,y);d=Math.max(d,x);e=Math.max(e,y)}
 let o={path,n,p,a,b,d,e};(types[k]??=[]).push(o)
 if(k==='h'&&p.length===5)o.apartment=apartmentProfiles.get(JSON.stringify(p))
 if(n&&'mrs'.includes(k)){if(!roads.has(n))roads.set(n,[]);roads.get(n).push(o)}
}
for(let n of [...roads.keys()].sort((a,b)=>a.localeCompare(b,'lt')))$('streets').append(new Option(n,n))
// All authored layers are permanently enabled in the city plan.
for(const k of Object.keys(colors))on[k]=true
let textured=true,ready=false,materials=[]
$('tex').onchange=e=>{textured=e.target.checked;draw()}
const junctions=new Map()
for(const k of ['m','r']) for(const {p} of types[k])p.forEach(([x,y],i)=>{
 const id=x+','+y,j=junctions.get(id)||{x,y,n:0,w:0}
 j.n+=i==0||i==p.length-1?1:2;j.w=Math.max(j.w,k=='m'?5:3.5);junctions.set(id,j)
})
const cross=[...junctions.values()].filter(j=>j.n>2)
let W,H,X,Y,z,sel='',pts=[],measuring=false,drag,queued=false
const boundary=types.B[0],margin=()=>W>650?280:0
function fit({a,b,d,e},pad=60){let m=margin();z=Math.min((W-m-70)/Math.max(180,d-a),(Math.max(100,H-pad*2))/Math.max(180,e-b),4);X=(a+d)/2-(m-30)/2/z;Y=(b+e)/2-(W<=650?65:0)/z;draw()}
function resize(){W=innerWidth;H=innerHeight;c.width=W*devicePixelRatio;c.height=H*devicePixelRatio;if(sel)locateStreet();else fit(boundary,W<=650?135:45)}
function draw(){if(!queued){queued=true;requestAnimationFrame(render)}}
function render(full=false,g=c.getContext('2d'),W=innerWidth,H=innerHeight,pixel=devicePixelRatio){if(driving&&full!==true){queued=false;return}
 queued=false;let r=pixel;g.setTransform(r,0,0,r,0,0);g.fillStyle='#f7f5ed';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-X,-Y)
 let visible=o=>o.a<X+W/2/z&&o.d>X-W/2/z&&o.b<Y+H/2/z&&o.e>Y-H/2/z
 g.lineJoin=g.lineCap='round'
 function layer(k,width=0,min=0,col=colors[k],arr=types[k],dash=[]){
 g.fillStyle=g.strokeStyle=col;g.lineWidth=Math.max(width,min/z);g.setLineDash(dash.map(a=>a/z))
 for(let o of arr||[])if(visible(o))width?g.stroke(o.path):g.fill(o.path,'evenodd')
 }
 if(full!==true&&textured&&ready&&z>.31){streets(g,X,Y,W,H,z,r,visible,layer,false)}else{
 if(on.g)layer('g');if(full!==true||$('alt').checked)shade(g);if(on.w){layer('w');layer('v',2,1,colors.w)}
 if(on.h&&(full!==true||z>.14)){layer('h',0,0,'#768793');if(z>.5)layer('h',.25,.7)}
 if(on.p&&z>.24)layer('p',1.8,.65);if(on.s&&z>.18)layer('s',3,.5)
 if(on.t){layer('t',3,1.3);layer('t',1,.65,'white',types.t,[3,5])}
 for(let k of ['r','m'])if(on[k]){layer(k,k=='r'?8:12,k=='r'?1.9:3,'#fffdf7');layer(k,k=='r'?5.8:9,k=='r'?.9:1.9)}
 }
 if(on.B){let mask=new Path2D();mask.rect(-50000,-50000,100000,100000);mask.addPath(boundary.path);g.fillStyle='#faf9f2ad';g.fill(mask,'evenodd');layer('B',1,2,colors.B,types.B,[8,5])}
 if(sel)layer('r',2,4,'#ce2472cc',roads.get(sel))
 g.restore()
 let sx=x=>(x-X)*z+W/2,sy=y=>(y-Y)*z+H/2
 g.textAlign='center';g.textBaseline='middle';g.font='600 12px Arial';g.lineWidth=3.5;g.strokeStyle='#fffef6';g.fillStyle='#19394b'
 const streetOpacity=full===true?clip((z-.045)/.17,.23,1):1
 if(on.l&&(!driving||full===true)){let used=[],seen=new Set()
 g.save();g.globalAlpha=streetOpacity
 for(let k of ['m','r','s'])if(on[k])for(let o of types[k]||[]){
 if(!visible(o)||!o.n||seen.has(o.n))continue
 let w=g.measureText(o.n).width/2+8
 if(Math.hypot(o.d-o.a,o.e-o.b)*z<w*1.35)continue
 for(let i of [.5,.25,.75,0]){let [a,b]=o.p[Math.floor(o.p.length*i)],x=sx(a),y=sy(b)
 if(x<w||x>W-w||y<18||y>H-25||used.some(([u,v,t])=>Math.abs(u-x)<w+t&&Math.abs(v-y)<23))continue
 g.strokeText(o.n,x,y);g.fillText(o.n,x,y);used.push([x,y,w]);seen.add(o.n);break}
 }g.restore()}
 g.strokeStyle=g.fillStyle='#d21d68';g.lineWidth=3;g.beginPath();for(let [x,y] of pts)g.lineTo(sx(x),sy(y));g.stroke();for(let [x,y] of pts){g.beginPath();g.arc(sx(x),sy(y),5,0,7);g.fill()}
 if(full!==true)van();let m=[.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(v=>v*z<140).pop()||1
 $('scale').style.width=m*z+'px';$('scale').textContent=m>=1000?m/1000+' km':m+' m'
}
function zoom(f,x=W/2,y=H/2){let old=z;z=Math.min(22,Math.max(.012,z*f));X+=(x-W/2)*(1/old-1/z);Y+=(y-H/2)*(1/old-1/z);draw()}
c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0017),e.clientX,e.clientY)}
$('plus').onclick=()=>zoom(1.6);$('minus').onclick=()=>zoom(1/1.6)
$('home').onclick=()=>{sel=$('search').value=$('msg').textContent='';reset();resize()}
function reset(){pts=[];$('info').style.display=measuring?'block':'none';$('info').textContent='Pasirink du taškus plane';draw()}
$('measure').onclick=()=>{measuring=!measuring;$('measure').classList.toggle('on',measuring);c.style.cursor=measuring?'crosshair':'grab';reset()}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,X,Y]}
c.onpointermove=e=>{if(!drag)return;X=drag[2]-(e.clientX-drag[0])/z;Y=drag[3]-(e.clientY-drag[1])/z;draw()}
c.onpointercancel=()=>drag=null
c.onpointerup=e=>{if(drag&&measuring&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
 if(pts.length==2)reset();pts.push([X+(e.clientX-W/2)/z,Y+(e.clientY-H/2)/z])
 if(pts.length==2){let [[a,b],[d,f]]=pts;$('info').textContent='Tiesia linija ≈ '+Math.hypot(a-d,b-f).toLocaleString('lt',{maximumFractionDigits:1})+' m'}else $('info').textContent='Pasirink antrą tašką';draw()}drag=null}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function locateStreet(){targetSpot=null;let q=norm($('search').value.trim());sel=q&&[...roads.keys()].find(n=>norm(n)==q)||q&&[...roads.keys()].find(n=>norm(n).includes(q))||'';$('msg').textContent=sel|| (q?'Gatvė nerasta':'');if(!sel)return draw()
 let a=roads.get(sel),v=k=>a.map(o=>o[k]);fit({a:Math.min(...v('a')),b:Math.min(...v('b')),d:Math.max(...v('d')),e:Math.max(...v('e'))})}
$('search').onchange=locateStreet;$('search').oninput=e=>{if(!e.target.value||roads.has(e.target.value))locateStreet()};$('search').onkeydown=e=>{if(e.key=='Enter')locateStreet()}
$('save').onclick=()=>{render();g.fillStyle='white';g.fillRect(0,H-30,W,30);g.fillStyle='#153647';g.textAlign='left';g.fillText('Panevėžys   /   Poly Haven   /   © OpenStreetMap contributors · openstreetmap.org/copyright',10,H-15);let a=document.createElement('a');a.download='Panevezys.png';a.href=c.toDataURL();a.click();draw()}

// Preserve measured elevations for the plan. Physics and rendering share
// one continuous vertical scale around the existing 52 m scene datum.
function elev(x,y){return 52+(surveyElevation43(x,y)-52)*1.35}
function surveyElevation43(x,y){
 let u=clip((x+8400)/30,0,439.999),v=clip((y+5100)/30,0,339.999),i=Math.floor(u)+441*Math.floor(v);u%=1;v%=1
 return ((1-v)*((1-u)*terrain[i]+u*terrain[i+1])+v*((1-u)*terrain[i+441]+u*terrain[i+442]))*.01
}
const relief=document.createElement('canvas'),rc=relief.getContext('2d')
relief.width=1320;relief.height=1020
const pix=rc.createImageData(1320,1020),palette=[[34,97,142],[47,159,161],[142,193,138],[229,218,156],[212,149,91],[143,75,60],[245,226,207]]
for(let j=0;j<1020;j++)for(let i=0;i<1320;i++){
 let x=i*10-8395,y=j*10-5095,h=surveyElevation43(x,y),q=clip((h-39)/5,0,5.999),k=Math.floor(q),idx=4*(i+1320*j)
 let light=clip(1+.15*(surveyElevation43(x+15,y+15)-surveyElevation43(x-15,y-15)),.54,1.35)
 for(let m=0;m<3;m++)pix.data[idx+m]=light*(palette[k][m]+(palette[k+1][m]-palette[k][m])*(q-k))
 pix.data[idx+3]=255
}
rc.putImageData(pix,0,0)
function shade(g=c.getContext('2d')){
 g.save();if(on.B)g.clip(boundary.path);g.globalAlpha=$('alt').checked?.77:.14;g.drawImage(relief,-8400,-5100,13200,10200);g.restore()
}
const cells=new Map(),cell=(x,y)=>Math.floor(x/50)*10000+Math.floor(y/50)
for(let k of ['m','r','s','h','w'])for(let o of types[k]){
 o.k=k
 for(let x=Math.floor(Math.max(-8500,o.a-7)/50);x<=Math.min(5000,o.d+7)/50;x++)
 for(let y=Math.floor(Math.max(-5200,o.b-7)/50);y<=Math.min(5200,o.e+7)/50;y++){
 let id=x*10000+y;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(o)
 }
}
const detector=document.createElement('canvas').getContext('2d')
detector.lineCap=detector.lineJoin='round'
