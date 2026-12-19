import * as T from 'three'
import { signals, lots } from './traversal.js'

// Two hip launchers attach to the ends of a single rooftop crossbar.
// Steam is left behind in world space so its arc reflects the actual flight.
export function effects(scene, hero) {
  const cables = [-1, 1].map((side) => {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(0.017, 0.011, 1, 6),
      new T.MeshBasicMaterial({ color: 0x252328 }),
    )
    const shine = new T.Mesh(
      new T.CylinderGeometry(0.005, 0.006, 1, 5),
      new T.MeshBasicMaterial({ color: 0xfff1c5 }),
    )
    shine.position.z = 0.014
    mesh.add(shine)
    scene.add(mesh)
    return { side, mesh }
  })
  const from = new T.Vector3(),
    to = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d'),
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [u, c] of [
    [0, '#fff'],
    [0.32, '#ffffffa1'],
    [1, '#ffffff00'],
  ])
    grad.addColorStop(u, c)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  const puff = new T.CanvasTexture(canvas)
  function cloud(count, color, size, opacity) {
    const g = new T.BufferGeometry()
    const attr = new T.BufferAttribute(new Float32Array(count * 3), 3)
    g.setAttribute('position', attr)
    const points = new T.Points(
      g,
      new T.PointsMaterial({ size, map: puff, color, opacity, transparent: true, depthWrite: false }),
    )
    points.frustumCulled = false
    scene.add(points)
    return { points, attr }
  }
  // Soft contact at street level and on the gallery floor.
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.21, 0.87),
    new T.MeshBasicMaterial({
      color: 0x000000,
      map: puff,
      transparent: true,
      depthWrite: false,
      opacity: 0.69,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.043
  hero.root.add(shadow)
  // A common breeze bends chimney smoke and the rooftop signals eastward.
  const stacks = lots.filter((l, i) => i % 4 === 0)
  const haze = cloud(stacks.length * 12, 0xe8e6de, 3.9, 0.155)
  const trail = cloud(64, 0xfffbef, 0.45, 0.46)
  const smoke = signals.map(() => cloud(50, 0xffaa31, 2.25, 0.36))
  const glows = signals.map((l) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: 0xffc243,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    sprite.position.copy(l.anchor)
    scene.add(sprite)
    return sprite
  })
  const line = Array.from({ length: 32 }, () => new T.Vector3(0, -30, 0))
  let elapsed = 0
  return (t, dt, body, step, glide) => {
    shadow.visible = body.grounded && body.pos.y < 0.15
    let n = 0
    for (const l of stacks) {
      for (let k = 0; k < 12; k++) {
        const u = (k / 12 + t * 0.115 + l.x * 0.18 + 50) % 1
        haze.attr.setXYZ(
          n++,
          l.x + 2.25 + u * u * 6 + Math.sin(u * 8 + t + l.x) * u,
          l.h + 2.8 + u * 8.3,
          l.z + 1.62 + Math.cos(t + l.z + u * 7) * u,
        )
      }
    }
    haze.attr.needsUpdate = true
    const c = body.cable
    if (c) hero.hips.updateWorldMatrix(true, false)
    for (const { mesh, side } of cables) {
      mesh.visible = !!c
      if (!c) continue
      from.set(0.24 * side, 0.035, -0.09).applyMatrix4(hero.hips.matrixWorld)
      to.copy(c.l.anchor)
      to.x += side * 0.5
      to.lerpVectors(from, to, Math.min(1, c.age * 11))
      mesh.position.lerpVectors(from, to, 0.5)
      to.sub(from)
      mesh.scale.y = to.length()
      mesh.quaternion.setFromUnitVectors(up, to.normalize())
    }
    elapsed += dt
    while (elapsed >= 0.018) {
      elapsed -= 0.018
      const sample = line.pop()
      if (c || glide) sample.copy(body.pos)
      else sample.set(0, -30, 0)
      line.unshift(sample)
    }
    line.forEach((p, i) => {
      for (let j = 0; j < 2; j++) {
        const a = t * 14 - i * 0.25 + j * Math.PI,
          r = 0.23 + 0.009 * i
        trail.attr.setXYZ(
          i * 2 + j,
          p.x + Math.cos(a) * r,
          p.y + 0.87 + i * 0.013,
          p.z + Math.sin(a) * r,
        )
      }
    })
    trail.attr.needsUpdate = true
    smoke.forEach(({ points, attr }, i) => {
      const visible = step >= i
      points.visible = glows[i].visible = visible
      if (!visible) return
      const p = signals[i].anchor
      const color = i === step ? 0xff9323 : 0x39ecaa
      points.material.color.setHex(color)
      points.material.opacity = i === step ? 0.32 : 0.11
      glows[i].material.color.setHex(color)
      glows[i].scale.setScalar((i === step ? 3.2 : 0.45) + Math.sin(t * 6) * 0.26)
      for (let k = 0; k < 50; k++) {
        const u = (k / 50 + t * 0.27) % 1
        attr.setXYZ(
          k,
          p.x + u * u * 3 + Math.sin(k * 8 + t) * u,
          p.y + 1.95 + u * 7.5,
          p.z + Math.cos(k * 13 + t) * u,
        )
      }
      attr.needsUpdate = true
    })
  }
}

export function soundscape() {
  let ctx,
    master,
    wind,
    enabled = false
  function note(freq, end, duration, gain, delay = 0) {
    if (!enabled) return
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      start = ctx.currentTime + delay
    osc.frequency.setValueAtTime(freq, start)
    osc.frequency.exponentialRampToValueAtTime(end, start + duration)
    amp.gain.setValueAtTime(gain, start)
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(amp).connect(master)
    osc.start(start)
    osc.stop(start + duration)
  }
  function bell() {
    note(392, 390, 2.5, 0.12)
    note(788, 780, 1.3, 0.044)
    note(1177, 1174, 0.45, 0.04)
  }
  return {
    toggle() {
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.connect(ctx.destination)
        const noise = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter()
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const a = buffer.getChannelData(0)
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
        noise.buffer = buffer
        noise.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = 550
        wind = ctx.createGain()
        wind.gain.value = 0.045
        noise.connect(filter).connect(wind).connect(master)
        noise.start()
      }
      enabled = !enabled
      if (enabled) {
        ctx.resume()
        bell()
      } else ctx.suspend()
      return enabled
    },
    update(speed) {
      if (enabled) wind.gain.setTargetAtTime(0.04 + speed * 0.012, ctx.currentTime, 0.13)
    },
    fire() {
      note(1020, 105, 0.29, 0.11)
      note(180, 40, 0.45, 0.22)
    },
    land() {
      note(128, 38, 0.23, 0.15)
    },
    bell,
    finish() {
      bell()
      note(494, 494, 1.6, 0.09, 0.3)
      note(587, 587, 2, 0.11, 0.6)
      note(784, 784, 3, 0.12, 0.9)
    },
    close() {
      ctx?.close()
    },
  }
}
