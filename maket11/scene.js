// Макет 11: гость протирает замёрзшее окно, три зимы оттаивают по прокрутке,
// а столбик настоящего градусника показывает температуру каждого события.
import { $, $$, start, gate, onOpen, onceVisible, clamp, lerp, preview, low, dpr, loop, rng, fonts, date } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { buildGlobe, hangOrnament } from './globe.js'

const gsap = window.gsap
start()

/* ---------- замёрзшее окно ---------- */
const cover = $('.cover')
const button = $('.cover__open')
const glass = $('.cover__glass')
const COLS = 10
const ROWS = 18
let wiped = new Set()
let opening = false

if (!preview) gsap.set(['.hero__names > *', '.hero__sub', '.hero__date'], { autoAlpha: 0, y: 22 })

gate({
  cover,
  button,
  content: $('main'),
  open: () => new Promise((done) => {
    opening = true
    gsap.timeline({ onComplete: done })
      .to(glass, { opacity: 0, duration: 1.1, ease: 'power1.inOut' }, 0)
      .to(['.cover__names', '.cover__panel'], { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.35)
      .to(cover, { autoAlpha: 0, duration: 0.8, ease: 'power1.inOut' }, 1.05)
  }),
})

onOpen(() => {
  if (preview) return
  gsap.to(['.hero__names > *', '.hero__sub', '.hero__date'], { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 0.1 })
})

if (document.contains(glass)) {
  const ctx = glass.getContext('2d')
  const fog = new Image()
  fog.src = glass.dataset.src
  const k = Math.min(dpr, 1.5)
  let w = 0
  let h = 0
  let brush = null

  const paint = () => {
    w = glass.clientWidth
    h = glass.clientHeight
    if (!w || !h) return
    glass.width = Math.round(w * k)
    glass.height = Math.round(h * k)
    ctx.setTransform(k, 0, 0, k, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    // то же кадрирование, что у снимка под стеклом: object-fit cover, object-position 50% 40%
    const s = Math.max(w / fog.naturalWidth, h / fog.naturalHeight)
    const dw = fog.naturalWidth * s
    const dh = fog.naturalHeight * s
    ctx.drawImage(fog, (w - dw) * 0.5, (h - dh) * 0.4, dw, dh)
    ctx.globalCompositeOperation = 'destination-out'
    const R = Math.round(Math.min(w, h) * 0.12)
    brush = document.createElement('canvas')
    brush.width = brush.height = R * 2
    const b = brush.getContext('2d')
    const g = b.createRadialGradient(R, R, 0, R, R, R)
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(0.55, 'rgba(0,0,0,0.85)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    b.fillStyle = g
    b.fillRect(0, 0, R * 2, R * 2)
    wiped = new Set()
  }
  fog.addEventListener('load', paint, { once: true })
  window.addEventListener('resize', () => {
    if (document.contains(glass) && fog.complete && (glass.clientWidth !== w || Math.abs(glass.clientHeight - h) > 120)) paint()
  })

  const stamp = (x, y, size = 1) => {
    if (!brush) return
    const r = (brush.width / 2) * size
    ctx.drawImage(brush, x - r, y - r, r * 2, r * 2)
  }
  const mark = (x, y) => {
    const r = (brush.width / 2) * 0.75
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const cx = ((i + 0.5) / COLS) * w
        const cy = ((j + 0.5) / ROWS) * h
        if ((cx - x) ** 2 + (cy - y) ** 2 < r * r) wiped.add(i * ROWS + j)
      }
    }
  }
  let prev = null
  const point = (e) => {
    const r = glass.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const wipe = (e) => {
    if (!prev || opening) return
    const p = point(e)
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / 8))
    for (let i = 1; i <= steps; i++) {
      const x = lerp(prev.x, p.x, i / steps)
      const y = lerp(prev.y, p.y, i / steps)
      stamp(x, y)
      mark(x, y)
    }
    prev = p
    if (wiped.size > COLS * ROWS * 0.34) button.click()
  }
  let touched = false
  glass.addEventListener('pointerdown', (e) => {
    touched = true
    prev = point(e)
    glass.setPointerCapture?.(e.pointerId)
    wipe(e)
  })
  glass.addEventListener('pointermove', wipe)
  for (const type of ['pointerup', 'pointercancel']) glass.addEventListener(type, () => { prev = null })

  // короткий след «пальцем», чтобы было понятно, что стекло можно протереть
  if (!preview) {
    setTimeout(() => {
      if (touched || opening || !brush) return
      const t = { v: 0 }
      gsap.to(t, {
        v: 1,
        duration: 1.3,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (touched || opening) return
          const x = w * (0.24 + 0.52 * t.v)
          const y = h * (0.36 - 0.07 * Math.sin(t.v * Math.PI))
          stamp(x, y, 0.8)
        },
      })
    }, 2300)
  }
}

/* ---------- снег ---------- */
const flake = document.createElement('canvas')
{
  flake.width = flake.height = 32
  const d = flake.getContext('2d')
  const g = d.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.8)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  d.fillStyle = g
  d.fillRect(0, 0, 32, 32)
}

// холст сам подстраивается под свой размер, кадры идут только пока он на экране
function snowfall(canvas, seed, amount = 1) {
  const ctx = canvas.getContext('2d')
  const random = rng(seed)
  const flakes = Array.from({ length: Math.round((low ? 45 : 90) * amount) }, () => ({ x: random(), y: random(), r: 1.5 + random() * random() * 5, v: 0.025 + random() * 0.05, a: random() * Math.PI * 2, s: 0.008 + random() * 0.02 }))
  let w = 0
  let h = 0
  const size = () => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = Math.round(w * Math.min(dpr, 1.5))
    canvas.height = Math.round(h * Math.min(dpr, 1.5))
    ctx.setTransform(canvas.width / Math.max(w, 1), 0, 0, canvas.height / Math.max(h, 1), 0, 0)
  }
  size()
  window.addEventListener('resize', size)
  loop(canvas, (t, dt) => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) size()
    ctx.clearRect(0, 0, w, h)
    for (const f of flakes) {
      f.y += f.v * dt * (0.6 + f.r / 6)
      if (f.y > 1.02) f.y = -0.02
      const x = (f.x + Math.sin(t * 0.6 + f.a) * f.s) * w
      ctx.globalAlpha = 0.55 + f.r / 14
      ctx.drawImage(flake, x - f.r, f.y * h - f.r, f.r * 2, f.r * 2)
    }
    ctx.globalAlpha = 1
  })
}
snowfall($('.snow'), 11)
if (!preview) {
  snowfall($('.place__snow'), 12, 0.6)
  snowfall($('.foot__snow'), 13, 0.7)
}

/* ---------- окно с датой, дом, бирки, стёкла ---------- */
// в окне с датой стоит снежный шар: его можно встряхнуть пальцем
let globe = null
if (has3d && !preview) {
  const pane = $('.frostwin')
  const host = document.createElement('div')
  host.className = 'globe'
  host.setAttribute('aria-hidden', 'true')
  pane.classList.add('has-3d')
  pane.insertBefore(host, $('.frostwin__disc', pane))
  globe = buildGlobe(host, { text: `Анна и Егор · ${date.getFullYear()}` })
}
for (const [el, margin] of [[$('.frostwin'), '-30%'], [$('.place__scene'), '-28%'], [$('.tags'), '-16%'], ...$$('.pane').map((p) => [p, '-14%'])]) {
  onceVisible(el, () => {
    el.classList.add('is-in')
    if (globe && el.classList.contains('frostwin')) globe.shake()
  }, `0px 0px ${margin} 0px`)
}

/* ---------- ответ: сургуч и снежный всплеск ---------- */
function burst(host, from) {
  const canvas = document.createElement('canvas')
  canvas.className = 'reply__burst'
  host.append(canvas)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const k = Math.min(dpr, 1.5)
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  const ctx = canvas.getContext('2d')
  ctx.scale(k, k)
  const box = host.getBoundingClientRect()
  const r = from.getBoundingClientRect()
  const x = r.left + r.width / 2 - box.left
  const y = r.top + r.height / 2 - box.top
  const random = rng(5)
  const bits = Array.from({ length: low ? 40 : 80 }, () => {
    const a = random() * Math.PI * 2
    const v = 90 + random() * 320
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 1.5 + random() * 4.5 }
  })
  let t = 0
  let last = 0
  const frame = (now) => {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    t += dt
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = clamp(2.2 - t, 0, 1)
    for (const b of bits) {
      b.vx *= 1 - 2.4 * dt
      b.vy = b.vy * (1 - 2.4 * dt) + 260 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.drawImage(flake, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2)
    }
    if (t < 2.2) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}

document.addEventListener('rsvp:done', (event) => {
  const coming = event.detail.going !== 'no'
  if (!coming) $('.reply .rsvp__big').textContent = 'Будем скучать'
  if (preview) return
  const letter = $('.letter')
  const seal = $('.reply__seal')
  const words = letter.querySelectorAll('.rsvp__done p')
  gsap.set(words, { autoAlpha: 0, y: 14 })
  if (has3d) {
    // вместо печати на ниточке спускается ёлочный шар с именем гостя
    const stage = document.createElement('div')
    stage.className = 'rsvp__stage'
    stage.setAttribute('aria-hidden', 'true')
    seal.replaceWith(stage)
    const name = $('#name').value.trim().split(/\s+/)[0] || 'Друг'
    const line = coming ? (event.detail.going === 'plus' ? 'и пара, ждём!' : 'ждём в тепле!') : 'обнимаем'
    stage.scrollIntoView({ block: 'center', behavior: 'smooth' })
    gsap.timeline()
      .add(hangOrnament(stage, { name, line, foot: `свадьба Анны и Егора · ${date.getFullYear()}`, coming }, gsap), 0)
      .add(() => burst($('.reply'), stage), 1.05)
      .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 1.5)
    return
  }
  gsap.timeline()
    .fromTo(seal, { autoAlpha: 0, scale: 2.8, rotation: -30 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.55, ease: 'power3.in' }, 0.15)
    .to(letter, { y: 6, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.out' }, 0.7)
    .add(() => burst($('.reply'), seal), 0.7)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 0.85)
})

/* ---------- три зимы ---------- */
const shots = $$('.thaw__shot')
const disc = $('.thaw__disc')
const ring = $('.thaw__ring')
const smooth = (t) => t * t * (3 - 2 * t)

scrolly($('.thaw'), {
  stage: $('.thaw__stage'),
  end: 0.94,
  lead: 0.3,
  render(p) {
    const n = shots.length
    const i = Math.min(n - 1, Math.floor(p * n))
    const t = p * n - i
    let m
    if (t < 0.45) m = smooth(clamp(t / 0.45, 0, 1))
    else if (t > 0.74 && i < n - 1) m = smooth(clamp((1 - t) / 0.26, 0, 1))
    else m = 1
    disc.style.opacity = String(1 - clamp(m * 2.3, 0, 1))
    ring.style.transform = `scale(${1 + m * 1.1})`
    ring.style.opacity = String(1 - clamp((m - 0.6) * 1.4, 0, 0.5))
    shots.forEach((shot, j) => shot.classList.toggle('is-on', j === i))
  },
})

/* ---------- градусник ---------- */
// деления на снимке: градусы → высота в пикселях картинки 870×1600
const SCALE = [[-50, 1028], [-40, 900], [-30, 770], [-20, 636], [-10, 499], [0, 361], [10, 217], [20, 68], [25, -6]]
const yOf = (t) => {
  let i = 1
  while (i < SCALE.length - 1 && t > SCALE[i][0]) i++
  const [t0, y0] = SCALE[i - 1]
  const [t1, y1] = SCALE[i]
  return lerp(y0, y1, (t - t0) / (t1 - t0))
}
const mercury = $('.thermo__mercury')
const events = $$('.warm__list li')
const show = (li) => {
  for (const e of events) e.classList.toggle('is-on', e === li)
  mercury.style.transform = `scaleY(${clamp((1248 - yOf(Number(li.dataset.t))) / 1248, 0, 1)})`
}
if (preview) events.forEach((e) => e.classList.add('is-on'))
else {
  mercury.style.transform = `scaleY(${(1248 - yOf(-30)) / 1248})`
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) show(entry.target)
  }, { rootMargin: '-48% 0px -48% 0px' })
  for (const li of events) io.observe(li)
}

fonts([['600 40px Caveat', 'Анна Егор'], ['400 40px Forum', 'Шале'], ['300 16px Geologica', 'снег']]).then(() => window.ScrollTrigger?.refresh())
