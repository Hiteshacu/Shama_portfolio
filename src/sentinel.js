import * as T from 'three'
import { atelier, joint } from './modeling.js'

// The Ash Walker. Its hands rest on a stretch of the north parapet left clear
// of towers and its gaze follows the signal fires. It withdraws below the
// wall when the evacuation ends.
export function sentinel(scene) {
  const rig = new T.Group()
  rig.position.set(26, 22.4, -233)
  rig.scale.setScalar(2)
  scene.add(rig)
  const kit = atelier(null)
  const { form, cord, oval } = kit
  const head = joint(rig, 'Watcher', 0, 1.35, 0)
  const ash = 0x825c50,
    skin = 0xbe9171,
    shade = 0x5b3731,
    hair = 0x231f26
  form(rig, ash, [
    [-12, 23, 6],
    [-5, 22, 5],
    [-2, 17, 4],
    [0.2, 9, 3.8],
    [1.8, 4, 3.1],
    [5, 3, 3],
  ])
  form(
    head,
    skin,
    [
      [-1, 1.1, 1.3, 2],
      [-0.55, 2.4, 2.35, 1.15],
      [1.6, 3.55, 3.6],
      [3.85, 4.23, 4.3],
      [5.2, 4.45, 4.07],
      [6.7, 4.56, 4.37],
      [9, 4.2, 4],
      [10, 3.25, 3.4],
      [11, 0.2, 0.25],
    ],
    null,
    0.018,
    36,
  )
  form(head, ash, [
    [2.4, 0.21, 0.43, 4.12],
    [2.7, 0.85, 0.61, 4.11],
    [3.12, 0.54, 0.82, 4.14],
    [5.9, 0.37, 0.44, 3.83],
  ])
  cord(
    head,
    shade,
    [
      [-1.7, 1.65, 3.29],
      [0, 1.51, 3.82],
      [1.7, 1.65, 3.29],
    ],
    0.095,
  )
  oval(head, hair, 0, 8.28, -0.58, 4.98, 4.05, 4.94)
  const eyes = new T.Group()
  head.add(eyes)
  for (const s of [-1, 1]) {
    oval(head, ash, s * 4.18, 4.2, -0.09, 0.83, 1.76, 0.74)
    cord(
      head,
      shade,
      [
        [s * 0.44, 4.74, 4.07],
        [s * 1.8, 5, 3.71],
        [s * 3.27, 5.47, 2.55],
      ],
      (u) => 0.34 + 0.43 * Math.sin(u * Math.PI),
    )
    cord(
      head,
      ash,
      [
        [s * 0.28, 5.36, 4.44],
        [s * 1.95, 5.96, 3.98],
        [s * 3.85, 6.51, 2.35],
      ],
      (u) => 0.3 + 0.53 * Math.sin(u * Math.PI),
    )
    cord(
      head,
      ash,
      [
        [s * 3.68, 4.27, 2.33],
        [s * 2.68, 3.43, 3.51],
        [s * 2.1, 2.05, 3.13],
      ],
      (u) => 0.42 - 0.29 * u,
    )
    for (let k = 0; k < 16; k++) {
      const a = k * 0.52
      const x = (k / 16) * 4.54
      const drop = k < 11 ? 6.23 + 1.53 * Math.cos(a) : 0.7 + 1.28 * Math.sin(a * 3)
      cord(
        head,
        hair,
        [
          [s * 0.35, 11.3, -0.81],
          [s * (x * 0.85), 11.85 - x * x * 0.135 + Math.cos(a) * 0.38, 2.29 - x * 0.14],
          [s * (x + 0.52), 8 + Math.sin(a) * 0.28, 4.81 - x * x * 0.19],
          [s * (x + 0.54 * Math.sin(a)), drop, 4.78 - x * x * 0.18],
        ],
        (u) => (1 - u * u) * 0.72 + 0.015,
        1,
        9,
      )
    }
    for (let k = 0; k < 10; k++) {
      const a = k * 0.68
      cord(
        head,
        hair,
        [
          [s * 0.36, 11.63, -0.82],
          [s * 2.75, 11.47 + 0.88 * Math.cos(a), Math.sin(a) * 2],
          [s * 4.83, 8.61 + Math.cos(a), Math.sin(a) * 3],
          [s * (5.42 + 0.74 * Math.cos(a)), 1.71 + Math.sin(a * 5) * 2.2, Math.sin(a) * 2.26],
        ],
        (u) => 0.88 * (1 - u * u) + 0.008,
      )
    }
    cord(
      head,
      shade,
      [
        [s * 0.52, 4.87, 4.13],
        [s * 1.45, 4.45, 4],
        [s * 2.9, 4.67, 3.03],
      ],
      0.12,
    )
    cord(
      head,
      shade,
      [
        [s * 0.83, 2.72, 4.15],
        [s * 1.38, 2.34, 3.74],
        [s * 1.83, 1.03, 3.17],
      ],
      0.068,
    )
    const eye = new T.Mesh(
      new T.SphereGeometry(1, 12, 8),
      new T.MeshBasicMaterial({ color: 0xffda8c, fog: false }),
    )
    eye.position.set(s * 1.71, 4.92, 4.49)
    eye.rotation.z = s * 0.21
    eye.scale.set(0.71, 0.138, 0.12)
    eyes.add(eye)
    const hand = joint(rig, 'Hand' + s, s * 10.2, 0, 7)
    oval(hand, ash, 0, 0.22, -3.05, 3.56, 2.4, 3.17)
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 1.53
      const tip = -(1.28 + Math.sin(k * 0.92) * 1.7)
      cord(
        hand,
        skin,
        [
          [x, 1.21, -3],
          [x, 1.81, -0.81],
          [x, 1.24, 1.22],
          [x, 0.13, 1.83],
          [x + 0.21 * s, tip, 2.18],
        ],
        (u) => 0.84 - u * 0.24,
      )
      oval(hand, ash, x + 0.21 * s, tip, 2.18, 0.61, 0.74, 0.6)
      oval(hand, 0xceaa8d, x + 0.21 * s, tip + 0.13, 2.73, 0.44, 0.67, 0.12)
    }
  }
  kit.stitch()
  rig.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false
      o.material.fog = false
    }
  })
  // Haze is local here, so the head still reads through the longer view
  // distance of the aerial shot.
  rig.traverse((o) => {
    if (o.isMesh && o.geometry.attributes.color) {
      const a = o.geometry.attributes.color
      for (let j = 0; j < a.count; j++)
        a.setXYZ(j, a.getX(j) * 0.54 + 0.15, a.getY(j) * 0.54 + 0.116, a.getZ(j) * 0.54 + 0.102)
    }
  })
  return (t, dt, step, arrival, reduce) => {
    const active = arrival || (step >= 0 && step < 3)
    const y = active ? 22.4 : -30
    rig.position.y = reduce ? y : T.MathUtils.damp(rig.position.y, y, 1.28, dt)
    rig.visible = rig.position.y > -6
    head.rotation.set(
      0.17 + (reduce ? 0 : Math.sin(t * 0.48) * 0.052),
      -0.18 + (reduce ? 0 : Math.sin(t * 0.35) * 0.081),
      -0.09,
    )
    head.position.y = 1.35 + (reduce ? 0 : Math.sin(t * 0.8) * 0.28)
  }
}
