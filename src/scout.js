import * as T from 'three'
import { atelier, joint, pi, tau, sin, cos } from './modeling.js'
import { portrait } from './portrait.js'

const leather = 0x382727,
  ink = 0x211b20,
  metal = 0xbba989,
  cloth = 0xd2b292,
  boot = 0x302228,
  cream = 0xe3d3bb,
  scarlet = 0xc8231a
// Linear vermilion for the scarf, printed on the second (red) plate.
const silk = [0.66, 0.023, 0.012]
const mix = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp

function uniform(chest, hips, kit) {
  const { form, cord, box, oval } = kit
  form(chest, 0xf4cdb0, [
    [0.387, 0.085],
    [0.486, 0.056, 0.06],
    [0.591, 0.058, 0.064],
    [0.613, 0.045, 0.055],
  ])
  form(chest, ink, [
    [-0.04, 0.147, 0.113],
    [0.15, 0.126, 0.099],
    [0.36, 0.162, 0.111, -0.02],
    [0.49, 0.09, 0.084],
  ])
  form(
    chest,
    0xffffff,
    [
      [0.092, 0.171, 0.13],
      [0.102, 0.173, 0.136],
      [0.116, 0.164, 0.124],
      [0.144, 0.144, 0.119],
      [0.15, 0.151, 0.122],
      [0.172, 0.147, 0.116],
      [0.202, 0.161, 0.117],
      [0.256, 0.17, 0.132, -0.009],
      [0.32, 0.177, 0.147, -0.017],
      [0.368, 0.184, 0.132, -0.011],
      [0.418, 0.206, 0.105],
      [0.447, 0.197, 0.09],
      [0.474, 0.11, 0.092],
      [0.477, 0.072, 0.072],
    ],
    (a, v) => [655 + 62 * sin(a), 810 - 182 * v + 10 * cos(a * 2)],
    0.015,
    40,
  )
  for (const y of [0.1, 0.115])
    form(chest, leather, [
      [y, 0.177, 0.14],
      [y + 0.004, 0.176, 0.14],
    ])
  for (const s of [-1, 1]) {
    // Harness, seams, epaulettes, snaps and pack straps.
    const line = (p) => p.map(([x, y, z]) => [s * x, y, z])
    const strap = line([
      [0.12, 0.032, 0.083],
      [0.07, 0.13, 0.122],
      [-0.016, 0.249, 0.133],
      [-0.107, 0.385, 0.101],
      [-0.139, 0.449, 0.045],
      [-0.143, 0.465, -0.025],
      [-0.136, 0.423, -0.094],
      [-0.131, 0.34, -0.136],
      [-0.121, 0.25, -0.123],
      [-0.105, 0.134, -0.114],
      [-0.099, 0.04, -0.087],
    ])
    cord(chest, leather, strap, 0.018, 0.88, 30, 8)
    cord(
      chest,
      0x946f51,
      strap.map(([x, y, z]) => [x + 0.01, y, z + Math.sign(z) * 0.014]),
      0.0014,
      1,
      30,
    )
    for (const z of [-1, 1]) {
      const x = z === 1 ? 0.075 : 0.126,
        y = z === 1 ? 0.329 : 0.295
      box(chest, metal, x * s, y, z * 0.14, 0.046, 0.058, 0.015, 0, 0, z === 1 ? -0.61 * s : 0)
      box(chest, ink, x * s, y, z * 0.148, 0.029, 0.04, 0.004, 0, 0, z === 1 ? -0.61 * s : 0)
    }
    box(chest, cloth, 0.165 * s, 0.452, 0, 0.098, 0.016, 0.066, 0, 0, -0.21 * s)
    oval(chest, metal, 0.189 * s, 0.457, 0, 0.012, 0.006, 0.012)
    for (let j = 0; j < 5; j++)
      oval(
        chest,
        leather,
        0.019 * s,
        0.167 + 0.05 * j,
        -0.144 - 0.025 * sin(0.66 * j),
        0.007,
        0.007,
        0.006,
      )
    cord(
      chest,
      leather,
      line([
        [0.05, 0.448, -0.09],
        [0.081, 0.38, -0.148],
        [0.023, 0.29, -0.166],
        [0.012, 0.126, -0.139],
      ]),
      0.004,
    )
    const pouch = joint(hips, 'Gear' + (s < 0 ? 'L' : 'R'), s * 0.183, 0.025, 0.053)
    pouch.rotation.x = 0.19
    box(pouch, leather, 0, 0, 0, 0.068, 0.154, 0.158)
    box(pouch, ink, 0, 0.032, 0, 0.079, 0.082, 0.166)
    box(pouch, metal, s * 0.04, 0.005, 0, 0.008, 0.036, 0.027)
    for (const j of [-1, 1]) box(pouch, 0x76503a, s * 0.036, -0.014, j * 0.062, 0.009, 0.136, 0.011)
    // Paired short blades and sheaths mounted behind each hip.
    const blade = joint(hips, 'Scabbard' + (s < 0 ? 'L' : 'R'), 0.212 * s, 0.006, 0.056)
    blade.rotation.x = -0.94
    box(blade, ink, 0, -0.257, 0, 0.032, 0.535, 0.054)
    box(blade, metal, 0, -0.52, 0, 0.037, 0.038, 0.057)
    box(blade, metal, 0, 0.017, 0, 0.051, 0.023, 0.142)
    box(blade, boot, 0, 0.101, 0, 0.028, 0.16, 0.03)
    for (let j = 0; j < 6; j++)
      box(blade, j === 5 ? metal : 0x674535, 0, 0.046 + j * 0.026, 0, 0.031, 0.008, 0.034)
  }
  // Twin gas cylinders with retaining rings, blade magazines and cable drums.
  const steel = 0x63717d,
    rim = 0xcbd3cf
  box(hips, ink, 0, 0.115, 0.157, 0.32, 0.166, 0.113)
  for (const s of [-1, 1]) {
    const frame = joint(hips, 'Winch' + (s < 0 ? 'L' : 'R'), s * 0.242, 0.009, 0.096)
    frame.rotation.x = 0.26
    const spindle = (node, x, y, z, r, d, c) =>
      kit.add(node, new T.CylinderGeometry(r, r, d, 20).rotateX(pi / 2).translate(x, y, z), c)
    box(frame, steel, 0, -0.095, 0.084, 0.118, 0.156, 0.59)
    for (const z of [-0.17, 0.29]) {
      box(frame, ink, 0, -0.094, z, 0.129, 0.164, 0.026)
      spindle(frame, 0, 0.046, z, 0.069, 0.025, ink)
    }
    for (let j = 0; j < 4; j++) box(frame, rim, 0, -0.151 + j * 0.036, 0.382, 0.091, 0.013, 0.008)
    spindle(frame, 0, 0.047, 0.063, 0.062, 0.508, rim)
    for (const z of [-0.192, 0.317]) oval(frame, steel, 0, 0.047, z, 0.063, 0.062, 0.045)
    spindle(frame, 0, 0.047, 0.368, 0.039, 0.033, metal)
    spindle(frame, 0, 0.047, 0.386, 0.025, 0.01, ink)
    spindle(hips, s * 0.081, 0.12, 0.216, 0.075, 0.061, steel)
    for (const [r, col, z] of [
      [0.064, ink, 0.249],
      [0.052, metal, 0.252],
      [0.041, steel, 0.255],
      [0.026, ink, 0.258],
    ])
      spindle(hips, s * 0.081, 0.12, z, r, 0.008, col)
    cord(
      hips,
      ink,
      [
        [s * 0.074, 0.11, 0.253],
        [s * 0.175, 0.05, 0.293],
        [s * 0.243, 0.035, 0.311],
      ],
      0.011,
    )
  }
  form(hips, leather, [
    [0.022, 0.178, 0.134],
    [0.062, 0.165, 0.13],
    [0.125, 0.156, 0.115],
  ])
  for (const y of [0.03, 0.094])
    form(hips, ink, [
      [y, 0.18 - y * 0.12, 0.139 - y * 0.11],
      [y + 0.022, 0.18 - y * 0.12, 0.139 - y * 0.11],
    ])
  for (const z of [-1, 1]) {
    box(hips, metal, 0, 0.056, 0.14 * z, 0.073, 0.055, 0.01)
    box(hips, ink, 0, 0.056, 0.147 * z, 0.052, 0.04, 0.008)
  }
  // Asymmetrical folds in the wrapped red scarf collar.
  for (let j = 0; j < 3; j++) {
    const y = 0.42 + j * 0.035,
      r = 0.153 - 0.018 * j
    const collar = form(
      chest,
      scarlet,
      [
        [y, r * 0.91, r * 0.91],
        [y + 0.019, r, r],
        [y + 0.043, r + 0.003, r + 0.003],
        [y + 0.059, r * 0.88, r * 0.9],
        [y + 0.064, 0.053, 0.055],
      ],
      null,
      0.032,
      44,
    )
    const a = collar.attributes.position
    for (let k = 0; k < a.count; k++)
      a.setY(k, a.getY(k) + a.getX(k) * (0.14 - j * 0.078) - 0.014 * cos((k / 44) * tau))
    const fold = collar.attributes.color
    for (let i = 0; i < fold.count; i++) {
      const f = Math.floor(i / 45) === 2 ? 0.92 + 0.08 * Math.sin(i * 0.53) : 0.5 + 0.12 * j
      fold.setXYZ(i, silk[0] * f, silk[1] * f, silk[2] * f)
    }
    collar.computeVertexNormals()
  }
}
function limb(side, hips, chest, kit) {
  const { form, oval, box, cord } = kit,
    s = side === 'L' ? -1 : 1
  const thigh = joint(hips, 'Thigh' + side, 0.09 * s, 0),
    shin = joint(thigh, 'Knee' + side, 0, -0.43)
  const ankle = joint(shin, 'Boot' + side, 0, -0.43)
  const arm = joint(chest, 'UpperArm' + side, s * 0.204, 0.398),
    forearm = joint(arm, 'Elbow' + side, 0, -0.294)
  const hand = joint(forearm, 'Glove' + side, 0, -0.257)
  form(
    thigh,
    cream,
    [
      [-0.436, 0.06, 0.067],
      [-0.41, 0.063, 0.073],
      [-0.365, 0.066, 0.078],
      [-0.34, 0.071, 0.083],
      [-0.323, 0.067, 0.08],
      [-0.19, 0.083, 0.103],
      [-0.089, 0.093, 0.12],
      [0.009, 0.091, 0.118],
      [0.06, 0.068, 0.082],
    ],
    null,
    0.012,
  )
  oval(thigh, cream, 0, 0, 0, 0.093, 0.092, 0.12)
  for (const y of [-0.155, -0.234]) {
    const r = y < -0.2 ? 0.087 : 0.094
    form(thigh, leather, [
      [y, r, r + 0.025],
      [y + 0.031, r + 0.002, r + 0.026],
    ])
    box(thigh, metal, s * r, y + 0.016, 0, 0.008, 0.029, 0.038)
  }
  box(thigh, leather, s * 0.088, -0.131, 0.01, 0.012, 0.26, 0.026)
  oval(shin, leather, 0, 0, -0.006, 0.067, 0.071, 0.077)
  form(
    shin,
    boot,
    [
      [-0.435, 0.046, 0.051],
      [-0.39, 0.047, 0.059],
      [-0.38, 0.052, 0.06],
      [-0.366, 0.049, 0.053],
      [-0.3, 0.045, 0.056],
      [-0.181, 0.063, 0.079, 0.008],
      [-0.106, 0.069, 0.076, 0.008],
      [-0.036, 0.069, 0.072],
      [0.005, 0.068, 0.069],
    ],
    null,
    0.019,
  )
  form(shin, leather, [
    [-0.088, 0.071, 0.083],
    [-0.034, 0.076, 0.084],
    [-0.03, 0.07, 0.076],
  ])
  box(shin, metal, s * 0.074, -0.064, 0.012, 0.008, 0.026, 0.032)
  cord(
    shin,
    0x966f47,
    [
      [s * 0.062, -0.076, 0.029],
      [s * 0.062, -0.189, 0.035],
      [s * 0.043, -0.356, 0.02],
    ],
    0.002,
  )
  form(ankle, boot, [
    [-0.079, 0.056, 0.133, -0.061],
    [-0.036, 0.055, 0.135, -0.062],
    [-0.011, 0.051, 0.105, -0.042],
    [0.03, 0.048, 0.064],
    [0.052, 0.042, 0.054],
  ])
  form(ankle, ink, [
    [-0.091, 0.056, 0.135, -0.061],
    [-0.072, 0.058, 0.138, -0.061],
  ])
  oval(ankle, boot, 0, -0.05, -0.154, 0.055, 0.031, 0.054)
  const fabric = (a, v) => [506 + 85 * cos(a) + v * 28, 827 - v * 258]
  oval(arm, cloth, 0, 0, 0, 0.061, 0.058, 0.064)
  form(
    arm,
    0xffffff,
    [
      [-0.307, 0.059, 0.066],
      [-0.284, 0.067, 0.071],
      [-0.24, 0.059, 0.065],
      [-0.208, 0.076, 0.076],
      [-0.196, 0.071, 0.079],
      [-0.12, 0.08, 0.082],
      [-0.04, 0.08, 0.089],
      [0.008, 0.079, 0.09],
      [0.048, 0.078, 0.081],
      [0.072, 0.045, 0.046],
      [0.078, 0.002, 0.002],
    ],
    fabric,
    0.025,
  )
  // Top-stitched epaulette, reinforced edge and brass snap.
  for (const side of [-1, 1]) {
    const z = 0.028 * side
    cord(
      arm,
      leather,
      [
        [s * 0.004, 0.078, z],
        [s * 0.043, 0.072, z],
        [s * 0.075, 0.048, z],
        [s * 0.083, -0.006, z],
        [s * 0.085, -0.049, z * 0.78],
      ],
      0.0016,
    )
    cord(
      arm,
      leather,
      [
        [s * 0.084, -0.048, z * 0.8],
        [s * 0.084, -0.058, z * 0.51],
        [s * 0.084, -0.06, 0],
      ],
      0.0018,
    )
  }
  oval(arm, leather, s * 0.084, -0.033, 0, 0.004, 0.012, 0.012)
  oval(arm, metal, s * 0.087, -0.033, 0, 0.004, 0.009, 0.009)
  box(arm, leather, s * 0.078, -0.145, 0, 0.01, 0.12, 0.113)
  box(arm, cloth, s * 0.085, -0.145, 0, 0.009, 0.111, 0.104)
  // Stitched flap and fastening on the sleeve pocket.
  for (const k of [-1, 1]) {
    cord(
      arm,
      leather,
      [
        [s * 0.091, -0.096, k * 0.047],
        [s * 0.091, -0.133, k * 0.048],
        [s * 0.091, -0.19, k * 0.046],
      ],
      0.001,
    )
    for (let j = 0; j < 9; j++)
      box(arm, leather, s * 0.091, -0.112 - 0.009 * j, k * 0.042, 0.001, 0.004, 0.001)
  }
  box(arm, leather, s * 0.092, -0.108, 0, 0.007, 0.038, 0.114)
  box(arm, cloth, s * 0.094, -0.106, 0, 0.007, 0.035, 0.112)
  oval(arm, ink, s * 0.098, -0.115, 0, 0.003, 0.0065, 0.0065)
  oval(arm, metal, s * 0.101, -0.115, 0, 0.002, 0.004, 0.004)
  oval(forearm, cloth, 0, 0, 0, 0.065, 0.068, 0.069)
  form(
    forearm,
    0xffffff,
    [
      [-0.24, 0.045],
      [-0.212, 0.056],
      [-0.182, 0.053],
      [-0.16, 0.066],
      [-0.151, 0.059],
      [-0.098, 0.067],
      [-0.072, 0.076],
      [-0.06, 0.069],
      [0, 0.06],
    ],
    (a, v) => [479 + 30 * sin(a), 1031 - 155 * v],
    0.035,
  )
  form(forearm, leather, [
    [-0.258, 0.046],
    [-0.182, 0.061],
    [-0.172, 0.061],
  ])
  form(forearm, metal, [
    [-0.213, 0.056],
    [-0.205, 0.056],
  ])
  oval(hand, leather, 0, -0.038, 0, 0.039, 0.065, 0.045)
  for (let i = 0; i < 4; i++)
    oval(hand, boot, -0.006 * s, -0.084, i * 0.019 - 0.029, 0.026, 0.035, 0.012)
  oval(hand, boot, -0.021 * s, -0.042, -0.039, 0.021, 0.032, 0.018)
  return { thigh, shin, ankle, arm, forearm, hand }
}

// A pair of woven ribbons. Their centerlines are integrated along arc length
// so headwind changes the direction of the cloth without stretching it.
function scarf(chest, kit) {
  return [0, 1].map((k) => {
    const mesh = kit.surface(joint(chest, 'Scarf' + k, 0, 0.46, 0.101), scarlet, 12, 36, (u, v) => [
      u * 0.1,
      0,
      v,
    ])
    // Long vermilion pleats with a brighter selvedge. The highlights
    // and the fold shadows travel with the cloth, including in the GLB.
    const colors = mesh.attributes.color
    for (let i = 0; i <= 36; i++)
      for (let j = 0; j <= 12; j++) {
        const ridges = 0.5 + 0.5 * cos(j * 1.61 + sin(i * 0.37 + k) * 1.36)
        const l = 0.48 + 0.42 * Math.pow(ridges, 4) + (j === 1 || j === 11 ? 0.1 : 0)
        colors.setXYZ(i * 13 + j, silk[0] * l, silk[1] * l, silk[2] * l)
      }
    return (t, run) => {
      let x = 0,
        y = 0,
        z = 0
      const a = mesh.attributes.position
      for (let i = 0; i <= 36; i++) {
        const p = i / 36,
          w = t * (3.4 + run) - p * 8 + k,
          twist = sin(w) * 0.63
        if (i) {
          const wind = new T.Vector3(
            0.68 - 0.31 * k + 0.21 * sin(w),
            -0.12 - 0.27 * k - 0.34 * sin(w + 0.1) + 0.19 * run,
            0.61 + 0.72 * run + 0.18 * cos(w),
          ).normalize()
          x += wind.x * (0.034 - k * 0.005)
          y += wind.y * (0.034 - k * 0.005)
          z += wind.z * (0.034 - k * 0.005)
        }
        for (let j = 0; j <= 12; j++) {
          const edge = (j / 12 - 0.5) * (0.167 - 0.042 * k) * (1 - 0.59 * p * p * p)
          a.setXYZ(
            i * 13 + j,
            x + edge * sin(twist) + 0.009 * sin(j * 1.61 + sin(i * 0.37 + k) * 1.36),
            y + edge * cos(twist),
            z - edge * 0.4 - 0.062 * p ** 14 * (1 - Math.abs(j / 6 - 1)),
          )
        }
      }
      a.needsUpdate = true
      mesh.computeVertexNormals()
      mesh.computeBoundingSphere()
    }
  })
}

function gait(phase, run, stride) {
  const support = mix(0.59, Math.min(0.335, 0.89 / stride), run)
  const swing = clamp((phase - support) / (1 - support), 0, 1)
  const lift = sin(swing * pi)
  const travel = stride * support
  const forward =
    phase < support
      ? travel * 0.5 - phase * stride
      : -travel * 0.5 + travel * swing * swing * (3 - 2 * swing) - 0.16 * sin(swing * tau)
  const heel = lift * lift * (0.115 + 0.238 * run) * (1 + 0.33 * cos(swing * pi))
  return { forward, heel, tilt: lift * (0.46 + 0.68 * run) * (0.44 + cos(swing * pi)) }
}

export function scout(atlas = null) {
  const kit = atelier(atlas),
    root = new T.Group()
  root.name = 'Scarlet'
  const hips = joint(root, 'Pelvis', 0, 0.93),
    chest = joint(hips, 'Spine', 0, 0.045)
  kit.oval(hips, cream, 0, 0.002, 0, 0.174, 0.111, 0.118)
  uniform(chest, hips, kit)
  const { head, tail } = portrait(chest, kit)
  const legs = ['L', 'R'].map((side) => limb(side, hips, chest, kit))
  const ribbons = scarf(chest, kit)
  kit.stitch()
  let phase = 0,
    air = 0,
    swing = 0
  function animate(t, dt, speed, jumping, cycle, drive = {}) {
    const run = T.MathUtils.smoothstep(speed, 1.75, 4.6),
      weight = T.MathUtils.smoothstep(speed, 0, 1.42)
    const stride = mix(1.4, 2.62, run) + clamp(speed - 4.8, 0, 4) * 0.46
    phase = cycle ?? (phase + dt * Math.min(2.12, speed / stride)) % 1
    air = mix(air, +jumping, 1 - Math.exp(-dt * 19))
    swing = mix(swing, +!!drive.cable, 1 - Math.exp(-dt * 12))
    const crouch = drive.impact || 0
    const a = phase * tau,
      walk = weight * (1 - air),
      breath = sin(t * 2.6)
    const height = mix(0.885 - 0.046 * cos(2 * a - 0.32), 0.855 - 0.079 * cos(2 * a - 1.85), run)
    hips.position.y = mix(0.941, height, walk) - 0.18 * crouch
    hips.position.x = 0.032 * sin(a) * walk
    hips.rotation.set(-0.37 * swing, 0.095 * cos(a) * walk, -0.037 * sin(a) * walk + (drive.bank || 0))
    chest.rotation.set(
      -0.019 -
        (0.167 + 0.1 * T.MathUtils.smoothstep(speed, 4.4, 8.8)) * run -
        0.17 * air -
        0.36 * crouch,
      -0.223 * cos(a) * walk,
      0.075 * sin(a) * walk,
    )
    chest.position.y = 0.045 + 0.003 * breath
    head.rotation.set(
      0.018 + 0.13 * run + 0.07 * air + 0.34 * swing + 0.016 * breath,
      0.09 * cos(a) * walk + 0.062 * sin(1.4 * t) * (1 - weight),
      -0.025 * sin(a) * walk,
    )
    tail.rotation.set(
      -0.035 + 0.22 * (1 - run) + 0.123 * sin(t * 5) + 0.145 * cos(2 * a) * walk,
      0.23 * sin(t * 2.9) + 0.15 * walk * sin(a),
      0.1 * sin(t * 5),
    )
    legs.forEach(({ thigh, shin, ankle, arm, forearm, hand }, i) => {
      const sign = i ? 1 : -1,
        q = (phase + i * 0.5) % 1
      const { forward, heel, tilt } = gait(q, run, stride)
      const f = mix(sign * 0.043, forward, walk)
      const h =
        hips.position.y -
        0.092 -
        (heel + (0.058 + 0.043 * T.MathUtils.smoothstep(speed, 4.8, 8.8)) * Math.abs(sin(tilt))) * walk
      const bend = Math.acos(clamp(Math.hypot(f, h) / 0.86, 0.05, 0.99999))
      const upper = Math.atan2(f, h) + bend
      thigh.rotation.x = mix(upper, i ? 0.94 : -0.35, air)
      shin.rotation.x = mix(-2 * bend, i ? -0.94 : -1.15, air)
      ankle.rotation.x = mix(2 * bend - upper - tilt * walk, -0.38, air)
      arm.rotation.x = mix(
        0.035 - sign * 0.04 + cos(tau * q - 0.15) * (-0.41 - 0.46 * run) * walk - 0.23 * run,
        -0.46 + sign * 0.48,
        air,
      )
      arm.rotation.z = sign * (0.18 + 0.048 * sin(t * 2) * 0.3 + 0.08 * run + 0.83 * air)
      forearm.rotation.x =
        0.12 + 0.026 * breath + 0.26 * weight + 1.02 * run - 0.15 * sin(q * tau) * weight
      arm.rotation.x = mix(arm.rotation.x, 1.62 + sign * 0.2 + 0.12 * sin(t * 4), swing)
      arm.rotation.z *= 1 - 0.65 * swing
      forearm.rotation.x = mix(forearm.rotation.x, 0.46, swing)
      thigh.rotation.x += swing * (0.19 + 0.17 * sin(t * 6) * sign)
      hand.rotation.x = 0.09 * sin(a) * weight
    })
    ribbons.forEach((advance) => advance(t, run))
  }
  animate(0, 0, 0, false)
  return { root, hips, animate }
}
