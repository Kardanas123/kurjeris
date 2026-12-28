function metricsRecorder297(parent,reset,flush){
 const button=document.createElement('button')
 button.id='record297';button.type='button'
 button.style.cssText='width:auto;margin:6px 0;padding:7px 10px;font-size:12px;min-height:32px'
 parent.after(button)
 let session=null,start=0
 function label(){
  button.textContent=session?'■ Stop record metrics · '+Math.floor((performance.now()-start)/1000)+' s':'● Record metrics start'
  button.style.color=session?'#ff9b88':'#89f1cf'
  button.setAttribute('aria-pressed',String(!!session))
 }
 function sample(row){
  if(!session)return
  session.samples.push(row)
  if(parent.closest('dialog')?.open)label()
 }
 function summary(rows){
  const groups={}
  for(const mode of ['LIVE','MAP','AFK','3D']){
   const list=rows.filter(r=>r.mode===mode&&r.frames>0)
   if(!list.length)continue
   const sum=k=>list.reduce((v,r)=>v+r[k],0)
   const sorted=list.slice().sort((a,b)=>a.maxFrameMs-b.maxFrameMs)
   const worst=sorted.at(-1)
   groups[mode]={durationMs:sum('intervalMs'),avgFps:+(1000*sum('frames')/sum('intervalMs')).toFixed(1),
    framesOver33ms:sum('over33ms'),framesOver50ms:sum('over50ms'),worstFrameMs:worst.maxFrameMs,
    worstAtMs:worst.elapsedMs,peakQueue:Math.max(...list.map(r=>r.queue)),
    worstWindows:sorted.slice(-5).reverse().map(r=>r.elapsedMs)}
  }
  return groups
 }
 function finish(){
  if(!session)return
  const now=performance.now()
  flush(now)
  const report=session;session=null;label()
  report.durationMs=Math.round(now-start)
  report.summary=summary(report.samples)
  const blob=new Blob([JSON.stringify(report)],{type:'application/json'})
  const link=document.createElement('a')
  link.download='Panevezys-metrics-'+report.startedUTC.replace(/[:.]/g,'-')+'.json'
  link.href=URL.createObjectURL(blob)
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
 button.onclick=()=>{
  if(!entry.admin)return
  if(session)return finish()
  start=performance.now()
  session={version:'30.8',startedUTC:new Date().toISOString(),viewport:[innerWidth,innerHeight],devicePixelRatio,
   sampleIntervalMs:500,notes:'Window end times in ms. Mode and counters sampled at window end. MAP uses last loaded 3D counts. Network measures incoming WebSocket payloads. Hidden tabs excluded from frame statistics.',samples:[]}
  reset(start);label()
 }
 document.addEventListener('visibilitychange',()=>{
  if(!session)return
  const now=performance.now()
  if(document.hidden)flush(now)
  else reset(now)
 })
 label()
 return {get active(){return !!session},get start(){return start},sample,finish}
}
