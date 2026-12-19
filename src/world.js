import * as T from 'three'
import { scout } from './scout.js'
import { buildCity } from './city.js'
import { horizon } from './horizon.js'
import './world.css'
import './expedition.css'
import './modes.css'
import {
  gallery,
  stride,
  route as passage,
  levelOf,
  roomAt,
  rooms as halls,
  walkable,
  clear as roomy,
  ceilingAt,
  spawn as foyer,
  floors,
  storey,
} from './interior.js'
import { doors, threshold, mainDoors } from './doors.js'
import { pickClick, aimAt } from './picking.js'
import { districts, routeTo, clearance, free, bounds } from './district.js'
import { cityMap } from './map.js'
import { swallows } from './etching.js'
import { inkPass, markFigure } from './ink.js'

import { runner, floorAt, pick } from './traversal.js'
import { sentinel } from './sentinel.js'
import { effects, soundscape } from './effects.js'
import { interfaceHTML, soundButton, expedition } from './expedition.js'
const clamp = T.MathUtils.clamp
export function launch(world, detail, openStation, art) {
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.06, 1200)
  const canvas = renderer.domElement
  const small = matchMedia('(pointer:coarse)').matches
  const pass = inkPass(renderer, small)
  scene.add(camera)
  const disc = new T.Vector3()
  const flock = swallows(camera)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const audio = soundscape()
  let intro = 0,
    arrival = true,
    portrait = false,
    zoom = 4.55,
    route = [],
    speed = 0
  const atlas = new T.Texture(art)
  atlas.needsUpdate = true
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  let guideTimer
  const abort = new AbortController()
  const listen = (el, event, fn) => el.addEventListener(event, fn, { signal: abort.signal })
  world.addEventListener(
    'close',
    () => {
      clearTimeout(guideTimer)
      abort.abort()
      audio.close()
      world.className = ''
      renderer.setAnimationLoop(null)
      for (const s of [scene, ...Array.from(galleries.values(), (r) => r.scene)])
        s.traverse((o) => {
          o.geometry?.dispose()
          o.material?.map?.dispose()
          o.material?.dispose()
          if (o.isInstancedMesh) o.dispose()
          o.shadow?.dispose()
        })
      pass.dispose()
      renderer.dispose()
      world.replaceChildren()
    },
    { once: true },
  )
  world.className = 'arrival'
  world.innerHTML = interfaceHTML()
  const get = (s) => world.querySelector(s)
  world.prepend(canvas)
  get('.exit').onclick = () => world.close()
  get('.begin').focus()
  const action = get('.interact'),
    cancel = get('.cancel-route'),
    portraitButton = get('.portrait')
  const stations = districts.map(([name, place, x, z], i) => {
    const point = new T.Vector3(x, 0, z),
      label = document.createElement('button')
    label.className = 'marker'
    label.setAttribute('aria-label', 'Run to ' + name + ' landmark')
    world.append(label)
    label.onclick = () => navigate(i)
    return { name, point, label, place, visited: false }
  })
  const map = cityMap(world, stations, navigate)
  const hero = scout(atlas),
    player = hero.root,
    pos = player.position
  const spawn = new T.Vector3(0, 0, 4.8)
  const body = runner(pos),
    velocity = body.v
  body.reset(spawn)
  player.rotation.order = 'YXZ'
  markFigure(player)
  scene.add(player)
  const fx = effects(scene, hero),
    watch = sentinel(scene)
  const sound = get('.audio')
  sound.hidden = !window.AudioContext
  sound.onclick = () => soundButton(sound, audio.toggle())
  const guide = get('.guide')
  const cursor = new T.Mesh(
    new T.RingGeometry(0.31, 0.405, 32),
    new T.MeshBasicMaterial({ color: 0xffd854, side: T.DoubleSide }),
  )
  cursor.rotation.x = -Math.PI / 2
  scene.add(cursor)
  cursor.visible = false
  let clickPoint = null
  function showControls() {
    clearTimeout(guideTimer)
    guide.hidden = false
    guideTimer = setTimeout(() => {
      guide.hidden = true
    }, 6500)
  }
  function firstControls() {
    if (world.dataset.guided) {
      hint.hidden = true
      return
    }
    world.dataset.guided = 'seen'
    try {
      if (sessionStorage.getItem('scout-guide')) {
        hint.hidden = true
        return
      }
      sessionStorage.setItem('scout-guide', 'seen')
    } catch {}
    showControls()
  }
  get('.help').onclick = showControls
  let room = null,
    doorway = null,
    approach = null,
    tour = null,
    exhibit = null,
    here = null
  const galleries = new Map()
  const prompt = get('.door-prompt')
  const tags = get('.room-tags')
  function transition(inside) {
    stop()
    clear()
    map.close()
    near = -1
    tour = null
    speed = travel = roll = intro = 0
    guide.hidden = cancel.hidden = action.hidden = prompt.hidden = true
    tags.replaceChildren()
    world.classList.toggle('indoors', inside)
    if (!reduce)
      get('.curtain').animate([{ opacity: 0.96 }, { opacity: 0 }], { duration: 460, easing: 'ease-out' })
  }
  function enter(door) {
    if (!door || room) return
    explore()
    transition(true)
    doorway = door
    if (!galleries.has(door.section)) {
      const interior = gallery(door.section)
      for (const item of interior.items) markFigure(item.mesh)
      galleries.set(door.section, interior)
    }
    room = galleries.get(door.section)
    room.scene.add(player)
    body.reset(foyer)
    camYaw = yaw = player.rotation.y = 0
    camPitch = pitch = 0.13
    arm = 3
    here = exhibit = null
    get('.room-info strong').textContent = room.title
    // One button per room. The landing is passed on the way upstairs.
    room.names.forEach((name, n) => {
      if (n === 4) return
      const b = document.createElement('button')
      b.textContent = name
      b.onclick = () => walkTo(n)
      tags.append(b)
    })
    map.indoors(room, walkTo)
    get('.outside').focus({ preventScroll: true })
  }
  function leave() {
    if (!room) return
    transition(false)
    scene.add(player)
    room = null
    here = exhibit = null
    map.indoors(null)
    body.reset(doorway.point)
    // Look along the facade so the follow camera has room behind the scout.
    const normal = Math.atan2(-doorway.nx, -doorway.nz)
    const tangent = normal + Math.PI / 2 - 0.12
    const behind = { x: pos.x + Math.sin(tangent) * 4.8, z: pos.z + Math.cos(tangent) * 4.8 }
    camYaw =
      yaw =
      player.rotation.y =
        clearance(pos, behind, 0.62) === 1 ? tangent : normal - Math.PI / 2 + 0.12
    camPitch = pitch = 0.1
    camY = 1.36
    arm = zoom
  }
  get('.outside').onclick = leave
  prompt.onclick = () => enter(threshold(pos))
  function read(item) {
    tour = null
    stop()
    clear()
    speed = 0
    stations[item.station].visited = true
    openStation(item.station, item.part)
  }
  // Open spots in the middle of each room for the room buttons and the plan.
  const middles = [
    [0, 4.6],
    [-7, 0],
    [7, 0],
    [0, -3.4],
    [0, -5],
    [-7, 0],
    [7, 0],
  ]
  function follow(point, item = null) {
    tour = { path: passage(pos, point), item, best: Infinity, wait: 0 }
  }
  function walkTo(n) {
    const [x, z] = middles[n]
    follow(new T.Vector3(x, halls[n].level * storey, z))
  }
  function roomClick(e) {
    const b = canvas.getBoundingClientRect()
    const ray = new T.Raycaster()
    ray.setFromCamera(
      { x: ((e.clientX - b.left) * 2) / b.width - 1, y: 1 - ((e.clientY - b.top) * 2) / b.height },
      camera,
    )
    const hit = ray.intersectObjects(
      room.items.map((item) => item.mesh),
      false,
    )[0]
    if (hit) {
      const item = room.items.find((it) => it.mesh === hit.object)
      follow(item.point, item)
      return
    }
    const level = levelOf(pos)
    const point = ray.ray.intersectPlane(new T.Plane(axis, -level * storey), new T.Vector3())
    if (!point) return
    if (!level && Math.abs(point.x) < 1.3 && point.z > 7.5) {
      leave()
      return
    }
    const item = room.items.find(
      (it) => it.level === level && Math.hypot(point.x - it.x, point.z - it.z) < 1.6,
    )
    if (item) follow(item.point, item)
    else if (walkable(level, point.x, point.z, room.blocks)) follow(point)
  }
  function walkRoom(dt) {
    if (dir.lengthSq() > 0.01) {
      tour = null
      dir
        .clampLength(0, 1)
        .applyAxisAngle(axis, yaw)
        .multiplyScalar(key('ShiftLeft', 'ShiftRight') ? 4 : 2.1)
    } else if (tour) {
      // Walk the route waypoint by waypoint: through doorways and up the
      // stair. A waypoint that stops getting closer is skipped.
      dir.subVectors(tour.path[0], pos).setY(0)
      const left = dir.length()
      if (left < tour.best - 0.04) {
        tour.best = left
        tour.wait = 0
      } else tour.wait += dt
      if (left < 0.24 || tour.wait > 0.7) {
        tour.path.shift()
        tour.best = Infinity
        tour.wait = 0
        if (!tour.path.length) {
          const item = tour.item
          tour = null
          dir.setScalar(0)
          if (item && Math.hypot(item.x - pos.x, item.z - pos.z) < 1.6) {
            read(item)
            return
          }
        }
      } else {
        if (!drag) yaw = turn(yaw, Math.atan2(-dir.x, -dir.z), 1 - Math.exp(-4 * dt))
        dir.setLength(Math.min(3.9, left * 6 + 0.8))
      }
    } else dir.setScalar(0)
    velocity.lerp(dir, 1 - Math.exp(-15 * dt))
    const oldX = pos.x,
      oldZ = pos.z
    stride(pos, velocity.x * dt, velocity.z * dt, room.blocks)
    if (!levelOf(pos) && pos.z > 7.85 && Math.abs(pos.x) < 0.9 && velocity.z > 0.3) {
      leave()
      return
    }
    speed = dt ? Math.hypot(pos.x - oldX, pos.z - oldZ) / dt : 0
    if (speed > 0.08)
      player.rotation.y = turn(
        player.rotation.y,
        Math.atan2(oldX - pos.x, oldZ - pos.z),
        1 - Math.exp(-14 * dt),
      )
    audio.update(speed)
    const level = levelOf(pos)
    exhibit =
      room.items.find(
        (it) =>
          it.level === level &&
          Math.abs(pos.y - it.point.y) < 0.4 &&
          Math.hypot(pos.x - it.x, pos.z - it.z) < 1.5,
      ) || null
    action.hidden = !exhibit || !!tour
    if (!action.hidden) action.textContent = 'Read ' + exhibit.title + ' ↗'
    const now = roomAt(pos)
    if (now !== here) {
      here = now
      get('.room-info span').textContent = floors[now.level] + '  ·  ' + room.names[now.n]
      for (const b of tags.querySelectorAll('button'))
        b.classList.toggle('current', b.textContent === room.names[now.n])
    }
  }
  function drawRoom(t, dt) {
    camYaw = turn(camYaw, yaw, 1 - Math.exp(-dt * 12))
    camPitch = T.MathUtils.damp(camPitch, clamp(pitch, -0.19, 0.65), 9, dt)
    const dx = Math.sin(camYaw),
      dz = Math.cos(camYaw)
    // Shorten the boom where it would leave the room, a doorway or the stair.
    const level = levelOf(pos)
    let limit = zoom * 0.78
    for (let s = 0.2; s < limit; s += 0.1)
      if (!roomy(level, pos.x + dx * s, pos.z + dz * s)) {
        limit = Math.max(0.08, s - 0.3)
        break
      }
    arm = Math.max(0.08, Math.min(limit, T.MathUtils.damp(arm, limit, 8, dt)))
    const bx = pos.x + dx * arm,
      bz = pos.z + dz * arm
    camera.position.set(
      bx,
      Math.min(
        ceilingAt(level, bx, bz),
        pos.y + 1.42 + arm * Math.tan(camPitch) + Math.max(0, 2.4 - arm) * 0.86,
      ),
      bz,
    )
    camera.fov = camera.aspect < 1 ? 76 : 68
    camera.updateProjectionMatrix()
    camera.lookAt(pos.x - dx * 0.61, pos.y + 1.36, pos.z - dz * 0.61)
    camera.updateMatrixWorld()
    map.floorPlan(pos, player.rotation.y, levelOf(pos), tour?.path || [], here || roomAt(pos))
    room.animate(t)
    pass.draw(room.scene, camera)
  }
  function pointTo(e) {
    if (portrait || arrival || map.open) return
    if (room) {
      roomClick(e)
      return
    }
    goTo(pickClick(camera, canvas, e))
  }
  const entries = [...world.querySelectorAll('.entrance')]
  for (const btn of entries) btn.onclick = () => goTo({ door: btn.door })
  function goTo(choice) {
    if (choice?.door) {
      if (threshold(pos) === choice.door && pos.y < 0.15) {
        enter(choice.door)
        return
      }
      choice.point = choice.door.point
    }
    if (choice?.roof) {
      const l = choice.roof
      const range = Math.hypot(l.x - pos.x, l.z - pos.z)
      if (range < 1) return
      hook(l, true)
      return
    }
    if (!choice?.point) return
    stop()
    approach = choice.door
    clickPoint = choice.point
    route = routeTo(pos, clickPoint)
    if (pos.y > 0.1 || !free(pos.x, pos.z)) {
      route = [clickPoint]
      glide = true
      body.grounded = false
      velocity.y = 10
    }
    if (route.length) {
      target = stations.length
      cursor.position.copy(clickPoint)
      cursor.position.y = 0.069
    }
  }
  function destination() {
    return stations[target]?.point || clickPoint
  }
  function arrive() {
    if (target === stations.length) {
      if (approach) enter(approach)
      else stop()
      return
    }
    near = target
    visit()
  }

  const mission = expedition(
    get,
    audio,
    (l) => {
      if (l) {
        if (body.cable) return
        const distance = Math.hypot(l.x - pos.x, l.z - pos.z)
        if (distance < 0.01) return
        hook(l, true)
        return
      }
      leave()
      stop()
      clear()
      body.reset(spawn)
      player.rotation.y = yaw = 0
      explore()
    },
    explore,
    () => navigate(1, true),
  )
  world
    .querySelectorAll('.shortcuts button')
    .forEach((btn, i) => (btn.onclick = () => navigate(i, true)))
  function stop() {
    approach = null
    glide = false
    target = -1
    route = []
    body.cable = null
    velocity.setScalar(0)
  }
  function navigate(i, instant = false, fly = false) {
    leave()
    explore()
    map.close()
    stop()
    clear()
    const dest = stations[i].point
    if (instant || reduce || pos.distanceTo(dest) < 2.65) {
      enter(mainDoors[i])
      return
    }
    // A gas-assisted map transfer clears the skyline, then brakes above
    // the destination. A movement, jump or hook hands control back.
    if (fly || pos.y > 0.01 || !free(pos.x, pos.z)) {
      glide = true
      target = i
      route = [dest]
      body.grounded = false
      velocity.y = 14
      audio.fire()
      return
    }
    route = routeTo(pos, dest)
    if (route.length) target = i
  }
  function explore() {
    if (arrival) {
      player.position.copy(spawn)
      firstControls()
      arrival = false
      world.classList.remove('arrival')
      intro = reduce ? 0 : 1
      map.close()
      get('.brief').inert = true
    }
    if (portrait) {
      yaw = player.rotation.y
      // Level enough that the red sun over the north avenue clears the HUD.
      pitch = -0.02
      camYaw = yaw
    }
    portrait = false
    portraitButton.setAttribute('aria-pressed', 'false')
    world.classList.remove('focus-mode')
  }
  function inspect() {
    if (room) return
    if (arrival) explore()
    if (!body.grounded) return
    if (portrait) {
      explore()
      return
    }
    map.close()
    stop()
    clear()
    portraitButton.setAttribute('aria-pressed', 'true')
    intro = 0
    portrait = true
    camYaw = yaw = player.rotation.y - Math.PI / 2
    camPitch = pitch = 0
    world.classList.add('focus-mode')
  }
  portraitButton.onclick = inspect
  cancel.onclick = stop
  scene.fog = new T.FogExp2(0xeeeef1, 0.0041)
  scene.add(new T.HemisphereLight(0xeaf6ff, 0xffdecb, 1.72))
  const light = new T.DirectionalLight(0xffe6b8, 2.56)
  // Light from the north-west, near the azimuth of the red sun in the sky.
  const sunOffset = new T.Vector3(-80, 99, -66)
  scene.add(light.target)
  light.castShadow = true
  light.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(light.shadow.camera, { left: -49, right: 49, top: 49, bottom: -49, far: 310 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = 0.025
  light.shadow.bias = -0.0002
  scene.add(light)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const city = buildCity(scene, stations)
  horizon(scene)
  let quality = 1,
    sampleTime = 0,
    sampleFrames = 0
  function resize() {
    const w = world.clientWidth,
      h = world.clientHeight
    const density = Math.min(Math.max(devicePixelRatio, 1.35), small ? 1.35 : 1.65)
    renderer.setPixelRatio(Math.max(0.9, Math.min(density, Math.sqrt(3000000 / (w * h))) * quality))
    renderer.setSize(w, h)
    camera.aspect = w / h
    pass.resize()
    camera.fov = w < h ? 68 : 57
    camera.updateProjectionMatrix()
  }
  resize()
  listen(window, 'resize', resize)
  let yaw = 0,
    pitch = -0.02,
    near = -1,
    target = -1,
    drag = null,
    stickId = null
  const held = new Set(),
    stick = get('.stick'),
    knob = get('.stick span')
  const pad = new T.Vector2()
  const status = get('.hud small')
  const reticle = get('.reticle')
  const aim = get('.aim'),
    tether = get('.tether'),
    hint = get('.hint')
  let camYaw = 0,
    camPitch = 0.09,
    arm = zoom,
    travel = 0,
    roll = 0,
    aimed = null
  let glide = false,
    lastLaunch = 0,
    camY = 1.46,
    viewTime = 0
  // The reticle sits above the scout, where the camera ray clears her head
  // and meets the buildings she is facing (in normalised screen units).
  const sightLine = 0.28
  const opening = new T.Vector3(2, 21, 30)
  const overlook = new T.Vector3(0, 10, -14)
  function hook(l = aimed || pick(pos, yaw, mission.goal), tap = false) {
    explore()
    map.close()
    if (!l || room) return
    approach = null
    if (body.cable) {
      body.cable = null
      return
    }
    target = -1
    route = []
    intro = 0
    glide = false
    body.fire(l)
    if (tap) body.letGo()
    lastLaunch = performance.now()
    audio.fire()
  }
  aim.onclick = () => hook(undefined, true)
  const unhook = () => {
    body.letGo((performance.now() - lastLaunch) / 1000)
  }
  listen(tether, 'pointerdown', (e) => {
    tether.setPointerCapture(e.pointerId)
    hook()
  })
  listen(tether, 'lostpointercapture', unhook)
  tether.onclick = (e) => {
    if (e.detail === 0) hook(undefined, true)
  }
  listen(canvas, 'contextmenu', (e) => e.preventDefault())
  function clear() {
    held.clear()
    drag = null
    stickId = null
    pad.set(0, 0)
    knob.style.transform = ''
  }
  function jump() {
    if (room) return
    explore()
    map.close()
    target = -1
    route = []
    if (glide) {
      velocity.y = 7
      glide = false
    }
    body.jump()
  }
  function visit() {
    if (detail.open) return
    if (room) {
      if (exhibit) read(exhibit)
      return
    }
    if (pos.y < 0.15) enter(threshold(pos) || mainDoors[near])
  }
  action.onclick = visit
  get('.jump').onclick = jump
  listen(window, 'keydown', (e) => {
    if (detail.open || e.ctrlKey || e.metaKey || e.altKey) return
    if (arrival) {
      if (e.code === 'Enter' || e.code === 'Space') return
      if (!/^(Key[WASDMQP]|Arrow)/.test(e.code)) return
      explore()
    }
    if (!room && !e.repeat && e.code === 'KeyH') showControls()
    if (e.code === 'KeyQ' && !e.repeat) hook()
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
    if (e.code === 'KeyM' && !e.repeat) {
      map.toggle()
      return
    }
    if (e.code === 'KeyP' && !e.repeat) {
      inspect()
      return
    }
    if (
      ['KeyA', 'KeyS', 'KeyD', 'KeyW', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        e.code,
      )
    ) {
      explore()
      map.close()
    }
    held.add(e.code)
    if (e.code === 'Space' && !e.repeat) jump()
    if (e.code === 'KeyE' && !e.repeat) visit()
  })
  listen(window, 'keyup', (e) => {
    held.delete(e.code)
    if (e.code === 'KeyQ') unhook()
  })
  listen(window, 'blur', clear)
  listen(world, 'cancel', (e) => {
    if (room) {
      e.preventDefault()
      leave()
      return
    }
    if (map.open || portrait || target >= 0) {
      e.preventDefault()
      if (map.open) map.close()
      else if (portrait) explore()
      else stop()
    }
  })
  listen(canvas, 'wheel', (e) => {
    e.preventDefault()
    if (!portrait) zoom = clamp(zoom + e.deltaY * 0.003, 2.85, 6.6)
  })
  listen(canvas, 'pointerdown', (e) => {
    if (map.open) {
      map.close()
      return
    }
    if (arrival) return
    if (e.button === 2) {
      // Right click fires at whatever building is under the cursor.
      const b = canvas.getBoundingClientRect()
      const x = ((e.clientX - b.left) * 2) / b.width - 1,
        y = 1 - ((e.clientY - b.top) * 2) / b.height
      hook(room ? null : aimAt(camera, x, y, pos) || undefined)
      canvas.setPointerCapture(e.pointerId)
      return
    }
    intro = 0
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY }
  })
  listen(canvas, 'pointermove', (e) => {
    if (e.pointerId !== drag?.id) return
    yaw -= (e.clientX - drag.x) * 0.006
    pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, -0.23, 0.8)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  listen(canvas, 'pointerup', (e) => {
    if (e.pointerId === drag?.id && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6)
      pointTo(e)
  })
  listen(canvas, 'lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = null
    else unhook()
  })
  function steer(e) {
    if (stickId !== e.pointerId) return
    const b = stick.getBoundingClientRect()
    pad
      .set(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2)
      .divideScalar(35)
      .clampLength(0, 1)
    knob.style.transform = `translate(${pad.x * 35}px,${pad.y * 35}px)`
  }
  listen(stick, 'pointerdown', (e) => {
    explore()
    map.close()
    stick.setPointerCapture(e.pointerId)
    stickId = e.pointerId
    steer(e)
  })
  listen(stick, 'pointermove', steer)
  listen(stick, 'lostpointercapture', () => {
    stickId = null
    pad.set(0, 0)
    knob.style.transform = ''
  })
  const key = (...keys) => Number(keys.some((k) => held.has(k)))
  const dir = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0),
    screen = new T.Vector3(),
    focus = new T.Vector3()
  const turn = (a, b, amt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * amt
  function move(dt) {
    dir.set(
      key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + pad.x,
      0,
      key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp') + pad.y,
    )
    if (room) return walkRoom(dt)
    if (glide && target >= 0 && dir.lengthSq() <= 0.01) {
      const end = destination()
      dir.subVectors(end, pos).setY(0)
      const range = dir.length()
      if (range < 1.65 && body.grounded && pos.y < 0.2) {
        arrive()
        return
      }
      if (range > 1 && !drag) yaw = turn(yaw, Math.atan2(-dir.x, -dir.z), 1 - Math.exp(-5 * dt))
      const ceiling = range > 6 ? 27 : Math.max(0, range * 4.8 - 2)
      const thrust = range < 1.6 ? -10 : clamp((ceiling - pos.y) * 4, -13, 17)
      velocity.y += (thrust - velocity.y) * (1 - Math.exp(-dt * 10)) + 20 * dt
      dir
        .normalize()
        .multiplyScalar(Math.min(range * 2.85, Math.max(0, (pos.y - 8) * 2.2)) + Math.min(range * 2, 2))
      velocity.x = T.MathUtils.damp(velocity.x, dir.x, 7, dt)
      velocity.z = T.MathUtils.damp(velocity.z, dir.z, 7, dt)
    } else if (dir.lengthSq() > 0.01) {
      glide = false
      target = -1
      route = []
      dir
        .clampLength(0, 1)
        .applyAxisAngle(axis, yaw)
        .multiplyScalar(
          key('ShiftLeft', 'ShiftRight') || stickId !== null ? 8.8 : key('KeyX') ? 1.65 : 4.4,
        )
    } else if (target >= 0) {
      if (!route.length) {
        stop()
        return
      }
      if (route.length > 1 && clearance(pos, route[1], 0.63) === 1) route.shift()
      const dest = route[0]
      dir.set(dest.x - pos.x, 0, dest.z - pos.z)
      if (
        route.length === 1 &&
        dir.length() < (target === stations.length ? 0.38 : 1.62) &&
        pos.y < 0.15
      ) {
        arrive()
        return
      }
      if (route.length > 1 && dir.length() < 0.4) route.shift()
      dir.setLength(Math.min(8, dir.length() * 7))
      if (!drag) yaw = turn(yaw, Math.atan2(-dir.x, -dir.z), 1 - Math.exp(-6 * dt))
    } else dir.setScalar(0)
    const oldX = pos.x,
      oldZ = pos.z
    const grounded = body.grounded
    body.step(dt, dir, key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + pad.x)
    const dx = pos.x - oldX,
      dz = pos.z - oldZ
    speed = dt ? Math.hypot(dx, dz) / dt : 0
    if (!glide && target >= 0 && speed < 0.06 && dt > 0.01) route = routeTo(pos, destination())
    if (speed > 0.12) {
      const heading = Math.atan2(-dx, -dz)
      player.rotation.y = turn(player.rotation.y, heading, 1 - Math.exp(-14 * dt))
      if (body.cable && !drag && !reduce) yaw = turn(yaw, heading, 1 - Math.exp(-4 * dt))
    }
    if (target < 0 && body.grounded && pos.y < 0.1 && dir.lengthSq() > 0.1) {
      const d = threshold(pos, 0.79)
      if (d && dir.x * d.nx + dir.z * d.nz < -0.65) {
        enter(d)
        return
      }
    }
    if (!grounded && body.grounded && body.impact > 0.3) audio.land()
    if (mission.check(body) && mission.goal && !drag && !reduce) {
      yaw = Math.atan2(pos.x - mission.goal.x, pos.z - mission.goal.z)
    }
    audio.update(speed)
  }
  const eye = new T.Vector3()
  function look(t, dt) {
    const ease = (rate) => 1 - Math.exp(-dt * rate)
    const crop = camera.aspect < 0.8
    if (arrival) {
      viewTime = reduce ? 0 : t
      // A live profile of the scout over the rooftops. A parallel camera
      // shift keeps her features in profile while leaving room for type.
      const narrow = camera.aspect < 0.83
      const scale = narrow ? 1.66 : 1.08
      const cx = narrow ? 0.58 : camera.aspect < 1.25 ? 0.731 : 0.695
      const cy = narrow ? 0.733 : 0.638
      const distance = scale / (2 * Math.tan(T.MathUtils.degToRad(19)))
      // Above the western rooftops, looking east past the campanile to the
      // far wall and the hill town.
      player.position.set(-150, 21, -105)
      const z = pos.z - (cx - 0.5) * scale * camera.aspect
      const y = pos.y + 1.591 - (cy - 0.5) * scale
      camera.position.set(pos.x - distance, y, z + Math.sin(viewTime * 0.44) * 0.023)
      camera.fov = 38
      camera.updateProjectionMatrix()
      camera.lookAt(pos.x, y, z)
      camera.updateMatrixWorld()
      disc.set(cx + 0.024, cy + 0.025, narrow ? 0.203 : 0.32)
      return
    }
    intro = Math.max(0, intro - dt * 0.63)
    const blend = T.MathUtils.smootherstep(intro, 0, 1)
    if (portrait) disc.set(0.53, 0.68, Math.min(0.336, camera.aspect * 0.46))
    travel += ((body.grounded ? 0 : clamp(speed / 14 + 0.2, 0, 1)) - travel) * ease(5)
    camYaw = turn(camYaw, yaw, ease(portrait ? 20 : 11))
    const slope = portrait
      ? pitch
      : clamp(pitch + Math.min(0.21, pos.y * 0.02) - clamp(velocity.y * 0.015, -0.19, 0.29), -0.19, 1.01)
    camPitch += (slope - camPitch) * ease(6.8)
    const dx = Math.sin(camYaw),
      dz = Math.cos(camYaw)
    const requested = portrait ? (crop ? 1.08 : 1.04) : zoom + travel * (reduce ? 0 : 2.35)
    focus.copy(pos)
    const desiredY = pos.y + (portrait ? 1.49 : 1.36)
    camY = portrait
      ? desiredY
      : clamp(camY + (desiredY - camY) * ease(16), desiredY - 0.45, desiredY + 0.56)
    focus.y = camY
    let limit = requested
    const tilt = Math.cos(camPitch),
      rise = Math.sin(camPitch)
    // Sweep the boom against roof slopes as well as street walls, retract
    // immediately at an obstruction, and damp only the outward recovery.
    for (let r = 0.16; r <= requested + 0.12; r += 0.12) {
      const x = pos.x + dx * r * tilt,
        z = pos.z + dz * r * tilt
      if (
        Math.abs(x) > bounds + 0.7 ||
        Math.abs(z) > bounds + 0.7 ||
        floorAt(x, z, 0.17) + (pos.y > 4 && !portrait ? 0.78 : 0.22) > focus.y + rise * r
      ) {
        limit = Math.max(0.12, r - 0.2)
        break
      }
    }
    arm = portrait ? limit : Math.min(limit, arm + (limit - arm) * ease(6))
    eye.set(dx * arm * tilt, arm * rise, dz * arm * tilt).add(focus)
    if (!portrait) {
      eye.y += 0.19 + Math.max(0, 1 - arm / 2.75) * 1.12 - (reduce ? 0 : body.impact * 0.17)
      focus.x -= dx * travel * 1.55
      focus.z -= dz * travel * 1.55
      focus.y += travel * 0.26
    }
    camera.position.lerpVectors(eye, opening, blend)
    focus.lerp(overlook, blend)
    // Keep the horizon visible with a short camera boom against a wall.
    if (!portrait && arm < 2.8 && !arrival) {
      const push = (2.8 - arm) * 0.78
      focus.x -= dx * push
      focus.z -= dz * push
    }
    const desiredFov = portrait
      ? crop
        ? 43
        : 38
      : (crop ? 68 : 56) +
        (reduce ? 0 : travel * 11 + (body.grounded ? Math.max(0, speed - 3) * 0.73 : 0))
    camera.fov = portrait ? desiredFov : camera.fov + (desiredFov - camera.fov) * ease(6)
    camera.updateProjectionMatrix()
    camera.lookAt(focus)
    roll += ((reduce ? 0 : body.bank * 0.096) - roll) * ease(6)
    camera.rotateZ(roll)
    camera.updateMatrixWorld()
    map.draw(
      pos,
      player.rotation.y,
      camYaw,
      target >= 0 ? route : mission.goal ? [mission.goal] : [],
      mission.step,
      mission.goal ? null : aimed,
    )
  }
  function guidance(w, h) {
    const c = body.cable
    const sighted = c || room ? null : aimAt(camera, 0, sightLine, pos)
    reticle.classList.toggle('locked', !!sighted)
    aimed = c?.l || sighted || pick(pos, camYaw, mission.goal)
    const l = aimed
    if (!l || arrival || portrait || map.open || target >= 0 || intro > 0.1) {
      aim.hidden = true
      return
    }
    const goal = !!mission.goal && (l === mission.goal || l.building === mission.goal)
    screen.copy(l.anchor).project(camera)
    const x = ((1 + screen.x) * w) / 2,
      y = ((1 - screen.y) * h) / 2
    const visible = screen.z < 1 && screen.z > 0 && x > 36 && x < w - 36 && y > 84 && y < h - 80
    const off = !visible && screen.z > 0 && screen.z < 1 && y < 84
    aim.hidden = (!visible && !off) || !!c
    aim.classList.toggle('offscreen', off)
    if (!aim.hidden) {
      const left = off ? clamp(x, 44, w - 44) : x
      const top = off ? (left < 489 && !goal ? 168 : 109) : y
      if (!off && left < 493 && top < 156) aim.hidden = true
      if (mission.goal && left < Math.min(318, w * 0.68) && top < 289) aim.hidden = true
      aim.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) translate(-50%,-50%)'
      aim.classList.toggle('active-flare', goal)
      const caption = (goal ? 'Flare · ' : '') + Math.round(pos.distanceTo(l.anchor)) + ' m'
      if (aim.lastChild.textContent !== caption) aim.lastChild.textContent = caption
    }
    const label = c ? (c.held ? 'Swinging' : 'Reeling…') : 'Grapple'
    if (tether.querySelector('span').textContent !== label)
      tether.querySelector('span').textContent = label
    tether.classList.toggle('engaged', !!c)
    const touch = small || w <= 740
    const help = c
      ? touch
        ? 'Steer with the stick · Jump to vault'
        : 'Steer with A / D · Space to vault'
      : touch
        ? 'Drag to aim the reticle at any building · Hold to swing'
        : 'Aim with the reticle or right-click a building · Q to fire'
    if (hint.textContent !== help) hint.textContent = help
  }
  function showEntries(w, h) {
    let count = 0
    if (
      pos.y < 0.1 &&
      intro < 0.05 &&
      target < 0 &&
      !map.open &&
      !portrait &&
      !mission.goal &&
      body.grounded
    ) {
      const nearby = []
      for (const door of doors) {
        const { x, z, nx, nz, point, l } = door
        if (l.hall !== undefined || Math.abs(x - pos.x) > 18 || Math.abs(z - pos.z) > 18) continue
        const distance = Math.hypot(x - pos.x, z - pos.z)
        if (distance > 18 || distance < 2.45 || (pos.x - x) * nx + (pos.z - z) * nz < 0.2) continue
        screen.set(x, 1.38, z).project(camera)
        const left = (1 + screen.x) * w * 0.5,
          top = (1 - screen.y) * h * 0.5
        if (
          screen.z >= 1 ||
          screen.z < 0 ||
          left < 24 ||
          left > w - 24 ||
          top < 118 ||
          top > h - 134 ||
          clearance(pos, point, 0.05) < 1
        )
          continue
        nearby.push({ door, distance, left, top })
      }
      nearby.sort((a, b) => a.distance - b.distance)
      for (const item of nearby) {
        const { door, left, top } = item
        if (count && Math.abs(nearby[0].left - left) < 60) continue
        const btn = entries[count++]
        btn.hidden = false
        if (btn.door !== door) {
          btn.door = door
          btn.title = 'Walk inside · ' + stations[door.section].name
          btn.setAttribute('aria-label', btn.title)
        }
        btn.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) translate(-50%,-50%)'
        if (count === entries.length) break
      }
    }
    for (let i = count; i < entries.length; i++) entries[i].hidden = true
  }
  function markers(t) {
    near = -1
    const w = world.clientWidth,
      h = world.clientHeight
    guidance(w, h)
    showEntries(w, h)
    const displayed = []
    stations.forEach(({ label, point }, i) => {
      const distance = point.distanceTo(pos)
      if (distance < 2.65 && body.grounded && pos.y < 0.1) near = i
      const readout = label.querySelector('small')
      const value = Math.round(distance) + ' m'
      if (readout.textContent !== value) readout.textContent = value
      screen.copy(point)
      screen.y = 2.32 + 0.08 * Math.sin(t * 2 + i)
      screen.project(camera)
      const x = ((1 + screen.x) * w) / 2,
        y = ((1 - screen.y) * h) / 2
      label.hidden =
        portrait ||
        intro > 0.03 ||
        !body.grounded ||
        mission.goal ||
        distance > 110 ||
        pos.y > 4 ||
        map.open ||
        clearance(pos, point, 0.12) < 1 ||
        distance < 2.65 ||
        screen.z > 1 ||
        screen.z < 0 ||
        x < 50 ||
        x > w - 50 ||
        y < 95 ||
        y > h - 130 ||
        displayed.some(([a, b]) => Math.abs(a - x) < 110 && Math.abs(b - y) < 65)
      if (!label.hidden) {
        label.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`
        displayed.push([x, y])
      }
    })
    cursor.visible = target === stations.length
    cursor.scale.setScalar(1 + 0.12 * Math.sin(t * 5))
    const region = Math.max(Math.abs(pos.x), Math.abs(pos.z))
    const place =
      region > 170
        ? 'The Outer Ward'
        : region > 100
          ? 'High Street'
          : region < 39
            ? 'The Citadel'
            : region < 52
              ? 'Ring Road'
              : Math.min(Math.abs(pos.x), Math.abs(pos.z)) > 52
                ? 'Hill Village'
                : 'Orchard Fields'
    const where =
      (near >= 0 ? stations[near].place : place) +
      ' · ' +
      stations.filter((s) => s.visited).length +
      '/4 explored'
    if (status.textContent !== where) {
      status.textContent = where
      get('.hud strong').textContent = near >= 0 ? stations[near].name : 'Shama’s world'
    }
    cancel.hidden = target < 0
    if (target >= 0)
      cancel.textContent =
        (stations[target]?.place || (approach ? stations[approach.section].name : 'Waypoint')) +
        ' · ' +
        Math.round(destination().distanceTo(pos)) +
        ' m   ×'
    action.hidden = true
    const d =
      pos.y < 0.15 && body.grounded && target < 0 && !portrait && !map.open ? threshold(pos) : null
    prompt.hidden = !d
    if (d) prompt.textContent = 'Enter ' + stations[d.section].name + '  ·  E'
  }
  let prev = performance.now(),
    t = 0
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000))
    prev = now
    if (detail.open || document.hidden) return
    // Downshift fill rate on slower devices. Discard the shader warmup.
    if (!arrival && !portrait && t > 1 && quality > 0.76) {
      sampleTime += dt
      sampleFrames++
      if (sampleTime > 2) {
        if (sampleFrames / sampleTime < 29) {
          quality -= 0.125
          resize()
        }
        sampleTime = sampleFrames = 0
      }
    }
    t += dt
    if (!arrival && !map.open) move(dt)
    if (map.open) speed = 0
    hero.animate(t, dt, speed, !body.grounded, undefined, glide ? { cable: true } : body)
    if (arrival || portrait) player.getObjectByName('Head').rotation.x += 0.112
    if (room) {
      drawRoom(t, dt)
      return
    }
    light.target.position.set(Math.round(pos.x), 0, Math.round(pos.z))
    light.position.copy(light.target.position).add(sunOffset)
    look(t, dt)
    flock(arrival, reduce ? 0 : t)
    if (!arrival) markers(t)
    fx(t, dt, body, mission.step, glide)
    watch(t, dt, mission.step, arrival, reduce)
    city(t, camera, portrait ? 1 : 0, pos)
    pass.draw(scene, camera, arrival || portrait ? disc : null)
  })
}
