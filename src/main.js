import {
  createIcons,
  Box,
  MapPin,
  ArrowDown,
  Download,
  Trophy,
  Menu,
  X,
  Mail,
  ArrowUpRight,
  ArrowUp,
  ArrowRight,
  FileText,
  ShieldCheck,
  Radio,
  PenLine,
} from 'lucide'
import { faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons'
import gsap from 'gsap'
import { github, linkedin, email, education, skills, projects, more, awards } from './data.js'

const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]
const icons = {
  Box,
  MapPin,
  ArrowDown,
  Download,
  Trophy,
  Menu,
  X,
  Mail,
  ArrowUpRight,
  ArrowUp,
  ArrowRight,
  FileText,
  ShieldCheck,
  Radio,
  PenLine,
}
const paint = () => createIcons({ icons })
const icon = (name) => `<i data-lucide="${name}"></i>`
const brand = ({ icon: [w, h, , , path] }) =>
  `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}"><path fill="currentColor" d="${path}"/></svg>`
const ext = 'target="_blank" rel="noopener noreferrer"'
const social = `<a aria-label="GitHub" href="${github}" ${ext}>${brand(faGithub)}</a>
  <a aria-label="LinkedIn" href="${linkedin}" ${ext}>${brand(faLinkedin)}</a>
  <a aria-label="Email Shama" href="${email}">${icon('mail')}</a>`
const tags = (a) => '<div class="tags">' + a.map((x) => `<span>${x}</span>`).join('') + '</div>'
all('.social').forEach((el) => (el.innerHTML = social))
$('#school').innerHTML = education
  .map(
    ([date, degree, school, grade]) =>
      `<li><small>${date}</small><strong>${degree}</strong>${school}<b>${grade}</b></li>`,
  )
  .join('')
$('#skills').innerHTML = skills
  .map(([name, ...list]) => `<div><h3>${name}</h3>${tags(list)}</div>`)
  .join('')

const demos = [
  `<div class="paper"><strong>${icon('file-text')} Machine Learning.pdf</strong><hr>How do decision trees work?<p>Each node splits the data based on a feature.</p><small>Source · Page 12</small></div>`,
  `<div class="paper"><strong>${icon('pen-line')} Untangle</strong><hr>We ran the test <del>in order to</del> <mark>to</mark> check the results.<p><small>Shorten phrase</small></p></div>`,
  `<div class="shield">${icon('shield-check')}</div>`,
  `<div class="sos">${icon('radio')} SOS</div>`,
]
$('#grid').innerHTML = projects
  .map(
    (p, i) => `
  <button class="project" data-project="${i}" aria-label="Read about ${p.title}">
    <div class="visual v${i}" aria-hidden="true">${demos[i]}</div>
    <small>${p.category}</small>
    <h3>${p.title}${icon('arrow-up-right')}</h3>
    <p>${p.summary}</p>${tags(p.stack.slice(0, 4))}
  </button>`,
  )
  .join('')
$('#repos div').innerHTML = more
  .map(
    ([repo, name, desc]) => `
  <a href="${github}/${repo}" ${ext}><strong>${name}</strong><span>${desc}</span>${icon('arrow-up-right')}</a>`,
  )
  .join('')
$('#wins').innerHTML = awards
  .map(
    ([rank, event, host, date, url]) => `
  <div class="award">
    <small>${icon('trophy')}${['', '1st', '2nd', '3rd'][rank]} place</small>
    <h3>${url ? `<a href="${url}" ${ext}>${event} ${icon('arrow-up-right')}</a>` : event}</h3>
    <span>${host}</span><time>${date}</time>
  </div>`,
  )
  .join('')
const detail = $('#detail'),
  world = $('#world')
const show = (title, body) => {
  $('#content').innerHTML = `<h2 id="detail-title">${title}<b>.</b></h2>${body}`
  paint()
  if (!detail.open) detail.showModal()
  detail.scrollTop = 0
  $('.close').focus({ preventScroll: true })
}
function project(i, fromWorld = false) {
  const p = projects[i]
  show(
    p.title,
    `<small>${p.category}</small>${p.story.map((line) => `<p>${line}</p>`).join('')}${tags(p.stack)}
    <div class="actions">${p.repo ? `<a class="btn black" href="${github}/${p.repo}" ${ext}>View on GitHub ${icon('arrow-up-right')}</a>` : ''}
    ${fromWorld ? '<button class="btn border" id="back">All projects</button>' : ''}</div>`,
  )
  if (fromWorld) $('#back').onclick = () => openStation(1)
}
function openStation(i, part) {
  // A display inside the Clock Gate opens its own project page.
  if (part?.project !== undefined) {
    project(part.project, true)
    return
  }
  const section = ['about', 'projects', 'achievements', 'contact'][i]
  const content = [
    $('.bio p').outerHTML +
      $('.education').outerHTML.replace('id="school"', '') +
      '<div class="skills">' +
      $('#skills').innerHTML +
      '</div>',
    projects
      .map(
        (p, n) => `<button class="pick" data-project="${n}">${p.title}${icon('arrow-right')}</button>`,
      )
      .join('') +
      `<a class="textlink" ${ext} href="${github}?tab=repositories">All repositories ${icon('arrow-up-right')}</a>`,
    $('#wins').innerHTML,
    $('.email').outerHTML + $('#contact .connect').outerHTML,
  ]
  show(section === 'about' ? 'About Shama' : section[0].toUpperCase() + section.slice(1), content[i])
}
document.addEventListener('click', (e) => {
  const item = e.target.closest('[data-project]')
  if (item) project(+item.dataset.project, world.open)
  if (e.target === detail || e.target.closest('.close')) detail.close()
  if (!e.target.closest('.menu')) menu(false)
})
function menu(open) {
  $('.menu').setAttribute('aria-expanded', open)
  $('#nav').classList.toggle('open', open)
}
$('.menu').onclick = () => menu(!$('#nav').classList.contains('open'))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false)
})
const sections = all('main>section')
function highlight() {
  const active =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 5
      ? 'contact'
      : sections.filter((el) => el.getBoundingClientRect().top < innerHeight * 0.38).at(-1)?.id
  all('nav a').forEach((link) =>
    link.hash === '#' + active
      ? link.setAttribute('aria-current', 'location')
      : link.removeAttribute('aria-current'),
  )
  $('header').classList.toggle('stuck', scrollY > 15)
}
window.addEventListener('scroll', highlight, { passive: true })
highlight()
paint()
const motion = gsap.matchMedia()
motion.add('(prefers-reduced-motion: no-preference)', () => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return
        gsap.fromTo(
          target,
          { y: 34, opacity: 0 },
          { duration: 0.78, ease: 'power3.out', y: 0, opacity: 1, clearProps: 'transform,opacity' },
        )
        observer.unobserve(target)
      })
    },
    { rootMargin: '0px 0px -5%' },
  )
  all('.chapter h2,.bio,.project,.award,#skills,footer').forEach((el) => observer.observe(el))
})
const edition = $('.edition')
const plate = edition.querySelector('img')
// On a phone the plate belongs after the introduction from the first paint,
// not only once the book is bound.
if (innerWidth <= 700) $('#home').append(edition)
// The intro rises in CSS on the compositor. Binding the book waits until that
// has finished and the browser is idle, so slower canvas engines never stall
// the opening with the headline still transparent.
const idle = () =>
  new Promise((done) =>
    setTimeout(() => (window.requestIdleCallback || setTimeout)(done, { timeout: 1200 }), 1150),
  )
Promise.all([import('./book.js'), plate.decode(), idle()])
  .then(([{ library }]) => library(edition, plate))
  .catch(() => edition.classList.add('print-only'))
async function enter() {
  if (world.open) return
  world.innerHTML =
    '<p class="loading">Entering the city…</p><button class="exit btn black">Exit world ×</button>'
  world.querySelector('.exit').onclick = () => world.close()
  world.showModal()
  try {
    const art = new Image()
    art.src = '/scout.webp'
    const [{ launch }] = await Promise.all([import('./world.js'), art.decode()])
    if (world.open) launch(world, detail, openStation, art)
  } catch (error) {
    console.error(error)
    world.close()
    show(
      '3D world unavailable',
      '<p>Check your connection and enable hardware acceleration in a browser with WebGL 2 to explore the city. You can still browse every project on the main page.</p>',
    )
  }
}
all('.enter').forEach((el) => (el.onclick = enter))
