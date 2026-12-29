// Макет 8: обложка отгибается с уголка, как страница журнала; фотосессия перелистывается прокруткой,
// цитата проступает по словам.
import { $, $$, gate, onOpen, onceVisible, preview, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

/* ---------- перелистывание обложки ---------- */
const cover = $('.cover')
const mag = $('.mag')
const peel = $('.peel')
const flap = $('.peel__back')
const fold = $('.peel__fold')
let W = 0
let H = 0
let offsetX = 0

// часть многоугольника по одну сторону прямой: (точка − M)·n <= 0
function clipHalf(points, M, n, keepNegative) {
  const side = (p) => ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]) * (keepNegative ? 1 : -1)
  const out = []
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const da = side(a)
    const db = side(b)
    if (da <= 0) out.push(a)
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}
const polygon = (points, dx = 0, dy = 0) => `polygon(${points.map((p) => `${(p[0] + dx).toFixed(1)}px ${(p[1] + dy).toFixed(1)}px`).join(',')})`

// правый нижний угол K тянут в точку C; сгиб идёт по серединному перпендикуляру KC
function curl(t) {
  const K = [W, H]
  const C = [W - 2.08 * W * t, H - Math.sin(Math.PI * Math.min(1, t)) * H * 0.24]
  const dx = K[0] - C[0]
  const dy = K[1] - C[1]
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const n = [dx / len, dy / len]
  const M = [(K[0] + C[0]) / 2, (K[1] + C[1]) / 2]
  const page = [[0, 0], [W, 0], [W, H], [0, H]]
  const kept = clipHalf(page, M, n, true)
  const removed = clipHalf(page, M, n, false)
  // отогнутая часть — отражение убранной через линию сгиба
  const folded = removed.map((p) => {
    const d = (p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]
    return [p[0] - 2 * d * n[0], p[1] - 2 * d * n[1]]
  })
  mag.style.clipPath = kept.length > 2 ? polygon(kept) : 'polygon(0 0, 0 0, 0 0)'
  flap.style.clipPath = folded.length > 2 ? polygon(folded, W, H) : 'polygon(0 0, 0 0, 0 0)'
  const angle = Math.atan2(n[0], -n[1])
  const half = Number(fold.dataset.half)
  fold.style.transform = `translate(${M[0] + W}px, ${M[1] + H}px) rotate(${angle}rad) translateX(${-half}px)`
}

function prepare() {
  W = mag.offsetWidth
  H = mag.offsetHeight
  offsetX = mag.offsetLeft
  peel.style.left = `${offsetX}px`
  peel.style.width = `${W}px`
  Object.assign(flap.style, { left: `${-W}px`, top: `${-H}px`, width: `${3 * W}px`, height: `${3 * H}px` })
  const half = Math.hypot(W, H)
  fold.dataset.half = String(half)
  fold.style.width = `${half * 2}px`
}

function turn() {
  prepare()
  curl(0.001)
  peel.style.visibility = 'visible'
  const state = { t: 0.001 }
  return gsap
    .timeline()
    .to(state, { t: 0.06, duration: 0.3, ease: 'power2.out', onUpdate: () => curl(state.t) })
    .to(state, { t: 1, duration: 1.35, ease: 'power2.inOut', onUpdate: () => curl(state.t) })
    .to(cover, { autoAlpha: 0, duration: 0.2 }, '>-0.15')
    // имена начинают выезжать, пока страница ещё переворачивается
    .call(() => names(), null, 1.05)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: turn })

/* ---------- разворот с именами ---------- */
gsap.set('.hero__head > *', { autoAlpha: 0, y: 30 })
let named = false
function names() {
  if (named) return
  named = true
  gsap.to('.hero__head > *', { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.14, ease: 'power3.out' })
}
onOpen(names)

/* ---------- заголовки рубрик: строка выезжает из-под линейки ---------- */
for (const title of $$('.headline')) {
  gsap.set(title, { clipPath: 'inset(0 0 100% 0)', y: 24 })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(0 0 -20% 0)', y: 0, duration: 1.05, ease: 'power3.out', clearProps: 'clipPath,transform' }))
}

/* ---------- цитата проступает по словам ---------- */
const pull = $('[data-words]')
const words = pull.textContent.trim().split(/\s+/)
pull.textContent = ''
for (const [i, word] of words.entries()) {
  const span = document.createElement('span')
  span.textContent = word
  pull.append(span)
  if (i < words.length - 1) pull.append(' ')
}

if (!preview) {
  gsap.fromTo('.pull span', { opacity: 0.14 }, { opacity: 1, stagger: 0.5, ease: 'none', scrollTrigger: { trigger: pull, start: 'top 80%', end: 'bottom 46%', scrub: true } })

  /* ---------- фотосессия ---------- */
  const leaves = $$('.leaf')
  const show = (leaf) => {
    const turned = gsap.getProperty(leaf, 'rotationY') < -90
    leaf.firstElementChild.style.visibility = turned ? 'hidden' : 'visible'
    const back = leaf.querySelector('.leaf__back')
    if (back) back.style.visibility = turned ? 'visible' : 'hidden'
  }
  const book = gsap.timeline({ scrollTrigger: { trigger: '.essay', start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
  leaves.slice(0, -1).forEach((leaf, i) => {
    book
      .to(leaf, { rotationY: -152, duration: 1, ease: 'power1.inOut', onUpdate: () => show(leaf) }, i)
      .to(leaf, { autoAlpha: 0, duration: 0.18, ease: 'none' }, i + 0.82)
  })
  book.to({}, { duration: 0.35 })

  gsap.fromTo('.hero__photo img', { scale: 1.02 }, { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  gsap.fromTo('.place__cover img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.place__cover', start: 'top bottom', end: 'bottom top', scrub: true } })
  gsap.fromTo('.date__big', { x: -30 }, { x: 0, ease: 'none', scrollTrigger: { trigger: '.date__big', start: 'top bottom', end: 'top 45%', scrub: true } })
}
