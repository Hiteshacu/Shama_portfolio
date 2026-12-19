import * as T from 'three'
import { districts } from './district.js'
import { projects, skills, education, awards, more, email } from './data.js'
import { atelier } from './modeling.js'

// Every hall shares one two-storey plan in metres, front door on +z. A
// double-height entrance hall opens onto a gallery wing on each side and a
// stair hall behind it. The stair climbs along the north wall to a landing
// that overlooks the entrance hall and opens into two upper rooms.
export const storey = 4.4
const roofline = storey * 2
const R = 0.32
export const stair = { x0: -2.6, x1: 3.4, z0: -7.7, z1: -6.1 }
export const rooms = [
  { level: 0, x0: -4, x1: 4, z0: 0, z1: 8, open: true, wall: 'north' },
  { level: 0, x0: -10, x1: -4, z0: -8, z1: 8, wall: 'west' },
  { level: 0, x0: 4, x1: 10, z0: -8, z1: 8, wall: 'east' },
  { level: 0, x0: -4, x1: 4, z0: -8, z1: 0, wall: 'south' },
  { level: 1, x0: -4, x1: 4, z0: -8, z1: 0 },
  { level: 1, x0: -10, x1: -4, z0: -8, z1: 8, wall: 'west' },
  { level: 1, x0: 4, x1: 10, z0: -8, z1: 8, wall: 'east' },
].map((r, n) => ({ ...r, n }))
// Openings, already narrowed by the scout's radius at their jambs.
export const doors = [
  { level: 0, x0: -4.4, x1: -3.6, z0: 3.32, z1: 4.68 },
  { level: 0, x0: 3.6, x1: 4.4, z0: 3.32, z1: 4.68 },
  { level: 0, x0: -4.4, x1: -3.6, z0: -4.18, z1: -2.82 },
  { level: 0, x0: 3.6, x1: 4.4, z0: -4.18, z1: -2.82 },
  { level: 0, x0: -0.88, x1: 0.88, z0: -0.4, z1: 0.4 },
  { level: 1, x0: -4.4, x1: -3.6, z0: -4.18, z1: -2.82 },
  { level: 1, x0: 3.6, x1: 4.4, z0: -4.18, z1: -2.82 },
]
export const exit = { level: 0, x0: -0.88, x1: 0.88, z0: 7.5, z1: 8.6 }
export const spawn = new T.Vector3(0, 0, 4.9)
const names = [
  [
    'Entrance hall',
    'Education wing',
    'Skills workshop',
    'Stair hall',
    'Landing',
    'Reading room',
    'Study',
  ],
  [
    'Entrance hall',
    'Flagship projects',
    'Field projects',
    'Stair hall',
    'Landing',
    'West archive',
    'East archive',
  ],
  ['Entrance hall', 'First places', 'Runners-up', 'Stair hall', 'Landing', 'Bronze room', 'Press room'],
  ['Entrance hall', 'Code desk', 'Network desk', 'Stair hall', 'Landing', 'Records room', 'Map room'],
]
export const floors = ['Ground floor', 'Upper floor']

const inside = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m
export const onStair = (x, z) => x > stair.x0 && x < stair.x1 && z > stair.z0 + R && z < stair.z1 - R
// Under the flight on the ground floor, and the open stairwell upstairs.
function stairwell(level, x, z) {
  if (z <= stair.z0 - R || z >= stair.z1 + R) return false
  return level ? x > stair.x0 - R && x < stair.x1 : x > stair.x0 && x < stair.x1 + R
}
export const levelOf = (p) => (p.y > storey / 2 ? 1 : 0)
export function heightAt(x, z, level) {
  if (onStair(x, z)) return storey * Math.min(1, Math.max(0, (x - stair.x0) / (stair.x1 - stair.x0)))
  return level * storey
}
export function walkable(level, x, z, blocks = []) {
  if (stairwell(level, x, z)) return false
  for (const b of blocks)
    if (b.level === level && x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) return false
  return (
    rooms.some((r) => r.level === level && inside(r, x, z, R)) ||
    [...doors, exit].some((d) => d.level === level && inside(d, x, z, 0))
  )
}
// Moves the scout on the plan. The flight can be entered only from its foot
// on the ground floor or its head on the landing, and the height follows it.
export function stride(p, dx, dz, blocks) {
  const level = levelOf(p)
  const can = (x, z) => {
    const was = onStair(p.x, p.z),
      next = onStair(x, z)
    if (was && next) return true
    if (next) return level ? p.x >= stair.x1 - 0.06 : p.x <= stair.x0 + 0.06
    if (was) {
      if (x <= stair.x0) return walkable(0, x, z, blocks)
      if (x >= stair.x1) return walkable(1, x, z, blocks)
      return false
    }
    return walkable(level, x, z, blocks)
  }
  if (can(p.x + dx, p.z)) p.x += dx
  if (can(p.x, p.z + dz)) p.z += dz
  p.y = heightAt(p.x, p.z, levelOf(p))
}
export function roomAt(p) {
  const level = levelOf(p)
  if (onStair(p.x, p.z)) return rooms[level ? 4 : 3]
  return (
    rooms.find((r) => r.level === level && inside(r, p.x, p.z, 0)) ||
    rooms
      .filter((r) => r.level === level)
      .sort(
        (a, b) =>
          Math.hypot(p.x - (a.x0 + a.x1) / 2, p.z - (a.z0 + a.z1) / 2) -
          Math.hypot(p.x - (b.x0 + b.x1) / 2, p.z - (b.z0 + b.z1) / 2),
      )[0]
  )
}
// The room graph: every doorway, and the flight between the stair hall and the landing.
const links = doors.map((d) => {
  const x = (d.x0 + d.x1) / 2,
    z = (d.z0 + d.z1) / 2,
    y = d.level * storey
  const across = d.x1 - d.x0 < d.z1 - d.z0
  const a = new T.Vector3(across ? x - 0.75 : x, y, across ? z : z - 0.75)
  const b = new T.Vector3(across ? x + 0.75 : x, y, across ? z : z + 0.75)
  return { a, b, via: [], ra: roomAt(a).n, rb: roomAt(b).n }
})
// Up the flight from its foot, past its head, then clear of the stairwell.
const flight = (stair.z0 + stair.z1) / 2
links.push({
  a: new T.Vector3(stair.x0 - 0.55, 0, flight),
  via: [new T.Vector3(stair.x1 + 0.2, storey, flight)],
  b: new T.Vector3(stair.x1 + 0.2, storey, stair.z1 + 0.8),
  ra: 3,
  rb: 4,
})
// Breadth-first through the rooms, then through each doorway on the way.
export function route(from, to) {
  const start = roomAt(from).n,
    goal = roomAt(to).n
  const back = new Map([[start, null]])
  const queue = [start]
  while (queue.length) {
    const n = queue.shift()
    if (n === goal) break
    for (const l of links)
      for (const [p, q, way] of [
        [l.ra, l.rb, [l.a, ...l.via, l.b]],
        [l.rb, l.ra, [l.b, ...[...l.via].reverse(), l.a]],
      ])
        if (p === n && !back.has(q)) {
          back.set(q, { from: n, way })
          queue.push(q)
        }
  }
  const path = [to.clone()]
  for (let n = goal; back.get(n); n = back.get(n).from) {
    path.unshift(...back.get(n).way.map((p) => p.clone()))
  }
  return path
}
// Open space for the camera boom: rooms on the scout's floor, its doorways,
// the stair and the entrance hall, which rises through both floors.
export function clear(level, x, z) {
  if (onStair(x, z)) return true
  return (
    rooms.some((r) => (r.level === level || (r.open && level)) && inside(r, x, z, 0.14)) ||
    doors.some((d) => d.level === level && inside(d, x, z, -0.1))
  )
}
export function ceilingAt(level, x, z) {
  return level || inside(rooms[0], x, z, 0) ? roofline - 0.35 : storey - 0.35
}

const ordinal = { 1: 'First place', 2: 'Second place', 3: 'Third place' }
const stack = [...new Set(projects.flatMap((p) => p.stack))]
// The displays in each hall, room by room. Every hall shows only its own part
// of the portfolio; each display opens the matching page or project.
function displays(section) {
  if (section === 0)
    return [
      [
        {
          kicker: '01 / About',
          title: 'Shama Patwardhan',
          lines: ['AI & Data Science student', 'Udupi, Karnataka'],
        },
        {
          kicker: 'Approach',
          title: 'Questions I can test',
          lines: ['Can a student trace an answer back to a page?'],
        },
      ],
      education.map(([year, degree, school, grade]) => ({
        kicker: year,
        title: degree,
        lines: [school, grade],
      })),
      skills.map(([group, ...items]) => ({
        kicker: 'Skills',
        title: group,
        lines: [items.join('  ·  ')],
      })),
      [
        {
          kicker: 'In practice',
          title: 'Python · SQL · FastAPI',
          lines: ['Machine learning and NLP in everyday tools'],
        },
      ],
      [],
      [
        {
          kicker: 'From the notebook',
          title: 'Keep every citation',
          lines: ['Can a writer shorten a paragraph and keep every citation intact?'],
        },
      ],
      [{ kicker: 'Next stop', title: 'Clock Gate', lines: ['Four projects wait at the north gate'] }],
    ]
  if (section === 1)
    return [
      [
        {
          kicker: '02 / Projects',
          title: 'Selected work',
          lines: ['From PDFs to privacy', projects.length + ' projects'],
        },
        { kicker: 'Open source', title: 'All repositories', lines: ['github.com/Shama-patwardhan'] },
      ],
      projects.slice(0, 2).map((p, n) => ({
        kicker: p.category,
        title: p.title,
        lines: [p.summary],
        part: { project: n },
      })),
      projects.slice(2).map((p, n) => ({
        kicker: p.category,
        title: p.title,
        lines: [p.summary],
        part: { project: n + 2 },
      })),
      [{ kicker: 'Toolkit', title: 'The stack', lines: [stack.join('  ·  ')] }],
      [],
      more
        .slice(0, 4)
        .map(([, name, about]) => ({ kicker: 'Repository', title: name, lines: [about] })),
      more.slice(4).map(([, name, about]) => ({ kicker: 'Repository', title: name, lines: [about] })),
    ]
  const prize = ([rank, event, host, year]) => ({
    kicker: ordinal[rank] + (year ? '  ·  ' + year : ''),
    title: event,
    lines: [host],
  })
  if (section === 2)
    return [
      [
        {
          kicker: '03 / Awards',
          title: 'In good company',
          lines: [awards.length + ' podium finishes', 'Hackathons and exhibitions'],
        },
        {
          kicker: 'The podium',
          title: awards.filter((a) => a[0] === 1).length + ' first places',
          lines: [
            awards.filter((a) => a[0] === 2).length +
              ' second  ·  ' +
              awards.filter((a) => a[0] === 3).length +
              ' third',
          ],
        },
      ],
      awards.filter((a) => a[0] === 1).map(prize),
      awards.filter((a) => a[0] === 2).map(prize),
      [],
      [],
      awards.filter((a) => a[0] === 3).map(prize),
      awards
        .filter((a) => a[4])
        .map(([, event, host]) => ({ kicker: 'In the news', title: event, lines: [host] })),
    ]
  return [
    [
      { kicker: '04 / Contact', title: 'Write to Shama', lines: [email.replace('mailto:', '')] },
      { kicker: 'Based in', title: 'Udupi, India', lines: ['Karnataka'] },
    ],
    [{ kicker: 'Code', title: 'GitHub', lines: ['Shama-patwardhan'] }],
    [{ kicker: 'Network', title: 'LinkedIn', lines: ['Shama Patwardhan'] }],
    [],
    [],
    [{ kicker: 'Résumé', title: 'Shama’s CV', lines: ['Education, projects and awards on one page'] }],
    [
      {
        kicker: 'Studying at',
        title: 'SMVITM, Udupi',
        lines: ['B.E. AI & Data Science  ·  Class of 2027'],
      },
    ],
  ]
}
// Where a display hangs: on the outer wall of a wing, or either side of the
// doorway in the wall between the entrance hall and the stair hall.
function mount(room, k, n) {
  const y = room.level * storey
  if (room.wall === 'west' || room.wall === 'east') {
    const s = room.wall === 'west' ? 1 : -1
    return {
      x: s > 0 ? room.x0 + 0.12 : room.x1 - 0.12,
      z: room.z0 + ((room.z1 - room.z0) * (k + 0.5)) / n,
      y,
      a: (s * Math.PI) / 2,
      nx: s,
      nz: 0,
    }
  }
  const s = room.wall === 'north' ? 1 : -1
  return { x: n === 1 ? -2.6 : k ? 2.6 : -2.6, z: s * 0.12, y, a: s > 0 ? 0 : Math.PI, nx: 0, nz: s }
}
// The pure plan of one hall: its displays and the stands the scout walks around.
export function plan(section) {
  const items = [],
    blocks = []
  displays(section).forEach((list, n) =>
    list.forEach((d, k) => {
      const room = rooms[n],
        m = mount(room, k, list.length)
      const stand = (out) => [m.x + m.nx * out, m.z + m.nz * out]
      const [lx, lz] = stand(0.75),
        [sx, sz] = stand(1.95)
      const along = m.nx ? [0.3, 0.8] : [0.8, 0.3]
      blocks.push({
        level: room.level,
        x0: lx - along[0],
        x1: lx + along[0],
        z0: lz - along[1],
        z1: lz + along[1],
      })
      items.push({
        ...d,
        station: section,
        room: n,
        level: room.level,
        mount: m,
        x: sx,
        z: sz,
        point: new T.Vector3(sx, m.y, sz),
      })
    }),
  )
  // Shelves or cases against the inner wing walls, benches in the entrance
  // hall and the long table on the landing.
  for (const s of [-1, 1]) {
    blocks.push({ level: 0, x0: s * 4.45 - 0.3, x1: s * 4.45 + 0.3, z0: -2.1, z1: 2.6 })
    blocks.push({ level: 1, x0: s * 4.45 - 0.3, x1: s * 4.45 + 0.3, z0: -1.6, z1: 7.4 })
    blocks.push({ level: 0, x0: s * 3.25 - 0.28, x1: s * 3.25 + 0.28, z0: 5.1, z1: 7.5 })
  }
  blocks.push({ level: 1, x0: -1.6, x1: 1.6, z0: -3.9, z1: -2.7 })
  return { items, blocks, names: names[section], title: districts[section][1] }
}

function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'))
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
// Wrapped lines of a placard, shrinking the type when a title runs long.
function wrap(c, text, width) {
  const words = text.split(' '),
    out = []
  let line = ''
  for (const w of words) {
    const next = line ? line + ' ' + w : w
    if (c.measureText(next).width > width && line) {
      out.push(line)
      line = w
    } else line = next
  }
  if (line) out.push(line)
  return out
}
function placard({ kicker, title, lines }, section, n) {
  return texture(768, 548, (c) => {
    c.fillStyle = '#fbf6ea'
    c.fillRect(0, 0, 768, 548)
    c.strokeStyle = '#1f1b18'
    c.lineWidth = 3
    c.strokeRect(20, 20, 728, 508)
    c.lineWidth = 1
    c.strokeRect(30, 30, 708, 488)
    c.textAlign = 'center'
    c.fillStyle = '#c8231a'
    c.font = '600 22px Inter, sans-serif'
    c.fillText(kicker.toUpperCase().split('').join(' '), 384, 92, 660)
    c.fillStyle = '#1b1714'
    let size = 70
    c.font = 'italic ' + size + 'px Georgia'
    while (c.measureText(title).width > 650 && size > 40)
      c.font = 'italic ' + (size -= 4) + 'px Georgia'
    c.fillText(title, 384, 190)
    c.fillStyle = '#c8231a'
    c.fillRect(304, 226, 160, 3)
    c.fillStyle = '#2c2723'
    c.font = '31px Georgia'
    let y = 296
    for (const line of lines)
      for (const row of wrap(c, line, 620)) {
        if (y > 470) break
        c.fillText(row, 384, y)
        y += 46
      }
    c.fillStyle = '#7d7268'
    c.font = '600 17px Inter, sans-serif'
    c.fillText(districts[section][0].toUpperCase() + '  ·  ' + (n + 1), 384, 505)
  })
}
const day = () =>
  texture(256, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#fffefa')
    g.addColorStop(1, '#c9c7c0')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = '#8a8882'
    for (let j = 0; j < 8; j++) {
      const x = j * 40,
        y = 380 + Math.sin(j * 7) * 24
      c.beginPath()
      c.moveTo(x - 36, 512)
      c.lineTo(x - 36, y)
      c.lineTo(x, y - 50)
      c.lineTo(x + 36, y)
      c.lineTo(x + 36, 512)
      c.fill()
    }
    c.fillStyle = '#272221'
    for (let x = 0; x <= 256; x += 64) c.fillRect(x, 0, 7, 512)
    for (let y = 0; y < 512; y += 100) c.fillRect(0, y, 256, 8)
  })
function boards() {
  const map = texture(1024, 1024, (c) => {
    for (let j = 0; j < 34; j++)
      for (let i = -1; i < 5; i++) {
        const x = (i + (j % 2) * 0.5) * 205,
          y = j * 31
        c.fillStyle = 'hsl(27 30% ' + (34 + Math.random() * 14) + '%)'
        c.fillRect(x, y, 205, 31)
        c.strokeStyle = '#160f0b'
        c.strokeRect(x, y, 205, 31)
        for (let k = 0; k < 23; k++) {
          c.fillStyle = k % 2 ? '#ffecce23' : '#24150923'
          c.fillRect(x + Math.random() * 103, y + Math.random() * 30, Math.random() * 103, 0.9)
        }
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export function gallery(section) {
  const layout = plan(section)
  const scene = new T.Scene()
  const kit = atelier(null),
    room = new T.Group()
  scene.add(room)
  const oak = 0x3a2b23,
    iron = 0x171513,
    brass = 0xc5ad74,
    plaster = 0xd9cdb2,
    stone = 0xb9ad98,
    scarlet = 0xc8231a
  const box = (...a) => kit.box(room, ...a)
  const post = (color, x, y, z, r, h) =>
    kit.add(room, new T.CylinderGeometry(r, r * 1.15, h, 12).translate(x, y, z), color)
  function plane(map, x, y, z, w, h, angle = 0, basic = true) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      basic ? new T.MeshBasicMaterial({ map }) : new T.MeshLambertMaterial({ map }),
    )
    mesh.position.set(x, y, z)
    mesh.rotation.y = angle
    scene.add(mesh)
    return mesh
  }
  // Board floors. The upper floor leaves the entrance hall open and a well
  // around the stair.
  const wood = boards()
  function floor(x0, x1, z0, z1, y) {
    const geo = new T.PlaneGeometry(x1 - x0, z1 - z0)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * (x1 - x0)) / 7, (uv.getY(i) * (z1 - z0)) / 6)
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ map: wood }))
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set((x0 + x1) / 2, y + 0.002, (z0 + z1) / 2)
    mesh.receiveShadow = true
    scene.add(mesh)
    if (y > 0) box(0xc2b393, (x0 + x1) / 2, y - 0.13, (z0 + z1) / 2, x1 - x0, 0.26, z1 - z0)
  }
  floor(-10, 10, -8, 8, 0)
  floor(-10, -4, -8, 8, storey)
  floor(4, 10, -8, 8, storey)
  floor(-4, 4, stair.z1, 0, storey)
  floor(-4, stair.x0, -8, stair.z1, storey)
  floor(stair.x1, 4, -8, stair.z1, storey)
  // Walls with openings. A gap is [from, to, bottom, top] along the wall.
  function wall(axis, at, from, to, bottom, height, gaps = [], color = plaster) {
    const cuts = gaps.filter(([a, b]) => b > from && a < to).sort((p, q) => p[0] - q[0])
    let cursor = from
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return
      const mid = (a + b) / 2,
        h = y1 - y0
      if (axis === 'x') box(color, at, y0 + h / 2, mid, 0.24, h, b - a)
      else box(color, mid, y0 + h / 2, at, b - a, h, 0.24)
    }
    for (const [a, b, g0, g1] of cuts) {
      piece(cursor, a, bottom, bottom + height)
      piece(a, b, bottom, g0)
      piece(a, b, g1, bottom + height)
      cursor = b
    }
    piece(cursor, to, bottom, bottom + height)
  }
  const door = 2.7
  wall('x', -10, -8, 8, 0, roofline)
  wall('x', 10, -8, 8, 0, roofline)
  wall('z', -8, -10, 10, 0, roofline, [
    [-8.2, -5.8, 1.1, 3.6],
    [5.8, 8.2, 1.1, 3.6],
    [-8.2, -5.8, 5.5, 8],
    [5.8, 8.2, 5.5, 8],
  ])
  wall('z', 8, -10, 10, 0, roofline, [
    [-1.2, 1.2, 0, 2.9],
    [-1.6, 1.6, 4.4, 7.6],
    [-8.2, -5.8, 1.1, 3.6],
    [5.8, 8.2, 1.1, 3.6],
    [-8.2, -5.8, 5.5, 8],
    [5.8, 8.2, 5.5, 8],
  ])
  for (const s of [-1, 1]) {
    const inner = [
      [-4.5, -2.5, 0, door],
      [3, 5, 0, door],
      [-4.5, -2.5, storey, storey + door],
    ]
    wall('x', s * 4, -8, 8, 0, roofline, inner)
    // Door cases, lintels and a moulded skirting along each wing.
    for (const [a, b, y] of inner) {
      box(oak, s * 4, y + door + 0.1, (a + b) / 2, 0.36, 0.2, b - a + 0.4)
      for (const z of [a, b]) box(oak, s * 4, y + door / 2, z, 0.34, door, 0.14)
    }
  }
  wall('z', 0, -4, 4, 0, storey, [[-1.2, 1.2, 0, 2.9]])
  box(oak, 0, 3.05, 0, 2.8, 0.24, 0.36)
  // Ceilings, beams and cornices.
  box(0x6d5541, 0, roofline + 0.08, 0, 20.4, 0.16, 16.4)
  for (let z = -7; z <= 7; z += 2.8) box(oak, 0, roofline - 0.15, z, 20, 0.28, 0.3)
  for (const [x0, x1] of [
    [-10, -4],
    [4, 10],
  ])
    for (let z = -6.5; z <= 6.5; z += 3.25)
      box(oak, (x0 + x1) / 2, storey - 0.4, z, x1 - x0, 0.26, 0.26)
  for (const y of [0.07, storey + 0.07]) {
    for (const s of [-1, 1]) box(oak, s * 9.86, y, 0, 0.06, 0.14, 16)
    box(oak, 0, y, -7.86, 20, 0.14, 0.06)
  }
  // Windows in the end walls, and a tall light above the front door.
  const light = day()
  for (const z of [-7.86, 7.86])
    for (const x of [-7, 7])
      for (const y of [2.35, 6.75]) {
        plane(light, x, y, z, 2.42, 2.52, z < 0 ? 0 : Math.PI)
        box(oak, x, y - 1.3, z + Math.sign(-z) * 0.12, 2.6, 0.12, 0.34)
      }
  plane(light, 0, 6, 7.86, 3.22, 3.22, Math.PI)
  // Daylight through the open front door.
  plane(light, 0, 1.45, 8.13, 2.42, 2.92, Math.PI)
  // The flight of steps, its string and balusters.
  const steps = 15,
    run = (stair.x1 - stair.x0) / steps,
    rise = storey / steps
  for (let k = 0; k < steps; k++) {
    const x = stair.x0 + (k + 0.5) * run,
      h = (k + 1) * rise
    box(k % 2 ? 0x4a3729 : 0x54402f, x, h / 2, (stair.z0 + stair.z1) / 2, run, h, stair.z1 - stair.z0)
    box(0x6b5440, x, h + 0.015, (stair.z0 + stair.z1) / 2, run + 0.04, 0.03, stair.z1 - stair.z0 + 0.04)
    post(iron, x, h + 0.48, stair.z1 - 0.06, 0.018, 0.96)
  }
  const pitch = Math.atan2(storey, stair.x1 - stair.x0),
    span = Math.hypot(storey, stair.x1 - stair.x0)
  box(oak, (stair.x0 + stair.x1) / 2, storey / 2 + 0.98, stair.z1 - 0.06, span, 0.08, 0.1, 0, 0, pitch)
  // Balustrades round the stairwell and along the balcony over the entrance hall.
  function rail(x0, z0, x1, z1, y) {
    const len = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(-(z1 - z0), x1 - x0)
    box(oak, (x0 + x1) / 2, y + 1, (z0 + z1) / 2, len, 0.09, 0.12, 0, a)
    box(oak, (x0 + x1) / 2, y + 0.06, (z0 + z1) / 2, len, 0.12, 0.14, 0, a)
    for (let t = 0; t <= len; t += 0.24)
      post(iron, x0 + ((x1 - x0) * t) / len, y + 0.53, z0 + ((z1 - z0) * t) / len, 0.016, 0.92)
  }
  rail(-4, 0.05, 4, 0.05, storey)
  rail(stair.x0 - 0.05, stair.z1 + 0.05, stair.x1, stair.z1 + 0.05, storey)
  rail(stair.x0 - 0.05, stair.z0, stair.x0 - 0.05, stair.z1 + 0.05, storey)
  // A vermilion runner from the door to the stair hall, and rugs in each wing.
  box(scarlet, 0, 0.012, 3.6, 2.1, 0.02, 8.4)
  for (const s of [-1, 1]) for (const y of [0, storey]) box(scarlet, s * 7, y + 0.012, 0, 1.6, 0.02, 12)
  box(scarlet, 0, storey + 0.012, -3.3, 6.2, 0.02, 3.4)
  // Displays: a framed placard on the wall above a slanted lectern.
  layout.items.forEach((item, n) => {
    const { x, z, y, a, nx, nz } = item.mount
    const at = (out, h) => [x + nx * out, y + h, z + nz * out]
    box(oak, ...at(0.04, 1.95), 2.62, 1.92, 0.08, 0, a)
    box(brass, ...at(0.08, 1.95), 2.5, 1.8, 0.04, 0, a)
    item.mesh = plane(placard(item, section, n), ...at(0.105, 1.95), 2.36, 1.68, a)
    const [lx, , lz] = at(0.75, 0)
    for (const s of [-1, 1]) post(oak, lx + nz * s * 0.6, y + 0.45, lz - nx * s * 0.6, 0.05, 0.9)
    box(oak, lx, y + 0.95, lz, nx ? 0.55 : 1.45, 0.08, nx ? 1.45 : 0.55, nz * 0.32, 0, -nx * 0.32)
    // Each hall keeps its own objects on the lectern.
    const objects = [
      () => {
        for (let k = -1; k <= 1; k++)
          box(
            [0x6c2d24, 0x2d3b45, 0x3b3226][k + 1],
            lx + nz * k * 0.38,
            y + 1.04,
            lz - nx * k * 0.38,
            0.3,
            0.07,
            0.42,
            0,
            a,
          )
      },
      () => {
        box(0xe9dfc6, lx, y + 1.02, lz, nx ? 0.42 : 1.1, 0.02, nx ? 1.1 : 0.42, 0, a)
        for (let k = -2; k <= 2; k++)
          box(iron, lx + nz * k * 0.18, y + 1.04, lz - nx * k * 0.18, 0.05, 0.03, 0.3, 0, a)
      },
      () => {
        post(brass, lx, y + 1.14, lz, 0.06, 0.3)
        kit.add(room, new T.CylinderGeometry(0.2, 0.05, 0.3, 20).translate(lx, y + 1.42, lz), brass)
      },
      () => {
        for (let k = -1; k <= 1; k++)
          box(
            0xf2e7cf,
            lx + nz * k * 0.36,
            y + 1.03,
            lz - nx * k * 0.36,
            0.3,
            0.03,
            0.2,
            0,
            a + k * 0.2,
          )
        box(scarlet, lx, y + 1.06, lz, 0.08, 0.04, 0.08)
      },
    ]
    objects[section]()
  })
  // Furniture along the inner walls of each wing, by hall.
  for (const s of [-1, 1])
    for (const y of [0, storey]) {
      const x = s * 4.45
      const segments = y ? [[-1.6, 7.4]] : [[-2.1, 2.6]]
      for (const [z0, z1] of segments) {
        const len = z1 - z0,
          mid = (z0 + z1) / 2
        if (section === 0 || section === 1) {
          box(oak, x, y + 1.25, mid, 0.5, 2.5, len)
          for (let r = 0; r < 5; r++)
            for (let k = 0; k < len / 0.16 - 1; k++)
              box(
                [0x5b4535, 0x72563b, 0x433835, 0xa28d6a, 0x312524, 0x7c2a21][(k * 3 + r + section) % 6],
                x + s * 0.08,
                y + 0.18 + r * 0.48 + 0.15,
                z0 + 0.12 + k * 0.16,
                0.34,
                0.26 + ((k * 7 + r) % 4) * 0.03,
                0.13,
              )
        } else if (section === 2) {
          for (let k = 0; k < Math.floor(len / 1.3); k++) {
            const z = z0 + 0.65 + k * 1.3
            box(oak, x, y + 0.45, z, 0.55, 0.9, 1.1)
            box(0xdfe6e3, x, y + 1.4, z, 0.5, 1, 1.05)
            post(brass, x, y + 1.15, z, 0.07, 0.2)
            kit.add(room, new T.CylinderGeometry(0.16, 0.05, 0.28, 16).translate(x, y + 1.4, z), brass)
          }
        } else {
          box(oak, x, y + 1.2, mid, 0.5, 2.4, len)
          for (let r = 0; r < 6; r++)
            for (let k = 0; k < len / 0.42 - 1; k++)
              box(0xefe4cc, x + s * 0.2, y + 0.3 + r * 0.36, z0 + 0.3 + k * 0.42, 0.12, 0.2, 0.3)
        }
      }
    }
  // Benches in the entrance hall and a long table on the landing.
  for (const s of [-1, 1]) {
    box(oak, s * 3.25, 0.45, 6.3, 0.55, 0.1, 2.4)
    for (const z of [5.3, 7.3]) box(oak, s * 3.25, 0.22, z, 0.5, 0.44, 0.1)
  }
  box(oak, 0, storey + 0.8, -3.3, 3.2, 0.1, 1.2)
  for (const [dx, dz] of [
    [-1.4, -0.5],
    [1.4, -0.5],
    [-1.4, 0.5],
    [1.4, 0.5],
  ])
    box(oak, dx, storey + 0.4, -3.3 + dz, 0.08, 0.8, 0.08)
  // Wrought-iron candle wheels: one in the entrance hall, one over the landing.
  for (const [cx, cy, cz, r] of [
    [0, 6.2, 4, 1.4],
    [0, storey + 3.1, -3.3, 0.9],
  ]) {
    kit.add(room, new T.TorusGeometry(r, 0.05, 8, 52).rotateX(Math.PI / 2).translate(cx, cy, cz), iron)
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6,
        x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a)
      post(0xffefc4, x, cy + 0.17, z, 0.05, 0.3)
      kit.oval(room, 0xffffff, x, cy + 0.38, z, 0.045, 0.11, 0.045)
    }
    kit.cord(
      room,
      iron,
      [
        [cx, cy, cz],
        [cx, (cy + roofline) / 2, cz],
        [cx, roofline, cz],
      ],
      0.025,
    )
  }
  kit.stitch()
  room.traverse((o) => {
    o.receiveShadow = true
    o.castShadow = false
  })
  scene.add(new T.HemisphereLight(0xfffaf0, 0xd8cbb6, 1.6))
  const sun = new T.DirectionalLight(0xfffbed, 1.7)
  sun.position.set(5, 14, 9)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, bottom: -12, top: 12, far: 40 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.02
  sun.shadow.bias = -0.0004
  scene.add(sun)
  const glows = [
    [0, 5.6, 4],
    [0, storey + 2.6, -3.3],
  ].map(([x, y, z]) => {
    const glow = new T.PointLight(0xffe8c5, 22, 14)
    glow.position.set(x, y, z)
    scene.add(glow)
    return glow
  })
  const dust = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(520 * 3), 3)
  dust.setAttribute('position', coords)
  for (let i = 0; i < 520; i++)
    coords.setXYZ(i, Math.random() * 19 - 9.5, Math.random() * 8.4, Math.random() * 15 - 7.5)
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({ size: 0.022, color: 0xffffff, transparent: true, opacity: 0.51 }),
  )
  scene.add(motes)
  return {
    scene,
    ...layout,
    animate(t) {
      motes.position.y = Math.sin(t * 0.37) * 0.18
      glows.forEach((g, i) => (g.intensity = 22 + Math.sin(t * 5 + i) * 0.9))
    },
  }
}
