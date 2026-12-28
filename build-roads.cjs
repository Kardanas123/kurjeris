const fs=require('fs'),root=__dirname+'/',path=root+'public/game/'
const read=n=>fs.readFileSync(path+n+'.js','utf8').replaceAll('\r',''),save=(file,s)=>fs.writeFileSync(root+file,s)
const part=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error(a+' '+b);return s.slice(i,j)}
const lanes=read('lanes'),base=read('streets'),traffic=read('traffic')
const boot="const types={},clip=(x,a,b)=>Math.max(a,Math.min(x,b)),tour=true,env={elapsed:0},activeWalkers=[]\nfor(let [k,n,p] of data){if(!'mrsh'.includes(k))continue;let x=p.map(t=>t[0]),y=p.map(t=>t[1]);(types[k]??=[]).push({k,n,p,a:Math.min(...x),b:Math.min(...y),d:Math.max(...x),e:Math.max(...y)})}\nfor(let [k,p,t] of extras){if(k==='road'||k==='building')lines.set(lineKey(p),t);if(k==='crossing'||k==='traffic_signals')signs.push({p,k})}\n"
const graph=new Function([read('roads'),read('city'),boot,part(base,'const routes=[]','function closest'),`
const cells=new Map(),cell=(x,y)=>Math.floor(x/50)*10000+Math.floor(y/50)
for(const o of routes)for(let x=Math.floor((o.a-7)/50);x<=Math.floor((o.d+7)/50);x++)for(let y=Math.floor((o.b-7)/50);y<=Math.floor((o.e+7)/50);y++){
 const k=x*10000+y;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)
}
function mainRoad18(){return false}
`,part(base,'function closest','function streets('),lanes,part(traffic,'const crossings17','const parkedBays'),"const lightSites=junctionSignals()",read('roadside').split('\n')[1],`
const paths=[]
for(const p of signs){
 if(p.k!=='crossing'||!p.link)continue
 const [u,v]=p.p,{o,s}=p.link
 if(o.k==='s'||u>445&&u<480&&v> -100&&v<275)continue
 paths.push({u,v,o,s})
}
for(const [u,v] of [[463.7,203.4],[461.7,-39]]){const link=closest(u,v);if(link)paths.push({u,v,...link})}
return {roads:routes.filter(o=>o.k!=='s'&&o.width>=3&&!/^(private|no)$/.test(o.t.access)&&!/construction|pedestrian|steps|track/.test(o.t.highway)).map(o=>{
 const sets={}
 for(const d of o.direction?[o.direction]:[-1,1]){
 const s=laneSet(o,d)
 sets[d]={count:s.count,list:s.list,offsets:s.list.map((_,i)=>s.offset(i)),tracks:[0,1].map(i=>s.offset(s.through[i]??s.lane))}
 }
 return {width:o.width,taper:o.taper,p:o.p,n:o.n,a:o.a,k:o.k,ring:!!o.ring,direction:o.direction,sets,limit:roadLimit(o)/3.6}
}),lights:[...signalGaps],paths:paths.map(({u,v,o,s})=>[u,v,s.dx,s.dy,o.width/2+.92,lightSites.some(l=>Math.hypot(l.p[0]-u,l.p[1]-v)<27)])}
`].join('\n'))()
save('roads29.json',JSON.stringify(graph))
