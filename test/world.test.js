import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene } from 'three'
import { scout } from '../src/scout.js'
import { districts, free, routeTo, walk, campanile } from '../src/district.js'
import { floorAt } from '../src/traversal.js'
import { horizon } from '../src/horizon.js'

test('Every landmark is reachable from the other three, the entrance and the outer alleys', () => {
  const points = districts.map(([, , x, z]) => ({ x, z }))
  for (const start of [...points, { x: 0, z: 4.8 }, { x: 26, z: -26 }, { x: -35, z: 34 }]) {
    for (const end of points) {
      if (start === end) continue
      let p = { ...start }
      const path = routeTo(p, end)
      assert.equal(path.at(-1), end)
      for (const corner of path) {
        const dx = (corner.x - p.x) / 300,
          dz = (corner.z - p.z) / 300
        for (let i = 0; i < 300; i++) {
          walk(p, dx, dz)
          assert.ok(free(p.x, p.z))
        }
        assert.ok(Math.hypot(p.x - corner.x, p.z - corner.z) < 0.01)
      }
    }
  }
})
test('A long step cannot tunnel through a building or cross the city wall', () => {
  const p = { x: 0, z: 16 }
  walk(p, 35, 0)
  assert.ok(p.x > 6 && p.x < 7)
  walk(p, 0, -280)
  assert.ok(p.z >= -212 && p.z < -211)
})
test('Walk plants longer than run, with a raised heel and no deep floor clipping', () => {
  const { root, animate } = scout()
  for (const speed of [1.62, 4.8, 8.8]) {
    const samples = []
    for (let i = 0; i < 120; i++) {
      animate(i / 120, 0.008, speed, false, i / 120)
      root.updateMatrixWorld(true)
      samples.push(new Box3().setFromObject(root.getObjectByName('BootL'), true).min.y)
    }
    assert.ok(Math.min(...samples) > -0.01)
    const contact = samples.filter((y) => y < 0.01).length / 120
    assert.ok(speed < 2 ? contact > 0.5 : contact < 0.5)
    assert.ok(Math.max(...samples) > (speed < 2 ? 0.065 : 0.22))
  }
})
test('The scarf changes shape at runtime and the face has finite UV coordinates', () => {
  const { root, animate } = scout()
  const cloth = root.getObjectByName('Scarf0_form').geometry.attributes.position
  const before = cloth.array.slice()
  animate(0.4, 0.016, 4.8, false)
  assert.notDeepEqual(cloth.array, before)
  root.traverse((m) => {
    if (m.isMesh)
      for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  })
})
test('Both moving scarf tails use vermilion cloth for the red plate and no artwork map', () => {
  const { root, animate } = scout()
  for (let k = 0; k < 2; k++) {
    const tail = root.getObjectByName('Scarf' + k + '_form')
    assert.ok(tail && !tail.material.map)
    const { color, position } = tail.geometry.attributes
    for (let i = 0; i < color.count; i++) {
      // Strong chroma with a low green/red ratio is what the ink pass separates as red.
      assert.ok(color.getX(i) - Math.max(color.getY(i), color.getZ(i)) > 0.25)
      assert.ok(color.getY(i) / color.getX(i) < 0.1)
    }
    const before = position.array.slice()
    animate(0.27 + k, 0.016, 8.8, false)
    assert.notDeepEqual(position.array, before)
    assert.ok(position.array.every(Number.isFinite))
  }
})
test('The campanile is solid and the distant hills stay outside the city wall', () => {
  assert.ok(!free(campanile.x, campanile.z))
  assert.ok(floorAt(campanile.x, campanile.z) > 50)
  const group = horizon(new Scene())
  let vertices = 0
  for (const mesh of group.children) {
    if (mesh.isInstancedMesh || mesh.geometry.type !== 'BufferGeometry') continue
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++, vertices++)
      assert.ok(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > 240)
  }
  assert.ok(vertices > 5000)
})
