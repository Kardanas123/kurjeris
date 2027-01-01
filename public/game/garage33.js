// Known parameters per car. `layout` is the drivetrain the handling model reads
// (fwd/rwd/awd), `grip` scales the tyre budget and the rest are mass/power figures.
const garageCars=[
 ['Prius','Hibridas',handling297],
 ['Sprint','Kompaktiškas',{mass:1140,power:134000,force:5620,maxSpeed:203/3.6,wheelbase:2.45,layout:'fwd'}],
 ['Atlas','Visureigis',{mass:1910,power:166000,force:6570,maxSpeed:188/3.6,wheelbase:2.94,layout:'awd',grip:.97}],
 ['Audi A3','Sportback',{mass:1435,power:185000,force:7320,maxSpeed:240/3.6,wheelbase:2.63,layout:'fwd',grip:1.03}],
 ['Vėtra GT','Sportinis kupė',{mass:1260,power:205000,force:7690,maxSpeed:238/3.6,wheelbase:2.58,layout:'awd',grip:1.06,dryLateralGrip:1.24,dryRearGrip:1.12,steerRate:1.12,steerAngle:.6,brakeScale:1.06,gripAssist:5,steerKick:1.4,handBrake:2.8,handBrakeDrive:.5,handBrakeRamp:.12,steerSpeed:.0035,steerSpeedHigh:.001}],
 ['Šilas R','K20 hečbekas',silasHandling]
]
const garage33=(()=>{
 const cars=garageCars
 let id=0,previousCar=0
 function load(accountId){
  reset()
  try{
   const saved=JSON.parse(localStorage.getItem('pv33:account:'+accountId))
   if([1,2,3].includes(saved?.id))id=saved.id
  }catch{}
 }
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
  const previous=new WeakMap(),customCars=new WeakMap()
  const retryAt={4:0,5:0}
 return (node,index,distance=0,steer=0,spin=0,rearDistance=distance)=>{
   let skins=customCars.get(node)
   if(!skins){skins=new Map();customCars.set(node,skins)}
   let skin=skins.get(index)
   if((index===4||index===5)&&!skin){
    const asset=index===4?vetraModelAsset:silasModelAsset
    if(asset){
     const model=asset.model.clone(true)
     model.rotation.y=0
     skin={model,wheels:model.children.filter(part=>part.name.startsWith('Wheel_'))}
     skins.set(index,skin);node.add(model)
    }else if(performance.now()>=retryAt[index]){
     retryAt[index]=performance.now()+5000
     const prepare=index===4?prepareVetraModel:prepareSilasModel
     prepare(T).catch(error=>console.warn('Car model failed to load',error))
    }
   }
   const visible=(index===4||index===5)&&!skin?0:index
   if(visible!==previous.get(node)){
    for(let j=0;j<original.length;j++)node.children[j].visible=visible===0
    for(let i=0;i<alt.length;i++)node.children[original.length+i].visible=visible===i+1
    for(const [id,entry] of skins)entry.model.visible=id===visible
    previous.set(node,visible)
   }
   if(skin)for(const wheel of skin.wheels){
    const side=Math.sign(wheel.position.z),front=wheel.position.x>0
    const radius=index===5?silasHandling.wheelRadius:.33
    const drive=DRIVE_LAYOUT[cars[index][2].layout]
    const roll=(front?distance:rearDistance)/radius+(drive[front?0:1]?spin:0)
    wheel.rotation.set(0,(side>0?Math.PI:0)-(front?steer:0),-side*roll,'YXZ')
   }
   return index===3?node.children[original.length+2]:null
  }
 }
 function update(b){
  const next=cars[id][2]
  if(b.handling!==next){
   b.gear=1;b.rpm=0;b.wheelspin=0;b.burnAngle=0
   b.handling=next
  }
 }
 function toggleSpecial(index){
  if(id===index){id=previousCar;return}
  if(id<4)previousCar=id
  id=index
 }
 function reset(){id=0;previousCar=0}
 return {reset,toggleSpecial,get id(){return id},mount,update,load}
})()

const vehicle56={
 color:0x777b86,mode:'auto',
 lit(){return this.mode==='on'||this.mode==='auto'&&(env.night>.16||env.wet>.45)},
 flags(){return +this.lit()+2*Number(!!car?.brake56)}
}
addEventListener('cityReady35',()=>{
 const panel=$('options29')
 if(!panel)return
 const row=document.createElement('div')
 row.innerHTML='<label>Kėbulas <input type="color" value="#777b86"></label> <label>Žibintai <select><option value="auto">Auto</option><option value="on">Įjungti</option><option value="off">Dienos</option></select></label>'
 panel.append(row)
 const picker=row.querySelector('input'),mode=row.querySelector('select')
 picker.oninput=()=>vehicle56.color=parseInt(picker.value.slice(1),16)
 mode.onchange=()=>vehicle56.mode=mode.value
})
