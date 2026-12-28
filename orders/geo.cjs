// Geometrija ir maršruto ilgio skaičiavimas.
// Koordinatės – metrais, todėl atstumui naudojama plokštuminė geometrija.
// Maršruto ilgiui naudojamas kelių grafas, sukonstruotas VIENĄ kartą paleidžiant.

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay)
}

// Minimalus dvejetainis heap Dijkstrai (O(E log V)).
class Heap {
  constructor() { this.a = [] }
  push(key, dist) {
    const a = this.a
    a.push([dist, key])
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p][0] <= a[i][0]) break
      const tmp = a[p]; a[p] = a[i]; a[i] = tmp; i = p
    }
  }
  pop() {
    const a = this.a
    if (!a.length) return null
    const top = a[0], last = a.pop()
    if (a.length) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1, r = l + 1
        let m = i
        if (l < a.length && a[l][0] < a[m][0]) m = l
        if (r < a.length && a[r][0] < a[m][0]) m = r
        if (m === i) break
        const tmp = a[m]; a[m] = a[i]; a[i] = tmp; i = m
      }
    }
    return top
  }
  get size() { return this.a.length }
}

// Grafas: mazgai – kelių taškai (sutampantys taškai sujungiami, kaip map.js sankryžose).
function buildGraph(roads) {
  const nodes = new Map()
  function node(x, y) {
    const key = x + ',' + y
    let n = nodes.get(key)
    if (!n) { n = {key, x, y, edges: []}; nodes.set(key, n) }
    return n
  }
  for (const road of roads) {
    const p = road.p
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i]
      const w = Math.hypot(bx - ax, by - ay)
      if (w < 0.5) continue
      const a = node(ax, ay), b = node(bx, by)
      a.edges.push([b.key, w])
      b.edges.push([a.key, w])
    }
  }
  return nodes
}

function createGeo(roads) {
  const nodes = buildGraph(roads)

  function nearest(x, y) {
    let best = null, bestD = Infinity
    for (const n of nodes.values()) {
      const d = (n.x - x) ** 2 + (n.y - y) ** 2
      if (d < bestD) { bestD = d; best = n }
    }
    return best
  }

  // Trumpiausias kelias grafu tarp dviejų taškų. Grąžina metrus arba null.
  function routeMeters(ax, ay, bx, by) {
    if (!nodes.size) return null
    const start = nearest(ax, ay), end = nearest(bx, by)
    if (!start || !end) return null
    if (start.key === end.key) return distance(ax, ay, bx, by)
    const dist = new Map([[start.key, 0]])
    const done = new Set()
    const heap = new Heap()
    heap.push(start.key, 0)
    while (heap.size) {
      const [d, key] = heap.pop()
      if (done.has(key)) continue
      done.add(key)
      if (key === end.key) return d
      const n = nodes.get(key)
      for (const [nk, w] of n.edges) {
        if (done.has(nk)) continue
        const nd = d + w
        if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); heap.push(nk, nd) }
      }
    }
    return null
  }

  return {distance, routeMeters, nearest, size: nodes.size}
}

module.exports = {createGeo, distance, buildGraph}
