// Static details, shared by all clients. Only upload instances on area changes.
const compact32=matchMedia('(pointer:coarse)').matches
function wear32(g,o){
 if(o.k==='s'||o.ring||o.length<22)return
 g.save()
 const rnd=seed18(1+Math.abs(Math.floor(o.a*71+o.b*91)))
 for(const s of o.segs){
  for(let d=11+rnd()*17;d<s.l-6;d+=24+rnd()*23){
   const x=s.x+s.dx*d,z=s.y+s.dy*d
   if(inJunction(x,z))continue
   g.save();g.translate(x,z);g.rotate(Math.atan2(s.dy,s.dx))
   g.translate(0,(rnd()-.5)*width309(o,s.start+d)*.66)
   if(rnd()<.42){
    g.fillStyle='#25242a40';g.fillRect(-1,-.54,2.4+rnd(),1.24)
    g.fillStyle='#99908739';g.fillRect(-.9,-.47,2.17,1.08)
   }
   g.beginPath();g.moveTo(-2,0)
   for(let j=1;j<=9;j++)g.lineTo(j*.44-2,rnd()*.48-.24)
   g.lineWidth=.085;g.strokeStyle='#19192087';g.stroke();g.restore()
  }
 }
 g.restore()
}