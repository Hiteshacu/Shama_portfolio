import * as T from 'three'
import { treeSites } from './district.js'

// A crown is built out of overlapping, lit branch fans. Each fan is a
// spray of individual leaves on twigs, clipped by its alpha channel.
function foliage(c, rand) {
  c.translate(128, 230)
  for (let i = 0; i < 48; i++) {
    const a = (rand() - 0.5) * 2.9,
      r = rand() * 85 + 20
    const x = Math.sin(a) * r,
      y = -Math.cos(a) * r - 86
    c.strokeStyle = '#655436'
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(x * 0.2, y * 0.78, x, y)
    c.stroke()
    for (let k = 0; k < 30; k++) {
      const v = 0.62 + rand() * 0.42
      c.save()
      c.translate(x * v + rand() * 25 - 12, y * v + rand() * 28 - 14)
      c.rotate(a + rand() * 3.2 - 1.6)
      const h = rand() * 12 + 6
      c.fillStyle = 'hsl(' + (62 + rand() * 32) + ' 50% ' + (17 + v * rand() * 42) + '%)'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-h * 0.5, -h * 0.5, -3, -h * 0.75, 0, -h)
      c.bezierCurveTo(h * 0.43, -h * 0.43, h * 0.31, -3, 0, 0)
      c.fill()
      c.restore()
    }
  }
}
export function grounds(scene, ops) {
  const { texture, rand, shape, cyl, block, avenue } = ops
  const grass = texture(512, 512, (c) => {
    c.fillStyle = '#849043'
    c.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 8500; k++) {
      c.fillStyle = k % 2 ? '#414c1b1d' : '#d4be6528'
      c.fillRect(rand() * 512, rand() * 512, rand() * 8 + 1, rand() * 13 + 1)
    }
  })
  grass.repeat.set(73, 73)
  block(0xf8f6dc, 0, -0.17, 0, 448, 0.3, 448, 0, grass)
  avenue.repeat.set(2, 12)
  const road = texture(512, 512, (c) => {
    c.fillStyle = '#7f7365'
    c.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 12000; k++) {
      c.fillStyle = k % 2 ? '#48322a29' : '#fbebc22b'
      c.fillRect(rand() * 512, rand() * 512, rand() * 6 + 1, rand() * 4 + 1)
    }
  })
  road.repeat.set(1, 42)
  for (const dir of [0, 1]) {
    const street = (col, x, y, z, w, d, tex) =>
      block(col, dir ? z : x, y, dir ? x : z, w, 0.022, d, (dir * Math.PI) / 2, tex)
    for (const sign of [-1, 1]) {
      for (const n of [46, 94, 123, 166, 204]) {
        street(0xe8e4da, sign * n, -0.009 + dir * 0.001, 0, 9, 435, road)
        for (const offset of [-4.72, 4.72]) street(0x967e61, sign * n + offset, 0.006, 0, 0.33, 434)
      }
      for (const n of [0, 31, 72]) {
        street(0xd5c2a4, n, -0.011 + dir * 0.001, sign * 154, 9, 122, road)
        if (n) street(0xd5c2a4, -n, -0.011 + dir * 0.001, sign * 154, 9, 122, road)
      }
      street(0xf8efdc, 0, -0.012, sign * 64.6, 8.5, 50, avenue)
      street(0xdec99b, sign * 67, -0.015, 0, 5.1, 113, road)
    }
  }
  const branch = new T.CylinderGeometry(0.44, 1, 1, 7)
  const leaf = new T.PlaneGeometry(1, 1, 2, 2).translate(0, 0.38, 0)
  const leaves = texture(256, 256, (c) => foliage(c, rand))
  const clusters = []
  for (const { x, z, radius: r } of treeSites) {
    const h = r * (2 + rand() * 0.32)
    shape(branch, 0x573923, x, h * 0.51, z, r * 0.111, h * 1.03, r * 0.115)
    if (r < 1.5) {
      shape(cyl, 0x816d50, x, 0.2, z, 0.61, 0.4, 0.61)
      shape(cyl, 0xb6a08a, x, 0.4, z, 0.65, 0.11, 0.65)
    }
    const tint = new T.Color([0xa1bb83, 0xc4c58a, 0xe2cf7a, 0xfef8cc, 0xffb25c][Math.floor(rand() * 5)])
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4 + rand() * 0.27,
        b = r * (0.68 + k * 0.063),
        tilt = 0.98 - 0.049 * k
      const y = h * 0.49 + k * h * 0.043
      const dx = -Math.cos(a) * Math.sin(tilt) * b,
        dz = Math.sin(a) * Math.sin(tilt) * b
      shape(
        branch,
        0x56361e,
        x + dx * 0.5,
        y + Math.cos(tilt) * b * 0.5,
        z + dz * 0.5,
        r * 0.051,
        b,
        r * 0.049,
        a,
        null,
        tilt,
      )
      for (let j = 0; j < 3; j++) {
        const o = new T.Object3D()
        o.position.set(x + dx * 0.72, y + Math.cos(tilt) * b * 0.77, z + dz * 0.72)
        o.rotation.set(rand() * 0.85 - 0.36, a + j * 1.7, rand() * 1.3 - 0.65)
        o.scale.setScalar(r * (0.71 + rand() * 0.24))
        o.updateMatrix()
        clusters.push([o.matrix, tint.clone().multiplyScalar(0.68 + k * 0.066)])
      }
    }
  }
  const canopy = new T.InstancedMesh(
    leaf,
    new T.MeshLambertMaterial({ map: leaves, alphaTest: 0.44, side: T.DoubleSide }),
    clusters.length,
  )
  clusters.forEach(([m, c], i) => {
    canopy.setMatrixAt(i, m)
    canopy.setColorAt(i, c)
  })
  canopy.castShadow = canopy.receiveShadow = true
  const wind = { value: 0 }
  canopy.material.onBeforeCompile = (shader) => {
    shader.uniforms.time = wind
    shader.vertexShader =
      'uniform float time;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x+=.065*uv.y*sin(time+instanceMatrix[3].x*2.0+instanceMatrix[3].z);',
      )
  }
  scene.add(canopy)
  const blade = new T.ConeGeometry(0.031, 1, 3)
  const verge = [46, 94, 123, 166, 204]
  for (let i = 0; i < 29000; i++) {
    const size = i < 12000 ? 87 : 212
    const x = (2 * rand() - 1) * size,
      z = (2 * rand() - 1) * size,
      u = Math.abs(x),
      v = Math.abs(z)
    if (
      Math.max(u, v) < 53 ||
      u < 5 ||
      v < 5 ||
      verge.some((k) => Math.abs(u - k) < 5 || Math.abs(v - k) < 5) ||
      (Math.max(u, v) > 92 && [31, 72].some((k) => Math.abs(Math.min(u, v) - k) < 4.7)) ||
      Math.abs(u - 67) < 2.7 ||
      Math.abs(v - 67) < 2.7
    )
      continue
    const h = rand() * 0.22 + 0.08
    shape(
      blade,
      i % 18 === 0 ? 0xffcd69 : i % 5 === 0 ? 0xbbae50 : 0x778933,
      x,
      h * 0.45,
      z,
      1,
      h,
      1,
      rand() * 6,
      null,
      rand() - 0.5,
    )
  }
  const mills = []
  for (const sign of [-1, 1]) {
    const x = sign * 83,
      z = sign * 39
    const tower = new T.CylinderGeometry(2.15, 3.1, 10, 24)
    shape(tower, 0xffeccc, x, 5, z, 1, 1, 1)
    shape(new T.ConeGeometry(2.68, 3.8, 16), 0x843524, x, 11.88, z, 1, 1, 1)
    const mill = new T.Group()
    mill.position.set(x, 8, z - sign * 3.1)
    for (let i = 0; i < 4; i++) {
      const arm = new T.Group()
      arm.rotation.z = (Math.PI * i) / 2
      for (const [w, h, u, v, col] of [
        [0.17, 6.1, 0, 3, 0x43231a],
        [1.25, 4.47, 0.64, 3.78, 0xffedcf],
        ...[2, 3, 4, 5, 6].map((j) => [1.4, 0.07, 0.65, j, 0x5a3c27]),
      ]) {
        const rib = new T.Mesh(new T.BoxGeometry(w, h, 0.07), new T.MeshLambertMaterial({ color: col }))
        rib.position.set(u, v, w > 1.3 ? -0.09 * sign : 0)
        arm.add(rib)
      }
      mill.add(arm)
    }
    scene.add(mill)
    mills.push(mill)
  }
  return (t) => {
    wind.value = t * 1.9
    mills.forEach((m) => (m.rotation.z = t * 0.37))
  }
}
