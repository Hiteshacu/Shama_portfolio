import { blocks, bounds, halls, campanile } from './district.js'
import { Vector3, MathUtils } from 'three'

// The renderer, camera boom, rope targets and runner use the same roof pitches.
export const lots = []
for (const b of blocks) {
  if (b.hall !== undefined || b.tower) continue
  const nx = Math.round(b.w / 8),
    nz = Math.round(b.d / 8)
  for (let j = 0; j < nx; j++)
    for (let k = 0; k < nz; k++) {
      const x = b.x + ((j + 0.5) / nx - 0.5) * b.w,
        z = b.z + ((k + 0.5) / nz - 0.5) * b.d
      const w = b.w / nx,
        d = b.d / nz
      const h =
          7.1 +
          (Math.max(Math.abs(x), Math.abs(z)) > 90 ? ((lots.length * 13) % 6) * 0.72 : 0) +
          ((lots.length * 7) % 5) * 0.55,
        rise = 2.25 + (lots.length % 3) * 0.29
      lots.push({ x, z, w, d, h, rise, y: h + rise, anchor: new Vector3(x, h + rise + 1.9, z) })
    }
}
// Spatial buckets keep cost independent of the size of the city.
const cells = new Map()
const key = (x, z) => Math.floor(x / 16) * 64 + Math.floor(z / 16)
for (const l of [...lots, ...halls, campanile]) {
  for (let x = Math.floor((l.x - l.w / 2 - 1) / 16); x <= Math.floor((l.x + l.w / 2 + 1) / 16); x++)
    for (let z = Math.floor((l.z - l.d / 2 - 1) / 16); z <= Math.floor((l.z + l.d / 2 + 1) / 16); z++) {
      const k = x * 64 + z
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(l)
    }
}
export function floorAt(x, z, pad = 0) {
  let y = 0
  for (const l of cells.get(key(x, z)) || []) {
    const u = Math.abs(x - l.x),
      v = Math.abs(z - l.z)
    if (u > l.w / 2 + pad || v > l.d / 2 + pad) continue
    const f = Math.max((u * 2) / l.w, (v * 2) / l.d)
    y = Math.max(y, l.h + l.rise * Math.max(0, 1 - f))
  }
  return y
}
export const signals = [
  [-11, -11],
  [11, -11],
  [11, 11],
].map(([x, z]) => lots.find((l) => l.x === x && l.z === z))
export function pick(pos, yaw, goal) {
  let best = null,
    score = Infinity
  for (const l of lots) {
    const dx = l.x - pos.x,
      dz = l.z - pos.z,
      dist = Math.hypot(dx, dz)
    if (dist < 5 || dist > 34) continue
    const alignment = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz) / dist
    const weight = dist + 26 * (1 - alignment)
    if (l === goal) return l
    if (weight < score) {
      score = weight
      best = l
    }
  }
  return best
}
const clamp = MathUtils.clamp
export function runner(pos) {
  const v = new Vector3(),
    radial = new Vector3()
  const body = {
    pos,
    v,
    grounded: true,
    cable: null,
    impact: 0,
    grace: 0,
    bank: 0,
    reset(point) {
      pos.copy(point)
      v.setScalar(0)
      body.cable = null
      body.grounded = true
      body.grace = body.impact = body.bank = 0
    },
    fire(l) {
      if (!l || body.cable) return
      const delta = radial.subVectors(l.anchor, pos)
      const range = Math.hypot(delta.x, delta.z)
      if (range < 0.1) return
      const lift = clamp(Math.sqrt(34 * Math.max(2, delta.y)), 9, 24)
      body.cable = {
        l,
        age: 0,
        length: delta.length(),
        held: true,
        timeout: Math.max(3.7, range / 16 + 2),
      }
      v.y = Math.max(lift, v.y * 0.75)
      const impulse = clamp(range * 0.47, 4, 11)
      v.x = v.x * 0.35 + (delta.x / range) * impulse
      v.z = v.z * 0.35 + (delta.z / range) * impulse
      body.grounded = false
      body.grace = 0
    },
    letGo(heldTime = body.cable?.age) {
      const c = body.cable
      if (!c) return
      // Tap to winch all the way in. Releasing a held line preserves launch velocity.
      if (heldTime < 0.24) c.held = false
      else body.cable = null
    },
    jump() {
      if (body.cable) {
        body.cable = null
        v.y = clamp(v.y + 6, 8, 24)
        v.x *= 1.15
        v.z *= 1.15
      } else if (body.grounded || body.grace > 0) v.y = 7.45
      else return
      body.grounded = false
      body.grace = 0
    },
    step(dt, input, steer) {
      const count = Math.ceil(dt * 120)
      for (let n = 0; n < count; n++) integrate(dt / count, input, steer)
    },
  }
  function integrate(dt, input, steer) {
    body.grace = Math.max(0, body.grace - dt)
    body.impact *= Math.exp(-dt * 7)
    const c = body.cable
    let bank = 0
    v.y -= 20 * dt
    if (c) {
      c.age += dt
      const delta = radial.subVectors(c.l.anchor, pos)
      delta.y -= 0.95
      const range = Math.max(0.001, Math.hypot(delta.x, delta.z)),
        dx = delta.x / range,
        dz = delta.z / range
      // Gas propels the scout up past the cornice. Steering adds a tangential swing.
      const side = clamp(steer ?? (input.z * dx - input.x * dz) / 2, -1, 1)
      // Steering on a held line opens the brake on the drum. Preserve the
      // tangential component instead of homing the scout straight to the mast.
      const orbit = c.held && Math.abs(side) > 0.16 && c.age > 0.19
      bank = side * 0.62
      const along = v.x * dx + v.z * dz,
        across = v.z * dx - v.x * dz
      const speed = orbit ? clamp((range - 6) * 1.5, -4, 11) : Math.min(19, range * 2.85)
      const boost = clamp((speed - along) * (orbit ? 2.4 : 6), -52, 29) * dt
      const curve = (side * (orbit ? 28 : 18) - across * (orbit ? 1.45 : 5)) * dt
      v.x += dx * boost - dz * curve
      v.z += dz * boost + dx * curve
      // Look ahead to clear higher roofs and the four gate towers en route.
      let top = c.l.y + Math.min(3, range * 0.36)
      if (!orbit && range > 6) {
        for (let r = 0; r < Math.min(range - 3, 21); r += 3) {
          top = Math.max(top, floorAt(pos.x + r * dx, pos.z + r * dz, 0.4) + 2.6)
        }
      }
      const height = top - pos.y
      if (height > 0) v.y += clamp(20 + height * 19 - 8 * v.y, 0, 61) * dt
      // A line pulls only when taut, with its maximum length reduced by the reel.
      const len = delta.length()
      delta.normalize()
      c.length = orbit
        ? Math.max(5.25, c.length - 5 * dt)
        : Math.max(1.2, Math.min(c.length - 8 * dt, len + 0.06))
      if (len > c.length) {
        const tension = clamp((len - c.length) * 220 - v.dot(delta) * 17, 0, 125)
        v.addScaledVector(delta, tension * dt)
      }
      if ((range < 1.5 && pos.y > c.l.y - 0.45) || c.age > c.timeout) {
        body.cable = null
        if (!c.held) {
          v.x *= 0.17
          v.z *= 0.17
        }
      }
    } else {
      const k =
        1 -
        Math.exp(-dt * (body.grounded ? (input.lengthSq() ? 10 : 15) : input.lengthSq() ? 2.35 : 0.32))
      v.x += (input.x - v.x) * k
      v.z += (input.z - v.z) * k
    }
    body.bank += (bank - body.bank) * (1 - Math.exp(-dt * 7))
    const start = pos.y
    const y = start + v.y * dt
    for (const axis of ['x', 'z']) {
      const next = pos[axis] + v[axis] * dt
      const wall = floorAt(axis === 'x' ? next : pos.x, axis === 'z' ? next : pos.z, 0.32)
      if (Math.abs(next) <= bounds && wall <= Math.max(start, y) + 0.19) pos[axis] = next
      else v[axis] = 0
    }
    const floor = floorAt(pos.x, pos.z, 0.32)
    if (y <= floor || (body.grounded && start - floor < 0.24)) {
      if (!body.grounded && v.y < -3) body.impact = Math.min(1, -v.y / 16)
      pos.y = floor
      v.y = 0
      body.grounded = true
      body.grace = 0.11
      if (c && c.age > 0.28 && Math.hypot(pos.x - c.l.x, pos.z - c.l.z) < 3) body.cable = null
    } else {
      pos.y = y
      body.grounded = false
    }
  }
  return body
}
