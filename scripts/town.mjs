import { createCanvas, loadImage } from '@napi-rs/canvas'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFileSync } from 'node:fs'
import { buildCity } from '../src/city.js'
import { gallery } from '../src/interior.js'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
globalThis.HTMLCanvasElement = createCanvas(1, 1).constructor
globalThis.document = {
  createElement() {
    const c = createCanvas(1, 1)
    Object.defineProperty(c, 'data', { value: undefined })
    c.toBlob = (cb) => cb(new Blob([c.toBuffer('image/png')], { type: 'image/png' }))
    return c
  },
}
globalThis.document.createElementNS = globalThis.document.createElement
async function save(object, name) {
  object.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    o.material = new T.MeshStandardMaterial({
      color: m.color,
      map: m.map || null,
      vertexColors: m.vertexColors,
      roughness: 0.82,
      side: m.side,
      transparent: m.transparent,
      opacity: m.opacity,
      alphaTest: m.alphaTest,
    })
  })
  const data = await new GLTFExporter().parseAsync(object, { binary: true })
  writeFileSync(name + '.glb', Buffer.from(data))
  console.log(name, data.byteLength)
}
const interior = gallery(0).scene
for (const o of [...interior.children]) if (o.isLight || o.isPoints) interior.remove(o)
await save(interior, 'Gallery')
const scene = new T.Scene()
buildCity(scene, [], await loadImage('art/city.png'))
for (const obj of [...scene.children]) {
  if (
    obj.material?.isShaderMaterial ||
    obj.frustumCulled === false ||
    obj.geometry?.type === 'OctahedronGeometry'
  )
    scene.remove(obj)
}
await save(scene, 'Citadel')
