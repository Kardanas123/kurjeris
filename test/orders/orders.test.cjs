const assert = require('node:assert/strict')
const {once} = require('node:events')
const {readFileSync} = require('node:fs')
const {resolve} = require('node:path')
const test = require('node:test')
const {PGlite} = require('@electric-sql/pglite')
const WebSocket = require('ws')
const createAccounts = require('../../server/accounts/index.cjs')
const createServer = require('../../server.cjs')
const config = require('../../server/orders/config.cjs')

const fastConfig = {
  ...config,
  firstOrderDelay: [1, 1],
  tickMs: 20,
  tiers: [[0, 0, 0, 0, 0], [1, 32, 8, 10, 30]],
  expiryMs: 600000
}

test('bendra rinka, vienalaikis priėmimas ir atlygis vieną kartą', {timeout: 20000}, async t => {
  const postgres = new PGlite()
  await postgres.exec('CREATE ROLE anon; CREATE ROLE authenticated;')
  await postgres.exec(readFileSync(resolve(__dirname, '../../sql/001_accounts.sql'), 'utf8'))
  await postgres.exec(readFileSync(resolve(__dirname, '../../sql/002_balance.sql'), 'utf8'))
  await postgres.exec(readFileSync(resolve(__dirname, '../../sql/003_orders.sql'), 'utf8'))
  const db = {
    async query(sql, params) {
      const result = await postgres.query(sql, params)
      return {...result, rowCount: result.affectedRows}
    },
    end: () => postgres.close()
  }
  const origin = 'https://game.example.test'
  const accounts = createAccounts({env: {PUBLIC_ORIGIN: origin}, db})
  const server = createServer(accounts, {config: fastConfig})
  const sockets = new Set()
  t.after(async () => {
    for (const ws of sockets) ws.terminate()
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`

  function api(path, body, cookie) {
    const headers = {origin}
    if (cookie) headers.cookie = cookie
    if (body === undefined) return fetch(base + '/api/' + path, {headers})
    headers['content-type'] = 'application/json'
    return fetch(base + '/api/' + path, {method: 'POST', headers, body: JSON.stringify(body)})
  }
  async function register(nickname) {
    const res = await api('register', {nickname, password: 'slaptazodis'})
    assert.equal(res.status, 201)
    return {player: await res.json(), cookie: res.headers.get('set-cookie').split(';')[0]}
  }
  function socket(cookie) {
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws', {origin, headers: {cookie}})
    sockets.add(ws)
    return ws
  }
  function message(ws, accept) {
    return new Promise((resolve, reject) => {
      function receive(raw) {
        const data = JSON.parse(raw)
        if (accept(data)) { ws.off('message', receive); ws.off('error', reject); resolve(data) }
      }
      ws.once('error', reject)
      ws.on('message', receive)
    })
  }
  const result = ws => message(ws, d => 'orderResult' in d).then(d => d.orderResult)
  const listWith = (ws, n) => message(ws, d => d.orders && d.orders.list.length >= n)
  function order(ws, action, id) { ws.send(JSON.stringify({order: {action, id}})) }
  function place(ws, x, y) { ws.send(JSON.stringify([x, y, 0, 0, 0])) }

  const sound = await fetch(base + '/game/sounds/new-order.wav')
  assert.equal(sound.headers.get('content-type'), 'audio/wav')
  assert.equal(Buffer.from(await sound.arrayBuffer()).toString('ascii', 0, 4), 'RIFF')

  const a = await register('Kurjeris A')
  const b = await register('Kurjeris B')

  const wsA = socket(a.cookie)
  const helloA = await message(wsA, d => 'player' in d)
  assert.equal(helloA.player.nickname, 'Kurjeris A')

  // Naujai prisijungęs žaidėjas gauna aktualų laisvų užsakymų sąrašą.
  const listA = await listWith(wsA, 2)
  assert.equal(listA.orders.list.length >= 2, true)

  const wsB = socket(b.cookie)
  const helloB = await message(wsB, d => 'player' in d)
  assert.equal(helloB.player.nickname, 'Kurjeris B')
  await listWith(wsB, 1)

  // Vienalaikis to paties užsakymo priėmimas: laimi tik vienas.
  const entry = listA.orders.list[0]
  const id = entry[0]
  const orderA = message(wsA, d => d.order).catch(() => null)
  const orderB = message(wsB, d => d.order).catch(() => null)
  const replyA = result(wsA)
  const replyB = result(wsB)
  order(wsA, 'accept', id)
  order(wsB, 'accept', id)
  const [ra, rb] = await Promise.all([replyA, replyB])
  assert.equal([ra.ok, rb.ok].filter(Boolean).length, 1, 'tik vienas priima')
  assert.equal([ra.reason, rb.reason].includes('taken'), true, 'kitas gauna „taken“')
  const winner = ra.ok ? {ws: wsA, player: a.player} : {ws: wsB, player: b.player}
  const loserWs = ra.ok ? wsB : wsA

  // Aktyvaus užsakymo pranešimas turi navigacijos duomenis (gatvės).
  const activeOrder = (ra.ok ? await orderA : await orderB).order
  assert.equal(activeOrder.status, 'ACCEPTED')
  assert.equal(typeof activeOrder.pickupStreet, 'string')
  assert.equal(typeof activeOrder.dropStreet, 'string')
  assert.ok(activeOrder.venue.length > 0)

  // Priimtas užsakymas dingsta iš kito žaidėjo sąrašo.
  const goneList = await message(loserWs, d => d.orders && !d.orders.list.some(o => o[0] === id))
  assert.equal(goneList.orders.list.some(o => o[0] === id), false)

  const [, , px, py, dx, dy, baseCents] = entry
  assert.ok(baseCents >= config.baseCents)

  // Paėmimas tik priartėjus ir sustojus.
  place(winner.ws, px, py)
  await new Promise(r => setTimeout(r, 40))
  order(winner.ws, 'pickup', id)
  const picked = await result(winner.ws)
  assert.equal(picked.ok, true)

  // Pristatymas.
  place(winner.ws, dx, dy)
  await new Promise(r => setTimeout(r, 40))
  order(winner.ws, 'deliver', id)
  const delivered = await result(winner.ws)
  assert.equal(delivered.ok, true)
  assert.ok(delivered.balanceCents > 0)

  await new Promise(r => setTimeout(r, 60))
  const stored = (await postgres.query('SELECT balance_cents FROM kurjeris.players WHERE id = $1', [winner.player.id])).rows[0]
  assert.equal(Number(stored.balance_cents), delivered.balanceCents, 'atlygis įskaitytas vieną kartą')

  // To paties užsakymo antrą kartą pristatyti negalima.
  order(winner.ws, 'deliver', id)
  const again = await result(winner.ws)
  assert.equal(again.ok, false)
  const storedAgain = (await postgres.query('SELECT balance_cents FROM kurjeris.players WHERE id = $1', [winner.player.id])).rows[0]
  assert.equal(Number(storedAgain.balance_cents), delivered.balanceCents, 'atlygis nekartojamas')

  await new Promise(r => setTimeout(r, 60))
  const row = (await postgres.query('SELECT status FROM kurjeris.orders WHERE id = $1', [id])).rows[0]
  assert.equal(row.status, 'DELIVERED')

  // Kitas žaidėjas atsisako nepaimto užsakymo.
  const nextId = goneList.orders.list[0][0]
  const accepted = message(loserWs, d => d.order?.id === nextId)
  order(loserWs, 'accept', nextId)
  assert.equal((await accepted).order.cancelPenaltyMs, config.abuseCooldownMs)
  const cancelled = message(loserWs, d => d.order === null)
  const returned = message(winner.ws, d => d.orders?.list.some(o => o[0] === nextId))
  order(loserWs, 'cancel', nextId)
  const state = await cancelled
  assert.ok(state.cooldownUntil > state.now)
  await returned
  const refused = result(loserWs)
  order(loserWs, 'accept', nextId)
  assert.equal((await refused).reason, 'cooldown')
})

