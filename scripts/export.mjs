import { readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { scout } from '../src/scout.js'

// The browser model reuses the optimized hero texture. Embed the original
// PNG in the distributable GLB so viewers need no WebP extension or server.
const png = readFileSync(process.argv[2] ?? 'art/scout.png')
if (png.readUInt32BE(16) !== 1254 || png.readUInt32BE(20) !== 1254)
  throw Error('Expected the 1254px square PNG reference.')
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const { root, animate } = scout()
const joints = [],
  scarves = []
const standard = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87, side: T.DoubleSide })
standard.name = 'Canvas and leather'
root.traverse((node) => {
  if (node.isGroup && node !== root) joints.push(node)
  if (!node.isMesh) return
  if (node.material.name === 'Ink') {
    const uv = node.geometry.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - uv.getY(j))
  } else node.material = standard
  if (node.name.startsWith('Scarf')) scarves.push(node)
})
const rest = scarves.map((mesh) => mesh.geometry.attributes.position.clone())
const folds = 8
for (const mesh of scarves) {
  mesh.geometry.morphTargetsRelative = true
  mesh.geometry.morphAttributes.position = []
}
for (let i = 0; i < folds; i++) {
  animate(((i / folds) * 2 * Math.PI) / 3.4, 0, 0, false, 0)
  scarves.forEach((mesh, j) => {
    const shape = mesh.geometry.attributes.position.clone()
    for (let a = 0; a < shape.array.length; a++) shape.array[a] -= rest[j].array[a]
    mesh.geometry.morphAttributes.position.push(shape)
  })
}
scarves.forEach((mesh) => mesh.updateMorphTargets())
function bake(name, speed, duration) {
  const count = 48
  const times = Array.from({ length: count + 1 }, (_, i) => (duration * i) / count)
  const samples = joints.map(() => ({ p: [], q: [] }))
  const weights = []
  for (let i = 0; i <= count; i++) {
    const u = i / count
    const swing = name === 'ODM'
    animate(times[i], swing ? 0.15 : 0, speed, swing, speed ? u : 0, {
      cable: swing,
      bank: swing ? 0.34 * Math.sin(u * 2 * Math.PI) : 0,
    })
    joints.forEach((node, j) => {
      const { p, q } = samples[j]
      const fade = T.MathUtils.smootherstep(u, 0.72, 1)
      const xyz = node.position.toArray(),
        rotation = node.quaternion.toArray()
      // Close periodic secondary motion while keeping the actual stride intact.
      if (i === 0) {
        samples[j].first = [xyz, rotation]
      }
      if (i === count) samples[j].correction = [xyz, rotation]
      p.push(...xyz)
      q.push(...rotation)
    })
    for (let j = 0; j < folds; j++) {
      const d = Math.abs(j - u * folds)
      weights.push(Math.max(0, 1 - Math.min(d, folds - d)))
    }
  }
  const tracks = []
  joints.forEach((node, j) => {
    const { p, q, first, correction } = samples[j]
    for (const [a, list] of [p, q].entries()) {
      const n = a ? 4 : 3
      for (let i = 0; i <= count; i++) {
        const fade = T.MathUtils.smootherstep(i / count, 0.5, 1)
        for (let k = 0; k < n; k++) list[i * n + k] += fade * (first[a][k] - correction[a][k])
        if (a)
          new T.Quaternion()
            .fromArray(list, 4 * i)
            .normalize()
            .toArray(list, 4 * i)
      }
      if (list.every((v, i) => v === list[i % n])) continue
      const Track = a ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
      tracks.push(new Track(node.name + (a ? '.quaternion' : '.position'), times, list))
    }
  })
  for (const mesh of scarves)
    tracks.push(new T.NumberKeyframeTrack(mesh.name + '.morphTargetInfluences', times, weights))
  return new T.AnimationClip(name, duration, tracks)
}
const clips = [
  bake('Idle', 0, 2.4),
  bake('Walk', 1.62, 1.4 / 1.62),
  bake('Run', 4.8, 2.62 / 4.8),
  bake('Sprint', 8.8, 4.46 / 8.8),
  bake('ODM', 6, 1.4),
]
animate(0, 0, 0, false, 0)
const raw = Buffer.from(await new GLTFExporter().parseAsync(root, { binary: true, animations: clips }))
const end = 20 + raw.readUInt32LE(12)
const model = JSON.parse(raw.subarray(20, end).toString())
const bin = raw.subarray(end + 8)
const id = model.bufferViews.push({ buffer: 0, byteOffset: bin.length, byteLength: png.length }) - 1
model.images = [{ bufferView: id, mimeType: 'image/png' }]
model.textures = [{ source: 0 }]
const ink = model.materials.find((m) => m.name === 'Ink')
ink.pbrMetallicRoughness.baseColorTexture = { index: 0 }
model.buffers[0].byteLength = bin.length + png.length
function chunk(bytes, type, fill) {
  const padded = (bytes.length + 3) & ~3
  const buf = Buffer.alloc(8 + padded, fill)
  buf.writeUInt32LE(padded)
  buf.writeUInt32LE(type, 4)
  bytes.copy(buf, 8)
  return buf
}
const meta = chunk(Buffer.from(JSON.stringify(model)), 0x4e4f534a, 32)
const payload = chunk(Buffer.concat([bin, png]), 0x004e4942, 0)
const out = Buffer.concat([raw.subarray(0, 12), meta, payload])
out.writeUInt32LE(out.length, 8)
writeFileSync('Scarlet-Warrior.glb', out)
console.log(
  model.meshes.length,
  'meshes',
  model.animations.map((a) => a.name),
  out.length,
  'bytes',
)
