import { joint, pi, sin, cos } from './modeling.js'

// Landmarks in the 1254 px reference. Each slice specifies the silhouette,
// bridge/cheek plane, half breadth, ear plane and occipital extent.
const sections = [
  [146, 656, 656, 2, 659, 663],
  [151, 619, 619, 40, 683, 735],
  [162, 588, 588, 64, 685, 765],
  [178, 573, 573, 79, 682, 787],
  [195, 555, 555, 92, 679, 801],
  [211, 546, 546, 98, 675, 807],
  [234, 535, 535, 104, 671, 815],
  [246, 532, 532, 107, 669, 818],
  [258, 530, 531, 109, 669, 819],
  [266, 532, 534, 110, 670, 820],
  [276, 532, 537, 110, 671, 819],
  [288, 533, 537, 109, 672, 817],
  [298, 531, 535, 108, 673, 814],
  [308, 521, 533, 107, 673, 810],
  [317, 508, 531, 105, 672, 804],
  [324, 499, 530, 103, 672, 798],
  [328, 500, 529, 102, 671, 794],
  [334, 508, 528, 100, 669, 788],
  [339, 515, 527, 99, 668, 780],
  [346, 515, 525, 96, 665, 773],
  [353, 510, 525, 93, 658, 764],
  [358, 513, 524, 91, 654, 751],
  [364, 518, 523, 88, 648, 742],
  [373, 515, 524, 84, 642, 730],
  [380, 520, 525, 79, 638, 713],
  [388, 522, 526, 72, 625, 680],
  [401, 520, 523, 59, 587, 606],
  [410, 521, 522, 44, 555, 572],
  [417, 526, 526, 29, 542, 548],
  [420, 533, 533, 6, 537, 540],
]
const scale = 0.000935
const ink = 0x1b1519
export function portrait(chest, kit) {
  const { surface, cord, oval, form } = kit
  const head = joint(chest, 'Head', 0, 0.535, -0.014)
  // Head local origin is at the neck. Mirrored UV islands meet on the median plane.
  const at = (x, y, z) => [x * scale, (411 - y) * scale, (z - 657) * scale]
  const face = surface(
    head,
    0xffffff,
    96,
    sections.length - 1,
    (u, v, i, j) => {
      const [y, front, cheek, width, center, back] = sections[j]
      const a = (1 - u) * 2 * pi,
        lateral = sin(a),
        depth = cos(a)
      const x = width * lateral
      const nose = Math.exp(-((x * x) / (y > 343 ? 530 : 154)))
      const z =
        depth >= 0
          ? center - (center - cheek) * Math.pow(depth, 0.71) - (cheek - front) * nose
          : center - (back - center) * depth
      // Narrow the UV spacing at the temple so the eye reads on a three-quarter view.
      let px = z + 1.5
      if (y >= 246 && y <= 300 && z < 545) px = Math.max(px, 534 + Math.max(0, y - 274) * 0.04)
      // Keep the eye inside the socket when the face turns toward the camera.
      if (y >= 234 && y <= 298 && depth > 0) {
        const f = Math.abs(lateral)
        if (f <= 0.87) px = 544 + Math.max(0, f - 0.253) * 78
      }
      if (y === 308 && Math.abs(x) > 24 && depth > 0) px = Math.max(546, px)
      if (y >= 346 && y <= 380 && depth > 0) {
        const shift = Math.min(1, Math.abs(x) / 34)
        px += Math.max(0, 1 - Math.abs(x) / 69) * shift * 17
      }
      const py = y > 355 && z > 680 ? Math.min(y, 357) : y
      return [...at(x, y, z), px, py]
    },
    true,
  )
  // Split the central bridge at the two UV seams. The occluded strip
  // uses clean skin from the cheek instead of duplicating the inner eyelid.
  const vertices = face.attributes.position,
    uv = face.attributes.uv
  const index = face.index.array,
    xy = [],
    st = []
  const lookup = new Map(),
    indices = []
  for (let i = 0; i < index.length; i += 3) {
    const row = Math.floor(i / (96 * 6)),
      col = ((i / 6) | 0) % 96
    const center =
      (row >= 5 && row < 13 && (col < 4 || col >= 92)) ||
      (row >= 22 && row < 25 && (col < 5 || col >= 91)) ||
      (row >= 12 && row < 14 && (col < 8 || col >= 88))
    for (let k = 0; k < 3; k++) {
      const id = index[i + k],
        key = center ? -id - 1 : id
      if (!lookup.has(key)) {
        lookup.set(key, xy.length / 3)
        xy.push(vertices.getX(id), vertices.getY(id), vertices.getZ(id))
        if (center)
          st.push((560 + vertices.getX(id) * 360) / 1254, 1 - (321 + vertices.getY(id) * 80) / 1254)
        else st.push(uv.getX(id), uv.getY(id))
      }
      indices.push(lookup.get(key))
    }
  }
  face.setIndex(indices)
  face.setAttribute('position', new vertices.constructor(xy, 3))
  face.setAttribute('uv', new uv.constructor(st, 2))
  face.setAttribute('color', new vertices.constructor(new Float32Array(xy.length).fill(1), 3))
  face.deleteAttribute('normal')
  face.computeVertexNormals()
  // Fine locks, flyaways and the gathered crown sit above the printed hairline.
  const lock = (group, points, r, tone = ink, flat = 0.57) => {
    cord(
      group,
      tone,
      points,
      (t) => r * (0.06 + Math.pow(1 - t, 0.7)) * (0.63 + 0.5 * sin(t * pi)),
      flat,
      16,
      7,
    )
  }
  lock(
    head,
    [at(-4, 180, 574), at(11, 198, 542), at(17, 224, 526), at(14, 252, 519), at(8, 268, 517)],
    0.0034,
  )
  lock(head, [at(-7, 184, 573), at(4, 210, 534), at(5, 236, 525), at(-12, 263, 522)], 0.0019)
  for (const s of [-1, 1]) {
    const ray = (...points) => points.map(([x, y, z]) => at(x * s, y, z))
    lock(
      head,
      ray([12, 168, 588], [29, 196, 539], [49, 225, 521], [61, 247, 518], [72, 282, 508]),
      0.012,
    )
    lock(head, ray([1, 169, 588], [8, 197, 542], [22, 212, 529], [38, 238, 523], [39, 266, 524]), 0.005)
    lock(
      head,
      ray([18, 175, 584], [65, 198, 586], [95, 247, 601], [107, 302, 593], [101, 355, 616]),
      0.009,
    )
    lock(
      head,
      ray(
        [40, 170, 593],
        [80, 212, 587],
        [106, 256, 610],
        [110, 312, 635],
        [97, 374, 602],
        [74, 432, 598],
      ),
      0.004,
    )
    lock(
      head,
      ray([14, 179, 581], [41, 194, 551], [66, 228, 521], [77, 257, 500], [74, 297, 477]),
      0.006,
    )
    lock(head, ray([21, 183, 572], [40, 222, 530], [55, 255, 516], [61, 289, 491]), 0.003)
    lock(head, ray([18, 192, 567], [29, 229, 541], [30, 247, 530], [25, 265, 539]), 0.004)
    lock(
      head,
      ray([86, 205, 617], [115, 277, 642], [111, 350, 666], [83, 399, 643], [78, 448, 661]),
      0.004,
    )
    for (let i = 0; i < 9; i++) {
      const phase = i / 9
      lock(
        head,
        ray(
          [8, 172, 588],
          [26 + phase * 74, 138 + phase * 95, 655],
          [41 + phase * 62, 140 + phase * 106, 751],
          [22, 188 + phase * 47, 829],
        ),
        0.002 + i * 0.0003,
        i % 3 ? ink : 0x463230,
      )
    }
    lock(head, ray([8, 174, 592], [28, 145, 625], [38, 138, 686], [14, 147, 717]), 0.0016)
    for (let i = 0; i < 6; i++)
      lock(
        head,
        ray(
          [52 + i * 8, 319, 733],
          [45 + i * 6, 377, 745 + i * 6],
          [23 + i * 9, 415 + i * 2, 720 + i * 14],
        ),
        0.007,
      )
    // Small metallic stud.
    oval(head, 0xd6ac78, ...at(s * 105, 322, 682), 0.004, 0.004, 0.004)
  }
  const tail = joint(head, 'Ponytail', 0, 0.195, 0.135)
  oval(tail, ink, 0, 0.006, 0.026, 0.057, 0.069, 0.063)
  form(tail, 0x572621, [
    [-0.042, 0.051, 0.044],
    [0.024, 0.057, 0.038],
  ])
  for (let i = 0; i < 31; i++) {
    const a = i * 2.39996,
      q = i / 31
    const x = cos(a),
      y = sin(a),
      l = 0.275 + 0.195 * (0.5 + 0.5 * sin(i * 29))
    const points = [
      [0.024 * x, 0.028 * y, 0],
      [0.048 * x, 0.042 + 0.05 * y, 0.074],
      [0.069 * x + 0.01, 0.012 + 0.086 * y, 0.144],
      [0.072 * x + 0.041, -0.069 + 0.098 * y, l * 0.72 + 0.033],
      [0.048 * x + 0.09, -0.05 + 0.129 * y + 0.052 * sin(i * 7), l],
    ]
    lock(tail, points, i < 19 ? 0.024 : 0.0033, [0x21191a, 0x150f14, 0x302325, 0x1d1517][i % 4])
    if (i < 19)
      lock(
        tail,
        points.map(([x, y, z]) => [x + 0.01 * Math.sign(x), y + 0.012, z]),
        0.00125,
        0x78594a,
      )
  }
  return { head, tail }
}
