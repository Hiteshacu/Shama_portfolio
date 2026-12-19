import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { floorAt, lots, runner, pick, signals } from '../src/traversal.js'
const rest = new Vector3()
const start = () => runner(new Vector3(0, 0, 4.8))
function advance(b, time, input = rest, fps = 60, steer = 0) {
  for (let i = 0; i < Math.ceil(time * fps); i++) {
    b.step(1 / fps, input, steer)
    assert.ok(b.pos.y >= floorAt(b.pos.x, b.pos.z) - 0.001)
    assert.ok(b.pos.toArray().every(Number.isFinite))
  }
}
test('Tapping ODM reaches all three flares in order across frame rates', () => {
  for (const fps of [15, 30, 60, 90, 144]) {
    const b = start()
    for (const l of signals) {
      const target = pick(b.pos, 0, l)
      assert.equal(target, l)
      b.fire(l)
      b.letGo()
      advance(b, 3, rest, fps)
      assert.ok(b.grounded && !b.cable && b.pos.y > 6)
      assert.ok(Math.hypot(l.x - b.pos.x, l.z - b.pos.z) < 2)
    }
  }
})
test('Held cables steer in opposite arcs and preserve velocity on release', () => {
  const left = start(),
    right = start()
  for (const [b, side] of [
    [left, -1],
    [right, 1],
  ]) {
    b.fire(signals[0])
    advance(b, 1, rest, 60, side)
    assert.ok(b.cable && !b.grounded && b.bank * side > 0.4)
    const v = b.v.clone()
    b.letGo()
    assert.equal(b.cable, null)
    assert.deepEqual(b.v, v)
    advance(b, 3)
    assert.ok(b.grounded)
  }
  assert.ok(left.pos.distanceTo(right.pos) > 8)
})
test('Vaulting cuts the line, adds lift and allows a new hook in flight', () => {
  const b = start()
  b.fire(signals[0])
  advance(b, 0.81)
  const speed = b.v.y
  b.jump()
  assert.equal(b.cable, null)
  assert.ok(b.v.y > speed)
  b.fire(signals[1])
  assert.equal(b.cable.l, signals[1])
})
test('Roof heights follow the visible slopes and support a second jump', () => {
  assert.equal(lots.length, 352)
  for (const l of lots) {
    assert.equal(floorAt(l.x, l.z), l.y)
    assert.ok(Math.abs(floorAt(l.x + l.w / 4, l.z) - l.h - l.rise * 0.5) < 0.001)
    const b = runner(new Vector3(l.x, l.y, l.z))
    b.jump()
    advance(b, 0.33)
    assert.ok(b.pos.y > l.y + 1)
    advance(b, 0.55)
    assert.ok(b.grounded)
    b.jump()
    assert.ok(b.v.y > 0)
  }
})
test('Grounded movement cannot cross walls and walking off an eave returns to street level', () => {
  const b = runner(new Vector3(0, 0, -11))
  advance(b, 2, new Vector3(6.4, 0, 0))
  assert.ok(b.pos.x < 7 && b.pos.x > 6)
  b.reset(new Vector3(-11, signals[0].y, -11))
  advance(b, 2, new Vector3(6.4, 0, 0))
  assert.equal(b.pos.y, 0)
  assert.ok(b.grounded)
})
