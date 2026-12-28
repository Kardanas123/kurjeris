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
