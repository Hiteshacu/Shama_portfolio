import * as T from 'three'

import { engraveRoof, engraveStone } from './etching.js'
import { grounds } from './grounds.js'
import { lots } from './traversal.js'
import { campanile } from './district.js'
export function buildCity(scene, stations, source = null) {
  let seed = 18
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pi = Math.PI
  const cube = new T.BoxGeometry(),
    crown = new T.DodecahedronGeometry(),
    roof = new T.ConeGeometry(0.7071, 1, 4).rotateY(pi / 4)
  const cyl = new T.CylinderGeometry(1, 1, 1, 12)
  function texture(w, h, draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    draw(ctx)
    const tex = new T.CanvasTexture(canvas)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  function stone(tone, rows) {
    return texture(512, 512, (c) => {
      c.fillStyle = '#85786b'
      c.fillRect(0, 0, 512, 512)
      const h = 512 / rows
      for (let i = 0; i < rows; i++) {
        for (let j = -1; j < rows / 2; j++) {
          const x = (j * 2 + (i % 2)) * h,
            y = i * h
          c.fillStyle = 'hsl(34 19% ' + (tone + rand() * 12) + '%)'
          c.fillRect(x + 1, y + 1, 2 * h - 2, h - 2)
          c.fillStyle = '#ffffff44'
          c.fillRect(x + 1, y + 1, h * 2 - 3, 2)
        }
      }
      for (let i = 0; i < 14000; i++) {
        c.fillStyle = rand() < 0.5 ? '#ffffff21' : '#3e231518'
        c.fillRect(rand() * 512, rand() * 512, 1 + rand() * 4, 1 + rand() * 2)
      }
      engraveStone(c, rand)
    })
  }
  const sheet = source || new Image()
  const tiles = []
  function tile(column, row, tint) {
    const map = texture(624, 624, (c) => {
      c.fillStyle = tint
      c.fillRect(0, 0, 624, 624)
      tiles.push(() => c.drawImage(sheet, 627 * column + 2, 627 * row + 2, 623, 623, 0, 0, 624, 624))
    })
    tiles.push(() => {
      map.needsUpdate = true
    })
    return map
  }
  const plaza = tile(1, 1, '#988877'),
    wall = stone(55, 16),
    shingles = engraveRoof(texture)
  const houses = [tile(0, 0, '#ecd0ae'), tile(1, 0, '#dfae93')]
  sheet.onload = () => tiles.forEach((draw) => draw())
  if (source) sheet.onload()
  else sheet.src = '/city.webp'
  plaza.repeat.set(19, 19)
  wall.repeat.set(1, 2)
  // Each hipped roof uses four distinct triangular UV islands so the tile
  // courses keep their width up the slope, right up to the ridge.
  const hip = new T.BufferGeometry(),
    vertices = [],
    coords = []
  for (let i = 0; i < 4; i++) {
    const corner = (j) => [
      Math.sign(Math.sin((j * pi) / 2 + pi / 4)) * 0.5,
      -0.5,
      Math.sign(Math.cos((j * pi) / 2 + pi / 4)) * 0.5,
    ]
    vertices.push(...corner(i - 1), ...corner(i), 0, 0.5, 0)
    coords.push(0, 0, 1, 0, 0.5, 0.71)
  }
  hip.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  hip.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  hip.computeVertexNormals()
  let feature = null
  const obscurants = []
  const batches = new Map(),
    dummy = new T.Object3D()
  function shape(geo, c, x, y, z, w, h, d, ry = 0, tex = null, rz = 0) {
    const key =
      geo.id +
      '-' +
      (tex?.id ?? 'solid') +
      (!tex && geo === cube ? '_' + Math.floor(x / 32) + '_' + Math.floor(z / 32) : '')
    if (!batches.has(key)) batches.set(key, { geo, tex, items: [] })
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(0, ry, rz)
    dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(), new T.Color(c), feature])
  }
  const block = (...args) => shape(cube, ...args)
  const white = 0xffffff,
    timber = 0x402d29,
    stoneColor = 0xb29d87
  const roofs = [0xb4a69a, 0xe5dbd0, 0xb5a294, 0xeae0cd, 0xcac2ba]
  block(0xddd5c9, 0, -0.14, 0, 82, 0.28, 82, 0, plaza)
  // Paved avenues, curbs and an inlaid compass in the junction.
  for (const s of [-1, 1])
    for (const w of [4.1, 4.55, 25.5]) {
      block(0x8d8275, w * s, 0.001, 0, 0.18, 0.01, 74)
      block(0x8d8275, 0, 0.002, w * s, 74, 0.01, 0.18)
    }
  for (const radius of [4, 3.8, 2.2]) {
    const ring = new T.Mesh(
      new T.RingGeometry(radius - 0.105, radius, 80),
      new T.MeshBasicMaterial({ color: 0x675543 }),
    )
    ring.rotation.x = -pi / 2
    ring.position.y = 0.013
    scene.add(ring)
  }
  for (let k = 0; k < 8; k++)
    block(0x685848, 0, 0.014, 0, 0.054, 0.005, k % 2 ? 7.6 : 4.4, (k * pi) / 8)
  // Curtain walls in the manner of Carcassonne: a battered plinth, a wall
  // walk behind crenellations, and flanking towers every 26 m that alternate
  // round (conical slate roof over a timber hoarding) and square (open,
  // crenellated platform). Low enough for the hills to show beyond.
  const spire = new T.ConeGeometry(1, 1, 16),
    slate = 0x4b4750,
    oak = 0x4a3a33
  for (let i = -17; i <= 17; i++)
    for (const side of [-1, 1])
      for (const axis of [0, 1]) {
        const x = axis ? side * 221 : i * 13,
          z = axis ? i * 13 : side * 221
        const ry = (axis * pi) / 2
        // Along the wall (u) and outward from the city (o).
        const at = (u, o) => (axis ? [x + side * o, z + u] : [x + u, z + side * o])
        const piece = (col, u, o, y, w, h, d, map = null) => {
          const [px, pz] = at(u, o)
          block(col, px, y, pz, w, h, d, ry, map)
        }
        piece(0xa49788, 0, 0.4, 2, 13, 4, 6.6, wall)
        piece(white, 0, 0, 11, 13, 22, 5, wall)
        for (const y of [8, 15.5]) piece(0xb8ac94, 0, 0, y, 13, 0.36, 5.3)
        piece(0x766959, 0, 2.55, 21.5, 13, 0.55, 0.55)
        piece(0xc9b5a1, 0, 0, 22.15, 13, 0.5, 5.6)
        piece(0xa69787, 0, 2.45, 23, 13, 1.2, 0.62, wall)
        piece(0x877967, 0, -2.55, 22.85, 13, 0.9, 0.36)
        for (let k = -3; k <= 3; k++) piece(stoneColor, k * 1.85, 2.45, 24.15, 1.06, 1.15, 0.62)
        // Flanking towers sit on odd segments, so the corners carry one.
        if (i % 2 === 0 || (axis && Math.abs(i) === 17)) continue
        // Keep the stretch of north parapet where the Ash Walker grips the wall clear.
        if (!axis && side < 0 && (i === 1 || i === 3)) continue
        const round = Math.abs(i) === 17 || ((i + 17) / 2) % 2 === 0
        const [tx, tz] = at(0, 1.7)
        if (round) {
          const r = Math.abs(i) === 17 ? 5.6 : 4.3
          shape(cyl, 0xa49788, tx, 2.5, tz, r + 0.55, 5, r + 0.55)
          shape(cyl, white, tx, 15.5, tz, r, 31, r, 0, wall)
          for (const y of [10, 20]) shape(cyl, 0xb8ac94, tx, y, tz, r + 0.12, 0.35, r + 0.12)
          shape(cyl, oak, tx, 31.9, tz, r + 0.42, 1.8, r + 0.42)
          shape(cyl, 0x2b2422, tx, 31.2, tz, r + 0.44, 0.12, r + 0.44)
          shape(spire, slate, tx, 37.3, tz, r + 0.75, 9.4, r + 0.75)
          shape(cyl, timber, tx, 42.6, tz, 0.07, 1.6, 0.07)
          for (const [u, o] of [
            [0, r],
            [r * 0.72, r * 0.69],
            [-r * 0.72, r * 0.69],
          ])
            for (const y of [13, 24]) {
              const [sx, sz] = at(u, 1.7 + o)
              block(0x241e1b, sx, y, sz, 0.3, 1.7, 0.3, ry)
            }
        } else {
          piece(0xa49788, 0, 1.7, 2.5, 9.6, 5, 9.6, wall)
          piece(white, 0, 1.7, 15, 8.6, 30, 8.6, wall)
          for (const y of [10, 20]) piece(0xb8ac94, 0, 1.7, y, 8.9, 0.35, 8.9)
          piece(0xc9b5a1, 0, 1.7, 30.25, 9.1, 0.5, 9.1)
          for (let k = -1.5; k <= 1.5; k++)
            for (const [u, o] of [
              [k * 2.3, 1.7 + 4.25],
              [k * 2.3, 1.7 - 4.25],
              [4.25, 1.7 + k * 2.3],
              [-4.25, 1.7 + k * 2.3],
            ])
              piece(stoneColor, u, o, 31.15, 1.2, 1.3, 1.2)
          for (const y of [13, 24]) piece(0x241e1b, 0, 1.7 + 4.32, y, 0.3, 1.7, 0.1)
          // A banner on every other square tower, printed on the red plate.
          if (((i + 17) / 2) % 4 === 1) {
            const [fx, fz] = at(2.6, 3.4)
            shape(cyl, timber, fx, 34.2, fz, 0.07, 6, 0.07)
            const [bx, bz] = at(3.55, 3.4)
            block(0xb41a11, bx, 36.2, bz, 1.9, 1.15, 0.06, ry)
          }
        }
      }
  // The campanile behind the Clock Gate: plinth, shaft with pilaster strips,
  // an open belfry with paired lancets, and an octagonal spire with corner
  // pinnacles and gabled lucarnes.
  {
    const { x: cx, z: cz } = campanile
    const octagon = new T.ConeGeometry(1, 1, 8).rotateY(pi / 8)
    block(0xa49788, cx, 1, cz, 8.8, 2, 8.8, 0, wall)
    block(white, cx, 16, cz, 7.6, 28, 7.6, 0, wall)
    for (const y of [2.2, 10, 20, 30.15]) block(stoneColor, cx, y, cz, 8.1, 0.45, 8.1)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        block(0xd8c8b0, cx + a * 3.62, 16, cz + b * 3.62, 0.72, 28, 0.72)
        block(0xd8c8b0, cx + a * 3.15, 34.2, cz + b * 3.15, 1.5, 8, 1.5, 0, wall)
        block(stoneColor, cx + a * 3.3, 39.9, cz + b * 3.3, 1.1, 1.6, 1.1)
        shape(roof, 0x4d4a4e, cx + a * 3.3, 42.95, cz + b * 3.3, 1.15, 4.5, 1.15)
      }
    block(white, cx, 34.2, cz, 6.2, 8, 6.2, 0, wall)
    for (let f = 0; f < 4; f++) {
      const nx = [0, 1, 0, -1][f],
        nz = [1, 0, -1, 0][f]
      const face = (col, u, y, out, w, h, d, angle = 0) =>
        block(
          col,
          cx + nx * out + nz * u,
          y,
          cz + nz * out - nx * u,
          w,
          h,
          d,
          (f * pi) / 2,
          null,
          angle,
        )
      for (const u of [-1.05, 1.05]) {
        face(0x1c1918, u, 33.7, 3.12, 1.25, 5, 0.1)
        for (let j = -3; j <= 3; j++)
          face(0x1c1918, u + j * 0.16, 36.2 + (3 - Math.abs(j)) * 0.12, 3.12, 0.22, 0.3, 0.1)
        face(0xd2bb99, u, 33.95, 3.2, 1.6, 0.16, 0.2)
      }
      face(0xd2bb99, 0, 34.2, 3.18, 0.22, 6.2, 0.22)
      for (const y of [6, 14, 24]) face(0x241e1b, 0, y, 3.82, 0.32, 1.9, 0.08)
      for (let k = -3; k <= 3; k++) face(0x877967, k, 37.95, 3.95, 0.34, 0.4, 0.5)
      face(white, 0, 42.4, 2.35, 1, 2, 1.2, 0)
      shape(roof, 0x4d4a4e, cx + nx * 2.35, 44.1, cz + nz * 2.35, 1.4, 1.5, 1.4)
    }
    block(stoneColor, cx, 38.55, cz, 8.4, 0.5, 8.4)
    shape(octagon, 0x4d4a4e, cx, 39.0 + 8.25, cz, 3.65, 16.5, 3.65)
    shape(cyl, timber, cx, 56.5, cz, 0.08, 2.6, 0.08)
    shape(crown, 0xd9b45e, cx, 55.9, cz, 0.28, 0.28, 0.28)
    block(0xb41a11, cx + 0.55, 57.2, cz, 1.05, 0.62, 0.05)
  }
  function house(x, z, w, h, ry, depth = 7.8, rise = 2.5 + rand() * 1.6) {
    const sign = ry ? 1 : 0
    const tex = houses[Math.floor(rand() * houses.length)]
    const top = roofs[Math.floor(rand() * roofs.length)]
    block(
      [0xfff8ed, 0xdddcdc, 0xf4e2cc, 0xcac5b9][Math.floor(rand() * 4)],
      x,
      h / 2,
      z,
      w,
      h,
      depth,
      ry,
      tex,
    )
    block(timber, x, h, z, w + 0.28, 0.24, depth + 0.37, ry)
    shape(hip, top, x, h + rise / 2, z, w + 0.24, rise, depth + 0.24, ry, shingles)
    feature = { x: x + 2.25, z: z + 1.62, base: h + 0.65, top: h + 2.85 }
    block(0xb19883, x + 2.25, h + 1.08, z + 1.62, 0.63, 2.45, 0.69, 0, wall)
    block(timber, x + 2.25, h + 2.31, z + 1.62, 0.81, 0.14, 0.86)
    for (const s of [-1, 1])
      shape(cyl, 0x6e5244, x + 2.25 + s * 0.17, h + 2.56, z + 1.62, 0.135, 0.4, 0.135)
    feature = null
    block(0x756053, x, 0.1, z, w + 0.09, 0.2, depth + 0.12, ry)
    for (let k = 1; k <= 2; k++) block(timber, x, (h * k) / 3, z, w + 0.13, 0.095, depth + 0.14, ry)
    if (Math.max(Math.abs(x), Math.abs(z)) > 94) {
      // Outer streets share instanced masonry and trim. Keep the
      // windows on the atlas and model the doors and cornices in relief.
      for (const s of [-1, 1]) {
        for (const sign of [-1, 1])
          block(
            timber,
            x + s * (w / 2 - 0.031),
            h * 0.5,
            z + sign * (depth / 2 - 0.03),
            0.185,
            h,
            0.185,
          )
        for (const axis of [0, 1]) {
          const u = x + (axis ? s * (w / 2 + 0.06) : 0),
            v = z + (axis ? 0 : s * (depth / 2 + 0.06))
          block(0x4b3425, u, 1.19, v, 1.63, 2.38, 0.14, (axis * pi) / 2)
          for (const k of [0.38, 1.93]) block(0x242122, u, k, v, 1.74, 0.106, 0.19, (axis * pi) / 2)
          block(stoneColor, u, 0.12, v, 2.05, 0.23, 0.89, (axis * pi) / 2)
        }
      }
      return
    }
    // Build the entrance, mouldings, projecting sills and shutters on
    // each elevation, with local coordinates rotated around the footprint.
    for (let side = 0; side < 4; side++) {
      const sx = [0, 1, 0, -1][side],
        sz = [1, 0, -1, 0][side]
      const width = side % 2 ? depth : w,
        offset = (side % 2 ? w : depth) / 2
      function detail(col, u, y, v, a, b, d, angle = 0) {
        block(
          col,
          x + sx * (offset + v) + sz * u,
          y,
          z + sz * (offset + v) - sx * u,
          a,
          b,
          d,
          (side * pi) / 2,
          null,
          angle,
        )
      }
      const oak = 0x5a3322,
        limestone = tex === houses[0] ? 0x68412d : 0xd1b389
      const door = width * 0.111
      detail(oak, 0, h * 0.11, 0.021, door * 1.96, h * 0.227, 0.095)
      for (let n = -4; n <= 4; n++)
        detail(
          n % 2 ? 0x79442d : 0x673721,
          n * door * 0.202,
          h * 0.112,
          0.092,
          door * 0.19,
          h * 0.222,
          0.056,
        )
      for (const s of [-1, 1]) {
        detail(limestone, s * door, h * 0.109, 0.12, 0.146, h * 0.22, 0.28)
        detail(0x2b2420, 0, h * (0.12 + s * 0.065), 0.124, door * 1.86, 0.065, 0.051)
        detail(0xdec085, s * 0.15, h * 0.122, 0.145, 0.07, 0.128, 0.084)
      }
      for (let k = -6; k <= 6; k++) {
        const a = (k * pi) / 13
        detail(
          limestone,
          door * Math.sin(a),
          h * 0.216 + door * 0.87 * Math.cos(a),
          0.109,
          door * 0.26,
          0.157,
          0.234,
          -a,
        )
      }
      detail(0x96816c, 0, 0.094, 0.18, door * 2.54, 0.188, 0.48)
      for (const level of [0, 1, 2]) {
        const cols = tex === houses[0] ? [-0.324, 0, 0.324] : [-0.363, -0.122, 0.122, 0.363]
        for (const f of cols) {
          if (level === 0 && Math.abs(f) < 0.2) continue
          const u = f * width,
            base = ((level + 0.24) * h) / 3
          detail(limestone, u, base, 0.086, width * 0.188, 0.109, 0.26)
          detail(limestone, u, base + h * 0.156, 0.046, width * 0.178, 0.07, 0.13)
          if (tex === houses[0]) {
            for (const s of [-1, 1]) {
              detail(
                0x344736,
                u + s * width * 0.115,
                base + h * 0.077,
                0.068,
                width * 0.05,
                h * 0.151,
                0.073,
                s * 0.025,
              )
              for (const dy of [0.029, 0.124])
                detail(
                  0x262a24,
                  u + s * width * 0.115,
                  base + h * dy,
                  0.112,
                  width * 0.05,
                  0.052,
                  0.022,
                )
            }
          }
        }
      }
    }
    const inward = (sign ? Math.sign(x) : Math.sign(z)) || 1
    const fx = x - sign * inward * (depth / 2 + 0.2),
      fz = z - (1 - sign) * inward * (depth / 2 + 0.2)
    if (rand() > 0.32) {
      for (let j = -3; j <= 3; j++) {
        block(
          j % 2 ? 0xe7cead : 0x84231d,
          fx + j * 0.63 * (1 - sign),
          2.69,
          fz + j * 0.63 * sign,
          0.64,
          0.16,
          1.4,
          ry,
        )
        block(
          j % 2 ? 0xe7cead : 0x84231d,
          fx + j * 0.63 * (1 - sign) - 0.66 * sign * inward,
          2.51,
          fz + j * 0.63 * sign - 0.66 * (1 - sign) * inward,
          0.64,
          0.32,
          0.08,
          ry,
        )
      }
    }
    for (const a of [-1, 1]) {
      block(timber, x + a * (w * 0.5 - 0.08), h / 2, z, 0.14, h, depth + 0.08)
      block(timber, x, h / 2, z + a * (depth * 0.5 - 0.08), w + 0.08, h, 0.14)
    }
  }
  for (const { x, z, w, h, d, rise, anchor } of lots) {
    house(x, z, w - 0.24, h, 0, d - 0.24, rise)
    feature = { x, z, base: h + rise, top: anchor.y + 0.2 }
    shape(cyl, timber, x, h + rise + 0.79, z, 0.062, 2.22, 0.062)
    block(0x40393a, x, anchor.y - 0.045, z, 1.2, 0.093, 0.115)
    for (const s of [-1, 1]) {
      shape(cyl, 0xd5ab62, x + s * 0.5, anchor.y, z, 0.095, 0.22, 0.095)
    }
    block(0xa11611, x + 0.29, anchor.y - 0.41, z, 0.58, 0.44, 0.035)
    feature = null
    if (Math.abs(x) < 24 && Math.abs(z) < 24) {
      const xx = x - Math.sign(x) * (w * 0.5 + 0.21),
        zz = z - Math.sign(z) * (d * 0.5 + 0.21)
      // Flower troughs, ledges, drain pipes, iron balcony rails.
      for (const axis of [0, 1]) {
        const u = axis ? xx : x,
          v = axis ? z : zz
        const rail = (c, y, width, height, depth, offset = 0) =>
          block(
            c,
            u + (axis ? 0 : offset),
            y,
            v + (axis ? offset : 0),
            width,
            height,
            depth,
            (axis * pi) / 2,
          )
        rail(0x423337, h / 2, 0.082, h, 0.088, 3.51)
        const level = h * 0.354
        rail(0x604334, level, 3.52, 0.18, 0.68)
        rail(0x3e3030, level + 0.78, 3.52, 0.055, 0.65)
        for (let k = -7; k <= 7; k++) rail(0x463935, level + 0.4, 0.038, 0.74, 0.6, k * 0.23)
        for (let k = -9; k <= 9; k++) {
          const offset = k * 0.17
          shape(
            crown,
            k % 4 ? [0x637135, 0x526037, 0x778538][Math.floor(rand() * 3)] : 0xd63228,
            u + (axis ? -0.23 * Math.sign(x) : offset),
            level + 0.79 + rand() * 0.21,
            v + (axis ? offset : -0.23 * Math.sign(z)),
            0.21,
            0.17,
            0.18,
          )
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    // West library and east victory hall, with arcades and spires.
    block(0x372c24, 86.96 * s, 2.4, 0, 0.32, 4.8, 2.6)
    for (let k = -5; k <= 5; k++) block(0x664e3b, 86.756 * s, 2.29, k * 0.21, 0.12, 4.58, 0.19)
    block(white, 91 * s, 6, 0, 7.5, 12, 8, 0, wall)
    for (const z of [-3, -1, 1, 3]) {
      shape(cyl, 0xe7d4b4, 87 * s, 4, z, 0.39, 8, 0.39)
      block(timber, 87 * s, 7.88, z, 1, 0.45, 1)
      block(0x981811, 87 * s, 10, z, 0.35, 3, 1.08)
    }
    block(timber, 87 * s, 8, 0, 1, 0.47, 8.9)
    shape(roof, 0x433637, 91 * s, 16, 0, 9, 8, 9)
    block(timber, 91 * s, 20, 0, 0.18, 4, 0.18)
    // Twin lancet windows, recessed belfry and slender corner pinnacles.
    for (const [axis, dir] of [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
    ]) {
      const detail = (offset, y, w, h, depth, color, out = 3.85) => {
        block(
          color,
          91 * s + (axis ? dir * out : offset),
          y,
          axis ? offset : dir * out,
          w,
          h,
          depth,
          (axis * pi) / 2,
        )
      }
      for (const x of [-2.5, 0, 2.5]) {
        detail(x, 9.99, 1.32, 2.78, 0.18, 0x241e1b)
        for (let j = -3; j <= 3; j++) {
          detail(
            x,
            11.4 + (3 - Math.abs(j)) * 0.19,
            1.29 - (3 - Math.abs(j)) * 0.37,
            0.22,
            0.15,
            0x221e18,
          )
        }
        detail(x, 10.1, 0.095, 3.41, 0.25, 0xd2bb99, 3.96)
        detail(x, 8.56, 1.59, 0.13, 0.32, 0xd5c6b2, 3.94)
      }
    }
    for (let i = -1; i <= 1; i += 2) {
      block(white, 88 * s, 8, 5 * i, 3, 16, 3, 0, wall)
      const x = 88 * s,
        z = 5 * i
      const lift = s === i ? 3 : 0
      block(white, x, 18 + lift / 2, z, 3, 4 + lift, 3, 0, wall)
      for (const h of [9, 14, 16 + lift, 19.9 + lift, 20.45 + lift])
        block(stoneColor, x, h, z, 3.51, 0.21, 3.51)
      for (const side of [-1, 1]) {
        for (const m of [-0.58, 0.58]) {
          block(0x1c1918, x + 1.516 * side, 18 + lift, z + m, 0.1, 2.87, 0.73)
          block(0x1c1918, x + m, 18 + lift, z + 1.516 * side, 0.73, 2.87, 0.1)
        }
        for (const k of [-1, 1]) {
          const u = x + side * 1.41,
            v = z + k * 1.41
          block(stoneColor, u, 13.6 + lift * 0.5, v, 0.39, 14 + lift, 0.39)
          shape(roof, 0x484039, u, 21.85 + lift, v, 0.69, 2.78, 0.69)
        }
      }
      shape(roof, 0x443334, x, 24.72 + lift, z, 3.61, 8.66, 3.61)
      shape(cyl, timber, x, 29.35 + lift, z, 0.058, 2, 0.058)
      block(timber, x, 29.74 + lift, z, 0.1, 0.07, 0.79)
    }
  }
  // Street lamps, hanging pennants and cornices along the four avenues.
  const pennant = new T.ConeGeometry(0.56, 1.38, 3).rotateZ(pi)
  for (const side of [-1, 1])
    for (const axis of [0, 1]) {
      for (const x of [-6.72, 6.72]) {
        for (const dist of [8.4, 16, 21.4]) {
          const a = axis ? side * dist : x,
            b = axis ? x : side * dist
          shape(cyl, 0x392b2a, a, 1.97, b, 0.064, 3.94, 0.064)
          shape(cyl, 0x392b2a, a, 0.23, b, 0.14, 0.46, 0.14)
          block(0xffe8af, a, 3.83, b, 0.36, 0.56, 0.36)
          block(timber, a, 3.49, b, 0.47, 0.12, 0.47)
          shape(roof, timber, a, 4.27, b, 0.59, 0.38, 0.59)
          if (dist !== 16) {
            const dx = axis ? 0 : Math.sign(x),
              dz = axis ? Math.sign(x) : 0
            block(timber, a - dx * 0.4, 5.84, b - dz * 0.4, 1.5, 0.082, 0.082, (axis * pi) / 2)
            block(0xb41a11, a - dx * 0.53, 4.7, b - dz * 0.53, 0.91, 2.14, 0.05, (axis * pi) / 2)
            block(
              0xffeabc,
              a - dx * 0.53,
              5,
              b - dz * 0.53,
              0.38,
              0.38,
              0.061,
              (axis * pi) / 2,
              null,
              pi / 4,
            )
            block(timber, a, 5.06, b, 0.08, 2.14, 0.08)
          }
        }
      }
      for (let j = -9; j <= 9; j++) {
        const d = j * 0.765,
          x = axis ? side * 20 : d,
          z = axis ? d : side * 20
        const y = 5.88 + 0.026 * d * d
        block(timber, x, y, z, 0.81, 0.034, 0.035, (axis * pi) / 2, null, d * 0.051)
        shape(pennant, j % 2 ? 0xcb291a : 0xf6dfb8, x, y - 0.51, z, 0.69, 0.74, 0.08, (axis * pi) / 2)
      }
    }
  const clock = texture(256, 256, (c) => {
    c.fillStyle = '#f8e2b8'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.fillStyle = '#432e24'
    for (let j = 0; j < 12; j++) {
      c.fillRect(-4, -114, 8, 24)
      c.rotate(pi / 6)
    }
    c.rotate(-1)
    c.fillRect(-5, -57, 10, 63)
    c.rotate(2)
    c.fillRect(-4, -82, 8, 93)
  })
  for (const s of [-1, 1]) {
    block(white, 0, 8, s * 91, 7.8, 16, 6.2, 0, wall)
    for (let i = 0; i < 4; i++) block(timber, 0, 6 + i * 3.65, s * 91, 8.1, 0.25, 6.6)
    block(timber, 0, 2.3, s * 87.83, 4.7, 4.6, 0.3)
    for (let j = -5; j <= 5; j++) block(0x865436, j * 0.39, 2.1, s * 87.62, 0.36, 4.2, 0.16)
    for (let j = -6; j <= 6; j++) {
      const a = (j * pi) / 13
      block(
        j % 2 ? 0xcaba9c : 0xe5ca9a,
        2.54 * Math.sin(a),
        3.26 + 2.54 * Math.cos(a),
        s * 87.26,
        0.61,
        0.74,
        0.7,
        0,
        null,
        -a,
      )
    }
    for (const side of [-1, 1]) {
      block(0xcaba9c, 2.51 * side, 1.7, s * 87.26, 0.74, 3.4, 0.7)
      for (let j = 0; j < 3; j++) block(timber, 1.12 * side, 1 + j * 1.39, s * 87.43, 1.86, 0.15, 0.12)
    }
    shape(roof, 0x4d4a4e, 0, 20, s * 91, 8.6, 8.5, 7.2)
    block(timber, 0, 24, s * 91, 0.13, 3, 0.13)
    block(0xd62622, 1.2, 24.8, s * 91, 2.35, 1.14, 0.08)
    const dial = new T.Mesh(new T.CircleGeometry(1.45, 40), new T.MeshBasicMaterial({ map: clock }))
    dial.rotation.y = s === -1 ? 0 : pi
    dial.position.set(0, 11.62, s * 87.83)
    scene.add(dial)
    for (const a of [-1, 1]) {
      block(0x9e2020, 2.6 * a, 11, s * 87.79, 1.22, 7.5, 0.12)
      block(0xf3c576, 2.6 * a, 11, s * 87.71, 0.55, 0.55, 0.08, 0, null, pi / 4)
    }
  }
  // Stone thresholds and inlaid compass markings at the four public halls.
  for (const { point: p } of stations) {
    shape(cyl, 0x553f36, p.x, 0.007, p.z, 1.54, 0.014, 1.54)
    shape(cyl, 0xe2dbcf, p.x, 0.016, p.z, 1.41, 0.007, 1.41)
  }
  const outdoors = grounds(scene, { texture, rand, shape, cyl, block, avenue: tile(1, 1, '#988877') })
  for (const { geo, tex, items } of batches.values()) {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshLambertMaterial({ map: tex, flatShading: true }),
      items.length,
    )
    items.forEach(([matrix, color, feature], i) => {
      if (feature) obscurants.push({ mesh, matrix, i, feature, hidden: false })
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    mesh.receiveShadow = true
    mesh.castShadow = tex !== plaza
    scene.add(mesh)
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(720, 32, 24),
    new T.ShaderMaterial({
      uniforms: { seconds: { value: 0 }, profile: { value: 0 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;
    uniform float seconds; uniform float profile;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
    }
    void main(){
      vec3 v=normalize(dir);
      vec3 color=mix(vec3(1.,.83,.58),vec3(.092,.366,.66),smoothstep(.05,.84,v.y));
      vec2 p=v.xz*2./max(.06,v.y)+vec2(seconds*.032,seconds*.006);
      float cloud=noise(p)*.52+noise(2.14*p)*.27+noise(4.4*p)*.14+noise(9.5*p)*.07;
      color=mix(color,vec3(1.,.94,.84),smoothstep(.43,.68,cloud)*.92);
      // A large low sun stands due north, framed by the avenue behind the Clock Gate and the
      // campanile as seen from the square, so the walled skyline cuts across
      // it as in the title plate. It is pure vermilion so the ink pass prints
      // it on the red plate, with a brushed, uneven rim. The opening and
      // portrait draw their own disc, so the sky's sun steps aside.
      vec3 disk=normalize(vec3(-.055,.19,-.98));
      float sun=distance(v,disk);
      vec3 side=normalize(cross(disk,vec3(0,1,0))),up=cross(side,disk);
      float turn=atan(dot(v,up),dot(v,side));
      float rim=.152+.0012*sin(turn*5.+1.3)+.0016*(noise(vec2(turn*40.,1.7))-.5);
      color+=vec3(.5,.22,.05)*exp(-sun*3.2)*(1.-profile);
      color=mix(color,vec3(.9,.035,.018),(1.-profile)*(1.-smoothstep(rim-.004,rim,sun)));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  sky.renderOrder = -1
  scene.add(sky)
  const fragments = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xf8f4e2 }),
    330,
  )
  scene.add(fragments)
  const flock = new T.BufferGeometry()
  const wings = new T.BufferAttribute(new Float32Array(18 * 12 * 3), 3)
  flock.setAttribute('position', wings)
  const birds = new T.Mesh(flock, new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x291918 }))
  birds.frustumCulled = false
  scene.add(birds)
  const hidden = new T.Matrix4().makeTranslation(0, -60, 0)
  return (t, camera, profile, pos) => {
    outdoors(t)
    sky.material.uniforms.seconds.value = t
    const dx = camera.position.x - pos.x,
      dz = camera.position.z - pos.z
    for (const part of obscurants) {
      const { x, z, base, top } = part.feature
      const r = ((x - pos.x) * dx + (z - pos.z) * dz) / (dx * dx + dz * dz + 0.001)
      const y = pos.y + 1 + (camera.position.y - pos.y - 1) * r
      const occluded =
        r > -0.1 &&
        r < 1.12 &&
        y > base - 0.85 &&
        y < top + 0.85 &&
        (x - pos.x - r * dx) ** 2 + (z - pos.z - r * dz) ** 2 < 0.84
      if (occluded === part.hidden) continue
      part.hidden = occluded
      part.mesh.setMatrixAt(part.i, occluded ? hidden : part.matrix)
      part.mesh.instanceMatrix.needsUpdate = true
    }
    sky.material.uniforms.profile.value = profile
    for (let i = 0; i < 18; i++) {
      const angle = i * 0.24 + t * 0.115
      const x = Math.sin(angle) * 26,
        y = 12 + Math.sin(i * 9) * 2 + Math.sin(angle * 3),
        z = -Math.cos(angle) * 26
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1,
          h = Math.sin(t * 5 + i) * 0.21,
          start = i * 12 + j * 6
        for (const [k, [a, b, c]] of [
          [0, 0, -0.15],
          [0, 0, 0.19],
          [0.32, 0.1, 0],
          [0.32, 0.1, 0],
          [0, 0, 0.19],
          [0.67, h, 0.17],
        ].entries())
          wings.setXYZ(start + k, x + a * side, y + b, z + c)
      }
    }
    wings.needsUpdate = true
    sky.position.copy(camera.position)
    for (let i = 0; i < 330; i++) {
      dummy.position.set(
        pos.x + ((i * 17.51 + t * 1.74 - pos.x + 400) % 56) - 28,
        21 - ((i * 3.51 + t * 1.83) % 21) + Math.sin(i + t) * 0.25,
        pos.z + ((i * 37.58 - pos.z + 400) % 56) - 28,
      )
      dummy.scale.set(0.065, 0.018, 0.032)
      dummy.rotation.set(i + t, i * 7 + t * 2, t * 3)
      dummy.updateMatrix()
      fragments.setMatrixAt(i, dummy.matrix)
    }
    fragments.frustumCulled = false
    fragments.instanceMatrix.needsUpdate = true
  }
}
