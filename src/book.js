import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const chapters = [
  ['P O R T F O L I O', 'Notes on', 'Data & AI', 'Shama Patwardhan', 'Udupi, India'],
  ['C H A P T E R   I', 'A curious', 'mind', 'AI & Data Science', 'SMVITM  ·  Class of 2027'],
  ['C H A P T E R   I I', 'Selected', 'work', 'From PDFs to privacy', 'Four projects'],
  ['C H A P T E R   I I I', 'In good', 'company', 'Hackathons & exhibitions', '2025  —  2026'],
  ['E P I L O G U E', 'The next', 'page', 'Let’s build together', 'Shama Patwardhan'],
]
let tile
function grain() {
  if (tile) return tile
  tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const g = tile.getContext('2d')
  for (let n = 0; n < 1300; n++) {
    g.fillStyle = n % 2 ? '#5939010e' : '#ffffff50'
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.7, 1.3)
  }
  return tile
}
function printed(i, left, plate) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fffaed'
  ctx.fillRect(0, 0, 768, 1024)
  const ink = '#113d40',
    red = '#af4425'
  function text(s, y, size, serif = true, color = ink, italic = false) {
    ctx.font = (italic ? 'italic ' : '') + size + 'px ' + (serif ? 'Georgia,serif' : 'Inter,sans-serif')
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.fillText(s, 384, y, 660)
  }
  function rule(y, width) {
    ctx.fillStyle = '#ba9461'
    ctx.fillRect(384 - width / 2, y, width, 2)
  }
  if (left) {
    if (!i || i === 4) {
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(plate, 40, 45, 688, 917)
      ctx.globalCompositeOperation = 'source-over'
    } else {
      const label = ['', 'Learning', 'Language', 'Collaboration'][i]
      text('P L A T E    0' + i, 153, 23, false, red)
      ctx.translate(384, 494)
      // Engraved geometric plates drawn from parametric curves.
      for (let n = 0; n < 54; n++) {
        ctx.beginPath()
        for (let j = 0; j <= 360; j++) {
          const a = (j * Math.PI) / 180,
            b = (n * Math.PI) / 27
          const r = 162 + 64 * Math.cos(a * (i + 2) + b) + 27 * Math.sin(5 * a - b)
          const x = i === 2 ? 258 * Math.cos(a) * Math.cos(b) : r * Math.cos(a)
          const y = i === 2 ? 258 * Math.sin(a + 0.52 * b) + 28 * Math.cos(a * 4 + b) : r * Math.sin(a)
          ctx.lineTo(x, y)
        }
        ctx.strokeStyle = n % 6 === 0 ? red : '#1c5554aa'
        ctx.lineWidth = n % 6 === 0 ? 2 : 1.4
        ctx.stroke()
      }
      ctx.resetTransform()
      text(label, 854, 52, true, ink, true)
    }
  } else {
    const [heading, title, emphasis, by, foot] = chapters[i]
    ctx.strokeStyle = '#b6986199'
    ctx.lineWidth = 2
    ctx.strokeRect(52, 52, 664, 920)
    text(heading, 174, 27, false, red)
    rule(228, 105)
    text(title, 438, 105)
    text(emphasis, 560, 110, true, ink, true)
    text('✦', 672, 39, true, red)
    text(by, 805, 44)
    text(foot, 864, 29, true, red, true)
  }
  const shade = ctx.createLinearGradient(left ? 768 : 0, 0, left ? 0 : 768, 0)
  shade.addColorStop(0, '#44250869')
  shade.addColorStop(0.05, '#4a2a0e23')
  shade.addColorStop(0.3, '#ffffff00')
  shade.addColorStop(0.93, '#89571e09')
  shade.addColorStop(1, '#7149161a')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 768, 1024)
  // One shared grain tile, offset per page, instead of 16,000 separate rects.
  ctx.fillStyle = ctx.createPattern(grain(), 'repeat')
  ctx.translate(-97 * i - (left ? 0 : 131), -53 * i)
  ctx.fillRect(0, 0, 768 + 600, 1024 + 300)
  ctx.resetTransform()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function library(stage, plate) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 40)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const book = new T.Group()
  scene.add(book, new T.HemisphereLight(0xfffcf8, 0xfff4de, 2.18))
  const lamp = new T.DirectionalLight(0xfffaf0, 1.34)
  lamp.position.set(-2, 4, 6)
  scene.add(lamp)
  camera.position.z = 9.85
  function box(color, x, y, z, w, h, d, r) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, r),
      new T.MeshStandardMaterial({ color, roughness: 0.72 }),
    )
    mesh.position.set(x, y, z)
    book.add(mesh)
    return mesh
  }
  box(0x113f40, 0, 0, -0.235, 6.34, 4.4, 0.15, 0.067)
  box(0xc59b58, 0, 0, -0.145, 6.21, 4.27, 0.034, 0.018)
  box(0x124242, 0, 0, -0.115, 6.14, 4.23, 0.045, 0.014)
  box(0x143a3c, 0, 0, -0.2, 0.36, 4.47, 0.26, 0.085)
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++)
      box(
        i % 3 ? 0xefe3c6 : 0xcab999,
        s * 1.511,
        0,
        -0.094 + i * 0.023,
        3.027 - i * 0.003,
        4.075 - i * 0.006,
        0.022,
        0.009,
      )
  const silk = box(0xb33117, 0.52, -2.29, -0.014, 0.19, 0.98, 0.029, 0.009)
  silk.rotation.z = 0.11
  const pages = chapters.map((c, i) => [true, false].map((left) => printed(i, left, plate)))
  function sheet() {
    const geo = new T.PlaneGeometry(3, 4, 48, 12)
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide, map: pages[0][0] }))
    mesh.frustumCulled = false
    book.add(mesh)
    return mesh
  }
  const left = sheet(),
    right = sheet(),
    turning = sheet()
  function bend(mesh, f, tex, back, lift) {
    const { position: p, uv } = mesh.geometry.attributes
    for (let i = 0; i < p.count; i++) {
      const u = (i % 49) / 48,
        v = 1 - Math.floor(i / 49) / 12
      const amount = Math.sin(Math.PI * f)
      const angle = Math.PI * f + amount * (0.62 * (1 - u) + 0.22 * (v - 0.5))
      const spine = 0.082 * Math.sin(u * Math.PI) + 0.092 * (1 - Math.exp(-10 * u))
      p.setXYZ(
        i,
        Math.cos(angle) * u * 3,
        (v - 0.5) * 4 + amount * u * u * 0.16,
        0.17 + spine + Math.sin(angle) * u * 2.75 + lift,
      )
      uv.setXY(i, back ? 1 - u : u, v)
    }
    p.needsUpdate = uv.needsUpdate = true
    mesh.geometry.computeVertexNormals()
    mesh.material.map = tex
  }
  const sections = Array.from(document.querySelectorAll('main>section'))
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    current = 0,
    goal = 0
  function draw() {
    frame = 0
    current = reduce.matches ? Math.round(goal) : current + (goal - current) * 0.136
    if (Math.abs(current - goal) < 0.001) current = goal
    const i = Math.min(3, Math.floor(current)),
      u = current - i
    bend(left, 1, pages[i][0], true, 0)
    bend(right, 0, pages[i + 1][1], false, 0)
    bend(turning, u, u < 0.5 ? pages[i][1] : pages[i + 1][0], u >= 0.5, 0.008)
    book.rotation.set(
      -0.39 + Math.sin(current * Math.PI) * 0.07,
      -0.103,
      -0.119 + 0.037 * Math.sin(current * 2),
    )
    renderer.render(scene, camera)
    if (!reduce.matches && current !== goal) frame = requestAnimationFrame(draw)
  }
  function update() {
    const mobile = innerWidth <= 700
    goal = 0
    for (let i = 1; i < sections.length; i++) {
      const top = sections[i].getBoundingClientRect().top
      goal += T.MathUtils.smootherstep(
        innerHeight - top,
        0,
        Math.min(innerHeight * 0.74, sections[i].clientHeight * 0.72),
      )
    }
    if (mobile) goal = 2 * T.MathUtils.smootherstep(scrollY, 120, Math.max(520, stage.offsetTop + 60))
    stage.style.setProperty('--read', mobile ? 0 : Math.min(1, scrollY / (innerHeight * 0.77)))
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function size() {
    const parent = innerWidth <= 700 ? sections[0] : document.body
    if (stage.parentElement !== parent) parent.append(stage)
    const w = stage.clientWidth,
      h = stage.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    update()
  }
  stage.append(renderer.domElement)
  stage.classList.add('bound')
  window.addEventListener('resize', size)
  window.addEventListener('scroll', update, { passive: true })
  size()
}
