const assert = require('node:assert/strict')
const test = require('node:test')
const config = require('../../server/orders/config.cjs')
const {escalationFactor, baseRewardCents, rewardCents} = require('../../server/orders/rewards.cjs')
const createStore = require('../../server/orders/store.cjs')

const venues = {pickups: [{id: 'p1', name: 'Testinė kavinė', x: 0, y: 0, street: 'Testo g.'}], dropoffs: [{x: 100, y: 0, street: 'Kliento g.'}]}
const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay)
const route = () => 1000

function makeStore(over = {}) {
  let t = 0
  const cfg = {...config, ...over}
  const store = createStore({config: cfg, venues, route, distance, now: () => t, random: () => 0.5})
  return {store, set: v => { t = v }, advance: v => { t += v }, get t() { return t }}
}

test('balanso lentelė atitinka reikalavimus', () => {
  const tier = n => config.tiers.find(([min, max]) => n >= min && n <= max)
  const limit = n => tier(n)[2]
  assert.equal(limit(0), 0)
  assert.equal(limit(1), 2)
  assert.equal(limit(2), 3)
  assert.equal(limit(3), 4)
  assert.equal(limit(5), 4)
  assert.equal(limit(6), 6)
  assert.equal(limit(10), 6)
  assert.equal(limit(11), 8)
  assert.equal(limit(15), 8)
  assert.equal(limit(16), 12)
  assert.equal(limit(20), 12)
  assert.equal(limit(21), 16)
  assert.equal(limit(32), 16)
  assert.deepEqual(tier(1).slice(3), [30000, 60000])
  assert.deepEqual(tier(16).slice(3), [5000, 15000])
})

test('atlygis: bazė + už km, eskalacija ir užšaldymas', () => {
  assert.equal(baseRewardCents(0, config), 250)
  assert.equal(baseRewardCents(1000, config), 330)
  assert.equal(baseRewardCents(2500, config), 450)
  assert.equal(escalationFactor(0, config.escalation), 1)
  assert.equal(escalationFactor(15000, config.escalation), 1.05)
  assert.equal(escalationFactor(30000, config.escalation), 1.1)
  assert.equal(escalationFactor(150000, config.escalation), 1.6)
  assert.equal(rewardCents(330, 0, config), 330)
  assert.equal(rewardCents(330, 30000, config), Math.round(330 * 1.1))
  assert.equal(rewardCents(330, 60000, config), 396)
  assert.equal(rewardCents(330, 90000, config), 429)
  assert.equal(rewardCents(330, 120000, config), 495)
  assert.equal(rewardCents(330, 150000, config), 528)
  assert.equal(rewardCents(1000, 0, config, {weather: 1.2, demand: 1, tip: 1}), 1200)
})

test('generavimas pagal žaidėjų skaičių ir galiojimas', () => {
  const ctx = makeStore()
  assert.equal(ctx.store.tick(0).events.length, 0)
  assert.equal(ctx.store.tick(1).events.length, 0)
  ctx.advance(7499)
  assert.equal(ctx.store.tick(1).events.length, 0)
  ctx.advance(2)
  const created = ctx.store.tick(1).events.filter(e => e.type === 'created')
  assert.equal(created.length, 1)
  assert.equal(created[0].order.status, 'AVAILABLE')
  assert.equal(created[0].order.pickup.street, 'Testo g.')
  assert.equal(created[0].order.dropoff.street, 'Kliento g.')
  assert.equal(ctx.store.availableCount, 1)
  ctx.advance(180000)
  const expired = ctx.store.tick(1).events.filter(e => e.type === 'expired')
  assert.equal(expired.length, 1)
  assert.equal(ctx.store.availableCount, 0)
})

test('priėmimas: vienas aktyvus, tik vienas žaidėjas, atlygis užšaldomas', () => {
  const ctx = makeStore()
  ctx.store.tick(1); ctx.advance(7501); ctx.store.tick(1)
  const id = ctx.store.availableList()[0][0]
  ctx.advance(30000)
  const res = ctx.store.accept('a', id)
  assert.equal(res.ok, true)
  assert.equal(res.order.rewardCents, Math.round(330 * 1.1))
  assert.equal(ctx.store.availableCount, 0)
  assert.equal(ctx.store.accept('b', id).reason, 'taken')
  ctx.store.tick(1); ctx.advance(45000); ctx.store.tick(1)
  const id2 = ctx.store.availableList()[0][0]
  assert.equal(ctx.store.accept('a', id2).reason, 'limit')
})

test('paėmimas ir pristatymas tik priartėjus ir sustojus', () => {
  const ctx = makeStore()
  ctx.store.tick(1); ctx.advance(7501); ctx.store.tick(1)
  const id = ctx.store.availableList()[0][0]
  ctx.store.accept('a', id)
  assert.equal(ctx.store.pickup('a', id, {x: 999, y: 999, v: 0}).reason, 'far')
  assert.equal(ctx.store.pickup('a', id, {x: 0, y: 0, v: 8}).reason, 'moving')
  assert.equal(ctx.store.pickup('a', id, {x: 1, y: 1, v: 0}).ok, true)
  assert.equal(ctx.store.deliver('a', id, {x: 0, y: 0, v: 0}).reason, 'far')
  assert.equal(ctx.store.deliver('a', id, {x: 100, y: 0, v: 0}).ok, true)
  assert.equal(ctx.store.activeFor('a'), null)
})

test('atsijungus užsakymas rezervuojamas ir grąžinamas į rinką', () => {
  const ctx = makeStore({expiryMs: 1e9})
  ctx.store.tick(1); ctx.advance(7501); ctx.store.tick(1)
  const id = ctx.store.availableList()[0][0]
  ctx.store.accept('a', id)
  ctx.store.leave('a')
  assert.ok(ctx.store.join('a'), 'prisijungus atkurti aktyvų užsakymą')
  ctx.store.leave('a')
  ctx.advance(60001)
  ctx.store.tick(1)
  assert.equal(ctx.store.activeFor('a'), null)
  assert.equal(ctx.store.availableCount, 1, 'nepaėmus – grąžinama į bendrą rinką')
})

test('paimta siunta atsijungus atšaukiama be atlygio', () => {
  const ctx = makeStore({expiryMs: 1e9})
  ctx.store.tick(1); ctx.advance(7501); ctx.store.tick(1)
  const id = ctx.store.availableList()[0][0]
  ctx.store.accept('a', id)
  ctx.store.pickup('a', id, {x: 0, y: 0, v: 0})
  ctx.store.leave('a')
  ctx.advance(60001)
  const events = ctx.store.tick(1).events
  assert.equal(events.filter(e => e.type === 'cancelled').length, 1)
  assert.equal(ctx.store.availableCount, 0)
  assert.equal(ctx.store.activeFor('a'), null)
})

test('nuolatinis rezervavimas ir atšaukimas užkertamas', () => {
  const ctx = makeStore({expiryMs: 1e9})
  ctx.store.tick(1); ctx.advance(7501); ctx.store.tick(1)
  for (let i = 0; i < 3; i++) {
    const id = ctx.store.availableList()[0][0]
    ctx.store.accept('a', id)
    ctx.store.leave('a')
    ctx.advance(60001)
    ctx.store.tick(1)
  }
  const id = ctx.store.availableList()[0][0]
  assert.equal(ctx.store.accept('a', id).reason, 'cooldown')
})


test('atsisakyti gali tik savininkas, užsakymas grįžta kitiems, pertrauka lieka prisijungus', () => {
  const {store, advance} = makeStore()
  store.tick(1)
  advance(10000)
  store.tick(1)
  const id = store.availableList()[0][0]
  assert.ok(store.accept(1, id).ok)
  assert.equal(store.cancel(2, id).ok, false)
  assert.equal(store.cancel(1, 'wrong').ok, false)
  assert.equal(store.cancel(1, id).event.type, 'returned')
  assert.equal(store.activeFor(1), null)
  assert.ok(store.accept(2, id).ok)
  assert.equal(store.cancel(1, id).ok, false)
  store.leave(1)
  store.join(1)
  advance(config.abuseCooldownMs - 1)
  assert.equal(store.accept(1, id).reason, 'cooldown')
  advance(1)
  assert.equal(store.accept(1, id).reason, 'taken')
})

test('atsisakius jau paimto užsakymo jis anuliuojamas be atlygio', () => {
  const {store, advance} = makeStore()
  store.tick(1)
  advance(10000)
  store.tick(1)
  const id = store.availableList()[0][0]
  store.accept(1, id)
  assert.ok(store.pickup(1, id, {x: 0, y: 0, v: 0}).ok)
  const {event} = store.cancel(1, id)
  assert.equal(event.type, 'cancelled')
  assert.equal(event.order.cancelReason, 'courier')
  assert.equal(store.deliver(1, id, {x: 100, y: 0, v: 0}).ok, false)
  assert.equal(store.availableCount, 0)
})
