// Užsakymų saugykla – gryna logika be WebSocket ir DB.
// Autoritetinga būsena laikoma atmintyje; visi laikmačiai skaičiuojami iš
// laiko žymų (jokių setTimeout), todėl sistema lengva.
const {randomUUID} = require('node:crypto')
const {baseRewardCents, rewardCents} = require('./rewards.cjs')

module.exports = function createStore({config, venues, route, distance, now = Date.now, random = Math.random}) {
  const available = new Map()   // id -> order (laisvi)
  const byPlayer = new Map()    // playerId -> order (aktyvūs / rezervuoti)
  const reservations = new Map()// playerId -> {orderId, until}
  const abuse = new Map()       // playerId -> {windowStart, cancels, cooldownUntil}
  let rev = 0, nextAt = 0, hadPlayers = false

  function tierFor(count) {
    for (const [min, max, limit, lo, hi] of config.tiers) if (count >= min && count <= max) return {limit, lo, hi}
    return {limit: 0, lo: 0, hi: 0}
  }

  function abuseState(playerId, t) {
    let a = abuse.get(playerId)
    if (!a) {
      if (abuse.size >= 4096) for (const [id, entry] of abuse) if (t - entry.windowStart > config.abuseWindowMs && t >= entry.cooldownUntil) abuse.delete(id)
      a = {windowStart: t, cancels: 0, cooldownUntil: 0}
      abuse.set(playerId, a)
    }
    if (t - a.windowStart > config.abuseWindowMs) { a.windowStart = t; a.cancels = 0 }
    return a
  }

  function recordReserve(playerId, t) {
    const a = abuseState(playerId, t)
    if (++a.cancels >= config.abuseMaxCancels) a.cooldownUntil = t + config.abuseCooldownMs
  }

  function makeOrder(t) {
    const pickup = venues.pickups[Math.floor(random() * venues.pickups.length)]
    let dropoff = null, meters = 0
    for (let i = 0; i < 8; i++) {
      const d = venues.dropoffs[Math.floor(random() * venues.dropoffs.length)]
      const r = route(pickup.x, pickup.y, d.x, d.y) ?? distance(pickup.x, pickup.y, d.x, d.y) * 1.3
      dropoff = d; meters = r
      if (r >= config.minRouteMeters && r <= config.maxRouteMeters) break
    }
    const base = baseRewardCents(meters, config)
    const order = {
      id: randomUUID(), status: 'AVAILABLE',
      pickup: {x: pickup.x, y: pickup.y, venueId: pickup.id, name: pickup.name, street: pickup.street || ''},
      dropoff: {x: dropoff.x, y: dropoff.y, street: dropoff.street || ''},
      baseCents: base, rewardCents: base, routeMeters: Math.round(meters),
      createdAt: t, expiresAt: t + config.expiryMs, playerId: null,
      acceptedAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null, cancelReason: null, reservedUntil: null
    }
    available.set(order.id, order)
    rev++
    return order
  }

  // Atsisakymas arba rezervacijos pabaiga: grąžina užsakymą į rinką arba atšaukia.
  function releaseOrder(playerId, t, reason) {
    const order = byPlayer.get(playerId)
    reservations.delete(playerId)
    if (!order) return null
    recordReserve(playerId, t)
    if (order.status === 'ACCEPTED' && order.expiresAt > t) {
      order.status = 'AVAILABLE'
      order.playerId = null
      order.acceptedAt = null
      order.reservedUntil = null
      order.rewardCents = rewardCents(order.baseCents, t - order.createdAt, config)
      byPlayer.delete(playerId)
      available.set(order.id, order)
      rev++
      return {type: 'returned', order}
    }
    order.status = 'CANCELLED'
    order.cancelledAt = t
    order.cancelReason = reason
    byPlayer.delete(playerId)
    rev++
    return {type: 'cancelled', order}
  }

  function cancel(playerId, orderId, t = now()) {
    const order = byPlayer.get(playerId)
    if (!order || order.id !== orderId) return {ok: false, reason: 'state'}
    const event = releaseOrder(playerId, t, 'courier')
    abuseState(playerId, t).cooldownUntil = t + config.abuseCooldownMs
    return {ok: true, event}
  }

  function tick(count) {
    const t = now()
    const events = []
    for (const [id, o] of available) {
      if (o.expiresAt <= t) { available.delete(id); rev++; events.push({type: 'expired', order: o}) }
    }
    for (const [playerId, res] of reservations) {
      if (t >= res.until) {
        const event = releaseOrder(playerId, t, 'disconnect')
        if (event) events.push(event)
      }
    }
    const tier = tierFor(count)
    if (!tier.limit || available.size >= tier.limit) {
      nextAt = 0
    } else {
      if (!nextAt) {
        const range = hadPlayers ? [tier.lo, tier.hi] : config.firstOrderDelay
        nextAt = t + range[0] + random() * (range[1] - range[0])
      }
      if (t >= nextAt) { events.push({type: 'created', order: makeOrder(t)}); nextAt = 0 }
    }
    hadPlayers = count > 0
    return {changed: events.length > 0, events}
  }

  function accept(playerId, orderId, t = now()) {
    if (byPlayer.has(playerId)) return {ok: false, reason: 'limit'}
    if (t < abuseState(playerId, t).cooldownUntil) return {ok: false, reason: 'cooldown'}
    const order = available.get(orderId)
    if (!order) return {ok: false, reason: 'taken'}
    order.status = 'ACCEPTED'
    order.playerId = playerId
    order.acceptedAt = t
    order.rewardCents = rewardCents(order.baseCents, t - order.createdAt, config)
    available.delete(orderId)
    byPlayer.set(playerId, order)
    rev++
    return {ok: true, order}
  }

  function near(pos, point) {
    return !!pos && distance(pos.x, pos.y, point.x, point.y) <= config.arrivalRadius
  }
  function stopped(pos) {
    return !!pos && Math.abs(pos.v) <= config.stopSpeed
  }

  function pickup(playerId, orderId, pos, t = now()) {
    const order = byPlayer.get(playerId)
    if (!order || order.id !== orderId || order.status !== 'ACCEPTED') return {ok: false, reason: 'state'}
    if (!near(pos, order.pickup)) return {ok: false, reason: 'far'}
    if (!stopped(pos)) return {ok: false, reason: 'moving'}
    order.status = 'PICKED_UP'
    order.pickedUpAt = t
    rev++
    return {ok: true, order}
  }

  function deliver(playerId, orderId, pos, t = now()) {
    const order = byPlayer.get(playerId)
    if (!order || order.id !== orderId || order.status !== 'PICKED_UP') return {ok: false, reason: 'state'}
    if (!near(pos, order.dropoff)) return {ok: false, reason: 'far'}
    if (!stopped(pos)) return {ok: false, reason: 'moving'}
    order.status = 'DELIVERED'
    order.deliveredAt = t
    byPlayer.delete(playerId)
    rev++
    return {ok: true, order}
  }

  function join(playerId) {
    const t = now()
    const res = reservations.get(playerId)
    if (res && t >= res.until) releaseOrder(playerId, t, 'disconnect')
    else reservations.delete(playerId)
    return byPlayer.get(playerId) || null
  }

  function leave(playerId) {
    const order = byPlayer.get(playerId)
    if (!order) return false
    order.reservedUntil = now() + config.reservationMs
    reservations.set(playerId, {orderId: order.id, until: order.reservedUntil})
    return true
  }

  function availableList(t = now()) {
    const list = []
    for (const o of available.values()) {
      list.push([o.id, o.pickup.name, o.pickup.x, o.pickup.y, o.dropoff.x, o.dropoff.y, o.baseCents, o.routeMeters, o.createdAt, o.expiresAt])
    }
    return list
  }

  return {
    tick, accept, pickup, deliver, cancel, join, leave, availableList,
    cooldownUntil: playerId => abuse.get(playerId)?.cooldownUntil || 0,
    activeFor: playerId => byPlayer.get(playerId) || null,
    get rev() { return rev },
    get availableCount() { return available.size }
  }
}

