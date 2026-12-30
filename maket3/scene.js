// Макет 3 «Танец цветов»: венок с обложки кружится в вальсе и складывается в свадебную арку.
// Дальше по прокрутке: смена трёх сезонов, хоровод вокруг отсчёта, окно оранжереи и программа на растущей лиане.
import { $, $$, preview, gate, onOpen, onceVisible, loop, rng, start } from '../assets/invite/core.js'
import { petals } from '../assets/invite/petals.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const ART = '../assets/invite/art/'
// [файл, высота/ширина, ширина (доля экрана), центр x, центр y (доли экрана), поворот, слой]
// Порядок повторяет обход арки: от левого основания вверх, через вершину и вниз справа.
const ARCH = [
  ['m3-tulip', 1.645, 0.25, 0.07, 0.97, -12, 3],
  ['redoute-rose', 1.14, 0.34, 0.02, 0.84, 24, 2],
  ['redoute-hibiscus', 1.48, 0.29, 0.01, 0.68, 6, 2],
  ['m3-lilac', 1.391, 0.27, 0.01, 0.5, -12, 1],
  ['m3-centifolia', 1.275, 0.34, 0.08, 0.29, -16, 6],
  ['m3-hydrangea', 1.331, 0.4, 0.02, 0.17, -36, 3],
  ['redoute-anemone', 1.392, 0.3, 0.07, 0.07, -48, 4],
  ['m3-peony-white', 1.288, 0.42, 0.25, 0.08, -30, 5],
  ['m3-jasmine', 1.592, 0.27, 0.47, 0.045, 78, 2],
  ['redoute-blossom', 1.467, 0.28, 0.67, 0.065, 106, 2],
  ['redoute-banksia', 1.312, 0.3, 0.86, 0.11, 140, 3],
  ['redoute-forget', 1.488, 0.25, 0.98, 0.24, 170, 1],
  ['m3-bindweed', 1.527, 0.26, 1.0, 0.42, 8, 1],
  ['redoute-iris', 1.723, 0.25, 0.97, 0.58, 8, 2],
  ['redoute-gladiolus', 1.608, 0.28, 1.01, 0.72, 16, 3],
  ['m3-peony-pink', 1.342, 0.46, 0.91, 0.85, 24, 4],
  ['m3-rose-red', 1.432, 0.38, 0.99, 0.97, -8, 5],
  ['m3-dahlia', 1.255, 0.34, 0.74, 0.985, 28, 6],
]
// Три сезона в круге: те же поля, y в долях высоты круга.
const SEASONS = [
  [['m3-lilac', 1.391, 0.44, 0.5, 0.43, 0, 3], ['m3-hyacinth', 2.05, 0.2, 0.2, 0.52, -20, 2], ['redoute-blossom', 1.467, 0.42, 0.77, 0.5, 16, 2], ['m3-narcissus', 1.155, 0.42, 0.29, 0.72, -14, 4], ['redoute-forget', 1.488, 0.28, 0.72, 0.76, 24, 1]],
  [['m3-centifolia', 1.275, 0.48, 0.5, 0.45, 0, 4], ['m3-hydrangea', 1.331, 0.4, 0.22, 0.48, -24, 3], ['m3-peony-pink', 1.342, 0.42, 0.78, 0.55, 18, 3], ['redoute-gladiolus', 1.608, 0.28, 0.76, 0.28, 32, 1], ['redoute-hibiscus', 1.48, 0.34, 0.3, 0.74, -18, 2]],
  [['m3-grapes', 1.194, 0.46, 0.47, 0.53, 0, 4], ['m3-pomegranate', 1.413, 0.38, 0.77, 0.57, 16, 3], ['m3-dahlia', 1.255, 0.42, 0.25, 0.38, -22, 3], ['m3-aster', 1.422, 0.36, 0.73, 0.28, 24, 2], ['m3-bindweed', 1.527, 0.27, 0.2, 0.72, -18, 1]],
]

const fx = petals($('.petals'), {
  sprites: [1, 2, 3, 4, 5, 6].map((i) => `${ART}m3-petal-${i}.webp`),
  near: [1, 2].map((i) => `${ART}m3-petal-near-${i}.webp`),
})

function flower(data, parent) {
  const [name, , , , , , z] = data
  const img = document.createElement('img')
  img.className = 'flower'
  img.src = `${ART}${name}.webp`
  img.alt = ''
  img.style.zIndex = z
  parent.append(img)
  return img
}

const place = (el, x, y, r, s = 1) => {
  el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`
}

/* ---------- арка первого экрана ---------- */
const hero = $('.hero')
const arch = $('.arch')
const archEls = ARCH.map((d) => flower(d, arch))
let box = { W: 0, H: 0 }
const swaySeed = rng(31)
const sway = ARCH.map(() => ({ speed: 0.55 + swaySeed() * 0.55, phase: swaySeed() * 6.28, amp: 1 + swaySeed() * 1.4 }))
let leave = 0 // 0 — арка целиком на экране, 1 — ушла вверх
let breeze = 0

function sizeArch() {
  box = { W: hero.clientWidth, H: hero.clientHeight }
  ARCH.forEach(([, ar, w], i) => {
    const width = w * box.W
    archEls[i].style.width = `${width}px`
    archEls[i].style.height = `${width * ar}px`
  })
}

function drawArch(t = 0) {
  const { W, H } = box
  ARCH.forEach(([, ar, w, x, y, r, z], i) => {
    const width = w * W
    const s = sway[i]
    const out = leave * (0.35 + z * 0.12)
    const side = x < 0.5 ? -1 : 1
    place(
      archEls[i],
      x * W - width / 2 + side * out * W * 0.09,
      y * H - (width * ar) / 2 - out * H * 0.06,
      r + Math.sin(t * s.speed + s.phase) * s.amp * breeze + side * out * 9,
    )
  })
}

/* ---------- обложка: венок ---------- */
const stage = $('.cover__stage')
const wreath = $('.wreath')
const cover = $('.cover')
let wreathEls = []
let turn = 0

function wreathGeometry() {
  const W = stage.clientWidth
  const H = stage.clientHeight
  return { W, H, cx: W / 2, cy: H * 0.44, R: W * 0.435 }
}

function wreathPose(i, g, angle, radius = g.R, pulse = 1) {
  const a = ((225 + i * 20 + angle) * Math.PI) / 180
  const [, ar, w] = ARCH[i]
  const width = w * g.W
  return {
    x: g.cx + Math.sin(a) * radius - width / 2,
    y: g.cy - Math.cos(a) * radius - (width * ar) / 2,
    r: 225 + i * 20 + angle + 66,
    s: (0.275 / w) * pulse,
  }
}

let idle = null
if (!document.documentElement.classList.contains('skip-cover')) {
  arch.style.visibility = 'hidden'
  wreathEls = ARCH.map((d, i) => {
    const img = flower(d, wreath)
    img.style.zIndex = i
    return img
  })
  const sizeWreath = () => {
    const g = wreathGeometry()
    ARCH.forEach(([, ar, w], i) => {
      wreathEls[i].style.width = `${w * g.W}px`
      wreathEls[i].style.height = `${w * g.W * ar}px`
    })
  }
  sizeWreath()
  addEventListener('resize', sizeWreath)
  const drawWreath = (t) => {
    const g = wreathGeometry()
    wreathEls.forEach((el, i) => {
      const p = wreathPose(i, g, turn)
      const s = sway[i]
      place(el, p.x, p.y, p.r + Math.sin(t * s.speed * 1.4 + s.phase) * s.amp * 1.6, p.s)
    })
  }
  drawWreath(0)
  idle = loop(wreath, (t, dt) => {
    turn += dt * 2.4
    drawWreath(t)
  })
}

const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const inOut2 = gsap.parseEase('power2.inOut')
const inOut3 = gsap.parseEase('power3.inOut')

const heroText = [$('.hero__pre'), $('.hero__date'), $('.hero__vow')]
const nameLines = $$('.hero__names span, .hero__names i')
if (!document.documentElement.classList.contains('skip-cover')) {
  gsap.set(heroText, { autoAlpha: 0, y: 14 })
  gsap.set(nameLines, { clipPath: 'inset(-30% 110% -30% -10%)' })
}

function writeNames(delay = 0) {
  const tl = gsap.timeline({ delay })
  tl.to(nameLines, { clipPath: 'inset(-30% -10% -30% -10%)', duration: 1.1, ease: 'power2.inOut', stagger: 0.28, clearProps: 'clipPath' }, 0)
  tl.to(heroText.slice(0, 2), { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.14 }, 0.75)
  tl.to(heroText[2], { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 1.35)
}

// Танец: венок делает полный оборот, расширяясь, и цветы расходятся по местам арки.
function waltz() {
  idle?.stop()
  const g = wreathGeometry()
  const stageRect = stage.getBoundingClientRect()
  const heroRect = hero.getBoundingClientRect()
  sizeArch()
  const targets = ARCH.map(([, ar, w, x, y, r]) => {
    const width = w * box.W
    return { x: heroRect.left - stageRect.left + x * box.W - width / 2, y: heroRect.top - stageRect.top + y * box.H - (width * ar) / 2, r, s: 1 }
  })
  const turn0 = turn
  const state = { t: 0 }
  const T = 2.95
  let burst = false
  return new Promise((resolve) => {
    gsap.to('.cover__text, .cover__open', { autoAlpha: 0, duration: 0.45, ease: 'power2.in' })
    gsap.to('.cover__bg', { opacity: 0, duration: 0.8, delay: 1.35, ease: 'power1.inOut' })
    gsap.to(state, {
      t: T,
      duration: T,
      ease: 'none',
      onUpdate: () => {
        const t = state.t
        if (!burst && t > 0.22) {
          burst = true
          fx.swirl(stageRect.left + g.cx, stageRect.top + g.cy, 72, { radius: g.W * 0.42, speed: 250, turn: 3.2, life: 3.6 })
        }
        const e = inOut2(clamp01((t - 0.08) / 1.65))
        const radius = g.R * (1 + 0.34 * Math.sin(Math.PI * e))
        wreathEls.forEach((el, i) => {
          const pulse = 1 + 0.26 * Math.sin(Math.PI * e) * (i % 2 ? 1 : -0.6)
          const c = wreathPose(i, g, turn0 + 360 * e, radius, pulse)
          const m = inOut3(clamp01((t - 1.12 - i * 0.022) / 1.4))
          const to = targets[i]
          place(el, c.x + (to.x - c.x) * m, c.y + (to.y - c.y) * m, c.r + wrap(to.r - c.r) * m, c.s + (to.s - c.s) * m)
          if (m > 0.5) el.style.zIndex = ARCH[i][6]
        })
      },
      onComplete: () => {
        drawArch(0)
        arch.style.visibility = ''
        resolve()
      },
    })
    writeNames(1.85)
  })
}

sizeArch()
drawArch(0)
addEventListener('resize', () => {
  sizeArch()
  drawArch(0)
})

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: waltz })

// при прокрутке арка расступается в стороны и пропускает гостя дальше
if (!preview) ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: (self) => (leave = self.progress) })

onOpen(() => {
  // ветерок набирается плавно, чтобы цветы не дёрнулись после танца
  const wind = { v: 0 }
  gsap.to(wind, { v: 1, duration: 2.2, ease: 'sine.inOut', onUpdate: () => (breeze = wind.v) })
  if (!preview) loop(hero, (t) => drawArch(t))
  if (document.documentElement.classList.contains('skip-cover')) return
  new IntersectionObserver(([entry]) => fx.drift(entry.isIntersecting && !preview ? 7 : 0)).observe(hero)
})

/* ---------- заголовки проявляются слева направо ---------- */
for (const title of $$('.sec .head, .until .head')) {
  if (preview) break
  gsap.set(title, { clipPath: 'inset(-20% 100% -20% 0)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-20% 0% -20% 0)', duration: 1.3, ease: 'power2.inOut', clearProps: 'clipPath' }))
}

/* ---------- три сезона ---------- */
const medal = $('.medal')
const seasonEls = SEASONS.map((list) => list.map((d) => flower(d, medal)))
const seasonTexts = $$('.season')
let season = -1

function sizeSeasons() {
  const W = medal.clientWidth
  const H = medal.clientHeight
  SEASONS.forEach((list, s) => {
    list.forEach(([, ar, w, x, y, r], i) => {
      const width = Math.min(w * W, (H * 0.74) / ar)
      const el = seasonEls[s][i]
      el.style.width = `${width}px`
      el.style.height = `${width * ar}px`
      gsap.set(el, { x: x * W - width / 2, y: y * H - (width * ar) / 2, rotation: r })
    })
  })
}
sizeSeasons()
addEventListener('resize', sizeSeasons)
gsap.set(seasonEls.flat(), { autoAlpha: 0 })
gsap.set(seasonTexts, { autoAlpha: 0 })

function showSeason(next) {
  if (next === season) return
  const prev = season
  season = next
  const rand = rng(next + 5)
  if (prev >= 0) {
    gsap.killTweensOf(seasonEls[prev])
    // прежний сезон осыпается
    gsap.to(seasonEls[prev], { autoAlpha: 0, y: '+=60', rotation: () => `+=${(rand() - 0.5) * 70}`, duration: 0.6, ease: 'power2.in', stagger: 0.04 })
    gsap.to(seasonTexts[prev], { autoAlpha: 0, y: -12, duration: 0.3, ease: 'power2.in', overwrite: true })
    const r = medal.getBoundingClientRect()
    fx.swirl(r.left + r.width / 2, r.top + r.height / 2, 16, { radius: r.width * 0.3, speed: 150, turn: 1.8, life: 2.2 })
  }
  SEASONS[next].forEach((d, i) => {
    const el = seasonEls[next][i]
    const W = medal.clientWidth
    const H = medal.clientHeight
    const width = el.offsetWidth
    gsap.killTweensOf(el)
    gsap.fromTo(
      el,
      { autoAlpha: 0, scale: 0.4, rotation: d[5] - 70, x: d[3] * W - width / 2, y: d[4] * H - (width * d[1]) / 2 },
      { autoAlpha: 1, scale: 1, rotation: d[5], duration: 1.25, delay: (prev >= 0 ? 0.3 : 0) + i * 0.08, ease: 'back.out(1.2)' },
    )
  })
  gsap.fromTo(seasonTexts[next], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: prev >= 0 ? 0.45 : 0.3, ease: 'power3.out', overwrite: true })
}

$$('.seasons__steps > div').forEach((step, i) => {
  ScrollTrigger.create({
    trigger: step,
    start: i ? 'top 45%' : 'top 70%',
    end: 'bottom 45%',
    onToggle: (self) => self.isActive && showSeason(i),
  })
})
if (preview) showSeason(1)

/* ---------- цветок на дне свадьбы раскрывается ---------- */
const calBloom = $('.cal__bloom')
if (calBloom && !preview) {
  gsap.set(calBloom, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0, rotation: -120 })
  onceVisible($('.cal'), () => gsap.to(calBloom, { scale: 1, rotation: 0, duration: 1.4, delay: 0.3, ease: 'back.out(1.7)' }), '0px 0px -30% 0px')
}

/* ---------- хоровод вокруг отсчёта ---------- */
const orbit = $('.waltz__orbit')
const dancers = $$('img', orbit)
const spin = { a: 0.4, boost: 0, last: 0 }
function drawOrbit() {
  const W = orbit.clientWidth
  const H = orbit.clientHeight
  const size = dancers[0].offsetWidth
  dancers.forEach((el, i) => {
    const a = spin.a + (i / dancers.length) * Math.PI * 2
    const depth = Math.sin(a)
    const near = (depth + 1) / 2
    el.style.zIndex = depth > 0.05 ? 3 : 1
    el.style.opacity = (0.62 + 0.38 * near).toFixed(2)
    place(el, W / 2 + Math.cos(a) * W * 0.4 - size / 2, H / 2 + depth * H * 0.4 - size / 2, Math.sin(a * 2) * 14, 0.6 + 0.52 * near)
  })
}
drawOrbit()
addEventListener('scroll', () => {
  const y = Math.max(scrollY, document.body.scrollTop)
  spin.boost = Math.min(2.4, spin.boost + Math.abs(y - spin.last) / 260)
  spin.last = y
}, { passive: true, capture: true })
if (!preview) {
  loop(orbit, (t, dt) => {
    spin.a += dt * (0.32 + spin.boost)
    spin.boost *= 1 - Math.min(1, dt * 2.2)
    drawOrbit()
  })
}

/* ---------- окно оранжереи раскрывается ---------- */
const view = $('.window')
if (!preview) {
  gsap.fromTo(
    view,
    { clipPath: 'inset(24% 24% 0% 24% round 999px 999px 4px 4px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 4px 4px)', ease: 'none', scrollTrigger: { trigger: view, start: 'top 92%', end: 'top 30%', scrub: 0.5 } },
  )
  gsap.fromTo($('img', view), { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: view, start: 'top bottom', end: 'bottom 60%', scrub: 0.5 } })
  gsap.from($('figcaption', view), { autoAlpha: 0, y: 30, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: view, start: 'top 30%', once: true } })
}

/* ---------- лиана растёт, цветы на ней раскрываются ---------- */
if (!preview) {
  gsap.fromTo($('.vine'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.garden-path', start: 'top 75%', end: 'bottom 75%', scrub: 0.6 } })
  for (const li of $$('.day li')) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 74%', once: true } })
    tl.from($('img', li), { scale: 0, rotation: -140, duration: 1.1, ease: 'back.out(1.9)' }, 0)
    tl.from($$('time, h3, p', li), { autoAlpha: 0, x: 18, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.1)
  }
}

/* ---------- цвета сада выходят по одному, кружась ---------- */
const blooms = $$('.bloom img')
if (!preview) {
  gsap.from('.bloom', {
    y: 60,
    scale: 0.4,
    rotation: (i) => [-160, 150, -130, 170, -150][i],
    autoAlpha: 0,
    duration: 1.3,
    ease: 'back.out(1.4)',
    stagger: 0.13,
    scrollTrigger: { trigger: '.blooms', start: 'top 80%', once: true },
  })
  const swaying = blooms.map((img, i) => gsap.to(img, { rotation: i % 2 ? 9 : -9, duration: 2.4 + i * 0.25, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }))
  new IntersectionObserver(([e]) => swaying.forEach((t) => (e.isIntersecting ? t.play() : t.pause()))).observe($('.blooms'))
}

/* ---------- из семян вырастает цветок ---------- */
if (!preview) {
  gsap.fromTo($('.asks__seed img'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.asks__seed', start: 'top 92%', end: 'top 48%', scrub: 0.6 } })
}

/* ---------- ответ отправлен: лепестки сыплются ---------- */
document.addEventListener('rsvp:done', () => fx.rain(44))

/* ---------- сад в подвале поднимается и покачивается ---------- */
const garden = $$('.g')
if (!preview) {
  gsap.from(garden, { yPercent: 80, duration: 1.7, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: '.foot__garden', start: 'top 88%', once: true } })
  const wind = garden.map((el, i) => gsap.to(el, { rotation: `+=${i % 2 ? 3 : -3}`, duration: 2.6 + i * 0.22, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }))
  new IntersectionObserver(([e]) => wind.forEach((t) => (e.isIntersecting ? t.play() : t.pause()))).observe($('.foot__garden'))
}
