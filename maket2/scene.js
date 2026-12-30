// Макет 2 «Гармония серо-голубого»: тихая вода. На обложке озеро с отражением имён, по нему идут круги.
// Кнопка «роняет каплю», и сквозь круги открывается река: лодка проплывает мимо открыток из жизни пары.
// Дальше маяк, день, который клонится к закату, фонари и бумажная флотилия дресс-кода.
import { $, $$, preview, low, clamp, lerp, gate, onOpen, onceVisible, fonts, rng, loop, start } from '../assets/invite/core.js'
import { water } from '../assets/invite/water.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
const SplitText = window.SplitText
gsap.registerPlugin(ScrollTrigger, SplitText)
start()

const root = document.documentElement
const R = rng(42)
const ART = '../assets/invite/art/'
const load = (src) =>
  new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })

/* ---------- обложка: озеро и отражение имён ---------- */
const scene = $('.cover__scene')
const WATERLINE = 0.522 // берег на фото озера, доля высоты снимка
let lake = null
let waterTop = WATERLINE
let idleTimer = 0

// фото под размер экрана плюс отражения имён: дальше по нему идёт рябь
function composeLake(img, W, H) {
  const k = Math.min(1.5, window.devicePixelRatio || 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * k)
  canvas.height = Math.round(H * k)
  const g = canvas.getContext('2d')
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight)
  const dw = img.naturalWidth * s
  const dh = img.naturalHeight * s
  const dx = (W - dw) / 2
  const dy = (H - dh) / 2
  g.drawImage(img, dx * k, dy * k, dw * k, dh * k)
  const shore = dy + WATERLINE * dh
  waterTop = shore / H
  const box = scene.getBoundingClientRect()
  for (const el of $$('.cover__names span', scene)) {
    const r = el.getBoundingClientRect()
    const size = parseFloat(getComputedStyle(el).fontSize)
    const fade = g.createLinearGradient(0, -size * k * 0.5, 0, size * k * 0.5)
    fade.addColorStop(0, 'rgba(31,48,72,0.022)')
    fade.addColorStop(1, 'rgba(31,48,72,0.07)')
    g.save()
    g.translate((r.left + r.width / 2 - box.left) * k, (2 * shore - (r.top + r.height / 2 - box.top)) * k)
    g.scale(1, -0.94)
    g.font = `400 ${size * k}px Oranienbaum, serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = fade
    // несколько проходов со сдвигом вместо фильтра размытия: на айфоне его нет
    for (const [ox, oy] of [[0, 0], [-1.6, 0], [1.6, 0], [0, 1.6], [0, -1.6]]) g.fillText(el.textContent, ox * k, oy * k)
    g.restore()
  }
  return canvas
}

async function buildCover() {
  if (root.classList.contains('skip-cover')) return
  const [img] = await Promise.all([load(ART + 'm2-lake.webp'), fonts([['400 72px "Oranienbaum"', 'Ольга Никита']])])
  if (!img || !scene.isConnected) return
  let W = scene.clientWidth
  let H = scene.clientHeight
  const texture = composeLake(img, W, H)
  lake = water($('.cover__water'), {
    source: texture,
    top: waterTop,
    strength: 0.1,
    damping: 0.986,
    cell: low ? 4 : 3,
    wave: preview ? 0 : 2.4,
    glare: 1.15,
  })
  if (!lake) return
  scene.classList.add('is-wet')
  if (preview) return

  window.addEventListener('resize', () => {
    if (!lake || (scene.clientWidth === W && Math.abs(scene.clientHeight - H) < 2)) return
    W = scene.clientWidth
    H = scene.clientHeight
    const next = composeLake(img, W, H)
    lake.resize()
    lake.upload(next)
    lake.top(waterTop)
  })

  const at = (e) => {
    const b = scene.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top, b.height]
  }
  let last = 0
  scene.addEventListener('pointermove', (e) => {
    const now = performance.now()
    if (!lake || now - last < 55) return
    last = now
    const [x, y, h] = at(e)
    if (y / h > waterTop) lake.drop(x, y, 10, 0.24)
  }, { passive: true })
  scene.addEventListener('pointerdown', (e) => {
    const [x, y] = at(e)
    lake?.drop(x, y, 17, 0.8)
  }, { passive: true })

  // редкие капли сами по себе: вода живая, даже если её не трогать
  const idle = () => {
    if (!lake) return
    const [w, h] = lake.size
    lake.drop(w * (0.12 + R() * 0.76), h * (waterTop + 0.05 + R() * (0.86 - waterTop)), 7 + R() * 6, 0.25 + R() * 0.3)
    idleTimer = setTimeout(idle, 900 + R() * 1700)
  }
  idleTimer = setTimeout(idle, 400)
}
buildCover()

/* ---------- первый экран на реке ---------- */
const heroNames = $$('.hero__names span')
const heroDate = $('.hero__date')
const intro = { p: preview ? 1 : 0 }
let arrived = preview
if (!preview) gsap.set([...heroNames, heroDate], { autoAlpha: 0 })

// имена всплывают из воды, лодка подгребает сверху
function arrive() {
  if (arrived) return
  arrived = true
  gsap.fromTo(
    heroNames,
    { autoAlpha: 1, yPercent: 100, clipPath: 'inset(0% 0% 100% 0%)' },
    { yPercent: 0, clipPath: 'inset(0% 0% -25% 0%)', duration: 1.5, ease: 'expo.out', stagger: 0.14, clearProps: 'clipPath' },
  )
  gsap.to(heroDate, { autoAlpha: 1, duration: 1.2, delay: 0.7 })
  gsap.to(intro, { p: 1, duration: 3, ease: 'power2.out' })
}

function open() {
  clearTimeout(idleTimer)
  gsap.to('.cover__foot', { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.out' })
  // без WebGL — мягкое растворение
  if (!lake) {
    arrive()
    return gsap.to('.cover', { autoAlpha: 0, duration: 1, ease: 'power2.inOut' })
  }
  const water_ = lake
  const [W, H] = water_.size
  const x = W / 2
  const y = H * Math.max(0.66, waterTop + 0.1)
  water_.drop(x, y, 28, 1.5)
  gsap.delayedCall(0.26, () => water_.drop(x, y, 17, 1.05))
  gsap.delayedCall(0.56, () => water_.drop(x, y, 12, 0.8))
  const hole = { r: 1 }
  const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 90
  return new Promise((resolve) => {
    gsap
      .timeline({ onComplete: () => { lake = null; water_.destroy(); resolve() } })
      .to('.cover__text', { autoAlpha: 0, y: -24, duration: 0.7, ease: 'power2.in' }, 0.3)
      .to(hole, { r: far, duration: 1.85, ease: 'power2.inOut', onUpdate: () => water_.hole(x, y, hole.r) }, 0.65)
      .add(arrive, 1.1)
  })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open })
onOpen(arrive)

/* ---------- река и лодка ---------- */
const river = $('.river')
const stage = $('.river__stage')
const boat = $('.boat')
const oarL = $('.boat__oar--l')
const oarR = $('.boat__oar--r')
const BOAT_Y = 0.73 // высота лодки на экране
let pond = null
let keys = []
let W = 0
let vh = 0
let BW = 0
let BH = 0

// маршрут: мимо каждой открытки лодка проходит с другой стороны
function layout() {
  W = river.offsetWidth
  vh = stage.offsetHeight
  BW = boat.offsetWidth
  BH = boat.offsetHeight
  const top = river.getBoundingClientRect().top
  const mid = (el) => {
    const r = el.getBoundingClientRect()
    return r.top - top + r.height / 2
  }
  keys = [
    [vh * BOAT_Y, 0],
    [mid($('.sheet')), 0],
    // заголовок лодка обходит по самому краю: белые буквы на белом корпусе не читаются
    [mid($('.story__title')), 0.5],
    // с каруселью лодка держится у правого края и выходит из-под снимка; без неё обходит открытки
    ...($('.wr-root') ? [[mid($('.wr-root')), 0.3]] : $$('.post .print').map((el, i) => [mid(el), i % 2 ? -0.3 : 0.3])),
    [mid($('.story__next')), -0.44],
    [river.offsetHeight + vh, 0],
  ]
}

function path(s) {
  let i = 0
  while (i < keys.length - 2 && s > keys[i + 1][0]) i++
  const [s0, x0] = keys[i]
  const [s1, x1] = keys[i + 1]
  const t = clamp((s - s0) / (s1 - s0 || 1), 0, 1)
  return { x: lerp(x0, x1, t * t * (3 - 2 * t)) * W, dx: (((x1 - x0) * 6 * t * (1 - t)) / (s1 - s0 || 1)) * W }
}

// точка на лодке (доли холста) в координатах воды
function onStage(fx, fy, x, cy, rot) {
  const px = (fx - 0.5) * BW
  const py = (fy - 0.5) * BH
  const r = (rot * Math.PI) / 180
  return [W / 2 + x + px * Math.cos(r) - py * Math.sin(r), cy + px * Math.sin(r) + py * Math.cos(r)]
}

const BLADES = [
  { tip: [0.02, 0.705], lock: [0.3897, 0.5375], dir: -1 },
  { tip: [0.98, 0.65], lock: [0.6933, 0.5232], dir: 1 },
]
function splash(x, cy, rot, a) {
  for (const { tip, lock, dir } of BLADES) {
    const r = (dir * a * Math.PI) / 180
    const vx = (tip[0] - lock[0]) * BW
    const vy = (tip[1] - lock[1]) * BH
    const fx = lock[0] + (vx * Math.cos(r) - vy * Math.sin(r)) / BW
    const fy = lock[1] + (vx * Math.sin(r) + vy * Math.cos(r)) / BH
    pond?.drop(...onStage(fx, fy, x, cy, rot), 11, 0.5)
  }
}

let shown = 0
let lastS = 0
let stroke = 0.25
let beat = 0
let wake = 0
function row(dt) {
  if (!keys.length) return
  const target = clamp(-river.getBoundingClientRect().top, 0, Math.max(0, river.offsetHeight - vh))
  shown += (target - shown) * Math.min(1, dt * 9)
  const cy = vh * BOAT_Y - (1 - intro.p) * vh * 0.46
  const s = shown + cy
  const { x, dx } = path(s)
  const rot = 180 - (Math.atan(dx) * 180) / Math.PI // нос смотрит вниз, по ходу истории
  const ds = Math.abs(s - lastS)
  lastS = s
  // гребок на каждые ~140px пути, в покое вёсла чуть покачиваются
  stroke += Math.min(ds, 60) / 140 + dt * 0.16
  const a = 15 * Math.sin(stroke * Math.PI * 2)
  boat.style.transform = `translate3d(${x.toFixed(1)}px, ${(cy - BH / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`
  oarL.style.transform = `rotate(${(-a).toFixed(2)}deg)`
  oarR.style.transform = `rotate(${a.toFixed(2)}deg)`
  // лопасти входят в воду: от них расходятся круги
  const n = Math.floor(stroke + 0.25)
  if (n !== beat) {
    beat = n
    if (arrived) splash(x, cy, rot, a)
  }
  wake += ds
  if (wake > 20) {
    wake = 0
    pond?.drop(...onStage(0.5, 0.95, x, cy, rot), 9, 0.18)
  }
  pond?.scroll(shown * 0.7)
}

load(ART + 'm2-river.webp').then((img) => {
  if (img) pond = water($('.river__water'), { source: img, tile: 1, wave: low || preview ? 0 : 1.5, strength: 0.075, damping: 0.976, cell: low ? 4 : 3, glare: 0.75 })
  if (pond) stage.classList.add('is-wet')
  layout()
  if (preview) return row(1)
  new ResizeObserver(() => {
    pond?.resize()
    layout()
  }).observe(river)
  new IntersectionObserver(([e]) => pond?.visible(e.isIntersecting)).observe(river)
  loop(river, (_, dt) => row(dt))

  // касание оставляет на воде круг
  const tap = (e, amp, radius) => {
    const r = stage.getBoundingClientRect()
    pond?.drop(e.clientX - r.left, e.clientY - r.top, radius, amp)
  }
  let last = 0
  river.addEventListener('pointerdown', (e) => tap(e, 0.7, 15), { passive: true })
  river.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || performance.now() - last < 50) return
    last = performance.now()
    tap(e, 0.22, 10)
  }, { passive: true })
})

/* ---------- заголовки всплывают из-под воды по буквам ---------- */
if (!preview) {
  for (const el of $$('.title, .story__title, .story__next, .sheet__title, .beacon__title, .shore__sign')) {
    const split = SplitText.create(el, { type: 'words,chars', mask: 'chars', charsClass: 'char' })
    gsap.set(split.chars, { yPercent: 135 })
    onceVisible(el, () => gsap.to(split.chars, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.028 }))
  }

  /* письмо: строки проявляются по одной */
  const lines = $$('.sheet__text, .sheet__sign')
  gsap.set(lines, { autoAlpha: 0 })
  onceVisible($('.sheet'), () => {
    gsap.set(lines, { autoAlpha: 1 })
    const split = SplitText.create(lines, { type: 'lines', mask: 'lines', linesClass: 'line' })
    gsap.from(split.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 0.2 })
  }, '0px 0px -28% 0px')

  /* открытки всплывают, от них расходятся круги */
  for (const card of $$('.post .print')) {
    gsap.set(card, { autoAlpha: 0, y: 50, scale: 0.9 })
    onceVisible(card, () => {
      gsap.to(card, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3, ease: 'expo.out' })
      const r = card.getBoundingClientRect()
      const s = stage.getBoundingClientRect()
      pond?.drop(r.left + r.width / 2 - s.left, r.top + r.height * 0.6 - s.top, r.width * 0.34, 0.9)
    }, '0px 0px -16% 0px')
  }
}

/* ---------- карусель «Как всё было»: круг на снимке отзывается на реке ---------- */
document.addEventListener('ripple:mounted', () => {
  layout()
  ScrollTrigger.refresh()
})
document.addEventListener('ripple:change', () => {
  const box = $('.wr-root')?.getBoundingClientRect()
  if (!box || !pond) return
  const water_ = stage.getBoundingClientRect()
  pond.drop(box.left + box.width / 2 - water_.left, box.bottom - water_.top + 18, box.width * 0.3, 0.9)
})

/* ---------- календарь: от дня свадьбы расходятся круги ---------- */
const cal = $('.cal')
onceVisible(cal, () => cal.classList.add('is-live'))

/* ---------- окно-иллюминатор раскрывается на площадку ---------- */
if (!preview) {
  gsap.fromTo(
    '.porthole img',
    { clipPath: 'circle(17% at 50% 44%)', scale: 1.2 },
    { clipPath: 'circle(76% at 50% 50%)', scale: 1, ease: 'none', scrollTrigger: { trigger: '.porthole', start: 'top 86%', end: 'top 20%', scrub: 0.6 } },
  )
}

/* ---------- маяк и фонари живут, пока на экране ---------- */
for (const el of [$('.beacon'), $('.night')]) {
  if (preview) continue
  new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting), { rootMargin: '10% 0px' }).observe(el)
}

/* ---------- программа: линия дня растёт за прокруткой ---------- */
if (!preview) {
  const day = $('.plan > .day')
  gsap.fromTo(day, { '--grow': 0 }, { '--grow': 1, ease: 'none', scrollTrigger: { trigger: day, start: 'top 78%', end: 'bottom 62%', scrub: true } })
  for (const li of $$('.day li')) {
    gsap.set(li.children, { autoAlpha: 0, x: 16 })
    onceVisible(li, () => gsap.to(li.children, { autoAlpha: 1, x: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09 }))
  }
  gsap.fromTo('.dusk img', { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.dusk', start: 'top bottom', end: 'bottom top', scrub: true } })

  /* дресс-код: кораблики приплывают с двух сторон */
  $$('.fleet li').forEach((li, i) => {
    const img = $('img', li)
    const name = $('span', li)
    gsap.set(img, { autoAlpha: 0, x: i % 2 ? 110 : -110 })
    gsap.set(name, { autoAlpha: 0 })
    onceVisible(li, () => {
      gsap.to(img, { autoAlpha: 1, x: 0, duration: 1.8, ease: 'power3.out', onComplete: () => li.classList.add('is-in') })
      gsap.to(name, { autoAlpha: 1, duration: 0.9, delay: 0.55 })
    }, '0px 0px -12% 0px')
  })
}

/* ---------- берег в конце: то же озеро, по нему снова идут круги ---------- */
const shore = $('.shore__scene')
if (!preview) {
  onceVisible(shore, async () => {
    const img = await load(ART + 'm2-lake.webp')
    if (!img) return
    const sea = water($('.shore__water'), { source: img, top: 0.52, wave: 2.2, strength: 0.095, damping: 0.985, cell: low ? 4 : 3 })
    if (!sea) return
    shore.classList.add('is-wet')
    let visible = true
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      sea.visible(visible)
    }).observe(shore)
    const tap = (e) => {
      const r = shore.getBoundingClientRect()
      sea.drop(e.clientX - r.left, e.clientY - r.top, 15, 0.7)
    }
    shore.addEventListener('pointerdown', tap, { passive: true })
    const idle = () => {
      const [w, h] = sea.size
      if (visible) sea.drop(w * (0.1 + R() * 0.8), h * (0.58 + R() * 0.38), 8 + R() * 6, 0.3 + R() * 0.3)
      setTimeout(idle, 800 + R() * 1500)
    }
    idle()
  }, '300px 0px')
}
