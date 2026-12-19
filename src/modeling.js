import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const { sin, cos, PI: pi } = Math
export const tau = pi * 2
const vec = (...args) => new T.Vector3(...args)
export function joint(parent, name, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

// Build cross-sections first, then combine the rigid pieces at each joint.
// Color and UV coordinates belong to vertices so buckles and stitching share draws.
export function atelier(atlas) {
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const print = new T.MeshBasicMaterial({ vertexColors: true, map: atlas, side: T.DoubleSide })
  cloth.name = 'Canvas and leather'
  print.name = 'Ink'
  const batches = new Map()
  function add(parent, geo, color, printed = false) {
    const c = new T.Color(color)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!batches.has(parent)) batches.set(parent, [[], []])
    batches.get(parent)[printed ? 1 : 0].push(geo)
    return geo
  }
  function stitch() {
    for (const [parent, groups] of batches)
      groups.forEach((geos, i) => {
        if (!geos.length) return
        const mesh = new T.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos), i ? print : cloth)
        mesh.name = parent.name + (i ? '_print' : '_form')
        mesh.castShadow = true
        parent.add(mesh)
      })
    batches.clear()
  }
  function surface(parent, color, n, m, point, printed = false) {
    const coords = [],
      uv = [],
      index = []
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, u = 0, v = 0] = point(i / n, j / m, i, j)
        coords.push(x, y, z)
        uv.push(u / 1254, 1 - v / 1254)
        if (i < n && j < m) {
          const a = j * (n + 1) + i,
            b = a + n + 1
          index.push(a, b, a + 1, a + 1, b, b + 1)
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    return add(parent, geo, color, printed)
  }
  // Rows from low to high [height, half-width, depth, z-offset, x-offset].
  function form(parent, color, rows, uv = null, fold = 0, n = 24) {
    return surface(
      parent,
      color,
      n,
      rows.length - 1,
      (u, v, i, j) => {
        const [y, w, d = w, z = 0, x = 0] = rows[j],
          a = u * tau
        const r = 1 + fold * (sin(a * 5 + j * 0.6) + cos(a * 3 - j * 0.42))
        return [x + sin(a) * w * r, y, z - d * cos(a) * r, ...(uv ? uv(a, v, j) : [])]
      },
      !!uv,
    )
  }
  function oval(p, c, x, y, z, w, h, d) {
    return add(p, new T.SphereGeometry(1, 14, 10).scale(w, h, d).translate(x, y, z), c)
  }
  function box(p, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    return add(p, new T.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), c)
  }
  function cord(p, c, points, radius = 0.002, flat = 1, n = 12, k = 6) {
    const curve = new T.CatmullRomCurve3(points.map((a) => vec(...a)))
    const frames = curve.computeFrenetFrames(n, false)
    return surface(p, c, k, n, (u, v, i, j) => {
      const r = typeof radius === 'function' ? radius(v) : radius
      return curve
        .getPointAt(v)
        .addScaledVector(frames.normals[j], r * cos(u * tau))
        .addScaledVector(frames.binormals[j], r * flat * sin(u * tau))
        .toArray()
    })
  }
  return { add, stitch, form, oval, box, cord, surface }
}
