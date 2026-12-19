import { Box3, Vector2, Vector3, Raycaster, Plane } from 'three'
import { lots, floorAt } from './traversal.js'
import { doorHit, mainDoors } from './doors.js'
import { free, halls, campanile } from './district.js'
const ray = new Raycaster(),
  point = new Vector2(),
  ground = new Plane(new Vector3(0, 1, 0), 0)
const volumes = [...lots, ...halls, campanile].map((l) => ({
  l,
  box: new Box3(
    new Vector3(l.x - l.w / 2, 0, l.z - l.d / 2),
    new Vector3(l.x + l.w / 2, l.h, l.z + l.d / 2),
  ),
  // The four faces of a hipped house roof: its ridge point and eaves corners.
  roof:
    l.hall === undefined && !l.tower
      ? [
          new Vector3(l.x, l.y, l.z),
          ...[
            [-1, -1],
            [-1, 1],
            [1, 1],
            [1, -1],
          ].map(([x, z]) => new Vector3(l.x + (x * l.w) / 2, l.h, l.z + (z * l.d) / 2)),
        ]
      : null,
}))
export function pickClick(camera, canvas, e) {
  const b = canvas.getBoundingClientRect()
  point.set(((e.clientX - b.left) * 2) / b.width - 1, 1 - ((e.clientY - b.top) * 2) / b.height)
  ray.setFromCamera(point, camera)
  const r = ray.ray,
    hit = new Vector3()
  const destination = r.intersectPlane(ground, new Vector3())
  let distance = destination ? r.origin.distanceTo(destination) : Infinity
  let result = destination && free(destination.x, destination.z, 0.34) ? { point: destination } : null
  for (const { l, box } of volumes) {
    if (r.intersectBox(box, hit) && hit.distanceTo(r.origin) < distance) {
      distance = hit.distanceTo(r.origin)
      const door = doorHit(l, hit)
      result = door ? { door } : { roof: l }
    }
    if (l.hall !== undefined) {
      if (result?.roof === l) result = { door: mainDoors[l.hall] }
      continue
    }
    if (l.tower) {
      if (result?.roof === l) result = { roof: perch(l, hit) }
      continue
    }
    const peak = new Vector3(l.x, l.y, l.z)
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) => new Vector3(l.x + (x * l.w) / 2, l.h, l.z + (z * l.d) / 2))
    for (let j = 0; j < 4; j++) {
      if (
        r.intersectTriangle(peak, corners[j], corners[(j + 1) % 4], false, hit) &&
        hit.distanceTo(r.origin) < distance
      ) {
        distance = hit.distanceTo(r.origin)
        result = { roof: l }
      }
    }
  }
  return result
}

// A rope target on the roofline of any hall or tower, above the point where the
// aim struck its wall, so the scout lands where the player pointed.
export function perch(b, hit) {
  const inset = (half) => Math.min(1.3, half - 0.3)
  const x = Math.min(b.x + b.w / 2 - inset(b.w / 2), Math.max(b.x - b.w / 2 + inset(b.w / 2), hit.x))
  const z = Math.min(b.z + b.d / 2 - inset(b.d / 2), Math.max(b.z - b.d / 2 + inset(b.d / 2), hit.z))
  const y = floorAt(x, z)
  return { x, z, w: 2, d: 2, h: y, rise: 0, y, anchor: new Vector3(x, y + 1.9, z), building: b }
}
const sight = new Vector3()
// Free aim: the first roof, hall or tower a ray from the camera meets through
// the given screen point, within reach of the scout. The rope lands on that
// building's roof just above the point the ray struck.
export function aimAt(camera, x, y, from, reach = 90) {
  point.set(x, y)
  ray.setFromCamera(point, camera)
  const r = ray.ray
  const floor = r.intersectPlane(ground, sight)
  let distance = floor ? r.origin.distanceTo(floor) : Infinity
  let best = null,
    spot = null
  const hit = new Vector3()
  const consider = (l) => {
    const d = hit.distanceTo(r.origin)
    if (d >= distance) return
    const range = Math.hypot(hit.x - from.x, hit.z - from.z)
    if (range > reach || Math.hypot(l.x - from.x, l.z - from.z) < 3.5) return
    distance = d
    best = l
    spot = hit.clone()
  }
  for (const { l, box, roof } of volumes) {
    if (Math.hypot(l.x - from.x, l.z - from.z) > reach + 12) continue
    if (r.intersectBox(box, hit)) consider(l)
    if (!roof) continue
    for (let j = 1; j <= 4; j++)
      if (r.intersectTriangle(roof[0], roof[j], roof[(j % 4) + 1], false, hit)) consider(l)
  }
  return best && perch(best, spot)
}
