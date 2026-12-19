// X is east and negative Z is north. All dimensions are metres.
export const bounds = 212
export const districts = [
  ['About', 'The Academy', -85, 0],
  ['Projects', 'Clock Gate', 0, -85],
  ['Awards', 'Hall of Victory', 85, 0],
  ['Contact', 'Courier Tower', 0, 85],
]
export const blocks = []
for (const x of [-1, 1])
  for (const z of [-1, 1]) {
    blocks.push({ x: x * 15, z: z * 15, w: 16, d: 16 })
    blocks.push({ x: x * 32, z: z * 16, w: 8, d: 14 })
    blocks.push({ x: x * 16, z: z * 32, w: 14, d: 8 })
  }
// Detached villas along four country roads and a village in each corner.
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    for (const n of [14, 32]) {
      blocks.push({ x: sx * n, z: sz * 63, w: 8, d: 8 }, { x: sx * 63, z: sz * n, w: 8, d: 8 })
    }
    blocks.push({ x: sx * 66, z: sz * 66, w: 16, d: 16 })
  }
// The four portfolio buildings stand where the old avenues ended.
export const halls = districts.map(([, , x, z], i) => ({
  x: Math.sign(x) * 91,
  z: Math.sign(z) * 91,
  w: x ? 9 : 8,
  d: x ? 12 : 7,
  h: x ? 12 : 16,
  rise: x ? 8 : 8.5,
  hall: i,
}))
blocks.push(...halls)
// A free-standing bell tower behind the Clock Gate, on the axis of the north
// avenue, where it shadows no rooftop line from the square. Base, shaft,
// open belfry and an octagonal spire, as in the Italian campanili.
export const campanile = { x: 0, z: -112, w: 7.6, d: 7.6, h: 39.4, rise: 16.5, tower: true }
blocks.push(campanile)
// Residential streets, narrow courtyards and long avenues beyond the old town.
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    for (const ring of [106, 144, 190]) {
      for (const n of [16, 59, 85]) {
        blocks.push({ x: sx * n, z: sz * ring, w: 16, d: 8 }, { x: sx * ring, z: sz * n, w: 8, d: 16 })
      }
      for (const n of [106, 144, 190]) {
        blocks.push({ x: sx * n, z: sz * ring, w: 16, d: 16 })
      }
    }
  }
export const treeSites = []
function treeAt(x, z, radius) {
  // Leave an extra margin for the projecting eaves, balconies and branches.
  if (blocks.some((b) => inside(x, z, b, radius + 1.22))) return
  treeSites.push({ x, z, radius })
}
const inside = (x, z, b, p) => Math.abs(x - b.x) < b.w / 2 + p && Math.abs(z - b.z) < b.d / 2 + p
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    for (const n of [11, 19, 30]) {
      treeAt(4.23 * sx, n * sz, 1.42)
      treeAt(n * sx, 4.23 * sz, 1.42)
    }
    for (const n of [14, 47, 81, 110, 144, 187])
      for (const a of [124, 166, 204]) {
        treeAt(n * sx, a * sz, 2.62)
        treeAt(a * sx, n * sz, 2.62)
      }
    for (let n = 0; n < 10; n++) {
      const x = 6 + n * 8.15
      treeAt(sx * x, sz * (77.5 + Math.sin(n * 7) * 2), 2.8)
      treeAt(sx * (78 + Math.cos(n * 3) * 2), sz * x, 2.8)
      treeAt(sx * x, sz * (54 + Math.cos(x) * 1.1), 2.15)
      treeAt(sx * (54 + Math.sin(x) * 1.1), sz * x, 2.15)
    }
  }
export function free(x, z, p = 0.48) {
  return Math.abs(x) <= bounds && Math.abs(z) <= bounds && !blocks.some((b) => inside(x, z, b, p))
}
// Segment vs expanded footprints. Shared by walking routes and camera collision.
export function clearance(a, b, p = 0.48) {
  let limit = 1
  for (const box of blocks) {
    let lo = 0,
      hi = limit
    for (const dim of ['x', 'z']) {
      const d = b[dim] - a[dim],
        offset = box[dim] - a[dim]
      const half = (dim === 'x' ? box.w : box.d) * 0.5 + p
      if (Math.abs(d) < 1e-7) {
        if (Math.abs(offset) > half) {
          hi = -1
          break
        }
      } else {
        const t1 = (offset - half) / d,
          t2 = (offset + half) / d
        lo = Math.max(lo, Math.min(t1, t2))
        hi = Math.min(hi, Math.max(t1, t2))
      }
    }
    if (lo < hi) limit = lo
  }
  return limit
}
const corners = blocks
  .flatMap((b) =>
    [-1, 1].flatMap((s) =>
      [-1, 1].map((t) => ({
        x: b.x + s * (b.w * 0.5 + 0.92),
        z: b.z + t * (b.d * 0.5 + 0.92),
      })),
    ),
  )
  .filter((c) => free(c.x, c.z))
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z)
export function routeTo(from, to) {
  if (clearance(from, to, 0.46) === 1) return [to]
  // A* over mutually visible street corners. Smooth each leg by
  // checking the actual moving position again at turns.
  const nodes = [from, ...corners, to],
    n = nodes.length
  const estimate = nodes.map((p) => dist(p, to)),
    cost = Array(n).fill(Infinity),
    parent = [],
    seen = new Set()
  cost[0] = 0
  while (seen.size < n) {
    let best = -1
    for (let i = 0; i < n; i++)
      if (!seen.has(i) && (best < 0 || cost[i] + estimate[i] < cost[best] + estimate[best])) best = i
    if (!isFinite(cost[best])) return []
    if (best === n - 1) break
    seen.add(best)
    nodes.forEach((b, i) => {
      if (seen.has(i) || (i !== n - 1 && dist(nodes[best], b) > 62)) return
      const score = cost[best] + dist(nodes[best], b)
      if (score < cost[i] && clearance(nodes[best], b, 0.46) === 1) {
        cost[i] = score
        parent[i] = best
      }
    })
  }
  const route = []
  for (let i = n - 1; i > 0; i = parent[i]) route.unshift(nodes[i])
  return route
}

export function walk(pos, dx, dz) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.19))
  for (let j = 0; j < count; j++) {
    if (free(pos.x + dx / count, pos.z)) pos.x += dx / count
    if (free(pos.x, pos.z + dz / count)) pos.z += dz / count
  }
}
