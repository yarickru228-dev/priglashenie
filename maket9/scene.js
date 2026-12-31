// Макет 9: кассета уезжает в телевизор, «Полароид» выдаёт снимки; стикеры двигают пальцем;
// «Перемотка назад» переключает годы на экране по мере прокрутки.
import { $, $$, gate, onOpen, onceVisible, start, loop, fonts, clamp, preview } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

/* ---------- помехи ---------- */
function noiser(canvas) {
  const g = canvas.getContext('2d')
  const frame = g.createImageData(canvas.width, canvas.height)
  return () => {
    const d = frame.data
    const band = Math.floor((performance.now() / 14) % canvas.height)
    for (let y = 0, i = 0; y < canvas.height; y++) {
      const lift = y >= band && y < band + 7 ? 66 : 0
      for (let x = 0; x < canvas.width; x++, i += 4) {
        d[i] = d[i + 1] = d[i + 2] = Math.random() * 190 + lift
        d[i + 3] = 255
      }
    }
    g.putImageData(frame, 0, 0)
  }
}

const coverNoise = noiser($('.cover .tv__noise'))
coverNoise()
let tick = 0
const snow = preview ? null : loop($('.cover .tv__noise'), () => {
  if (tick++ % 3 === 0) coverNoise()
})

if (!preview) {
  gsap.to('.cover__note', { rotate: 2, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut' })
  gsap.to('.cover__tape', { y: -9, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })
}

/* ---------- открытие: кассета в видик, картинка, экран заполняет всё ---------- */
async function openCover() {
  const tv = $('.cover .tv')
  const screen = $('.cover .tv__screen')
  const tape = $('.cover__tape')
  const tvBox = tv.getBoundingClientRect()
  const tapeBox = tape.getBoundingClientRect()
  const rect = screen.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const grow = Math.max(innerWidth / rect.width, innerHeight / rect.height) * 1.3
  gsap.killTweensOf('.cover__tape')
  gsap.killTweensOf('.cover__note')

  const tl = gsap.timeline()
  tl.to(['.cover__open', '.cover__note'], { autoAlpha: 0, y: -10, duration: 0.3, ease: 'power2.out' }, 0)
  // кассета прячется под телевизор
  tl.to(tape, { y: tvBox.top + tvBox.height * 0.78 - (tapeBox.top + tapeBox.height / 2), scale: 0.62, rotate: 7, duration: 0.6, ease: 'power3.in' }, 0)
  tl.to(tape, { autoAlpha: 0, duration: 0.14 }, 0.52)
  tl.to('.cover .tv__noise', { opacity: 1, duration: 0.08 }, 0.58)
  tl.to(['.cover .osd--av', '.cover .osd--title', '.cover .osd--time'], { autoAlpha: 0, duration: 0.05 }, 0.6)
  tl.to(screen, { opacity: 0.3, duration: 0.06, yoyo: true, repeat: 3, ease: 'none' }, 0.6)
  tl.to('.cover .tv__photo', { opacity: 1, duration: 0.3, ease: 'steps(3)' }, 0.86)
  tl.to('.cover .tv__noise', { opacity: 0.1, duration: 0.3 }, 0.92)
  tl.fromTo('.cover .osd--play', { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 4, ease: 'steps(1)' }, 0.95)
  tl.set('.cover .tv__set', { filter: 'none' }, 1.55)
  tl.set(tv, { transformOrigin: `${cx - tvBox.left}px ${cy - tvBox.top}px` }, 1.55)
  tl.to(tv, { x: innerWidth / 2 - cx, y: innerHeight / 2 - cy, scale: grow, duration: 0.85, ease: 'power3.in' }, 1.55)
  tl.to('.zap', { opacity: 1, duration: 0.2, ease: 'power1.in' }, 2.2)
  await tl.then()
  snow?.stop()
  intro()
  gsap.to('.zap', { opacity: 0, duration: 0.6, delay: 0.08, ease: 'power2.out', onComplete: () => $('.zap')?.remove() })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
$('.cover__tape')?.addEventListener('click', () => $('.cover__open').click())

/* ---------- первый экран: «Полароид» выдаёт снимки, они проявляются ---------- */
const prints = $$('.polaroid')
const shutter = $('.snap__btn')
let shots = 0
let busy = false
if (!preview) gsap.set(prints, { yPercent: -104 })

function eject(auto = false) {
  if (busy) return
  if (shots === prints.length) return reload()
  busy = true
  const print = prints[shots]
  const side = shots % 2 ? -1 : 1
  const tl = gsap.timeline()
  if (!auto) {
    tl.fromTo('.snap__flash', { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0)
    tl.fromTo('.burst', { opacity: 0.55 }, { opacity: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, 0)
  }
  // прошлые снимки разъезжаются веером
  if (shots) tl.to(prints[shots - 1], { xPercent: side * 36, yPercent: 7, rotate: side * 9, duration: 0.7, ease: 'power3.out' }, 0.1)
  print.style.zIndex = String(shots + 1)
  tl.set(print, { autoAlpha: 1, xPercent: 0, rotate: 0 }, 0.2)
  tl.fromTo(print, { yPercent: -104 }, { yPercent: -3, duration: 1.25, ease: 'power1.inOut', immediateRender: false }, 0.2)
  tl.to(print, { yPercent: 3, rotate: -side * 2.5, duration: 0.45, ease: 'back.out(2)' }, 1.45)
  tl.fromTo(print.querySelector('.veil'), { opacity: 1 }, { opacity: 0, duration: 2.4, ease: 'power1.inOut', immediateRender: false }, 0.9)
  tl.fromTo(print.querySelector('.veil--warm'), { opacity: 0.9 }, { opacity: 0, duration: 3, ease: 'sine.in', immediateRender: false }, 1.1)
  tl.call(() => { busy = false }, null, 1.6)
  shots++
  shutter.textContent = shots === prints.length ? 'Перезарядить плёнку' : 'Снять ещё кадр'
}

function reload() {
  busy = true
  gsap.to(prints, { autoAlpha: 0, yPercent: 30, duration: 0.35, stagger: 0.05, ease: 'power2.in', onComplete: () => {
    gsap.set(prints, { yPercent: -104, xPercent: 0, rotate: 0 })
    shots = 0
    busy = false
    eject()
  } })
}

shutter.addEventListener('click', () => eject())
$('.snap__camera').addEventListener('click', () => eject())

let introDone = false
function intro() {
  if (introDone || preview) return
  introDone = true
  gsap.timeline()
    .fromTo('.hero__label', { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, 0.1)
    .fromTo('.hero__names span', { opacity: 0, x: (i) => (i ? 60 : -60) }, { opacity: 1, x: 0, duration: 0.7, ease: 'power4.out', stagger: 0.12 }, 0.2)
    .fromTo('.hero__names i', { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.5)
    .fromTo('.snap__camera', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.8, ease: 'back.out(1.5)' }, 0.3)
    .fromTo('.snap__btn', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.4)
    .call(() => eject(true), null, 1.05)
}
if (!preview) gsap.set(['.hero__label', '.hero__names span', '.hero__names i', '.snap__camera', '.snap__btn'], { opacity: 0 })
onOpen(intro)

/* ---------- стикеры ---------- */
const area = $('.board__area')
let layer = 3
for (const el of $$('.drag', area)) {
  const pos = { x: 0, y: 0 }
  let from = null
  const move = (dx, dy) => {
    const a = area.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    pos.x += clamp(dx, Math.min(0, a.left - r.left), Math.max(0, a.right - r.right))
    pos.y += clamp(dy, Math.min(0, a.top - r.top), Math.max(0, a.bottom - r.bottom))
    gsap.set(el, { x: pos.x, y: pos.y })
  }
  el.addEventListener('pointerdown', (e) => {
    from = { x: e.clientX, y: e.clientY }
    el.setPointerCapture(e.pointerId)
    el.style.zIndex = String(++layer)
    el.classList.add('is-held')
    gsap.to(el, { scale: 1.14, duration: 0.18, ease: 'power2.out' })
  })
  el.addEventListener('pointermove', (e) => {
    if (!from) return
    move(e.clientX - from.x, e.clientY - from.y)
    from = { x: e.clientX, y: e.clientY }
  })
  const drop = () => {
    if (!from) return
    from = null
    el.classList.remove('is-held')
    gsap.to(el, { scale: 1, duration: 0.45, ease: 'back.out(3)' })
  }
  el.addEventListener('pointerup', drop)
  el.addEventListener('pointercancel', drop)
  el.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
    if (!step) return
    e.preventDefault()
    el.style.zIndex = String(++layer)
    move(...step)
  })
}

/* ---------- перемотка назад ---------- */
const rewind = $('.rewind')
if (!preview) {
  rewind.classList.add('is-staged')
  const items = $$('.story li', rewind)
  const year = $('.year', rewind)
  const frames = $$('.reel > *', rewind)
  const mode = $('.osd--mode', rewind)
  const canvas = $('.tv__noise', rewind)
  const noise = noiser(canvas)
  let current = -1
  let back = null
  const show = (i, direction) => {
    if (i === current) return
    const first = current === -1
    current = i
    items.forEach((li, j) => li.classList.toggle('is-on', j === i))
    year.textContent = items[i].dataset.year
    frames.forEach((frame, j) => frame.classList.toggle('is-on', j === i))
    if (first) return noise()
    mode.textContent = direction < 0 ? 'REW' : 'FF'
    back?.kill()
    back = gsap.delayedCall(0.6, () => { mode.textContent = 'PLAY' })
    gsap.fromTo(canvas, { opacity: 0.95 }, { opacity: 0.1, duration: 0.5, ease: 'power2.in', overwrite: true, onUpdate: noise })
    gsap.fromTo(year, { skewX: 24, scaleY: 1.5 }, { skewX: 0, scaleY: 1, duration: 0.45, ease: 'power3.out', overwrite: true })
  }
  show(0)
  ScrollTrigger.create({
    trigger: rewind,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => show(Math.min(items.length - 1, Math.floor(st.progress * items.length)), st.direction),
  })
}

/* ---------- появление по прокрутке ---------- */
if (!preview) {
  const pop = (targets, from, to = {}) => {
    const list = $$(targets)
    gsap.set(list, { opacity: 0, ...from })
    for (const el of list) {
      onceVisible(el, () => gsap.to(el, { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, duration: 0.75, ease: 'back.out(1.7)', ...to }))
    }
  }
  pop('.title', { scale: 0.7, y: 16 })
  pop('.letter', { y: 60, rotate: -5 })
  pop('.board__photo', { y: 60, rotate: -6 })
  pop('.diary__page', { y: 70, rotate: 5 })
  pop('.place__print', { y: 70, rotate: -7 })
  pop('.jcard li', { x: -34 }, { ease: 'power3.out', duration: 0.6 })
  pop('.wraps li', { y: 40, scale: 0.9 })
  pop('.vcr__screen', { scale: 0.86 }, { ease: 'back.out(1.4)' })

  const stickers = $$('.board__area .st')
  gsap.set(stickers, { scale: 0 })
  onceVisible(area, () => gsap.to(stickers, { scale: 1, duration: 0.55, stagger: 0.09, ease: 'back.out(2.4)' }), '0px 0px -30% 0px')
  const wear = $$('.wear li')
  gsap.set(wear, { scale: 0 })
  onceVisible($('.wear'), () => gsap.to(wear, { scale: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(2.6)' }))

  gsap.fromTo('.mix__tape', { xPercent: 46, rotate: 14 }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.mix', start: 'top 85%', end: 'top 22%', scrub: 0.4 } })
  gsap.fromTo('.vcr__bg', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.vcr', start: 'top bottom', end: 'bottom top', scrub: true } })
}

$('.foot__rewind').addEventListener('click', () => (document.documentElement.classList.contains('scroll-inner') ? document.body : window).scrollTo({ top: 0, behavior: 'smooth' }))

fonts([['400 40px "Peace Sans"', 'Юля Серёжа'], ['400 14px "Press Start 2P"', 'PLAY Юля']]).then(() => ScrollTrigger.refresh())
