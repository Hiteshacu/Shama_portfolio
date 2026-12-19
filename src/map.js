import { signals } from './traversal.js'
import { blocks } from './district.js'
import { rooms, doors, stair, floors } from './interior.js'
import {
  BookOpen,
  CodeXml,
  Trophy,
  Mail,
  createElement,
  ScanFace,
  Map as MapIcon,
  X,
  Footprints,
  Zap,
  Wind,
} from 'lucide'
const glyphs = [BookOpen, CodeXml, Trophy, Mail]
const svg = (icon) => createElement(icon).outerHTML
export function cityMap(world, stations, go) {
  const panel = document.createElement('div')
  panel.className = 'chart'
  panel.innerHTML = `
    <div class="map-title">District map <button aria-label="Collapse map">${svg(X)}</button></div>
    <div class="compass">
      <button class="atlas" aria-label="Expand map" aria-expanded="false">
        <svg viewBox="-132 -132 264 264" class="streets" aria-hidden="true">
          <rect x="-318" y="-318" width="636" height="636" fill="#f8edda"/><circle r="316" fill="#f8edda" stroke="#6d5a46" stroke-width=".4"/>
          <path d="M-221 -221H221V221H-221Z" stroke="#b5a184" fill="#adbd86" stroke-width="2"/>
          <rect x="-41" y="-41" width="82" height="82" fill="#e9d9bb"/>
          <path d="M-212 0H212M0 -212V212M-125 -125H125V125H-125ZM-166 -166H166V166H-166ZM-46 -46H46V46H-46Z" stroke="#fff5df" stroke-width="3" fill="none"/>
          <circle r="6" fill="#fff5df" stroke="#ad9471" stroke-width=".6"/>
          ${blocks.map(({ x, z, w, d }) => `<g stroke="#78664f" stroke-width=".45" fill="#b7a184"><rect x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}"/><path d="M${x - w / 2} ${z}h${w}M${x} ${z - d / 2}v${d}"/></g>`).join('')}
          ${Array.from({ length: 72 }, (_, i) => `<path transform="rotate(${i * 5})" d="M0 -315v${i % 9 ? 1 : 3}" stroke="#544034" stroke-width=".5"/>`).join('')}
          <text class="north" y="-101" text-anchor="middle" font-size="15" font-weight="bold">N</text>
          <polyline class="trail" stroke="#ca2519" stroke-width="2.5" stroke-dasharray="2,1.3" fill="none"/>
          ${signals.map((s) => `<g class="signal" transform="translate(${s.x} ${s.z})"><path d="M0 -4L3.4 0L0 4L-3.4 0Z" stroke="#43241a" stroke-width=".75"/></g>`).join('')}
          <circle class="anchor-pin" r="4" fill="#ffe586" stroke="#332016" stroke-width=".8"/><path class="viewcone" d="M0 0L-8 -14Q0 -18 8 -14Z" fill="#ca241a" opacity=".27"/>
        </svg>
        <svg viewBox="-14 -14 28 28" class="plan" aria-hidden="true"></svg>
      </button>
      <div class="you"><svg viewBox="-10 -10 20 20"><path d="M0 -9L7 7L0 4L-7 7Z" fill="#e12c20" stroke="white" stroke-width="1.4"/></svg></div>
    </div>
    <div class="legend"></div>
    <div class="rooms"></div>
    <button class="expand">${svg(MapIcon)} Map <kbd>M</kbd></button>`
  world.append(panel)
  const $ = (q) => panel.querySelector(q)
  const legend = $('.legend'),
    atlas = $('.atlas'),
    compass = $('.compass')
  const names = stations.map(({ name, place, point, label }, i) => {
    const pin = document.createElement('button')
    pin.className = 'pin'
    pin.style.left = 50 + (point.x / 264) * 100 + '%'
    pin.style.top = 50 + (point.z / 264) * 100 + '%'
    pin.title = 'Run to ' + name
    pin.setAttribute('aria-label', pin.title)
    pin.innerHTML = svg(glyphs[i])
    label.innerHTML = `<span>${svg(glyphs[i])}${name}<small></small></span>`
    compass.append(pin)
    const row = document.createElement('div')
    row.innerHTML = `<div>${svg(glyphs[i])}<div><b>${name}</b><small>${place}</small></div></div>
      <button aria-label="Follow streets to ${name}">${svg(Footprints)} Run</button>
      <button aria-label="Fly to ${name}">${svg(Wind)} Fly</button>
      <button aria-label="Fast travel to ${name}">${svg(Zap)} Warp</button>`
    legend.append(row)
    const [run, air, fly] = row.querySelectorAll('button')
    run.onclick = pin.onclick = () => {
      set(false)
      go(i, false)
    }
    air.onclick = () => {
      set(false)
      go(i, false, true)
    }
    fly.onclick = () => {
      set(false)
      go(i, true)
    }
    return { pin, row }
  })
  const set = (expanded) => {
    panel.classList.toggle('large', expanded)
    atlas.setAttribute('aria-expanded', String(expanded))
    atlas.setAttribute('aria-label', expanded ? 'Return to exploration' : 'Expand map')
    if (expanded) $('.map-title button').focus({ preventScroll: true })
  }
  const toggle = () => set(!panel.classList.contains('large'))
  $('.map-title button').onclick = $('.expand').onclick = atlas.onclick = toggle
  const you = $('.you'),
    beam = $('.viewcone'),
    trail = $('.trail')
  world.querySelector('.portrait').innerHTML = svg(ScanFace) + '<span>Portrait</span>'
  const flares = panel.querySelectorAll('.signal')
  const pin = $('.anchor-pin')
  function draw(pos, angle, yaw, path, step, anchor) {
    // Zoom into the Citadel when nearby. The full map always includes the four villages.
    const span = panel.classList.contains('large')
      ? 636
      : Math.max(254, Math.min(636, Math.max(Math.abs(pos.x), Math.abs(pos.z)) * 2.95 + 27))
    const half = span * 0.5
    $('.north').setAttribute('y', -half * 0.79)
    $('.north').setAttribute('font-size', span * 0.06)
    $('.streets').setAttribute('viewBox', [-half, -half, span, span].join(' '))
    names.forEach(({ pin }, i) => {
      const p = stations[i].point
      pin.style.left = 50 + (p.x / span) * 100 + '%'
      pin.style.top = 50 + (p.z / span) * 100 + '%'
    })
    pin.style.display = anchor ? '' : 'none'
    if (anchor) {
      pin.setAttribute('cx', anchor.x)
      pin.setAttribute('cy', anchor.z)
    }
    flares.forEach((f, i) => {
      f.style.display = step < i ? 'none' : ''
      f.setAttribute('fill', step === i ? '#ffba18' : '#32cd89')
    })
    you.style.left = 50 + (pos.x / span) * 100 + '%'
    you.style.top = 50 + (pos.z / span) * 100 + '%'
    you.style.transform = 'translate(-50%,-50%) rotate(' + -angle + 'rad)'
    beam.setAttribute('transform', `translate(${pos.x} ${pos.z}) rotate(${(-yaw * 180) / Math.PI})`)
    trail.setAttribute('points', [pos, ...path].map((p) => p.x + ',' + p.z).join(' '))
    names.forEach(({ pin, row }, i) => {
      const found = stations[i].visited
      pin.classList.toggle('visited', found)
      row.classList.toggle('visited', found)
    })
  }
  // Inside a hall the compass shows the floor plan of the storey the scout is
  // on, the room she is in, the displays and any route she is following.
  const plan = $('.plan'),
    rooms$ = $('.rooms'),
    heading = $('.map-title').firstChild
  let hall = null,
    shown = -1,
    current = null
  function sheet(level) {
    const rect = (x0, z0, x1, z1, cls) =>
      `<rect class="${cls}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}"/>`
    let out = '<circle class="disc" r="14"/>'
    for (const r of rooms) if (r.level === level) out += rect(r.x0, r.z0, r.x1, r.z1, 'room r' + r.n)
    if (level)
      out += rect(-4, 0, 4, 8, 'void') + '<text class="note" y="4.3">Open to the hall below</text>'
    out += rect(stair.x0, stair.z0, stair.x1, stair.z1, 'flight')
    for (let k = 1; k < 15; k++) {
      const x = stair.x0 + (k * (stair.x1 - stair.x0)) / 15
      out += `<path class="tread" d="M${x} ${stair.z0}V${stair.z1}"/>`
    }
    out += `<path class="tread" d="M${stair.x1 - 1.3} ${stair.z0 + 0.8}h1l-.4 -.35m.4 .35l-.4 .35"/>`
    for (const d of doors)
      if (d.level === level) out += rect(d.x0 + 0.06, d.z0 - 0.3, d.x1 - 0.06, d.z1 + 0.3, 'gap')
    if (!level) out += rect(-1.2, 7.6, 1.2, 8.3, 'gap') + '<text class="note" y="9.4">Street</text>'
    for (const it of hall.items)
      if (it.level === level)
        out += `<path class="exhibit" transform="translate(${it.mount.x + it.mount.nx * 0.55} ${it.mount.z + it.mount.nz * 0.55})" d="M0 -.62L.62 0L0 .62L-.62 0Z"/>`
    for (const r of rooms)
      if (r.level === level)
        out += `<text class="label" x="${(r.x0 + r.x1) / 2}" y="${r.n === 4 ? -4.6 : r.n === 3 ? -3.6 : (r.z0 + r.z1) / 2 + (r.n ? 0 : 1.6)}">${hall.names[r.n]}</text>`
    out += `<text class="floor-name" y="-9.5">${floors[level].toUpperCase()}</text><polyline class="route"/>`
    plan.innerHTML = out
  }
  function indoors(h, go) {
    hall = h
    shown = -1
    current = null
    panel.classList.toggle('inside', !!h)
    heading.textContent = h ? h.title + ' · Floor plan ' : 'District map '
    rooms$.replaceChildren()
    if (!h) return
    rooms.forEach((r, n) => {
      const row = document.createElement('div')
      const count = h.items.filter((it) => it.room === n).length
      row.innerHTML = `<div><div><b>${h.names[n]}</b><small>${floors[r.level]}${count ? ' · ' + count + (count > 1 ? ' displays' : ' display') : ''}</small></div></div><button>${svg(Footprints)} Walk</button>`
      row.querySelector('button').onclick = () => {
        set(false)
        go(n)
      }
      rooms$.append(row)
    })
  }
  function floorPlan(pos, angle, level, path, here) {
    if (!hall) return
    if (level !== shown) {
      sheet(level)
      shown = level
      current = null
    }
    if (here !== current) {
      plan.querySelector('.here')?.classList.remove('here')
      plan.querySelector('.r' + here.n)?.classList.add('here')
      rooms$
        .querySelectorAll(':scope > div')
        .forEach((row, n) => row.classList.toggle('visited', n === here.n))
      current = here
    }
    you.style.left = 50 + (pos.x / 28) * 100 + '%'
    you.style.top = 50 + (pos.z / 28) * 100 + '%'
    you.style.transform = 'translate(-50%,-50%) rotate(' + -angle + 'rad)'
    plan
      .querySelector('.route')
      .setAttribute('points', [pos, ...path].map((p) => p.x + ',' + p.z).join(' '))
  }
  return {
    draw,
    indoors,
    floorPlan,
    toggle,
    close: () => set(false),
    get open() {
      return panel.classList.contains('large')
    },
  }
}
