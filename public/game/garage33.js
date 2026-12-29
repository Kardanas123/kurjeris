const garage33=(()=>{
 const cars=[
  ['Prius','Hibridas',handling297],
  ['Sprint','Kompaktiškas',{mass:1140,power:134000,force:5620,maxSpeed:203/3.6,wheelbase:2.45}],
  ['Atlas','Visureigis',{mass:1910,power:166000,force:6570,maxSpeed:188/3.6,wheelbase:2.94}],
  ['Audi A3','Sportback',{mass:1435,power:185000,force:7320,maxSpeed:240/3.6,wheelbase:2.63}]
 ]
 let id=0
 function load(accountId){
  id=0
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
  const previous=new WeakMap()
  return (node,index)=>{
   if(index===previous.get(node))return
   for(let j=0;j<original.length;j++)node.children[j].visible=index===0
   for(let i=0;i<alt.length;i++)node.children[original.length+i].visible=index===i+1
   previous.set(node,index)
  }
 }
 function update(b){b.handling=cars[id][2]}
 function reset(){id=0}
 return {reset,get id(){return id},mount,update,load}
})()

const vehicle56={
 color:0x777b86,mode:'auto',
 lit(){return this.mode==='on'||this.mode==='auto'&&(env.night>.16||env.wet>.45)},
 flags(){return +this.lit()+2*Number(!!car?.brake56)}
}
addEventListener('load',()=>{
 const panel=$('options29')
 if(!panel)return
 const row=document.createElement('div')
 row.innerHTML='<label>Kėbulas <input type="color" value="#777b86"></label> <label>Žibintai <select><option value="auto">Auto</option><option value="on">Įjungti</option><option value="off">Dienos</option></select></label>'
 panel.append(row)
 const picker=row.querySelector('input'),mode=row.querySelector('select')
 picker.oninput=()=>vehicle56.color=parseInt(picker.value.slice(1),16)
 mode.onchange=()=>vehicle56.mode=mode.value
})
