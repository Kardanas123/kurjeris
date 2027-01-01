// Užsakymų paslauga: sujungia WebSocket hub, atminties saugyklą ir DB.
// server.cjs teprideda kelias eilutes – visa logika lieka čia.
const config = require('./config.cjs')
const venues = require('./venues.cjs')
const {createGeo} = require('./geo.cjs')
const createStore = require('./store.cjs')
const createRepository = require('./repository.cjs')

module.exports = function createOrders({hub, accounts, config: configOverride, now = Date.now, random = Math.random}) {
  const cfg = configOverride || config
  const geo = createGeo(require('../data/roads.json').roads)
  const store = createStore({config: cfg, venues, route: geo.routeMeters, distance: geo.distance, now, random})
  const repo = createRepository({db: accounts?.db, warn: err => console.error('Orders DB:', err.code || 'write failed')})

  function countPlayers() {
    let n = 0
    for (const ws of hub.clients) if (ws.readyState === 1) n++
    return n
  }

  function activePacket(o) {
    return {
      id: o.id, status: o.status, cancelPenaltyMs: cfg.abuseCooldownMs,
      px: o.pickup.x, py: o.pickup.y, dx: o.dropoff.x, dy: o.dropoff.y,
      rewardCents: o.rewardCents, routeMeters: o.routeMeters,
      expiresAt: o.expiresAt, venue: o.pickup.name,
      pickupStreet: o.pickup.street || '', dropStreet: o.dropoff.street || ''
    }
  }

  function sendAvailableTo(ws) {
    if (ws.readyState !== 1 || ws.bufferedAmount >= 8192) return
    const t = now()
    ws.send(JSON.stringify({orders: {snapshot: true, rev: store.rev, now: t, list: store.availableList(t)}}))
    ws.ordersRev = store.rev
  }

  // Bendras rinkinys siunčiamas tik pasikeitus (arba naujai prisijungus).
  function broadcastAvailable() {
    const t = now()
    const packet = JSON.stringify({orders: {rev: store.rev, now: t, list: store.availableList(t)}})
    for (const ws of hub.clients) {
      if (ws.readyState !== 1 || ws.bufferedAmount >= 8192) continue
      if (store.activeFor(ws.player.id)) continue
      if (ws.ordersRev === store.rev) continue
      ws.send(packet)
      ws.ordersRev = store.rev
    }
  }

  function sendActive(playerId) {
    const order = store.activeFor(playerId)
    const packet = JSON.stringify({order: order ? activePacket(order) : null,
      cooldownUntil: store.cooldownUntil(playerId), now: now()})
    for (const ws of hub.clients) {
      if (ws.readyState !== 1 || ws.player.id !== playerId || ws.bufferedAmount >= 8192) continue
      ws.send(packet)
      if (!order) sendAvailableTo(ws)
    }
  }

  function reply(ws, id, ok, reason, balanceCents) {
    if (ws.readyState !== 1) return
    ws.send(JSON.stringify({orderResult: {id, ok, reason: reason || null, balanceCents}}))
  }


  async function command(ws, payload) {
    const playerId = ws.player.id
    const action = payload?.action, id = payload?.id
    if (typeof action !== 'string' || typeof id !== 'string') return
    const pos = ws.pos ? {x: ws.pos[0], y: ws.pos[1], v: ws.pos[3]} : null

    if (action === 'accept') {
      const res = store.accept(playerId, id)
      reply(ws, id, res.ok, res.reason, ws.player.balanceCents)
      if (res.ok) { repo.accepted(res.order).catch(() => {}); broadcastAvailable(); sendActive(playerId) }
      return
    }
    if (action === 'pickup') {
      const res = store.pickup(playerId, id, pos)
      reply(ws, id, res.ok, res.reason, ws.player.balanceCents)
      if (res.ok) { repo.pickedUp(res.order).catch(() => {}); sendActive(playerId) }
      return
    }
    if (action === 'cancel') {
      const res = store.cancel(playerId, id)
      reply(ws, id, res.ok, res.reason, ws.player.balanceCents)
      if (res.ok) {
        persist(res.event)
        sendActive(playerId)
        broadcastAvailable()
      }
      return
    }
    if (action === 'deliver') {
      const res = store.deliver(playerId, id, pos)
      if (!res.ok) { reply(ws, id, false, res.reason, ws.player.balanceCents); return }
      let balance = ws.player.balanceCents
      try {
        const paid = await repo.credit(playerId, res.order.rewardCents)
        if (paid != null) { balance = paid; ws.player.balanceCents = paid }
      } catch (err) { console.error('Orders DB:', err.code || 'credit failed') }
      repo.delivered(res.order).catch(() => {})
      reply(ws, id, true, null, balance)
      sendActive(playerId)
      broadcastAvailable()
    }
  }

  function join(ws) {
    store.join(ws.player.id)
    ws.ordersRev = -1
    sendActive(ws.player.id)
  }

  function leave(ws) {
    const playerId = ws.player.id
    for (const other of hub.clients) {
      if (other !== ws && other.readyState === 1 && other.player.id === playerId) return
    }
    store.leave(playerId)
  }

  function persist(event) {
    const method = {created: 'created', expired: 'expired', cancelled: 'cancelled', returned: 'returned'}[event.type]
    if (method) repo[method](event.order).catch(() => {})
  }

  const timer = setInterval(() => {
    const {changed, events} = store.tick(countPlayers())
    for (const event of events) persist(event)
    if (changed) broadcastAvailable()
  }, cfg.tickMs)

  return {
    command, join, leave,
    close: () => clearInterval(timer),
    get availableCount() { return store.availableCount }
  }
}
