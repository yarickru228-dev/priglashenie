// Макет 14: перо Жар-птицы разгорается и перелетает в книгу, дальше камера ходит по рисункам Билибина.
import { $, $$, start, gate, onceVisible, clamp, lerp, preview, low, dpr, rng, loop, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { buildBook, sendScroll } from './book.js'

const gsap = window.gsap
const root = document.documentElement
const skip = root.classList.contains('skip-cover')
start()

/* ---------- обложка ---------- */
const cover = $('.cover')
const feather = $('.cover__feather')
const slot = $('.hero__feather')
const HERO = ['.hero__head', '.hero__kicker', '.hero__names', '.hero__tail', '.hero__date']
let float = null
let embers = null

// искры над пером: живут, пока открыта обложка
function sparks(canvas) {
  const ctx = canvas.getContext('2d')
  const R = rng(14)
  let W = 0
  let H = 0
  const size = () => {
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  size()
  window.addEventListener('resize', size)
  const spark = (p = {}) => Object.assign(p, {
    x: W * (0.2 + R() * 0.6),
    y: H * (0.34 + R() * 0.42),
    vx: (R() - 0.5) * 9,
    vy: -10 - R() * 28,
    r: 0.6 + R() * 1.6,
    t: 0,
    life: 2 + R() * 3.2,
    hue: 26 + R() * 22,
  })
  const list = Array.from({ length: low ? 20 : 44 }, () => {
    const p = spark()
    p.t = R() * p.life
    return p
  })
  return loop(canvas, (t, dt) => {
    ctx.clearRect(0, 0, W, H)
    for (const p of list) {
      p.t += dt
      if (p.t > p.life) spark(p)
      p.x += (p.vx + Math.sin(t * 1.6 + p.r * 9) * 7) * dt
      p.y += p.vy * dt
      const a = Math.sin(Math.PI * clamp(p.t / p.life, 0, 1))
      ctx.fillStyle = `hsla(${p.hue}, 100%, 66%, ${(a * 0.85).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

if (!skip && document.contains(cover)) {
  gsap.set(feather, { rotation: -28 })
  embers = sparks($('.cover__sparks'))
  if (!preview) {
    gsap.set(HERO, { autoAlpha: 0, y: 22 })
    gsap.from(feather, { y: 70, autoAlpha: 0, duration: 1.5, ease: 'power3.out' })
    float = gsap.to(feather, { y: -10, rotation: -25.5, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.5 })
    gsap.from(['.cover__kicker', '.cover__foot'], { autoAlpha: 0, y: 18, duration: 1.1, ease: 'power3.out', delay: 0.5, stagger: 0.15 })
  }
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    float?.kill()
    gsap.killTweensOf(feather)
    gsap.set(feather, { autoAlpha: 1 })
    // перо перелетает на своё место в заголовке: считаем путь между центрами
    const from = feather.getBoundingClientRect()
    const to = slot.getBoundingClientRect()
    const x = gsap.getProperty(feather, 'x')
    const y = gsap.getProperty(feather, 'y')
    const dx = to.left + to.width / 2 - (from.left + from.width / 2)
    const dy = to.top + to.height / 2 - (from.top + from.height / 2)
    const tl = gsap.timeline({
      onComplete: () => {
        embers?.stop()
        done()
      },
    })
    tl.to(['.cover__kicker', '.cover__foot'], { autoAlpha: 0, y: 14, duration: 0.35, ease: 'power2.in' }, 0)
    tl.to(feather, { y: y - window.innerHeight * 0.045, rotation: -6, scale: 1.12, duration: 0.85, ease: 'power2.inOut' }, 0.1)
    tl.to('.cover__glow', { scale: 1.7, duration: 0.9, ease: 'power2.out' }, 0.1)
    tl.fromTo('.cover__light', { scale: 0 }, { scale: 13, duration: 0.9, ease: 'power2.in' }, 0.45)
    tl.to(feather, { x: x + dx, y: y + dy, rotation: 62.4, scale: slot.offsetWidth / feather.offsetWidth, duration: 1.1, ease: 'power3.inOut' }, 1.3)
    // свет уже закрыл весь экран: ночь под ним убираем сразу, тогда не будет серой смеси
    tl.set(['.cover__night', '.cover__glow', '.cover__sparks'], { opacity: 0 }, 1.36)
    tl.to('.cover__light', { opacity: 0, duration: 0.7, ease: 'sine.inOut' }, 1.45)
    tl.to(HERO, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.08 }, 1.7)
  }),
})

/* ---------- главы: камера по рисункам ---------- */
const section = $('.tale')
const view = $('.book__view')
const info = $('.tale__info')
const pages = new Map($$('.book__page').map((el) => [el.dataset.plate, { el, img: el.querySelector('img') }]))
const chapters = $$('.tale__list li').map((li) => {
  const [fx, fy, s] = li.dataset.at.split(' ').map(Number)
  return {
    li,
    plate: li.dataset.plate,
    fx,
    fy,
    s,
    chapter: li.dataset.chapter,
    time: li.querySelector('time').textContent,
    name: li.querySelector('h3').textContent,
    text: li.querySelector('p').textContent,
  }
})

// маленькие картинки для списка: тот же кадр, что и в книге
for (const c of chapters) {
  const thumb = document.createElement('div')
  thumb.className = 'thumb'
  thumb.setAttribute('aria-hidden', 'true')
  const img = pages.get(c.plate).img.cloneNode()
  const at = `${(c.fx * 100).toFixed(0)}% ${(c.fy * 100).toFixed(0)}%`
  Object.assign(img.style, { objectPosition: at, transformOrigin: at, transform: `scale(${c.s})` })
  thumb.append(img)
  c.li.prepend(thumb)
}

let W = 0
let H = 0
function measure() {
  W = view.clientWidth
  H = view.clientHeight
  for (const { img } of pages.values()) {
    const iw = Number(img.getAttribute('width'))
    const ih = Number(img.getAttribute('height'))
    const cover = Math.max(W / iw, H / ih)
    img.style.width = `${iw * cover}px`
    img.style.height = `${ih * cover}px`
    img.dataset.w = String(iw * cover)
    img.dataset.h = String(ih * cover)
  }
}

// точку (fx, fy) рисунка ставим в центр кадра, не показывая пустоты за краем
function aim(plate, fx, fy, s) {
  const { img } = pages.get(plate)
  const w = Number(img.dataset.w) * s
  const h = Number(img.dataset.h) * s
  const tx = clamp(W / 2 - fx * w, W - w, 0)
  const ty = clamp(H / 2 - fy * h, H - h, 0)
  img.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${s.toFixed(4)})`
}

// вместо плоской рамки ставим настоящую книгу; без WebGL остаётся прежняя
const PLATE_FOCUS = { firebird: [0.5, 0.42], bride: [0.5, 0.45], wolf: [0.45, 0.5] }
let book3d = null
if (has3d && !preview) {
  const host = $('.book')
  host.classList.add('has-3d')
  view.remove()
  const plates = Object.fromEntries([...pages].map(([name, { img }]) => [name, {
    url: img.getAttribute('src'),
    iw: Number(img.getAttribute('width')),
    ih: Number(img.getAttribute('height')),
    fx: PLATE_FOCUS[name][0],
    fy: PLATE_FOCUS[name][1],
  }]))
  book3d = buildBook(host, { chapters, plates })
}

let current = -1
function caption(i) {
  if (i === current) return
  current = i
  const c = chapters[i]
  info.children[0].textContent = `${c.chapter}, ${c.time}`
  info.children[1].textContent = c.name
  info.children[2].textContent = c.text
  info.classList.remove('is-new')
  void info.offsetWidth
  info.classList.add('is-new')
}

const smooth = (t) => t * t * (3 - 2 * t)
let last = 0
function render(p) {
  last = p
  const n = chapters.length - 1
  const x = clamp(p / 0.95, 0, 1) * n
  const k = Math.min(n - 1, Math.floor(x))
  const f = x - k
  const e = smooth(clamp((f - 0.3) / 0.45, 0, 1))
  if (book3d) {
    book3d.render({ k, f, e, open: smooth(clamp((p - 0.012) / 0.085, 0, 1)) })
    caption(e < 0.5 ? k : k + 1)
    return
  }
  if (!W) measure()
  if (!W) return
  const a = chapters[k]
  const b = chapters[k + 1]
  const turn = a.plate !== b.plate
  for (const [plate, page] of pages) {
    const isA = plate === a.plate
    const isB = turn && plate === b.plate
    page.el.style.visibility = isA || isB ? 'visible' : 'hidden'
    page.el.style.zIndex = isB ? '2' : isA ? '1' : '0'
    page.el.classList.toggle('is-over', isB && e > 0 && e < 1)
    // следующая страница надвигается справа, прежняя чуть отъезжает
    page.el.style.transform = isB ? `translate3d(${((1 - e) * 101).toFixed(2)}%, 0, 0)` : isA && turn ? `translate3d(${(-e * 18).toFixed(2)}%, 0, 0)` : 'none'
  }
  if (turn) {
    aim(a.plate, a.fx, a.fy, a.s * (1 + f * 0.05))
    aim(b.plate, b.fx, b.fy, b.s * (1.08 - e * 0.08))
  } else {
    aim(a.plate, lerp(a.fx, b.fx, e), lerp(a.fy, b.fy, e), lerp(a.s, b.s, e) * (1 + Math.sin(e * Math.PI) * -0.08))
  }
  caption(e < 0.5 ? k : k + 1)
}

if (!preview) section.classList.add('is-live')
scrolly(section, { stage: $('.tale__stage'), end: 0.95, lead: 0.15, render })
window.addEventListener('resize', () => {
  if (book3d || section.classList.contains('is-static')) return
  measure()
  render(last)
})

/* ---------- ночь: искры, рама с датой, перо в календаре и в конце ---------- */
if (!preview) for (const canvas of $$('.night-sparks')) sparks(canvas)
for (const [el, margin] of [[$('.frame'), '-24%'], [$('.cal'), '-22%'], [$('.foot'), '-14%']]) {
  onceVisible(el, () => el.classList.add('is-in'), `0px 0px ${margin} 0px`)
}

/* ---------- ответ: сургуч на грамоте, перо прилетает ---------- */
document.addEventListener('rsvp:done', (event) => {
  if (preview) return
  if (has3d) {
    send(event.detail.going)
    return
  }
  const feather = '.rsvp__done img:not(.gramota__seal)'
  const words = $$('.rsvp__done p')
  gsap.set(words, { autoAlpha: 0, y: 14 })
  gsap.timeline()
    .fromTo(feather, { x: -220, y: 40, rotation: -20, autoAlpha: 0 }, { x: 0, y: 0, rotation: 62.4, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, 0)
    .fromTo('.gramota__seal', { autoAlpha: 0, scale: 2.8, rotation: -40 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.5, ease: 'power3.in' }, 0.9)
    .to('.gramota', { y: 6, duration: 0.08, yoyo: true, repeat: 1 }, 1.4)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 1.45)
})

function send(going) {
  const done = $('.reply .rsvp__done')
  const stage = document.createElement('div')
  stage.className = 'rsvp__stage'
  stage.setAttribute('aria-hidden', 'true')
  for (const img of $$('img', done)) img.remove()
  done.prepend(stage)
  const words = $$(':scope > p', done)
  gsap.set(words, { autoAlpha: 0, y: 14 })
  const name = $('#name').value.trim()
  const lines = going === 'no'
    ? ['Налево поеду: не смогу,', 'обнимаю издалека.']
    : going === 'plus'
      ? ['Направо поеду:', 'буду на пиру вдвоём!']
      : ['Прямо поеду:', 'буду на пиру!']
  stage.scrollIntoView({ block: 'center', behavior: 'smooth' })
  sendScroll(stage, { name, lines }, gsap).to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 5.35)
}

fonts([['400 40px Kurale', 'Василиса Иван'], ['400 17px "Old Standard TT"', 'сказка']]).then(() => window.ScrollTrigger?.refresh())
