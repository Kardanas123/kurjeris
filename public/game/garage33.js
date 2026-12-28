const garage33=(()=>{
 const cars=[
  ['Prius','Hibridas',handling297],
  ['Sprint','Kompaktiškas',{mass:1140,power:134000,force:5620,maxSpeed:203/3.6,wheelbase:2.45}],
  ['Atlas','Visureigis',{mass:1910,power:166000,force:6570,maxSpeed:188/3.6,wheelbase:2.94}],
  ['Audi A3','Sportback',{mass:1435,power:185000,force:7320,maxSpeed:240/3.6,wheelbase:2.63}]
 ]
 const picker=document.createElement('select'),line=document.createElement('output')
 picker.id='garage33';picker.setAttribute('aria-label','Garažas')
 picker.style.cssText='display:block;width:100%;margin:12px 0 6px;padding:12px;border:1px solid #40504d;color:white;background:#151819;border-radius:10px;font:600 16px system-ui'
 line.style.cssText='font:12px system-ui;color:#98cabe'
 for(const [name,type] of cars)picker.add(new Option(name+'  ·  '+type,name))
 let id=0,meters=0,best=0,key='',last=0,active,stamp=0,changed=false
 function status(){line.textContent='Garažas   /   '+(meters/1000).toFixed(2)+' km   ·   Rekordas '+best+' km/h'}
 function save(){
  if(!key||!changed)return
  try{localStorage.setItem(key,JSON.stringify({id,meters,best}));changed=false}catch{}
 }
 function load(accountId){
  const next='pv33:account:'+accountId
  if(key===next)return
  save();key=next
  let p
  try{p=JSON.parse(localStorage.getItem(key))}catch{}
  id=[0,1,2,3].includes(p?.id)?p.id:0;meters=Number(p?.meters)||0;best=Number(p?.best)||0
  picker.selectedIndex=id;status()
 }
 picker.onchange=()=>{id=picker.selectedIndex;changed=true;save()}
 addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 const dialog=document.createElement('dialog')
 dialog.style.cssText='background:#101819;color:#ebfaf5;padding:24px;border:1px solid #425650;border-radius:16px;width:min(340px,82vw);font:16px system-ui'
 document.body.append(dialog)
 const title=document.createElement('strong'),close=document.createElement('button')
 title.textContent='GARAŽAS';close.textContent='Grįžti';close.style.cssText='border:0;background:#69eac5;color:#142222;padding:10px 24px;border-radius:8px;font-weight:bold'
 close.onclick=()=>dialog.close()
 const open=document.createElement('button')
 open.textContent='G';open.title='Garažas · sustokite ir spauskite G';open.setAttribute('aria-label','Garažas')
 open.style.cssText='position:fixed;left:12px;top:44%;z-index:45;border:1px solid #ffffff55;background:#101918bc;color:#defaf2;font:bold 15px system-ui;border-radius:50%;width:38px;height:38px;pointer-events:auto'
 open.hidden=true;document.body.append(open)
 open.onclick=()=>{
  if(!key||!driving||tour||!car||Math.abs(car.v)>.3||panels.paused||entry.flying||dialog.open)return
  keys={};status();dialog.append(title,picker,line,document.createElement('hr'),close);dialog.showModal()
 }
 addEventListener('keydown',e=>{
  if(dialog.open){e.stopImmediatePropagation();if(e.code==='KeyG')dialog.close();return}
  if(e.code==='KeyG'&&!e.repeat&&$('gate').hidden&&!e.ctrlKey&&!e.altKey)open.click()
 },true)
 function mount(T,obj){
  const original=obj.children.slice(),alt=[]
  for(const i of [2,3]){
   const [data,idx]=fleetData[i],m=model303(T)
   for(let j=0;j<data.length;j+=5)m.vertex(data[j+2]*(i===2?.00108:.00094),data[j+1]*(i===2?.00089:.00082),-data[j]*(i===2?.00094:.00072),carPalette[(data[j+4]>>9)*16+(data[j+3]>>12)])
   m.idx.push(...idx)
   const part=new T.Mesh(m.build(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
   part.castShadow=true;part.visible=false;obj.add(part);alt.push(part)
  }
  const audi=sportback331(T);obj.add(audi);alt.push(audi)
  obj.traverse(n=>{if(n.isMesh&&!n.material.transparent){n.castShadow=true;n.receiveShadow=true}})
  const previous=new WeakMap()
  return (node,index)=>{
   if(index===previous.get(node))return
   for(let j=0;j<original.length;j++)node.children[j].visible=index===0
   for(let i=0;i<alt.length;i++)node.children[original.length+i].visible=index===i+1
   previous.set(node,index)
  }
 }
 function update(b){
  open.hidden=!key||tour||!driving||Math.abs(b.v)>.3||panels.paused||entry.flying
  b.handling=cars[id][2]
  if(!key||tour||!driving)return
  if(active!==b){active=b;last=b.dist}
  const d=b.dist-last;last=b.dist
  if(d>0&&d<25){meters+=d;best=Math.max(best,Math.round(Math.abs(b.v)*3.6));changed=true}
  if(performance.now()-stamp>5000){stamp=performance.now();save()}
 }
 function reset(){
  save();key='';changed=false;active=null;id=meters=best=0
  if(dialog.open)dialog.close()
  open.hidden=true;picker.selectedIndex=0;status()
 }
 return {reset,get id(){return id},mount,update,load,open}
})()