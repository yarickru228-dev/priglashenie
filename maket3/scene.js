// Макет 3: акварельный сад. Цветы распускаются на обложке и разлетаются лепестками при открытии.
import { $, $$, dpr, clamp, loop, gate, start, fonts, onceVisible, rng } from '../assets/invite/core.js'
import { sprite, paint, garland, vine, brushRing, photoMask, PAINTERS } from './paint.js'
import { petals } from './petals.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const SEEDS = { peony: 7, anemone: 12, ranunculus: 5, daisy: 8, blossom: 23, leaf: 4, eucalyptus: 9 }
const cache = new Map()
const flower = (type) => {
  if (!cache.has(type)) cache.set(type, sprite(type, 320, SEEDS[type]))
  return cache.get(type)
}

// Порядок важен: листья ложатся под цветы. fx, fy — доли экрана, r — доля ширины колонки.
const COVER = [
  ['leaf', 0.13, 0.2, 0.27, 2.9, 0],
  ['eucalyptus', 0.34, 0.06, 0.25, 1.5, 0.1],
  ['leaf', 0.9, 0.17, 0.22, 0.6, 0.15],
  ['blossom', 0.02, 0.27, 0.15, 1.2, 0.5],
  ['peony', 0.08, 0.075, 0.27, 0, 0.25],
  ['anemone', 0.4, 0.015, 0.14, 0.4, 0.55],
  ['ranunculus', 0.93, 0.07, 0.18, 0.2, 0.4],
  ['daisy', 0.72, -0.005, 0.12, 0.7, 0.7],
  ['leaf', 0.82, 0.8, 0.29, -0.1, 0.3],
  ['eucalyptus', 0.13, 0.82, 0.27, -0.5, 0.35],
  ['blossom', 0.96, 0.72, 0.15, -0.6, 0.85],
  ['peony', 0.93, 0.92, 0.3, 1.9, 0.6],
  ['ranunculus', 0.06, 0.94, 0.22, 1.1, 0.75],
  ['anemone', 0.66, 0.99, 0.18, 2.2, 0.95],
  ['daisy', 0.3, 1.0, 0.13, 0.3, 1.05],
]

const HERO = [
  ['eucalyptus', 0.12, 0.13, 0.22, 3.4, 0.15],
  ['leaf', 0.9, 0.1, 0.19, 0.9, 0],
  ['peony', 0.96, 0.04, 0.23, 0.6, 0.2],
  ['anemone', 0.05, 0.05, 0.17, 1.4, 0.4],
  ['blossom', 0.24, 0.0, 0.12, 2.6, 0.7],
  ['daisy', 0.76, 0.0, 0.1, 0.1, 0.8],
  ['leaf', 0.14, 0.87, 0.24, -1.6, 0.25],
  ['eucalyptus', 0.86, 0.87, 0.23, 0, 0.3],
  ['ranunculus', 0.03, 0.95, 0.22, 2.4, 0.45],
  ['peony', 0.98, 0.98, 0.2, 2.8, 0.55],
  ['blossom', 0.24, 0.99, 0.15, 0.1, 0.75],
  ['daisy', 0.79, 1.0, 0.13, 1.5, 0.85],
]

function garden(canvas, layout) {
  const g = canvas.getContext('2d')
  const away = { p: 0 }
  let W = 0
  let H = 0
  let items = []
  const build = () => {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width) return
    W = rect.width
    H = rect.height
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const unit = Math.min(W, H * 0.62)
    const R = rng(3)
    items = layout.map(([type, fx, fy, r, rot, delay], i) => ({
      type,
      x: fx * W,
      y: fy * H,
      size: r * unit * 2,
      rot,
      delay,
      phase: i * 1.7,
      push: 0.55 + R() * 0.7,
      spin: (R() - 0.5) * 2.4,
    }))
  }
  new ResizeObserver(build).observe(canvas)
  build()
  let began = null
  const run = loop(canvas, (t) => {
    if (began === null) began = t
    const age = t - began
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    let painted = 0
    for (const it of items) {
      const p = clamp((age - it.delay) / 1.5, 0, 1)
      if (p <= 0) continue
      // Не больше одного нового спрайта за кадр, чтобы первый показ не замирал.
      if (!cache.has(it.type)) {
        if (painted) continue
        painted++
      }
      const img = flower(it.type)
      const e = 1 - Math.pow(1 - p, 3)
      const dx = it.x - W / 2
      const dy = it.y - H / 2
      const dist = Math.hypot(dx, dy) || 1
      const move = away.p * it.push * Math.max(W, H) * 0.75
      const size = it.size * (0.86 + 0.14 * e) * (1 + away.p * 0.35)
      g.save()
      g.translate(it.x + (dx / dist) * move, it.y + (dy / dist) * move)
      g.rotate(it.rot + Math.sin(t * 0.7 + it.phase) * 0.025 + (1 - e) * -0.35 + away.p * it.spin)
      if (p < 1) {
        g.beginPath()
        g.arc(0, 0, Math.max(1, size * 0.75 * e), 0, Math.PI * 2)
        g.clip()
      }
      g.globalAlpha = Math.min(1, e * 1.4) * (1 - away.p * away.p)
      g.drawImage(img, -size / 2, -size / 2, size, size)
      g.restore()
    }
  })
  return { away, stop: () => run.stop() }
}

const cover = $('.cover')
let coverGarden = null
let burst = null

const skip = document.documentElement.classList.contains('skip-cover')
if (!skip) {
  coverGarden = garden($('.cover__garden'), COVER)
  fonts([['400 64px "Marck Script"', 'СофьяиИлья']]).then(() => {
    gsap.fromTo('.cover__names span', { clipPath: 'inset(-20% 100% -20% -5%)' }, { clipPath: 'inset(-20% -5% -20% -5%)', duration: 0.9, stagger: 0.55, ease: 'power1.inOut', delay: 0.7 })
    gsap.to('.cover__text', { opacity: 1, duration: 0.4 })
  })
}

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  garden($('.hero__garden'), HERO)
  const fall = petals($('.hero__petals'), { fall: true, opacity: 0.85 })
  fall?.play()
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.hero__pre', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.9 }, 0.25)
    .fromTo('.hero__names span', { clipPath: 'inset(-20% 100% -20% -5%)', opacity: 1 }, { clipPath: 'inset(-20% -5% -20% -5%)', duration: 0.95, stagger: 0.4, ease: 'power1.inOut' }, 0.4)
    .fromTo('.hero__date', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 1.5)
}

async function openCover() {
  burst?.play()
  const tl = gsap.timeline()
  tl.to(['.cover__text', '.cover__bottom'], { opacity: 0, y: -12, duration: 0.45, ease: 'power2.in' }, 0)
  tl.to(coverGarden.away, { p: 1, duration: 1.5, ease: 'power2.in' }, 0.05)
  tl.to(cover, { backgroundColor: 'rgba(251, 249, 244, 0)', duration: 0.8, ease: 'power1.inOut' }, 0.75)
  tl.add(intro, 0.95)
  tl.to('.cover__petals', { opacity: 0, duration: 0.7 }, 1.9)
  await tl.then()
  coverGarden.stop()
  burst?.dispose()
}

if (!skip) {
  // Сцену с лепестками готовим заранее, чтобы нажатие сработало без паузы.
  requestAnimationFrame(() => {
    burst = petals($('.cover__petals'))
  })
}
gate({ cover, button: $('.cover__open'), content: $('.invite'), open: openCover })
if (skip) intro()

/* ---------- мазок вокруг дня свадьбы ---------- */

$$('.day-ring').forEach((canvas) => {
  onceVisible(canvas.closest('.cal'), () => {
    paint(canvas, (g, w, h) => brushRing(g, w, h, '#b94a5c'))
    canvas.classList.add('is-painted')
  })
})

/* ---------- мелкие рисунки по мере прокрутки ---------- */

$$('canvas[data-paint]').forEach((canvas, i) => {
  onceVisible(canvas.parentElement, () => {
    const kind = canvas.dataset.paint
    paint(canvas, (g, w, h) => {
      if (kind === 'garland') garland(g, w, h, 6 + i)
      else PAINTERS[kind](g, Math.min(w, h), rng(Number(canvas.dataset.seed || 11 + i)), canvas.dataset.color)
    })
    canvas.classList.add('is-painted')
  }, '0px 0px -12% 0px')
})

/* ---------- акварельный край у фотографий ---------- */

$$('[data-mask]').forEach((img) => {
  const [w, h] = img.dataset.mask.split('x').map(Number)
  const url = `url("${photoMask(w, h, w + h)}")`
  img.style.webkitMaskImage = url
  img.style.maskImage = url
})

/* ---------- лоза вдоль программы ---------- */

{
  const list = $('.day')
  const canvas = $('.day__vine')
  const draw = () => {
    const marks = $$('li', list).map((li) => li.offsetTop + 17)
    paint(canvas, (g, w, h) => vine(g, w, h, marks, 31))
  }
  onceVisible(list, () => {
    draw()
    gsap.fromTo(canvas, { clipPath: 'inset(0% 0% 100% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      ease: 'none',
      scrollTrigger: { trigger: list, start: 'top 80%', end: 'bottom 62%', scrub: 0.5 },
    })
  }, '0px 0px 20% 0px')
}
