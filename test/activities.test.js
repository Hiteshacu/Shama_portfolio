import { doors, houseDoors, threshold, mainDoors } from '../src/doors.js'
import { plan, stride, route, spawn, storey, rooms, levelOf, roomAt } from '../src/interior.js'
import { free, routeTo } from '../src/district.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { blocks, treeSites } from '../src/district.js'
import { runner, lots } from '../src/traversal.js'
import { pickClick } from '../src/picking.js'

test('Trees leave usable space for their crowns and building eaves', () => {
  assert.ok(treeSites.length > 100)
  for (const t of treeSites)
    for (const b of blocks) {
      const dx = Math.max(0, Math.abs(t.x - b.x) - b.w / 2)
      const dz = Math.max(0, Math.abs(t.z - b.z) - b.d / 2)
      assert.ok(Math.hypot(dx, dz) >= t.radius + 1.22)
    }
})
test('Screen ray selects the exact building or the ground beneath a click', () => {
  const cam = new PerspectiveCamera(55, 1, 0.05, 400)
  const viewport = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }) }
  function click(x, z) {
    cam.position.set(x, 25, z + 0.01)
    cam.lookAt(x, 0, z)
    cam.updateMatrixWorld()
    return pickClick(cam, viewport, { clientX: 300, clientY: 300 })
  }
  for (const l of lots) assert.equal(click(l.x, l.z).roof, l)
  assert.ok(click(0, -8).point.distanceTo(new Vector3(0, 0, -8)) < 0.001)
})
test('All 352 house targets can be reached by assisted grapple from the plaza', () => {
  const dir = new Vector3()
  for (const l of lots) {
    const b = runner(new Vector3(0, 0, 4.8))
    b.fire(l)
    b.letGo()
    for (let j = 0; j < 740 && !b.grounded; j++) b.step(1 / 30, dir)
    assert.ok(b.grounded && b.pos.y > 4 && Math.hypot(b.pos.x - l.x, b.pos.z - l.z) < 3.5)
  }
})
test('Every residence and public hall has an accessible door, selected correctly by a camera ray', () => {
  assert.equal(houseDoors.size, 356)
  assert.ok([...houseDoors.values()].every((group) => group.length > 0))
  const camera = new PerspectiveCamera(55, 1, 0.05, 400)
  const viewport = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }) }
  for (const d of doors) {
    assert.ok(free(d.point.x, d.point.z))
    assert.equal(threshold(d.point), d)
    camera.position.copy(d.point).setY(1.6)
    camera.lookAt(d.x, 1.1, d.z)
    camera.updateMatrixWorld()
    assert.equal(pickClick(camera, viewport, { clientX: 200, clientY: 200 })?.door, d)
  }
  for (const [i, d] of mainDoors.entries()) assert.equal(d.section, i)
})
// Follows a route the way the world does, in short steps that slide along walls.
function walk(p, path, blocks) {
  for (const target of path)
    for (let i = 0; i < 4000; i++) {
      const dx = target.x - p.x,
        dz = target.z - p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.2) break
      const s = Math.min(0.05, d)
      stride(p, (dx / d) * s, (dz / d) * s, blocks)
    }
}
test('Each hall shows only its own section, across rooms on both floors', () => {
  for (let section = 0; section < 4; section++) {
    const { items } = plan(section)
    assert.ok(items.length >= 6)
    assert.ok(items.every((it) => it.station === section))
    assert.ok(items.some((it) => it.level === 1))
    assert.ok(new Set(items.map((it) => it.room)).size >= 4)
  }
  assert.deepEqual(
    plan(1)
      .items.filter((it) => it.part)
      .map((it) => it.part.project),
    [0, 1, 2, 3],
  )
})
test('The scout can walk from the front door to every display, up the stair, and walls stop her', () => {
  for (let section = 0; section < 4; section++) {
    const { items, blocks } = plan(section)
    for (const item of items) {
      const p = spawn.clone()
      walk(p, route(p, item.point), blocks)
      assert.ok(Math.hypot(p.x - item.x, p.z - item.z) < 0.25, section + ' ' + item.title)
      assert.equal(levelOf(p), item.level)
      assert.ok(Math.abs(p.y - item.level * storey) < 0.01)
    }
  }
  // Upper rooms are reached only by the stair, and the way back leads out.
  const p = spawn.clone()
  const loft = new Vector3(-7, storey, 0)
  walk(p, route(p, loft), plan(0).blocks)
  assert.equal(roomAt(p), rooms[5])
  walk(p, route(p, spawn), plan(0).blocks)
  assert.ok(p.distanceTo(spawn) < 0.25)
  for (let i = 0; i < 400; i++) stride(p, -0.1, 0, [])
  assert.ok(p.x > -3.7)
  for (let i = 0; i < 400; i++) stride(p, 0, -0.1, [])
  assert.ok(p.y === 0 && p.z > -7.7)
})
test('Sprinting reaches the outer district and a street route connects opposite city corners', () => {
  const b = runner(new Vector3(46, 0, 0))
  for (let j = 0; j < 1200; j++) b.step(1 / 60, new Vector3(0, 0, -8.8))
  assert.ok(b.pos.z < -174 && b.pos.z > -176)
  const end = { x: -203, z: 204 }
  assert.equal(routeTo(b.pos, end).at(-1), end)
})
