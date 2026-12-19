import * as T from 'three'

// The country beyond the walls: three ranges of hills, each a step paler and
// further away (aerial perspective), cypresses on the near slopes and a
// walled hill town on the eastern ridge. Everything here is scenery without
// collision. Fog is disabled so the ink pass, not the haze, sets how faint
// each range prints; the silhouettes come from its depth outlines.
const wall = 221

// Distance from the centre to the square city wall along an azimuth, so the
// ranges keep a constant margin from the corners as well as the sides.
const square = (a) => wall / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))

const ranges = [
  { inner: 268, outer: 372, base: 12, amp: 36, color: 0xc4b9a3, seed: 11 },
  { inner: 372, outer: 540, base: 38, amp: 84, color: 0xd6cdbb, seed: 29 },
  { inner: 540, outer: 760, base: 92, amp: 156, color: 0xe6dfd0, seed: 53 },
]
// The hill town crowns the middle range, east-north-east of the Citadel, so
// it stands beside the scout in the opening view.
export const town = { range: 1, angle: -0.4, height: 104, radius: 40 }

function profile(range) {
  let seed = range.seed
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const waves = Array.from({ length: 7 }, (_, k) => ({
    f: k + 1 + Math.floor(rand() * 3) * (k + 1),
    p: rand() * Math.PI * 2,
    a: 1 / (k + 1.4),
  }))
  const total = waves.reduce((s, w) => s + w.a, 0)
  const crest = (a) => {
    const n = waves.reduce((s, w) => s + w.a * Math.sin(w.f * a + w.p), 0) / total
    return range.base + range.amp * Math.pow(0.5 + 0.5 * n, 1.45)
  }
  // Where the crest line sits between the inner and outer foot of the range.
  const ridge = (a) => 0.42 + 0.16 * Math.sin(3 * a + range.seed)
  return { crest, ridge }
}

export function horizon(scene) {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const solid = (color) => new T.MeshLambertMaterial({ color, flatShading: true, fog: false })
  const shapes = ranges.map((range, index) => {
    const { crest, ridge } = profile(range)
    const plateau = (a) => {
      if (index !== town.range) return 0
      const d = Math.atan2(Math.sin(a - town.angle), Math.cos(a - town.angle))
      return Math.exp(-((d / 0.115) ** 4))
    }
    const top = (a) => {
      const p = plateau(a)
      return crest(a) * (1 - p) + town.height * p
    }
    // Height at azimuth a and fraction s across the range, from its inner foot.
    const height = (a, s) => {
      const r = ridge(a)
      const u = s < r ? s / r : (1 - s) / (1 - r)
      const shoulder = s < r ? u * u * (3 - 2 * u) : 0.3 + 0.7 * u * u * (3 - 2 * u)
      const flat = plateau(a) * (Math.abs(s - r) < 0.27 ? 1 : 0)
      return top(a) * Math.max(shoulder, flat)
    }
    const radius = (a, s) => square(a) - wall + range.inner + s * (range.outer - range.inner)
    return { range, height, radius, ridge }
  })
  const group = new T.Group()
  group.name = 'Horizon'
  scene.add(group)
  // Open fields between the walls and the first range.
  const fields = new T.Mesh(
    new T.CircleGeometry(1150, 96).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ color: 0xd8d0b4 }),
  )
  fields.position.y = -0.4
  group.add(fields)
  for (const { range, height, radius } of shapes) {
    const n = 320,
      m = 9
    const position = []
    const index = []
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      for (let j = 0; j <= m; j++) {
        const s = j / m
        // Small irregularities break up the regular facets into slopes.
        const jitter = j && j < m ? (rand() - 0.5) * 0.06 : 0
        const r = radius(a, s + jitter)
        const y = height(a, s) * (1 + (rand() - 0.5) * 0.08 * Math.sin(s * Math.PI)) - 0.4
        position.push(Math.cos(a) * r, y, Math.sin(a) * r)
        if (i < n && j < m) {
          const p = i * (m + 1) + j,
            q = p + m + 1
          index.push(p, p + 1, q, q, p + 1, q + 1)
        }
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const hills = new T.Mesh(geometry, solid(range.color))
    hills.receiveShadow = false
    group.add(hills)
  }
  const dummy = new T.Object3D()
  function instances(geometry, color, list) {
    const mesh = new T.InstancedMesh(geometry, solid(0xffffff), list.length)
    list.forEach(([x, y, z, w, h, d, ry = 0, tint = color], i) => {
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.rotation.set(0, ry, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, new T.Color(tint))
    })
    group.add(mesh)
    return mesh
  }
  // Cypresses and poplars on the foothills, in loose clumps.
  const near = shapes[0]
  const trees = []
  for (let k = 0; k < 70; k++) {
    const a = rand() * Math.PI * 2
    for (let j = 0; j < 2 + Math.floor(rand() * 4); j++) {
      const b = a + (rand() - 0.5) * 0.03,
        s = 0.08 + rand() * 0.3
      const r = near.radius(b, s),
        h = 9 + rand() * 7
      trees.push([Math.cos(b) * r, near.height(b, s) + h * 0.45, Math.sin(b) * r, 1.5, h, 1.5])
    }
  }
  instances(new T.ConeGeometry(1, 1, 7), 0x4c5634, trees)
  // The hill town: houses packed inside a ring wall, a castle keep and a
  // cathedral with its bell tower, all standing on the levelled crest.
  const hill = shapes[town.range]
  const s0 = hill.ridge(town.angle)
  const r0 = hill.radius(town.angle, s0)
  const cx = Math.cos(town.angle) * r0,
    cz = Math.sin(town.angle) * r0,
    ground = town.height - 0.6
  const homes = [],
    roofs = []
  const walls = ['#efe6d6', '#e2d6c2', '#f6efe2', '#d8cbb4']
  for (let k = 0; k < 120; k++) {
    const a = rand() * Math.PI * 2,
      d = Math.sqrt(rand()) * (town.radius - 7)
    const x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d
    const w = 4 + rand() * 4,
      h = 4 + rand() * 5,
      depth = 4 + rand() * 3,
      ry = Math.round(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.2
    homes.push([x, ground + h / 2, z, w, h, depth, ry, walls[k % 4]])
    roofs.push([x, ground + h + 1.3, z, w + 0.4, 2.6, depth + 0.4, ry, 0x8c7462])
  }
  // Ring wall with round towers every 30 degrees.
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2
    const x = cx + Math.cos(a) * town.radius,
      z = cz + Math.sin(a) * town.radius
    homes.push([x, ground + 4, z, 6.2, 9, 1.6, -a + Math.PI / 2, '#d9cdb7'])
  }
  const towers = []
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    const x = cx + Math.cos(a) * town.radius,
      z = cz + Math.sin(a) * town.radius
    towers.push([x, ground + 6.5, z, 2.6, 14, 2.6, 0, 0xe2d6c2])
    roofs.push([x, ground + 15.6, z, 3.4, 4.2, 3.4, 0, 0x6f6460])
  }
  // Keep at the high point, cathedral nave and a campanile with a spire.
  homes.push([cx + 14, ground + 11, cz - 8, 12, 22, 12, 0.2, '#e8dcc6'])
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    towers.push([cx + 14 + u * 6.3, ground + 14, cz - 8 + v * 6.3, 3.1, 28, 3.1, 0, 0xddd0b8])
  homes.push([cx - 8, ground + 8, cz + 6, 26, 16, 10, -0.15, '#efe4d0'])
  roofs.push([cx - 8, ground + 19.5, cz + 6, 26.4, 7, 10.4, -0.15, 0x6f6460])
  homes.push([cx - 25, ground + 17, cz + 9, 5.4, 34, 5.4, -0.15, '#f1e7d4'])
  roofs.push([cx - 25, ground + 41, cz + 9, 5.6, 14, 5.6, -0.15, 0x5c5352])
  instances(new T.BoxGeometry(), 0xffffff, homes)
  instances(new T.CylinderGeometry(1, 1, 1, 10), 0xffffff, towers)
  instances(new T.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4), 0xffffff, roofs)
  return group
}
