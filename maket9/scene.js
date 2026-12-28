// Макет 9: телевизор с помехами, стикеры пальцем, семисегментный таймер на «видеомагнитофоне».
import { $, $$, gate, start, fonts, loop, clamp, preview } from '../assets/invite/core.js'
import { carpet } from './carpet.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)

/* ---------- семь сегментов ---------- */

const NS = 'http://www.w3.org/2000/svg'
//  a
// f b
//  g
// e c
//  d
const SHAPES = {
  a: '6,2 30,2 26,8 10,8',
  b: '32,4 32,30 27,27 27,9',
  c: '32,34 32,60 27,55 27,37',
  d: '6,62 30,62 26,56 10,56',
  e: '4,34 9,37 9,55 4,60',
  f: '4,4 9,9 9,27 4,30',
  g: '8,32 11,29 25,29 28,32 25,35 11,35',
}
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg']

function renderDigits(box, text) {
  while (box.children.length < text.length) {
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('viewBox', '0 0 36 64')
    for (const [name, points] of Object.entries(SHAPES)) {
      const p = document.createElementNS(NS, 'polygon')
      p.setAttribute('points', points)
      p.dataset.s = name
      svg.append(p)
    }
    box.append(svg)
  }
  while (box.children.length > text.length) box.lastChild.remove()
  ;[...text].forEach((ch, i) => {
    const lit = DIGITS[Number(ch)] || ''
    for (const p of box.children[i].children) p.classList.toggle('on', lit.includes(p.dataset.s))
  })
}

$('.vcr__panel').addEventListener('tick', (e) => renderDigits(e.target.querySelector('.seg'), e.detail.text))
start()

const root = document.documentElement
const skip = root.classList.contains('skip-cover')

/* ---------- ковры ---------- */

const carpets = [$('.cover__carpet'), $('.foot__carpet')]
new ResizeObserver(() => carpets.forEach((c) => c.isConnected && carpet(c))).observe(document.body)

/* ---------- помехи на экране ---------- */

const noise = $('.tv__noise')
const ng = noise.getContext('2d')
const frame = ng.createImageData(noise.width, noise.height)
let strength = 1
function drawNoise() {
  const d = frame.data
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 200 * strength
    d[i] = d[i + 1] = d[i + 2] = v
    d[i + 3] = 255
  }
  const band = Math.floor((performance.now() / 14) % noise.height)
  for (let y = band; y < Math.min(noise.height, band + 7); y++) {
    for (let x = 0; x < noise.width; x++) {
      const o = (y * noise.width + x) * 4
      d[o] = d[o + 1] = d[o + 2] = Math.min(255, d[o] + 80)
    }
  }
  ng.putImageData(frame, 0, 0)
}
drawNoise()
let tick = 0
const snow = preview ? null : loop(noise, () => {
  if (tick++ % 3 === 0) drawNoise()
})

gsap.to('.cover__sticker', { rotate: -6, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' })

/* ---------- открытие: вставили кассету, экран заполняет всё ---------- */

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  gsap.timeline()
    .fromTo('.hero__kicker', { opacity: 0, scale: 2, rotate: 8 }, { opacity: 1, scale: 1, rotate: -2, duration: 0.55, ease: 'back.out(2)' }, 0)
    .fromTo('.hero__photo', { opacity: 0, y: 80, rotate: 10 }, { opacity: 1, y: 0, rotate: -2.5, duration: 0.9, ease: 'back.out(1.4)' }, 0.15)
    .fromTo('.hero__names', { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.7, ease: 'power4.out' }, 0.5)
    .fromTo('.hero__sticker', { opacity: 0, scale: 0.4, rotate: -30 }, { opacity: 1, scale: 1, rotate: 12, duration: 0.6, ease: 'back.out(3)' }, 1.1)
}

async function openCover() {
  const screen = $('.tv__screen')
  const rect = screen.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const tv = $('.tv')
  const box = tv.getBoundingClientRect()
  const grow = Math.max(innerWidth / rect.width, innerHeight / rect.height) * 1.05
  const tl = gsap.timeline()
  tl.to(['.cover__open', '.cover__sticker'], { opacity: 0, duration: 0.25 }, 0)
  tl.to('.tv__noise', { opacity: 1, duration: 0.08 }, 0)
  tl.to(['.osd--av', '.osd--title'], { opacity: 0, duration: 0.05 }, 0.05)
  tl.to(screen, { opacity: 0.35, duration: 0.07, yoyo: true, repeat: 3 }, 0)
  tl.to('.tv__tape', { opacity: 1, duration: 0.3, ease: 'steps(3)' }, 0.4)
  tl.to('.tv__noise', { opacity: 0.12, duration: 0.3 }, 0.5)
  tl.fromTo('.osd--play', { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 4 }, 0.55)
  tl.set(tv, { transformOrigin: `${cx - box.left}px ${cy - box.top}px`, zIndex: 4 }, 1.1)
  tl.to(tv, { x: innerWidth / 2 - cx, y: innerHeight / 2 - cy, scale: grow, duration: 1, ease: 'power3.in' }, 1.1)
  tl.to('.zap', { opacity: 1, duration: 0.18, ease: 'power1.in' }, 1.95)
  await tl.then()
  snow?.stop()
  strength = 0.4
  intro()
  gsap.to('.zap', { opacity: 0, duration: 0.6, delay: 0.1, ease: 'power2.out', onComplete: () => $('.zap').remove() })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
if (skip) intro()

/* ---------- стикеры ---------- */

const area = $('.board__area')
let top = 3
$$('.drag', area).forEach((el) => {
  const pos = { x: 0, y: 0 }
  let start = null
  const apply = () => gsap.set(el, { x: pos.x, y: pos.y })
  const move = (dx, dy) => {
    const a = area.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    pos.x += clamp(dx, a.left - r.left, a.right - r.right)
    pos.y += clamp(dy, a.top - r.top, a.bottom - r.bottom)
    apply()
  }
  el.addEventListener('pointerdown', (e) => {
    start = { x: e.clientX, y: e.clientY }
    el.setPointerCapture(e.pointerId)
    el.style.zIndex = String(++top)
    el.classList.add('is-held')
    gsap.to(el, { scale: 1.12, duration: 0.2 })
  })
  el.addEventListener('pointermove', (e) => {
    if (!start) return
    move(e.clientX - start.x, e.clientY - start.y)
    start = { x: e.clientX, y: e.clientY }
  })
  const drop = () => {
    if (!start) return
    start = null
    el.classList.remove('is-held')
    gsap.to(el, { scale: 1, duration: 0.3, ease: 'back.out(3)' })
  }
  el.addEventListener('pointerup', drop)
  el.addEventListener('pointercancel', drop)
  el.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
    if (!step) return
    e.preventDefault()
    el.style.zIndex = String(++top)
    move(...step)
  })
})

gsap.fromTo('.board__area .st', { scale: 0 }, { scale: 1, duration: 0.5, stagger: 0.09, ease: 'back.out(2.4)', scrollTrigger: { trigger: '.board__area', start: 'top 75%' } })

$('.foot__rewind').addEventListener('click', () => (document.documentElement.classList.contains('scroll-inner') ? document.body : window).scrollTo({ top: 0, behavior: 'smooth' }))

gsap.fromTo('.photo-frame img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.photo-frame', start: 'top bottom', end: 'center center', scrub: true } })

fonts([['400 40px "Dela Gothic One"', 'Юля Серёжа']]).then(() => ScrollTrigger.refresh())
