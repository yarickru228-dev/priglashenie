// Макет 5: луг на обложке, пролёт сквозь траву и гербарий из нарисованных цветов.
import { $, $$, gate, start, fonts, rng } from '../assets/invite/core.js'
import { meadow } from './meadow.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const root = document.documentElement
const skip = root.classList.contains('skip-cover')
const canvas = $('.cover__meadow')
const hero = $('.hero')
const HERO_POSE = { x: 0, y: 2.55, z: 5.4, ty: 2.35, tz: -4 }

const field = meadow(canvas)
if (!field) root.classList.add('no-gl')
if (field && !skip) field.run()

function toHero() {
  if (!field) return
  hero.prepend(canvas)
  canvas.classList.remove('cover__meadow')
  Object.assign(field.pose, HERO_POSE, { y: 1.5, ty: 1.2 })
  field.scatter = 0
  gsap.to(field.pose, { ...HERO_POSE, duration: 2.6, ease: 'power3.out' })
  gsap.fromTo(field.pose, { y: HERO_POSE.y }, {
    y: HERO_POSE.y + 1.1,
    immediateRender: false,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  })
}

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  gsap.fromTo('.hero__names > *', { opacity: 0, y: 26, rotate: -3 }, { opacity: 1, y: 0, rotate: 0, duration: 1.1, stagger: 0.18, ease: 'back.out(1.5)', delay: 0.3 })
  gsap.fromTo('.hero__date', { opacity: 0 }, { opacity: 1, duration: 1, delay: 1.1 })
}

async function openCover() {
  const tl = gsap.timeline()
  tl.to(['.cover__text', '.cover__bottom'], { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' }, 0)
  if (field) {
    tl.to(field.pose, { y: 1.0, z: 0.3, ty: 0.9, tz: -7, duration: 2.0, ease: 'power2.in' }, 0.1)
    tl.to(field, { scatter: 1, duration: 1.8, ease: 'power1.in' }, 0.2)
  }
  tl.to('.flash', { opacity: 1, duration: 0.55, ease: 'power1.in' }, 1.55)
  await tl.then()
  toHero()
  intro()
  gsap.to('.flash', { opacity: 0, duration: 0.9, ease: 'power1.out', onComplete: () => $('.flash').remove() })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
if (skip) {
  toHero()
  if (field) field.run()
  intro()
}

/* ---------- засушенные цветы ---------- */

const NS = 'http://www.w3.org/2000/svg'
const make = (parent, tag, attrs) => {
  const el = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  parent.append(el)
  return el
}

function petals(svg, R, cx, cy, count, len, wid, fill, opacity = 0.9, phase = 0) {
  for (let i = 0; i < count; i++) {
    const angle = phase + (i / count) * 360 + (R() - 0.5) * 12
    const l = len * (0.85 + R() * 0.3)
    make(svg, 'path', {
      d: `M0 0 C ${l * 0.3} ${-wid}, ${l * 0.9} ${-wid * 0.9}, ${l} 0 C ${l * 0.9} ${wid * 0.9}, ${l * 0.3} ${wid}, 0 0 Z`,
      fill,
      'fill-opacity': opacity,
      transform: `translate(${cx} ${cy}) rotate(${angle})`,
    })
  }
}

function leaf(svg, x, y, angle, len) {
  make(svg, 'path', { d: `M0 0 C ${len * 0.3} ${-len * 0.22}, ${len * 0.8} ${-len * 0.16}, ${len} 0 C ${len * 0.75} ${len * 0.14}, ${len * 0.3} ${len * 0.18}, 0 0 Z`, fill: '#7d8c4e', 'fill-opacity': 0.85, transform: `translate(${x} ${y}) rotate(${angle})` })
  make(svg, 'path', { d: `M0 0 L ${len * 0.9} 0`, stroke: '#5c6a35', 'stroke-width': 0.6, transform: `translate(${x} ${y}) rotate(${angle})` })
}

$$('[data-pressed]').forEach((box, index) => {
  const type = box.dataset.pressed
  const R = rng(31 + index * 7)
  const svg = make(box, 'svg', { viewBox: '0 0 160 170', preserveAspectRatio: 'xMidYMid meet' })
  make(svg, 'path', { d: 'M86 168 C 80 130, 70 108, 80 62', fill: 'none', stroke: '#6c7a40', 'stroke-width': 2.4, 'stroke-linecap': 'round' })
  make(svg, 'path', { d: 'M82 122 C 70 104, 56 100, 46 80', fill: 'none', stroke: '#6c7a40', 'stroke-width': 1.6, 'stroke-linecap': 'round' })
  leaf(svg, 82, 138, -28, 46)
  leaf(svg, 78, 118, 200, 40)
  leaf(svg, 76, 98, -52, 30)
  const head = (x, y, scale) => {
    if (type === 'cornflower') {
      petals(svg, R, x, y, 15, 34 * scale, 5 * scale, '#4563c4')
      petals(svg, R, x, y, 11, 23 * scale, 4 * scale, '#2f3f97', 0.9, 14)
      petals(svg, R, x, y, 9, 11 * scale, 3 * scale, '#6a4aa8')
    } else if (type === 'poppy') {
      petals(svg, R, x, y, 4, 40 * scale, 30 * scale, '#c5372a', 0.82, 30)
      petals(svg, R, x, y, 3, 28 * scale, 20 * scale, '#a52a1f', 0.75, 80)
      make(svg, 'circle', { cx: x, cy: y, r: 9 * scale, fill: '#27150f' })
      for (let i = 0; i < 18; i++) make(svg, 'circle', { cx: x + Math.cos(i) * 12 * scale, cy: y + Math.sin(i) * 12 * scale, r: 1.3 * scale, fill: '#2d1a12' })
    } else {
      petals(svg, R, x, y, 20, 36 * scale, 5.5 * scale, '#f4f0e2', 1)
      petals(svg, R, x, y, 14, 30 * scale, 4 * scale, '#fffdf4', 1, 9)
      make(svg, 'circle', { cx: x, cy: y, r: 10 * scale, fill: '#e0a21d' })
      for (let i = 0; i < 26; i++) make(svg, 'circle', { cx: x + (R() - 0.5) * 14 * scale, cy: y + (R() - 0.5) * 14 * scale, r: 1.1, fill: '#a86f0b' })
    }
  }
  head(80, 56, 1)
  head(46, 78, 0.55)
})

/* ---------- ромашки с цифрами ---------- */

$$('.daisy').forEach((box, index) => {
  const svg = make(box, 'svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' })
  box.prepend(svg)
  const R = rng(3 + index)
  petals(svg, R, 0, 0, 17, 48, 8, '#ffffff', 1)
  make(svg, 'circle', { cx: 0, cy: 0, r: 28, fill: '#f6c02f' })
  make(svg, 'circle', { cx: 0, cy: 0, r: 28, fill: 'none', stroke: '#d99a10', 'stroke-width': 2, 'stroke-dasharray': '1.5 3' })
})

let turn = 0
$('.daisies').addEventListener('tick', (e) => {
  if (e.detail.unit !== 'seconds') return
  turn += 12
  const svg = e.target.querySelector('svg')
  if (svg) gsap.to(svg, { rotate: turn, duration: 0.7, ease: 'back.out(2)', transformOrigin: '50% 50%' })
})

/* ---------- фото луга плывёт ---------- */

gsap.fromTo('.band img', { yPercent: -24 }, {
  yPercent: 0,
  ease: 'none',
  scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true },
})

fonts([['700 60px "Caveat"', 'ВарвараиГлеб']]).then(() => ScrollTrigger.refresh())
