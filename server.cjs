const {garageCars}=require('./public/game/vehicles/vehicle-data.js')
const delta34=require('./public/game/network/state-codec.js')
const garageModels = new Set(garageCars.slice(4).map(([, , tune]) => '/game/models/' + tune.modelRef))
const gameCode = /^\/game\/(?:[\w-]+\/){1,2}[\w.-]+\.(?:js|css)$/
const http = require('node:http')
const fs = require('node:fs')
const {WebSocketServer} = require('ws')
const createAccounts = require('./server/accounts/index.cjs')
const createOrders = require('./server/orders/index.cjs')

function createServer(accounts = createAccounts(), ordersOptions = {}){
  const server = http.createServer((req,res)=>{
    const path = req.url.split('?')[0]
    if(path.startsWith('/api/'))return accounts.route(req,res,path,disconnect)
    if(path==='/radijas.mp3'){
      const mp3=__dirname+'/public/game/sounds/radijas.mp3'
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
        stream.once('open',()=>{res.writeHead(range?206:200,headers);let timer
          res.on('close',()=>clearTimeout(timer))
          // Limit read-ahead on long radio files after a 256 KiB startup buffer.
          stream.on('data',chunk=>{
            const ready=res.write(chunk)
            if(!ready||stream.bytesRead>262144){
              stream.pause()
              const resume=()=>{timer=setTimeout(()=>stream.resume(),stream.bytesRead>262144?chunk.length/80:0)}
              if(ready)resume();else res.once('drain',resume)
            }
          })
          stream.on('end',()=>res.end())})
      })
    }
    const file = path==='/' ? '/index.html' : path
    const pnvz=/^\/data\/pnvz\/(?:map\/(?:index|r_-?\d+_\d+)|houses|props|shared|m_-?\d+_-?\d+)\.gz$/.test(file)
    const mapTexture=/^\/data\/pnvz\/map\/[a-z]+\.(?:png|webp)$/.test(file)
    const pedestrian=/^\/game\/models\/pedestrians\/ped\d{2}_[mf]_[a-z]+\.glb$/.test(file)
    const sound=/^\/game\/sounds\/[\w.-]+\.wav$/.test(file)||file==='/game/sounds/syncIntro.mp3'
    const image=file==='/game/images/syncIntro.png'||file==='/game/images/radio.avif'||
      /^\/game\/models\/previews\/[\w-]+\.webp$/.test(file)
    const standalone=['/game/models/Kniaudiskiu75.glb','/data/panevezys_city.json',
      '/data/katedros-ortofoto.json','/game/kurjeris.webmanifest','/index.html'].includes(file)
    if(file!=="/game/models/zaidejas.glb"&&!pnvz&&!mapTexture&&!pedestrian&&!sound&&!image&&!standalone&&!garageModels.has(file)&&!gameCode.test(file))
      return res.writeHead(404).end()
    const types={mp3:'audio/mpeg',png:'image/png',webp:'image/webp',glb:'model/gltf-binary',json:'application/json',webmanifest:'application/manifest+json',js:'text/javascript',html:'text/html',css:'text/css',avif:'image/avif',wav:'audio/wav'}
    if(file==='/index.html'){
      // Version local assets independently so deploying a HUD change keeps the map cached.
      return fs.readFile(__dirname+'/public/index.html','utf8',(err,html)=>{
        if(err)return res.writeHead(500).end()
        const page=html.replace(/"(game\/[^"?]+)(?:\?[^"]*)?"/g,(src,name)=>{
          if(!gameCode.test('/'+name))return src
          const s=fs.statSync(__dirname+'/public/'+name,{throwIfNoEntry:false})
          return s?'"'+name+'?rev='+s.size+'-'+s.mtimeMs+'"':src
        })
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}).end(page)
      })
    }
    const source=__dirname+'/public'+file
    {
      const stat=fs.statSync(source,{throwIfNoEntry:false})
      if(!stat?.isFile())return res.writeHead(404).end()
      const etag='"'+stat.size+'-'+stat.mtimeMs+'"'
      res.setHeader('ETag',etag)
      const versioned=req.url===file+'?rev='+stat.size+'-'+stat.mtimeMs
      res.setHeader('Cache-Control',versioned?'private, max-age=31536000, immutable':'private, no-cache')
      if(req.headers['if-none-match']===etag)return res.writeHead(304).end()
    }
    if(pnvz)res.setHeader('Content-Encoding','gzip')
    res.setHeader('Content-Type',pnvz?'application/octet-stream':types[file.split('.').pop()])
    fs.createReadStream(source).on('error',()=>res.writeHead(404).end()).pipe(res)
  })
  server.requestTimeout=15000
  server.headersTimeout=10000
  const hub = new WebSocketServer({noServer:true,maxPayload:256})
  const capacity=32
  let pendingUpgrades=0
  function disconnect(key){
    if(!key)return
    for(const ws of hub.clients){
      if(ws.sessionKey!==key)continue
      ws.pos=null
      ws.close(4001,'Session ended')
    }
  }
  function reject(socket,status){
    socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  }
  server.on('upgrade',async(req,socket,head)=>{
    socket.on('error',()=>socket.destroy())
    if(req.url!=='/ws'||req.headers.origin!==accounts.origin)return reject(socket,'403 Forbidden')
    if(hub.clients.size+pendingUpgrades>=capacity)return reject(socket,'503 Service Unavailable')
    pendingUpgrades++
    try{
      const session=await accounts.authenticate(req)
      if(socket.destroyed)return
      if(!session)return reject(socket,'401 Unauthorized')
      hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws,session))
    }catch{
      if(!socket.destroyed)reject(socket,'503 Service Unavailable')
    }finally{
      pendingUpgrades--
    }
  })
  const world=require('./server/world/index.cjs')(hub)
  const orders=createOrders({hub,accounts,...ordersOptions})
  // Kiekvienai naujai administratoriaus komandai serveris prieš vykdymą turi
  // patikrinti DB, ar sesija galioja, paskyra neužblokuota ir is_admin = true.
  // Meniu matomumas ir ws.player.isAdmin skirti sąsajai. Sėkmingą veiksmą
  // įrašyk į admin_logs; setWorld patikros ir audito pavyzdys yra logWorldChange.
  async function adminCommand(ws,command){
    const {minutes,weather}=command||{}
    if(!Number.isInteger(minutes)||minutes<0||minutes>=1440||
      !Number.isInteger(weather)||weather<0||weather>4||ws.adminPending){
      if(ws.readyState===1)ws.send(JSON.stringify({saved:false}))
      return
    }
    ws.adminPending=true
    let ok=false
    try{
      ok=await accounts.logWorldChange(ws.sessionKey,{minutes,weather})
      if(ok)world.setWorld(minutes,weather)
    }catch{
      console.error('Could not authorize or log set_world')
    }finally{
      ws.adminPending=false
    }
    if(ws.readyState===1)ws.send(JSON.stringify({saved:ok}))
  }
  const chase=require('./server/police/pursuit.cjs')(require('./scripts/build-roads.cjs'))
  async function chaseAll(ws){
    const reply=status=>{if(ws.readyState===1)ws.send(JSON.stringify({chaseStatus:status}))}
    if(ws.adminPending)return reply('busy')
    ws.adminPending=true
    try{
      const drivers=[...hub.clients].filter(s=>s.readyState===1&&s.pos&&Date.now()-s.last<2500)
      if(!await accounts.logPursuit(ws.sessionKey,{drivers:drivers.length}))return reply('denied')
      if(ws.readyState!==1)return
      reply(chase.begin(drivers,Date.now())?'started':'empty')
    }catch{reply('error')}finally{ws.adminPending=false}
  }
  async function summonVetra(ws){
    const reply=status=>{
      if(ws.readyState===1)ws.send(JSON.stringify({vetraResult:status}))
    }
    if(ws.adminPending)return reply('busy')
    if(!ws.pos)return reply('offline')
    ws.adminPending=true
    try{
      const [x,y]=ws.pos
      if(!await accounts.logVetraRequest(ws.sessionKey,{x,y}))return reply('denied')
      if(ws.readyState!==1||!ws.pos)return reply('offline')
      reply(world.summonVetra(ws))
    }catch{
      reply('error')
    }finally{
      ws.adminPending=false
    }
  }
  function leaveDriver(ws){
    const owner=ws.drive
    if(!owner)return
    owner.guest=null;ws.drive=null
    if(owner.pos){
      owner.pos[3]=0
      if(owner.readyState===1)owner.send(JSON.stringify({parked:owner.pos.slice(0,3)}))
    }
    if(ws.readyState===1)ws.send(JSON.stringify({driver:0}))
  }
  function driverRequest(ws,id){
    if(!id)return leaveDriver(ws)
    const owner=[...hub.clients].find(peer=>peer.id===id)
    const reject=reason=>ws.send(JSON.stringify({driver:0,reason}))
    if(!owner?.shared)return reject('Automobilis užrakintas')
    if(!ws.walker||ws.walker[4]!==1||ws.seat||ws.drive||owner===ws||
       !owner.pos||owner.readyState!==1||Date.now()-owner.last>2500||
       !owner.walker||owner.guest||Math.abs(owner.pos[3])>.45||
       (!owner.seat&&!owner.drive&&owner.walker[4]!==1))return reject('Vairuotojo vieta užimta')
    const [x,y,a]=owner.pos,r=garageCars[owner.vehicle??0][2].widthM/2+.83
    const dx=ws.walker[0]-x,dy=ws.walker[1]-y
    if(Math.hypot(dx*Math.cos(a)+dy*Math.sin(a)+.18,dy*Math.cos(a)-dx*Math.sin(a)+r)>1.85||
       dy*Math.cos(a)-dx*Math.sin(a)>-r+.7)return reject('Prieik prie vairuotojo durelių')
    owner.guest=ws;ws.drive=owner;ws.driveAt=Date.now()
    ws.send(JSON.stringify({driver:id}))
  }
  function passengerRequest(ws,id){
    const target=[...hub.clients].find(peer=>peer.id===id)
    const reject=()=>ws.send(JSON.stringify({passenger:0}))
    if(!id){ws.seat=null;return}
    if(!ws.walker||ws.walker[4]!==1||ws.seat||ws.drive||!target?.pos||target.readyState!==1||
       Date.now()-target.last>2500||Math.abs(target.pos[3])>.45)return reject()
    for(const rider of hub.clients)if(rider.seat===target)return reject()
    const [x,y,a]=target.pos,r=garageCars[target.vehicle??0][2].widthM/2+.83
    const dx=ws.walker[0]-x,dz=ws.walker[1]-y
    const forward=dx*Math.cos(a)+dz*Math.sin(a),right=dz*Math.cos(a)-dx*Math.sin(a)
    if(right<r-.7||Math.hypot(forward+.18,right-r)>2.1)return reject()
    ws.seat=target
    ws.send(JSON.stringify({passenger:id}))
  }
  let next=0
  hub.on('connection',(ws,session)=>{
    ws.sessionKey=session.key
    ws.player=session.player
    ws.id=++next
    ws.budget=40
    ws.last=Date.now()
    ws.send(JSON.stringify({id:ws.id,player:ws.player,fast55:true,visual56:true,walking:true}))
    orders.join(ws)
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{leaveDriver(ws);if(ws.guest)leaveDriver(ws.guest);orders.leave(ws)})
    ws.on('message',(data,binary)=>{
      if(ws.readyState!==1)return
      if(binary||--ws.budget<0)return ws.terminate()
      let p
      try{p=JSON.parse(data.toString())}catch{return ws.terminate()}
      if(p&&typeof p==='object'&&Object.hasOwn(p,'setWorld')){
        void adminCommand(ws,p.setWorld)
        return
      }
      if(typeof p?.shareVehicle==='boolean'){
        ws.shared=p.shareVehicle
        if(!ws.shared&&ws.guest)leaveDriver(ws.guest)
        ws.send(JSON.stringify({shareVehicle:ws.shared}))
        return
      }
      if(Number.isSafeInteger(p?.driver)){driverRequest(ws,p.driver);return}
      if(Number.isSafeInteger(p?.passenger)){passengerRequest(ws,p.passenger);return}
      if(p?.chaseAll===true){void chaseAll(ws);return}
      if(p?.summonVetra===true){
        void summonVetra(ws)
        return
      }
      if(p?.driveVetra===true){
        // Compatibility with older admin panels.
        ws.send(JSON.stringify({vetraDrive:!!ws.pos}))
        return
      }
      if(Number.isSafeInteger(p?.ping55)){
        const now=Date.now()
        if(now-(ws.pongAt||0)>=750){ws.pongAt=now;ws.send(JSON.stringify({pong55:p.ping55}))}
        return
      }
      if(p?.delta34===true){ws.codec??=delta34();ws.contacts=p.contacts===true;return}
      if(p&&typeof p==='object'&&p.order){void orders.command(ws,p.order);return}
      if(world.command(ws,p))return
      // Keep the parked vehicle position for traffic, police and order logic.
      let walker=null,roll=0,control=null
      if(Array.isArray(p)&&p.length===9){
        walker=p.pop()
        if(Array.isArray(walker)&&walker.length===6){
          const extra=walker.pop()
          if(Array.isArray(extra))control=extra
          else if(Number.isFinite(extra)&&extra>=0&&extra<=1)roll=extra
          else return ws.terminate()
        }
        if(!Array.isArray(walker)||walker.length!==5||!walker.every(Number.isFinite)||
           Math.abs(walker[0])>8400||Math.abs(walker[1])>5100||Math.abs(walker[2])>3.142||
           walker[3]<0||walker[3]>4.81||walker[4]<0||walker[4]>1||p[3]!==0)return ws.terminate()
      }
      if(Array.isArray(p)&&p.length===8){
        const flags=p.pop(),color=p.pop()
        if(!Number.isInteger(flags)||flags<0||flags>3||!Number.isInteger(color)||color<0||color>0xffffff)return ws.terminate()
        ws.flags56=flags;ws.color56=color
      }
      if(Array.isArray(p)&&p.length===6){
        const vehicle=p.pop()
        if(!Number.isInteger(vehicle)||vehicle<0||vehicle>=garageCars.length)return ws.terminate()
        if(!ws.guest)ws.vehicle=vehicle
      }
      if(p!==null && (!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite)||
         Math.max(Math.abs(p[0]),Math.abs(p[1]))>50000||Math.abs(p[2])>1e5||
         Math.abs(p[3])>100||![-1,0,1].includes(p[4])))return ws.terminate()
      if(ws.drive&&!walker)leaveDriver(ws)
      if(ws.guest&&!walker)leaveDriver(ws.guest)
      if(ws.guest)p=ws.pos
      if(!chase.accept(ws,p,Date.now()))return
      if(ws.drive&&control&&walker[4]===0){
        const owner=ws.drive,now=Date.now()
        if(control.length!==4||!control.every(Number.isFinite)||Math.abs(control[0])>8400||
           Math.abs(control[1])>5100||Math.abs(control[2])>1e5||Math.abs(control[3])>100||
           Math.hypot(control[0]-owner.pos[0],control[1]-owner.pos[1])>3+Math.min(1,(now-ws.driveAt)/1000)*100||
           !chase.accept(owner,[...control,0],now))return leaveDriver(ws)
        owner.pos=[...control,0];ws.driveAt=now
      }
      ws.roll=roll
      if(ws.pos&&Date.now()-ws.last<250){ws.recent=ws.pos;ws.recentAt=ws.last}
      if(!walker)ws.seat=null
      ws.walker=walker
      ws.pos=p
      ws.last=Date.now()
    })
  })
  const collide=require("./server/physics/contact.cjs")()
  let simulate=true,chaseTime=Date.now()
  const timer=setInterval(()=>{
    const players=[]
    for(const ws of hub.clients){
      ws.budget=Math.min(40,ws.budget+1.25)
      if(ws.drive&&(Date.now()-ws.last>2500||Date.now()-ws.drive.last>2500))leaveDriver(ws)
      if(ws.seat&&(!ws.seat.pos||ws.seat.readyState!==1||Date.now()-ws.seat.last>2500||Date.now()-ws.last>2500)){
        ws.seat=null
        if(ws.readyState===1)ws.send(JSON.stringify({passenger:0}))
      }
      const age=Date.now()-ws.last
      if(age>12000)ws.terminate()
      else if(ws.readyState===1&&ws.pos&&age<2500){
        const row=[ws.id,...ws.pos,ws.player.nickname,ws.vehicle??0]
        if(ws.color56!==undefined||ws.shared)row.push(ws.color56??0x777b86,ws.flags56??0)
        if(ws.walker){
          const seat=ws.drive?-ws.drive.id:ws.seat?.id
          row.push(ws.roll?[...ws.walker,seat??null,ws.roll]:seat?[...ws.walker,seat]:ws.walker)
        }
        if(ws.shared){if(!ws.walker)row.push(null);row.push(true)}
        players.push(row)
      }
    }
    // Deliver changed player positions between the 60 ms physics ticks.
    if(simulate){
      const now=Date.now()
      collide(hub.clients,now)
      chase.tick(hub.clients,now,Math.max(0,Math.min(.14,(now-chaseTime)/1000)))
      chaseTime=now
    }
    const snapshot=simulate?world.tick(players):null
    simulate=!simulate
    if(!snapshot&&players.length<2)return
    const roster=JSON.stringify(players)
    for(const ws of hub.clients)if(ws.readyState===1&&ws.bufferedAmount<8192){
      if(!snapshot&&ws.lastRoster===roster)continue
      const packet=snapshot?snapshot(ws):{}
      if(snapshot)chase.packet(ws,packet)
      if(!ws.radioAt||Date.now()-ws.radioAt>=10000)packet.radioMs=ws.radioAt=Date.now()
      if(ws.lastRoster!==roster||Date.now()-ws.rosterTime>=1000){
        packet.players=players;ws.lastRoster=roster;ws.rosterTime=Date.now()
      }
      if(ws.codec){
        ws.codec.pack(packet)
        if(packet.state){
          const now=Date.now()
          if(now-ws.skyAt<240&&packet.state.bolt===ws.bolt)delete packet.state
          else{ws.skyAt=now;ws.bolt=packet.state.bolt}
        }
        for(const k of ['tows','patrols'])if(packet[k]){
          const next=JSON.stringify(packet[k])
          if(ws[k]===next)delete packet[k]
          else ws[k]=next
        }
      }
      if(Object.values(packet).some(Boolean))ws.send(JSON.stringify(packet))
    }
  }, 30)
  let checking=false
  const recheck=setInterval(async()=>{
    if(checking)return
    checking=true
    const clients=[...hub.clients].filter(ws=>ws.readyState===1)
    try{
      const sessions=await accounts.activeSessions([...new Set(clients.map(ws=>ws.sessionKey))])
      for(const ws of clients){
        if(ws.readyState!==1)continue
        const player=sessions.get(ws.sessionKey)
        if(!player){disconnect(ws.sessionKey);continue}
        if(player.isAdmin!==ws.player.isAdmin||player.nickname!==ws.player.nickname){
          ws.player=player
          ws.send(JSON.stringify({player}))
        }
      }
    }catch{
      for(const ws of clients)if(ws.readyState===1)ws.close(1013,'Session check unavailable')
    }finally{
      checking=false
    }
  },15000)
  const cleanup=setInterval(purgeSessions,3600000)
  function purgeSessions(){
    accounts.cleanSessions().catch(()=>console.error('Could not clean expired sessions'))
  }
  server.once('listening',purgeSessions)
  server.on('close',()=>{
    clearInterval(timer)
    clearInterval(recheck)
    clearInterval(cleanup)
    orders.close()
    for(const ws of hub.clients)ws.terminate()
    hub.close()
    accounts.close().catch(()=>console.error('Could not close PostgreSQL pool'))
  })
  return server
}
module.exports=createServer
if(require.main===module){
  if(!process.env.DATABASE_URL){
    console.error('Set DATABASE_URL before starting the server.')
    process.exitCode=1
  }else{
    createServer().listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787'))
  }
}
