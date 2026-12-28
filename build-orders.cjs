// Generuoja orders/venues.json – paėmimo vietas (restoranai/parduotuvės) ir
// pristatymo taškus iš esamo kelių tinklo (roads29.json).
// Taškai atitraukti į kelio šoną (šaligatvį), todėl pasiekiami automobiliu.
// Paleidimas: node build-orders.cjs
const fs = require('fs')
const root = __dirname + '/'
const roads = JSON.parse(fs.readFileSync(root + 'roads29.json', 'utf8')).roads

// Miesto centrinė sritis (metrais).
const BOX = {x0: -1300, y0: -1000, x1: 1300, y1: 1000}
const inside = (x, y) => x > BOX.x0 && x < BOX.x1 && y > BOX.y0 && y < BOX.y1

// Paėmimo vietų pavadinimų fondas (galima laisvai papildyti).
const pickupNames = [
  ['Kavinė „Ratas“', 'cafe'], ['Restoranas „Senamiestis“', 'restaurant'], ['Picerija „Aidas“', 'pizzeria'],
  ['Kepyklėlė „Duona“', 'bakery'], ['Parduotuvė „Centras“', 'shop'], ['Sushi baras „Kanas“', 'restaurant'],
  ['Kebabinė „Šašlykinė“', 'restaurant'], ['Kavinė „Ramybė“', 'cafe'], ['Parduotuvė „Maxima“', 'shop'],
  ['Kavinė „Žvaigždė“', 'cafe'], ['Restoranas „Neringa“', 'restaurant'], ['Parduotuvė „Iki“', 'shop'],
  ['Picerija „Napoli“', 'pizzeria'], ['Kavinė „Parko“', 'cafe'], ['Parduotuvė „Rimi“', 'shop'],
  ['Burgerinė „Grilis“', 'restaurant']
]

// Iš kelių tinklo sugeneruoja taškus, atitrauktus į dešinį kelio šoną.
function sample(kinds, minWidth, step, offset, spacing, cap, twoWayOnly) {
  const chosen = []
  const grid = new Set()
  const cell = (x, y) => Math.floor(x / spacing) + ',' + Math.floor(y / spacing)
  function far(x, y) {
    const gx = Math.floor(x / spacing), gy = Math.floor(y / spacing)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (grid.has((gx + i) + ',' + (gy + j))) return false
    return true
  }
  const list = roads
    .filter(o => kinds.includes(o.k) && o.width >= minWidth && !o.ring && (!twoWayOnly || !o.direction))
    .sort((a, b) => (a.a - b.a) || (a.b - b.b))
  for (const o of list) {
    if (chosen.length >= cap) break
    for (let i = 1; i < o.p.length; i++) {
      if (chosen.length >= cap) break
      const [ax, ay] = o.p[i - 1], [bx, by] = o.p[i]
      const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy)
      if (l < 1) continue
      const ux = dx / l, uy = dy / l, off = o.width / 2 + offset
      for (let d = step / 2; d < l; d += step) {
        if (chosen.length >= cap) break
        const x = ax + ux * d, y = ay + uy * d
        const px = x - uy * off, py = y + ux * off
        if (!inside(px, py) || !far(px, py)) continue
        grid.add(cell(px, py))
        chosen.push({x: Math.round(px * 10) / 10, y: Math.round(py * 10) / 10, h: Math.round(Math.atan2(uy, ux) * 1000) / 1000, street: o.n || ''})
      }
    }
  }
  return chosen
}

// Tolygiai išdėsto taškus po visą sritį (tolimiausio taško metodas).
function spread(points, count) {
  if (points.length <= count) return points
  const chosen = [points[Math.floor(points.length / 2)]]
  while (chosen.length < count) {
    let best = null, bestD = -1
    for (const p of points) {
      let d = Infinity
      for (const c of chosen) d = Math.min(d, (p.x - c.x) ** 2 + (p.y - c.y) ** 2)
      if (d > bestD) { bestD = d; best = p }
    }
    chosen.push(best)
  }
  return chosen
}

const pickupPoints = spread(sample(['m'], 6, 150, 3.4, 90, 2000, false), pickupNames.length)
const pickups = pickupPoints
  .map((p, i) => ({id: 'p' + String(i + 1).padStart(2, '0'), name: pickupNames[i][0], type: pickupNames[i][1], x: p.x, y: p.y, heading: p.h, street: p.street}))
const dropoffs = sample(['r'], 5, 90, 2.8, 48, 320, true)
  .map((p, i) => ({id: 'd' + String(i + 1).padStart(4, '0'), x: p.x, y: p.y, street: p.street}))

const out = {pickups, dropoffs}
fs.writeFileSync(root + 'orders/venues.json', JSON.stringify(out))
console.log('pickups', pickups.length, 'dropoffs', dropoffs.length)
