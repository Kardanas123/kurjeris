const assert = require('node:assert/strict')
const {once} = require('node:events')
const {readFileSync} = require('node:fs')
const {resolve} = require('node:path')
const test = require('node:test')
const {PGlite} = require('@electric-sql/pglite')
const WebSocket = require('ws')
const createAccounts = require('../../server/accounts/index.cjs')
const createServer = require('../../server.cjs')

test('accounts, sessions, WebSocket identity and admin authorization', {timeout: 20000}, async t => {
  const postgres = new PGlite()
  await postgres.exec('CREATE ROLE anon; CREATE ROLE authenticated;')
  await postgres.exec(readFileSync(resolve(__dirname, '../../sql/001_accounts.sql'), 'utf8'))
  await postgres.exec("INSERT INTO kurjeris.players(nickname,nickname_key,password_hash) VALUES ('Old','old','test')")
  const migration = readFileSync(resolve(__dirname, '../../sql/002_balance.sql'), 'utf8')
  await postgres.exec(migration)
  assert.equal(Number((await postgres.query('SELECT balance_cents FROM kurjeris.players')).rows[0].balance_cents), 0)
  await postgres.exec("DELETE FROM kurjeris.players WHERE nickname_key='old'")
  const db = {
    async query(sql, params) {
      const result = await postgres.query(sql, params)
      return {...result, rowCount: result.affectedRows}
    },
    end: () => postgres.close()
  }
  const origin = 'https://game.example.test'
  const accounts = createAccounts({env: {PUBLIC_ORIGIN: origin}, db})
  const server = createServer(accounts)
  const sockets = new Set()
  t.after(async () => {
    for (const ws of sockets) ws.terminate()
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`

  const pilotResponse = await fetch(base + '/data/katedros-ortofoto.json')
  assert.equal(pilotResponse.status, 200)
  assert.equal(pilotResponse.headers.get('content-type'), 'application/json')
  const pilot = await pilotResponse.json()
  assert.equal(pilot.version, 1)
  assert.deepEqual(new Set(pilot.surfaces.map(surface => surface.kind)), new Set(['green', 'paved']))

  function api(path, body, cookie, callerOrigin = origin) {
    const headers = {origin: callerOrigin}
    if (cookie) headers.cookie = cookie
    if (body === undefined) return fetch(base + '/api/' + path, {headers})
    headers['content-type'] = 'application/json'
    return fetch(base + '/api/' + path, {method: 'POST', headers, body: JSON.stringify(body)})
  }
  function socket(cookie) {
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws', {
      origin, headers: cookie ? {cookie} : {}
    })
    sockets.add(ws)
    return ws
  }
  function message(ws, accept) {
    return new Promise((resolve, reject) => {
      function receive(raw) {
        const data = JSON.parse(raw)
        if (accept(data)) {
          ws.off('message', receive)
          ws.off('error', reject)
          resolve(data)
        }
      }
      ws.once('error', reject)
      ws.on('message', receive)
    })
  }
  function command(ws) {
    const reply = message(ws, data => 'saved' in data)
    ws.send(JSON.stringify({setWorld: {minutes: 720, weather: 2}}))
    return reply
  }

  function summon(ws) {
    const reply = message(ws, data => 'vetraResult' in data)
    ws.send(JSON.stringify({summonVetra: true}))
    return reply
  }

  function driveVetra(ws) {
    const reply = message(ws, data => 'vetraDrive' in data)
    ws.send(JSON.stringify({driveVetra: true}))
    return reply
  }

  const visitor = socket()
  const [, forbidden] = await once(visitor, 'unexpected-response')
  assert.equal(forbidden.statusCode, 401)
  forbidden.resume()
  visitor.on('error', () => {})

  const secret = 'test-123'
  const credentials = {nickname: 'Ąžuolas', password: secret, isAdmin: true, balanceCents: 50000}
  const crossOrigin = await api('register', credentials, null, 'https://other.example.test')
  assert.equal(crossOrigin.status, 403)
  const tooShort = await api('register', {...credentials, password: secret.slice(0, -1)})
  assert.equal(tooShort.status, 400)
  assert.deepEqual(await tooShort.json(), {error: 'Slaptažodžiui naudok bent 8 simbolius.'})
  const attempts = await Promise.all([
    api('register', credentials),
    api('register', {nickname: 'A\u0328ŽUOLAS', password: secret})
  ])
  assert.deepEqual(attempts.map(res => res.status).sort(), [201, 409])
  const registered = attempts.find(res => res.status === 201)
  const player = await registered.json()
  assert.equal(player.isAdmin, false)
  assert.equal(player.balanceCents, 0)
  const setCookie = registered.headers.get('set-cookie')
  assert.match(setCookie, /^__Host-kurjeris_session=.+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=2592000; Secure$/)
  const originalCookie = setCookie.split(';')[0]

  const stored = (await db.query('SELECT * FROM kurjeris.players')).rows[0]
  assert.match(stored.password_hash, /^\$argon2id\$/)
  assert.equal(stored.email, null)
  assert.equal(stored.email_verified, false)
  const savedSession = (await db.query('SELECT token_hash FROM kurjeris.sessions')).rows[0]
  assert.match(savedSession.token_hash, /^[a-f0-9]{64}$/)
  assert.equal((await api('login', {...credentials, password: 'wrong password'})).status, 401)
  assert.deepEqual(await (await api('me', undefined, originalCookie)).json(), player)

  await assert.rejects(db.query('UPDATE kurjeris.players SET balance_cents = -1'))
  await db.query('UPDATE kurjeris.players SET balance_cents = 12345 WHERE id = $1', [player.id])
  await postgres.exec(migration)
  player.balanceCents = 12345
  assert.deepEqual(await (await api('me', undefined, originalCookie)).json(), player)
  const login = await api('login', credentials, originalCookie)
  assert.equal(login.status, 200)
  assert.deepEqual(await login.json(), player)
  const cookie = login.headers.get('set-cookie').split(';')[0]
  assert.notEqual(cookie, originalCookie)
  assert.equal((await api('me', undefined, originalCookie)).status, 401)
  const driver = socket(cookie)
  const hello = await message(driver, data => 'player' in data)
  assert.deepEqual(hello.player, player)
  const presence = message(driver, data => data.players?.length > 0)
  driver.send(JSON.stringify([10, 20, 0, 0, 0]))
  assert.equal((await presence).players[0][6], player.nickname)
  const selected = message(driver, data => data.players?.some(p => p[7] === 3))
  driver.send(JSON.stringify([10, 20, 0, 0, 0, 3]))
  assert.deepEqual((await selected).players.find(p => p[7] === 3).slice(6), [player.nickname, 3])
  assert.equal(hello.visual56,true)
  assert.equal(hello.walking,true)
  const painted=message(driver,data=>data.players?.some(p=>p[8]===0x224466))
  driver.send(JSON.stringify([10,20,0,0,0,0,0x224466,3]))
  assert.deepEqual((await painted).players.find(p=>p[8]===0x224466).slice(7),[0,0x224466,3])
  const walking=message(driver,data=>data.players?.some(p=>p[10]))
  driver.send(JSON.stringify([10,20,0,0,0,0,0x224466,3,[10,18,0,1.85,1]]))
  const parked=(await walking).players.find(p=>p[10])
  assert.deepEqual(parked.slice(1,5),[10,20,0,0])
  assert.deepEqual(parked[10],[10,18,0,1.85,1])
  const wrongSide=message(driver,data=>'passenger' in data)
  driver.send(JSON.stringify({passenger:hello.id}))
  assert.equal((await wrongSide).passenger,0)
  const running=message(driver,data=>data.players?.some(p=>p[10]?.[3]===4.8))
  driver.send(JSON.stringify([10,20,0,0,0,0,0x224466,3,[10,21.7,0,4.8,1]]))
  await running
  const allowed=message(driver,data=>'passenger' in data)
  driver.send(JSON.stringify({passenger:hello.id}))
  assert.equal((await allowed).passenger,hello.id)
  const guest=socket(cookie)
  const guestHello=await message(guest,data=>!!data.player)
  const guestWalking=message(guest,data=>data.players?.some(p=>p[0]===guestHello.id&&p[10]))
  guest.send(JSON.stringify([25,20,0,0,0,0,0x112233,0,[10,21.7,0,0,1]]))
  await guestWalking
  const busy=message(guest,data=>'passenger' in data)
  guest.send(JSON.stringify({passenger:hello.id}))
  assert.equal((await busy).passenger,0)
  const freeSeat=message(guest,data=>data.players?.some(p=>p[0]===hello.id&&p[10]?.length===5))
  driver.send(JSON.stringify({passenger:0}))
  await freeSeat
  const share=message(guest,data=>'passenger' in data)
  guest.send(JSON.stringify({passenger:hello.id}))
  assert.equal((await share).passenger,hello.id)
  const rides=message(driver,data=>data.players?.some(p=>p[0]===guestHello.id&&p[10]?.[5]===hello.id))
  guest.send(JSON.stringify([25,20,0,0,0,0,0x112233,0,[10,20.4,0,0,0]]))
  await rides
  guest.send(JSON.stringify({passenger:0}))
  guest.send(JSON.stringify([25,20,0,0,0,0,0x112233,0,[10,18.3,0,0,1]]))
  const locked=message(guest,data=>'driver' in data)
  guest.send(JSON.stringify({driver:hello.id}))
  assert.equal((await locked).driver,0)
  const shared=message(driver,data=>data.shareVehicle===true)
  driver.send(JSON.stringify({shareVehicle:true}))
  await shared
  const access=message(guest,data=>'driver' in data)
  guest.send(JSON.stringify({driver:hello.id}))
  assert.equal((await access).driver,hello.id)
  const moved=message(driver,data=>data.players?.some(p=>p[0]===hello.id&&p[1]===10.5))
  guest.send(JSON.stringify([25,20,0,0,0,0,0x112233,0,[10,19.5,0,0,0,[10.5,20,0,2]]]))
  await moved
  const ended=message(guest,data=>data.driver===0)
  driver.send(JSON.stringify({shareVehicle:false}))
  await ended
  guest.close()
  await once(guest,'close')
  const seated=message(driver,data=>data.players?.some(p=>p[8]===0x224466&&!p[10]))
  driver.send(JSON.stringify([10,20,0,0,0,0,0x224466,3]))
  await seated
  assert.deepEqual(await command(driver), {saved: false})
  assert.deepEqual(await driveVetra(driver), {vetraDrive: true})
  const publicCar = message(driver, data => data.players?.some(p => p[1] === 11))
  driver.send(JSON.stringify([11,20,0,0,0,4]))
  assert.equal((await publicCar).players[0][7], 4)
  const ownCar = message(driver, data => data.players?.some(p => p[1] === 12))
  driver.send(JSON.stringify([12,20,0,0,0,3]))
  assert.equal((await ownCar).players[0][7], 3)
  await db.query('UPDATE kurjeris.players SET is_admin = true WHERE id = $1', [player.id])
  assert.deepEqual(await command(driver), {saved: true})
  driver.send(JSON.stringify([-2791.7, 250, -1.57, 0, 0]))
  const marker = message(driver, data => data.npcs?.some(npc => npc[12] === 2))
  assert.deepEqual(await summon(driver), {vetraResult: 'spawned'})
  assert.equal((await marker).npcs.filter(npc => npc[12] === 2).length, 1)
  assert.deepEqual(await summon(driver), {vetraResult: 'active'})
  assert.deepEqual(await driveVetra(driver), {vetraDrive: true})
  const sportCar = message(driver, data => data.players?.some(p => p[7] === 4))
  driver.send(JSON.stringify([-2791.7,250,-1.57,0,0,4]))
  assert.equal((await sportCar).players[0][7], 4)
  await db.query('UPDATE kurjeris.players SET is_admin = false WHERE id = $1', [player.id])
  assert.deepEqual(await command(driver), {saved: false})
  assert.deepEqual(await summon(driver), {vetraResult: 'denied'})
  assert.deepEqual(await driveVetra(driver), {vetraDrive: true})
  const {rows: logs} = await db.query('SELECT action, details, player_id FROM kurjeris.admin_logs ORDER BY id')
  const request = {action: 'request_vetra', details: {x: -2791.7, y: 250}, player_id: player.id}
  assert.deepEqual(logs, [{action: 'set_world', details: {minutes: 720, weather: 2}, player_id: player.id}, request, request])

  const disconnected = once(driver, 'close')
  assert.equal((await api('logout', {}, cookie)).status, 200)
  assert.equal((await disconnected)[0], 4001)
  assert.equal((await api('me', undefined, cookie)).status, 401)
  const next = await api('login', credentials)
  assert.equal(next.status, 200)
  const nextCookie = next.headers.get('set-cookie').split(';')[0]
  await db.query("UPDATE kurjeris.sessions SET expires_at = now() - interval '1 minute'")
  assert.equal((await api('me', undefined, nextCookie)).status, 401)
  await db.query('UPDATE kurjeris.players SET is_blocked = true WHERE id = $1', [player.id])
  assert.equal((await api('login', credentials)).status, 401)
})
