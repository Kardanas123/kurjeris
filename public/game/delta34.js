// One cache per ordered WebSocket connection. Never advance on dropped sends.
function delta34(){
 const groups={players:new Map(),npcs:new Map()}
 function pack(packet){
  for(const [key,cache] of Object.entries(groups)){
   const rows=packet[key]
   if(!rows)continue
   const keep=new Set(),changes=[]
   for(const row of rows){
    const id=row[0],old=cache.get(id)
    keep.add(id)
    if(!old||row.length!==old.length)changes.push([id,-1,...row.slice(1)])
    else{
     let mask=0,values=[]
     for(let i=1;i<row.length;i++){
      if(row[i]===old[i]||typeof row[i]==='object'&&JSON.stringify(row[i])===JSON.stringify(old[i]))continue
      mask|=1<<i;values.push(row[i])
     }
     if(mask)changes.push([id,mask,...values])
    }
    cache.set(id,row)
   }
   for(const id of cache.keys())if(!keep.has(id)){cache.delete(id);changes.push([id,0])}
   delete packet[key]
   if(changes.length)packet[key+'D']=changes
  }
  return packet
 }
 function unpack(packet){
  for(const [key,cache] of Object.entries(groups)){
   if(packet[key]){cache.clear();for(const row of packet[key])cache.set(row[0],row)}
   const changes=packet[key+'D']
   if(!changes)continue
   for(const [id,mask,...values] of changes){
    if(!mask)cache.delete(id)
    else if(mask===-1)cache.set(id,[id,...values])
    else{
     const row=cache.get(id)
     for(let i=1,j=0;i<row.length;i++)if(mask&(1<<i))row[i]=values[j++]
    }
   }
   packet[key]=Array.from(cache.values())
  }
  return packet
 }
 return {pack,unpack}
}
if(typeof module!=='undefined')module.exports=delta34
