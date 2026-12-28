const http = require('node:http')
const fs = require('node:fs')
const {WebSocketServer} = require('ws')

function createServer(){
  const server = http.createServer((req,res)=>{
    const path = req.url.split('?')[0]
    if(path==='/radijas.mp3'){
      const mp3=__dirname+'/public/radijas.mp3'
      return fs.stat(mp3,(err,stat)=>{
        if(err||!stat.isFile()||!stat.size)return res.writeHead(404).end()
        const size=stat.size, range=req.headers.range
        let start=0,end=size-1
        const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'no-cache'}
        if(range){
          const m=/^bytes=([0-9]*)-([0-9]*)$/.exec(range)
          const invalid=()=>res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
          if(!m||(!m[1]&&!m[2]))return invalid()
          if(!m[1])start=Math.max(0,size-Number(m[2]))
          else{
            start=Number(m[1])
            if(m[2])end=Math.min(end,Number(m[2]))
          }
          if(start>end)return invalid()
          headers['Content-Range']='bytes '+start+'-'+end+'/'+size
        }
        headers['Content-Length']=end-start+1
        if(req.method==='HEAD')return res.writeHead(range?206:200,headers).end()
        const stream=fs.createReadStream(mp3,{start,end})
        stream.on('error',()=>res.headersSent?res.destroy():res.writeHead(404).end())
        res.on('close',()=>stream.destroy())
        stream.once('open',()=>{res.writeHead(range?206:200,headers);stream.pipe(res)})
      })
    }
    const file = path==='/' ? '/index.html' : path
    if(file!=='/index.html' && !/^\/game\/(textures\/)?[\w.-]+\.(js|css|avif)$/.test(file))
      return res.writeHead(404).end()
    const types={js:'text/javascript',html:'text/html',css:'text/css',avif:'image/avif'}
    res.setHeader('Content-Type',types[file.split('.').pop()])
    fs.createReadStream(__dirname+'/public'+file).on('error',()=>res.writeHead(404).end()).pipe(res)
  })
  const hub = new WebSocketServer({noServer:true,maxPayload:256})
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/ws'||hub.clients.size>=32||
      !['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin))
      return socket.destroy()
    hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws))
  })
  const world=require('./world29.cjs')(hub)
  let next=0
  hub.on('connection',ws=>{
    ws.id=++next
    ws.budget=40
    ws.last=Date.now()
    ws.send(JSON.stringify({id:ws.id}))
    ws.on('error',()=>ws.terminate())
    ws.on('message',(data,binary)=>{
      if(binary||--ws.budget<0)return ws.terminate()
      let p
      try{p=JSON.parse(data.toString())}catch{return ws.terminate()}
      if(world.command(ws,p))return
      if(typeof p?.admin==='string'){
        const now=Date.now(),ok=now>=(ws.retry||0)&&p.admin===process.env.MAP_PIN
        ws.authorized=ok;ws.retry=now+1200
        ws.send(JSON.stringify({admin:ok}));return
      }
      if(Array.isArray(p)&&p.length===6){
        const name=p.pop()
        if(typeof name!=='string'||!/^([\p{L}\p{N}_. -]){1,18}$/u.test(name)||!name.trim())return ws.terminate()
        ws.name=name.trim()
      }
      if(p!==null && (!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite)||
         Math.max(Math.abs(p[0]),Math.abs(p[1]))>50000||Math.abs(p[2])>1e5||
         Math.abs(p[3])>100||![-1,0,1].includes(p[4])))return ws.terminate()
      if(ws.pos&&Date.now()-ws.last<250){ws.recent=ws.pos;ws.recentAt=ws.last}
      ws.pos=p
      ws.last=Date.now()
    })
  })
  const timer=setInterval(()=>{
    const players=[]
    for(const ws of hub.clients){
      ws.budget=Math.min(40,ws.budget+2)
      const age=Date.now()-ws.last
      if(age>12000)ws.terminate()
      else if(ws.pos&&age<2500)players.push([ws.id,...ws.pos,ws.name||'Vairuotojas '+ws.id])
    }
    const snapshot=world.tick(players)
    for(const ws of hub.clients)if(ws.readyState===1&&ws.bufferedAmount<8192)ws.send(JSON.stringify({players,...snapshot(ws)}))
  }, 66)
  server.on('close',()=>clearInterval(timer))
  return server
}
module.exports=createServer
if(require.main===module)createServer().listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787'))
