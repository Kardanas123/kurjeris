// Fillets between consecutive arms at street junctions.
const fillets331=new Map()
for(const road of routes)if(road.k!=='s'&&!road.ring)for(const s of road.segs)for(const sign of [1,-1]){
 const end=sign===1?0:s.l,x=Math.round(10*(s.x+s.dx*end))/10,z=Math.round(10*(s.y+s.dy*end))/10
 const id=x+','+z
 if(crossings17.get(id)?.n<3||!crossings17.has(id)||s.l<4||x>435&&x<485&&z>-32&&z<204)continue
 if(!fillets331.has(id))fillets331.set(id,[])
 fillets331.get(id).push({x,z,a:Math.atan2(s.dy*sign,s.dx*sign),w:road.width/2,l:s.l})
}
for(const v of fillets331.values())v.sort((a,b)=>a.a-b.a)
function curves331(g,local,asphalt,paving){
 const seen=new Set()
 g.save();g.lineWidth=.2;g.strokeStyle='#d9d4c6';g.lineCap='round'
 for(const o of local)if(o.k!=='s')for(const pt of o.p){
  const v=fillets331.get(pt.join())
  if(!v||seen.has(v)||v.length<3)continue
  seen.add(v)
  v.forEach(({x,z,a,w,l},i)=>{
   const other=v[(i+1)%v.length],b=(other.a-a+Math.PI*2)%(Math.PI*2)
   if(b<.72||b>2.65)return
   const c=Math.cos(b),s=Math.sin(b),d=(other.w+w*c)/s,t=(w+other.w*c)/s
   if(Math.min(d,t)<0||Math.max(d,t)>1.65*Math.max(w,other.w))return
   const r=Math.min(5.2,.95*Math.min(w,other.w)+1,l*.49-d,other.l*.49-t)
   if(r<1)return
   const u=x+d*Math.cos(a)-w*Math.sin(a),y=z+d*Math.sin(a)+w*Math.cos(a)
   const ax=Math.cos(a)*r,ay=Math.sin(a)*r,bx=Math.cos(other.a)*r,by=Math.sin(other.a)*r
   g.beginPath();g.moveTo(u+ax,y+ay);g.quadraticCurveTo(u,y,u+bx,y+by);g.stroke()
   g.lineTo(u,y);g.closePath();g.fillStyle=asphalt;g.fill()
  })
 }
 g.restore()
}
function stops331(T,batch){
 const m=model303(T),[pts,idx]=stop331
 for(const [x,y,z] of pts)m.vertex(x,y,z,y>2.53?0x215458:y<.72?0x93664a:0x70969a)
 m.idx.push(...idx)
 return batch(m.build(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),20)
}
function light331(day,wet,twilight,flash){
 const e=env,storm=e.storm,gold=e.minutes<720?'255,188,100':'255,132,62'
 const coat=$('grade331'),sun=$('shafts331')
 coat.style.background='linear-gradient(145deg,rgba('+gold+','+(.04*day+.21*twilight)+'),transparent 86%),linear-gradient(rgba(105,122,134,'+wet*.08+'),rgba(24,56,110,'+(.04*wet+.13*(1-day))+')),radial-gradient(ellipse at 50% 46%,transparent 45%,rgba(16,12,24,.23))'
 const strength=clip((.065*day+.27*twilight)*(1-wet)*(1-e.cloud),0,.35)
 sun.style.opacity=strength
 sun.style.transform='translateX('+Math.round(Math.sin(env.elapsed*.13)*12)+'px) scaleX('+(e.minutes<720?1:-1)+')'
 $('bolt331').style.opacity=clip(flash*(.28+storm*.16),0,.42)
}
function dash331(b){
 const speed=Math.abs(b.v)*3.6
 const gear=b.v<-.2?'R':speed<1?'P':'D'
 if($('gear331').textContent!==gear)$('gear331').textContent=gear
 $('bar331').style.transform='scaleX('+clip(Math.abs(b.v)/(b.handling?.maxSpeed||61),0,1)+')'
 const symbol=env.storm>.4?'ϟ':env.wet>.15?'☂':env.mist>.35?'≋':env.cloud>.5?'☁':env.night>.6?'☾':'☀'
 if($('icon331').textContent!==symbol)$('icon331').textContent=symbol
}