import {
  createElement,
  CircleHelp,
  Volume2,
  VolumeX,
  ChevronsUp,
  Compass,
  ArrowRight,
  LogOut,
  LogIn,
  BookOpen,
  RotateCcw,
  Wind,
  X,
} from 'lucide'
import { signals } from './traversal.js'
import { districts } from './district.js'
const icon = (i) => createElement(i).outerHTML

export function interfaceHTML() {
  return `
 <div class="hud"><img src="/crane.svg" alt=""><div><strong>Shama’s world</strong><small>The Citadel · 0/4 explored</small></div></div>
 <div class="shortcuts">${districts.map(([name]) => '<button>' + name + '</button>').join('')}</div>
 <div class="world-tools">
 <button class="audio" title="Toggle sound" aria-label="Enable sound" aria-pressed="false">${icon(VolumeX)}</button>
 <button class="portrait" title="Portrait view (P)" aria-label="Portrait view" aria-pressed="false"></button>
 <button class="exit">${icon(LogOut)} Exit world</button></div>
 <section class="brief">
 <div class="type">WALL ROSE &nbsp; / &nbsp; EASTERN DISTRICT</div>
 <h2>The Last<br><em>Signal</em></h2>
 <p>A Titan has been sighted beyond the east wall. The bell rope is cut. Three rooftop flares are all that stand between the market crowd and a silent alarm.</p>
 <div class="launch-actions"><button class="begin">${icon(BookOpen)} Play story</button><button class="free">${icon(Compass)} Explore freely</button></div>
 <small>Click a door to enter. Aim at any building and grapple.</small>
 </section>
 <div class="modes">
 <button class="story-toggle">${icon(BookOpen)} Play story</button>
 <button class="help" aria-label="Show controls">${icon(CircleHelp)}</button></div>
 <button class="outside">← Back to street</button>
 <button class="entrance" hidden>${icon(LogIn)}</button>
 <button class="entrance" hidden>${icon(LogIn)}</button>
 <button class="door-prompt" hidden></button>
 <div class="room-info"><small>Inside the district</small><strong></strong><span>Walk to a display or select a title.</span></div>
 <div class="room-tags"></div><div class="curtain"></div>
 <section class="task" aria-live="polite" hidden>
 <button class="leave" aria-label="End story">${icon(X)}</button>
 <div class="type"></div><strong></strong><p></p>
 <button class="next"></button></section>
 <i class="reticle" aria-hidden="true"></i>
 <button class="aim" aria-label="Grapple to targeted rooftop"><i></i><span></span></button>
 <div class="guide" hidden><kbd>WASD</kbd> Move <kbd>X</kbd> Walk <kbd>Shift</kbd> Sprint <kbd>Space</kbd> Jump <kbd>Q</kbd> ODM <kbd>E</kbd> Open <span>Click street, door or roof · Drag to look</span></div>
 <button class="tether">${icon(Wind)} <span>Grapple</span><kbd>Q</kbd></button>
 <div class="hint">Tap to reel in · Hold to swing · Space to vault</div>
 <button class="interact btn primary" hidden></button>
 <div class="stick"><span></span></div><button class="jump">${icon(ChevronsUp)} Jump</button>
 <button class="cancel-route" hidden></button>`
}
export function soundButton(button, enabled) {
  button.innerHTML = icon(enabled ? Volume2 : VolumeX)
  button.setAttribute('aria-pressed', String(enabled))
  button.setAttribute('aria-label', enabled ? 'Mute sound' : 'Enable sound')
}

const chapters = [
  [
    'The broken bell',
    'You find a note tied to the severed rope. “Light the west roof first. My class knows to follow the smoke.”',
  ],
  [
    'The school crossing',
    'Children spill out of the school, holding hands. Their teacher points across the avenue. “The bridge crew can’t see us!”',
  ],
  [
    'The last carriage',
    'The bridge lowers. One carriage is still turning back for the market. Light the south roof to mark its way home.',
  ],
  [
    'All accounted for',
    'Three pale plumes rise above Wall Rose. The carriage clears the gate. A child pulls a spare bell rope from her schoolbag. “For next time.”',
  ],
]
export function expedition(get, audio, onStart, onExplore, onFinish) {
  const panel = get('.task'),
    next = get('.next'),
    toggle = get('.story-toggle')
  let step = -1
  function render() {
    toggle.hidden = step !== -1
    panel.hidden = step < 0
    if (step < 0) return
    const done = step === signals.length
    get('.task .type').textContent = done
      ? 'MISSION COMPLETE  /  3 OF 3'
      : 'THE LAST SIGNAL  /  ' + (step + 1) + ' OF 3'
    get('.task strong').textContent = chapters[step][0]
    get('.task p').textContent = chapters[step][1]
    next.innerHTML = done
      ? 'Explore Shama’s projects ' + icon(ArrowRight)
      : icon(Wind) + ' Grapple to ' + ['west', 'east', 'south'][step] + ' roof'
    if (done) {
      audio.finish()
      toggle.innerHTML = icon(RotateCcw) + ' Replay story'
    } else audio.bell()
  }
  function begin() {
    onStart()
    step = 0
    render()
  }
  function exit() {
    step = -1
    render()
    onExplore()
  }
  get('.begin').onclick = toggle.onclick = begin
  get('.free').onclick = get('.leave').onclick = exit
  next.onclick = () => {
    if (step === signals.length) {
      exit()
      onFinish()
    } else onStart(signals[step])
  }
  return {
    get step() {
      return step
    },
    get goal() {
      return signals[step]
    },
    check(body) {
      const l = signals[step]
      if (
        l &&
        body.grounded &&
        body.pos.y > 4 &&
        Math.hypot(body.pos.x - l.x, body.pos.z - l.z) < 4.21
      ) {
        step++
        render()
        return true
      }
      return false
    },
  }
}
