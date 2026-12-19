import * as T from 'three'
import { markFigure } from './ink.js'

// A small flight of swallows for the opening plate. Each wing banks around
// its own shoulder. Distances vary so the silhouettes differ in scale.
export function swallows(camera) {
  const group = new T.Group()
  camera.add(group)
  const black = new T.MeshBasicMaterial({ color: 0x251f1a, side: T.DoubleSide })
  const make = (parent, points) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    const m = new T.Mesh(g, black)
    parent.add(m)
    return m
  }
  const flock = [
    [0, 0, 4.7],
    [-0.058, -0.029, 7],
    [0.036, -0.062, 5.8],
    [-0.047, -0.096, 9.8],
    [-0.087, -0.065, 10.5],
  ].map(([x, y, d]) => {
    const bird = new T.Group()
    group.add(bird)
    bird.add(new T.Mesh(new T.SphereGeometry(1, 10, 5).scale(0.045, 0.013, 0.014), black))
    make(bird, [0.03, 0.012, 0, 0.06, -0.002, 0, 0.03, -0.012, 0])
    const wings = [-1, 1].map((s) => {
      make(bird, [-0.02, 0.011, 0, -0.02, -0.009, 0, -0.103, 0.019 * s, s * 0.021])
      return make(bird, [
        0.028,
        0,
        0,
        -0.032,
        0,
        0,
        -0.011,
        0.015,
        0.066 * s,
        -0.011,
        0.015,
        0.066 * s,
        -0.032,
        0,
        0,
        -0.089,
        0.005,
        0.133 * s,
      ])
    })
    return { bird, wings, x, y, d }
  })
  markFigure(group)
  return (visible, t) => {
    group.visible = visible
    if (!visible) return
    const aspect = camera.aspect
    const cx = aspect < 0.83 ? 0.18 : aspect < 1.25 ? 0.44 : 0.47
    const cy = aspect < 0.83 ? 0.73 : aspect < 1.25 ? 0.855 : 0.765
    flock.forEach(({ bird, wings, x, y, d }, i) => {
      const size = 2 * d * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
      bird.position.set(
        ((cx - 0.5) * aspect + x * Math.min(aspect, 1) + 0.012 * Math.sin(t * 0.52 + i)) * size,
        (cy - 0.5 + y + 0.013 * Math.cos(t * 0.76 + i)) * size,
        -d,
      )
      bird.rotation.set(0.74 + i * 0.13, 0.11, 0.13 * Math.sin(t + i * 3))
      for (let k = 0; k < 2; k++)
        wings[k].rotation.x = (k ? 1 : -1) * (0.24 + 0.56 * Math.sin(t * 6 + i * 3))
      bird.scale.setScalar(Math.min(1, aspect * 1.2))
    })
  }
}
// Draw once in shingle space. The same broken vertical seams and sloping
// tile shadows stay on the roof as the player and camera cross the city.
export function engraveRoof(texture) {
  let seed = 541
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return texture(1024, 1024, (c) => {
    c.fillStyle = '#d2c5b2'
    c.fillRect(0, 0, 1024, 1024)
    c.strokeStyle = '#211c19'
    c.lineCap = 'round'
    const line = (x, y, u, v, w, a) => {
      c.lineWidth = w
      c.globalAlpha = a
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo((x + u) * 0.5 + r() * 2 - 1, (y + v) * 0.5 + r() * 1.8 - 0.9, u, v)
      c.stroke()
    }
    for (let i = -1; i <= 32; i++) {
      const x = i * 32
      for (let j = 0; j < 16; j++) {
        const y = j * 64
        const side = 4 + 5 * r()
        line(x, y - 1, x, y + 65, 2 + r() * 2, 0.89)
        line(x + 6, y, x + 6, y + 64, 1 + r(), 0.82)
        line(x + 1, y + 1, x + 30, y + 1, 1.6 + r() * 2, 0.77)
        line(x + 3, y + 4, x + 9 + 22 * r(), y + 3, 1.2, 0.7)
        for (let k = 0; k < 12; k++) {
          const h = y + r() * 63
          line(x + 5, h, x + 5 + side + r() * 8, h - 8 - r() * 9, 1.42, 0.32 + r() * 0.6)
        }
        if (r() < 0.7) line(x + 24, y + 17 * r(), x + 23, y + 27 + r() * 36, 1.1, 0.59)
        if (r() < 0.5) line(x + 2, y - 1, x + 2, y + 64, 2, 0.56)
      }
    }
    c.globalAlpha = 1
  })
}
export function engraveStone(c, r) {
  // Sparse chips and shadows under the long horizontal mortar joints.
  c.lineCap = 'round'
  for (let i = 0; i < 460; i++) {
    const x = r() * 512,
      y = Math.floor(r() * 16) * 32 + 1
    c.strokeStyle = r() > 0.2 ? '#382e25' : '#fff6dc'
    c.globalAlpha = 0.2 + r() * 0.64
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + r() * 22, y + r() * 2)
    c.stroke()
    if (i % 3 === 0) {
      for (let k = 0; k < 7; k++) {
        c.beginPath()
        c.moveTo(x + 2 * k, y)
        c.lineTo(x + 2 * k - r() * 5, y + r() * 9)
        c.stroke()
      }
    }
  }
  c.globalAlpha = 1
}
