const assert = require('node:assert/strict')
const test = require('node:test')
const roads = require('../../server/data/roads.json').roads
const venues = require('../../server/orders/venues.json')

// Atstumas nuo taško iki atkarpos.
function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  const len = dx * dx + dy * dy
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function nearestRoad(x, y) {
  let best = Infinity
  for (const road of roads) {
    const p = road.p
    for (let i = 1; i < p.length; i++) {
      const d = segmentDistance(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])
      if (d < best) best = d
    }
  }
  return best
}

test('kiekviena užsakymų vieta pasiekiama automobiliu (šalia kelio)', () => {
  assert.ok(venues.pickups.length >= 8, 'turim būti bent 8 paėmimo vietos')
  assert.ok(venues.dropoffs.length >= 40, 'turim būti bent 40 pristatymo taškų')
  const ids = new Set()
  for (const p of venues.pickups) {
    assert.equal(ids.has(p.id), false, 'unikalus paėmimo id: ' + p.id)
    ids.add(p.id)
    assert.ok(typeof p.name === 'string' && p.name.length, 'paėmimo vieta turi pavadinimą')
    assert.ok(nearestRoad(p.x, p.y) < 20, p.id + ' turi būti prie kelio')
  }
  const dIds = new Set()
  for (const d of venues.dropoffs) {
    assert.equal(dIds.has(d.id), false, 'unikalus pristatymo id: ' + d.id)
    dIds.add(d.id)
    assert.ok(typeof d.street === 'string' && d.street.length, d.id + ' turi gatvės pavadinimą')
    assert.ok(nearestRoad(d.x, d.y) < 20, d.id + ' turi būti prie kelio')
  }
})
