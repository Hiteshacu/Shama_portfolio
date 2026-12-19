import { Vector3 } from 'three'
import { lots } from './traversal.js'
import { halls, free } from './district.js'

export const doors = []
export const houseDoors = new Map()
for (const [index, l] of [...halls, ...lots].entries()) {
  const group = []
  const section = l.hall ?? (index + Math.floor(index / 4)) % 4
  for (const [nx, nz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    if (l.hall !== undefined && nx * l.x + nz * l.z >= 0) continue
    const x = l.x + (nx * l.w) / 2,
      z = l.z + (nz * l.d) / 2
    const point = new Vector3(x + nx * 1.5, 0, z + nz * 1.5)
    if (!free(point.x, point.z, 0.67)) continue
    const d = { l, section, x, z, nx, nz, point, id: index }
    group.push(d)
    doors.push(d)
  }
  houseDoors.set(l, group)
}
export const mainDoors = halls.map((h) => houseDoors.get(h)[0])
export function threshold(p, max = 2.45) {
  let closest = null,
    distance = max
  for (const d of doors) {
    const a = p.x - d.x,
      b = p.z - d.z
    if (Math.abs(a) > max || Math.abs(b) > max) continue
    const depth = a * d.nx + b * d.nz,
      across = Math.abs(a * d.nz - b * d.nx)
    if (depth < 0 || across > (d.l.hall === undefined ? 1.27 : 2.1)) continue
    const r = Math.hypot(a, b)
    if (r < distance) {
      distance = r
      closest = d
    }
  }
  return closest
}
export function doorHit(l, p) {
  if (p.y > (l.hall === undefined ? 2.68 : 5)) return null
  return houseDoors
    .get(l)
    ?.find((d) => Math.hypot(p.x - d.x, p.z - d.z) < (l.hall === undefined ? 1.08 : 2.6))
}
