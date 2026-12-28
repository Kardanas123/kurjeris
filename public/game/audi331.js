function sportback331(T){
 const car=new T.Group(),tint=new T.Color()
 const decode=v=>new Int16Array(Uint8Array.from(atob(v),c=>c.charCodeAt(0)).buffer)
 function section(wheel){
  const pos=[],nor=[],rgb=[],idx=[]
  for(const [j,raw,index] of audiData331){
   if((j>=31)!==wheel)continue
   const data=decode(raw),start=pos.length/3
   for(let i=0;i<data.length;i+=6){
    const x=data[i]/1e4,y=data[i+1]/1e4,z=data[i+2]/1e4
    pos.push(x,y,z);nor.push(data[i+3]/1e4,data[i+4]/1e4,data[i+5]/1e4)
    let color=j>=31?[0xb3b7be,0x67696e,0x343338,0x181a21][j-31]:
     j===22||j===2?0x233d52:j===17?0xa4131d:j===23||j===25?0xd4d8da:
     j>=18?0x727d87:j>=11?0x242731:
     x>1.65&&Math.abs(z)>.47&&y>.52?0xd5eefa:x< -1.65&&Math.abs(z)>.48?0xd92332:0x535961
    if(!wheel&&j>=4&&j<=10&&x>1.65&&Math.abs(z)>.47&&y>.52){
     color=y>.79||y<.668?0xd4eaff:Math.abs(z)>.73?0x546579:0x273440
     if(Math.abs(Math.abs(z)-.63)<.036)color=0xcbe9ff
    }
    if(!wheel&&x>2.12&&Math.abs(z)<.42&&y>.59&&y<.83&&j<11)color=0xc9d1da
    tint.setHex(color);rgb.push(tint.r,tint.g,tint.b)
   }
   for(const k of decode(index))idx.push(start+k)
  }
  const geo=new T.BufferGeometry()
  for(const [name,v] of [['position',pos],['normal',nor],['color',rgb]])geo.setAttribute(name,new T.Float32BufferAttribute(v,3))
  geo.setIndex(idx)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.36,side:T.DoubleSide}))
  m.castShadow=m.receiveShadow=true;return m
 }
 car.add(section(false))
 const wheel=section(true)
 for(const s of [-1,1])for(const x of [-1.4,1.365]){
  const m=wheel.clone();m.position.set(x,.324,s*.789);if(s>0)m.rotation.y=Math.PI
  car.add(m)
 }
 const chrome=new T.MeshStandardMaterial({color:0xe9f1fb,roughness:.21,metalness:.24})
 const ring=new T.TorusGeometry(.051,.008,6,24)
 for(let i=0;i<4;i++){
  const m=new T.Mesh(ring,chrome);m.rotation.y=Math.PI/2;m.position.set(2.281,.695,(i-1.5)*.084);car.add(m)
 }
 car.visible=false
 return car
}