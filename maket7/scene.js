// Макет 7: кольцо настоящих золотых конфетти по нажатию закручивается вихрем, вспыхивает и собирается в имена.
// Дальше созвездие пары загорается звезда за звездой, а небо программы идёт от золотого заката к Млечному пути.
import { $, $$, dpr, low, preview, gate, onOpen, onceVisible, loop, start, wait, clamp } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { flakes, textPoints } from './flakes.js'
import { field } from './field.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const skip = document.documentElement.classList.contains('skip-cover')
const coverSlot = $('.cover .sky-slot')
const heroSlot = $('.hero .sky-slot')

// вспышка в момент, когда вихрь стягивается в точку
const flash = document.createElement('i')
flash.className = 'cover__flash'
flash.setAttribute('aria-hidden', 'true')
$('.cover__bg').after(flash)

/* ---------- блёстки ---------- */
const canvas = document.createElement('canvas')
canvas.className = 'sky'
;(skip ? heroSlot : coverSlot).append(canvas)

let engine = null
let assembled = false
const atlas = new Image()
atlas.src = '../assets/invite/art/m7-flakes.webp'

function place() {
  const box = canvas.parentElement.getBoundingClientRect()
  if (!box.width) return
  engine.resize(box.width, box.height, dpr)
  engine.ring.x = box.width / 2
  engine.ring.y = box.height * 0.4
  engine.ring.rx = Math.min(box.width * 0.4, 180)
  engine.ring.ry = engine.ring.rx * 0.46
}

const ready = new Promise((resolve) => {
  atlas.onload = resolve
  atlas.onerror = resolve
}).then(() => {
  if (!atlas.naturalWidth) return
  const phone = window.innerWidth < 700
  engine = flakes(canvas, atlas, low ? 1300 : phone ? 2600 : 3600)
  if (!engine) {
    canvas.remove()
    return
  }
  place()
  if (skip) engine.state.drift = 1
  loop(canvas, (time) => {
    engine.state.scroll = Math.max(window.scrollY, document.body.scrollTop)
    engine.draw(time)
  })
  let width = window.innerWidth
  window.addEventListener('resize', () => {
    if (window.innerWidth === width) return
    width = window.innerWidth
    place()
    if (assembled) engine.setTargets(textPoints($$('.hero__names span'), $('.hero')))
  })
})

/* ---------- открытие: вихрь, вспышка, имена из блёсток ---------- */
async function open() {
  await Promise.race([ready, wait(2500)])
  const names = $('.hero__names')
  await Promise.race([document.fonts?.load('400 64px Vetrino', names.textContent), wait(1500)])
  if (!engine) {
    await gsap.to('.cover', { autoAlpha: 0, duration: 0.8 })
    return
  }
  engine.setTargets(textPoints($$('span', names), $('.hero')))
  assembled = true
  const s = engine.state
  await new Promise((resolve) => {
    gsap
      .timeline()
      .to(['.cover__names', '.cover__date', '.cover__open'], { autoAlpha: 0, y: 18, duration: 0.45, ease: 'power2.in', stagger: 0.05 }, 0)
      .to('.cover__mono', { scale: 0.16, autoAlpha: 0, duration: 1.2, ease: 'power3.in' }, 0.35)
      .to(s, { vortex: 1, duration: 1.75, ease: 'power1.in' }, 0.05)
      .fromTo(flash, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1.1, duration: 0.45, ease: 'power3.in' }, 1.4)
      .to(flash, { opacity: 0, scale: 1.6, duration: 0.9, ease: 'power2.out' }, 1.85)
      .to('.cover__bg', { autoAlpha: 0, duration: 1.3, ease: 'power1.inOut' }, 1.8)
      .to(s, { text: 1, duration: 2.1, ease: 'none' }, 1.8)
      .add(() => {
        heroSlot.append(canvas)
        resolve()
      }, 3.7)
  })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open })

gsap.set('.hero__names', { autoAlpha: 0 })
gsap.set(['.hero__pre', '.hero__date'], { autoAlpha: 0, y: 18 })
onOpen(() => {
  gsap.to('.hero__names', { autoAlpha: 1, duration: 1.3, ease: 'power1.inOut' })
  gsap.fromTo('.hero__names', { backgroundPosition: '-260px 50%' }, { backgroundPosition: '260px 50%', duration: 4.2, ease: 'power1.inOut' })
  gsap.to(['.hero__pre', '.hero__date'], { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.2, delay: 0.6, ease: 'power3.out' })
  ready.then(() => engine && gsap.to(engine.state, { drift: 1, duration: 3.4, ease: 'power1.inOut', delay: 0.5 }))
})

/* ---------- заголовки выплывают из темноты ---------- */
if (!preview) {
  for (const title of $$('.title')) {
    if (title.closest('.stars, .evening')) continue
    gsap.set(title, { autoAlpha: 0, y: 26 })
    onceVisible(title, () => gsap.to(title, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out' }))
  }
  for (const list of $$('.velvets, .notes')) {
    const items = $$('li', list)
    gsap.set(items, { autoAlpha: 0, y: 30 })
    onceVisible(list, () => gsap.to(items, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }))
  }
}

/* ---------- дата: золотой блик проходит по буквам ---------- */
if (!preview) {
  const when = $('.when__date')
  gsap.set(when, { autoAlpha: 0, y: 30 })
  onceVisible(when, () => {
    gsap.to(when, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out' })
    gsap.fromTo(when, { backgroundPosition: '-260px 50%' }, { backgroundPosition: '260px 50%', duration: 3.6, ease: 'power1.inOut' })
  })
}

/* ---------- созвездие ---------- */
const SVG = 'http://www.w3.org/2000/svg'
const map = $('.stars__map')
const el = (tag, attrs, parent) => {
  const node = document.createElementNS(SVG, tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  parent?.append(node)
  return node
}
const POINTS = [[86, 476], [204, 392], [100, 276], [262, 218], [296, 96]]
const YEARS = ['2020', '2023', '2024', '2026', '2027']

const defs = el('defs', {}, map)
const glow = el('radialGradient', { id: 'glow' }, defs)
for (const [offset, color, opacity] of [['0', '#fffaf0', 1], ['0.18', '#ffe2a4', 0.75], ['0.5', '#f2c46a', 0.18], ['1', '#e0aa4c', 0]]) {
  el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, glow)
}
const cam = el('g', {}, map)
const SEGMENTS = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 3]]
const route = ([a, b]) => `M${POINTS[a].join(' ')} L${POINTS[b].join(' ')}`
const halos = SEGMENTS.slice(0, 4).map((segment) => el('path', { class: 'line-glow', d: route(segment) }, cam))
const lines = SEGMENTS.map((segment, i) => el('path', { class: i < 4 ? 'line' : 'line line--faint', d: route(segment) }, cam))
const lengths = SEGMENTS.map(([a, b]) => Math.hypot(POINTS[b][0] - POINTS[a][0], POINTS[b][1] - POINTS[a][1]))

const stars = POINTS.map(([x, y], i) => {
  const last = i === POINTS.length - 1
  const big = last ? 1.5 : 1
  const at = el('g', { transform: `translate(${x} ${y})` }, cam)
  const star = el('g', { class: 'star' }, at)
  el('circle', { r: 30 * big, fill: 'url(#glow)' }, star)
  el('path', { d: `M${-22 * big} 0 Q0 -1.3 ${22 * big} 0 Q0 1.3 ${-22 * big} 0Z M0 ${-22 * big} Q1.3 0 0 ${22 * big} Q-1.3 0 0 ${-22 * big}Z`, fill: '#fff4d4' }, star)
  el('circle', { r: 3.4 * big, fill: '#fffdf6' }, star)
  const label = el('text', { class: 'star__label', x: last ? -20 : 0, y: -28 * big }, star)
  label.textContent = last ? '3 июля 2027' : YEARS[i]
  return star
})

// искра, которая чертит линию от года к году
const sparks = SEGMENTS.slice(0, 4).map(() => {
  const spark = el('g', { class: 'spark' }, cam)
  el('circle', { r: 13, fill: 'url(#glow)' }, spark)
  el('circle', { r: 2, fill: '#fffdf6' }, spark)
  return spark
})

// камера и горящие годы: по ним же живёт золотое поле за картой
const view = { x: POINTS[0][0], y: POINTS[0][1], k: 2, lit: [false, false, false, false, false], overview: false }
field($('.stars__field'), $('.stars__stage'), POINTS, view)

const captions = $$('.stars__list li')
const milky = $('.stars__milky')

// камера: [прогресс, x, y, масштаб]; в конце отъезжает и показывает всё созвездие
const SHOTS = [
  [0, ...POINTS[0], 2], [0.15, ...POINTS[0], 2],
  [0.26, ...POINTS[1], 1.85], [0.33, ...POINTS[1], 1.85],
  [0.44, ...POINTS[2], 1.85], [0.51, ...POINTS[2], 1.85],
  [0.62, ...POINTS[3], 1.85], [0.67, ...POINTS[3], 1.85],
  [0.79, ...POINTS[4], 1.9], [0.85, ...POINTS[4], 1.9],
  [1, 195, 285, 0.9],
]
const LIT = [0.05, 0.25, 0.43, 0.61, 0.78]
const DRAW = [[0.16, 0.26], [0.34, 0.44], [0.52, 0.62], [0.68, 0.79], [0.57, 0.66]]
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function render(p) {
  let i = 0
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++
  const [p0, x0, y0, k0] = SHOTS[i]
  const [p1, x1, y1, k1] = SHOTS[i + 1]
  const t = ease(clamp((p - p0) / (p1 - p0 || 1), 0, 1))
  const x = x0 + (x1 - x0) * t
  const y = y0 + (y1 - y0) * t
  const k = k0 + (k1 - k0) * t
  cam.setAttribute('transform', `translate(${195 - k * x} ${320 - k * y}) scale(${k})`)
  milky.style.transform = `translate3d(${(195 - x) * 0.14}px, ${(320 - y) * 0.14}px, 0) scale(${1 + (k - 1) * 0.16})`
  Object.assign(view, { x, y, k, overview: p > 0.93 })
  const trace = (path, j, width) => {
    const [a, b] = DRAW[j]
    const drawn = clamp((p - a) / (b - a), 0, 1)
    path.style.strokeWidth = String(width / k)
    path.style.strokeDasharray = `${lengths[j]} ${lengths[j]}`
    path.style.strokeDashoffset = String(lengths[j] * (1 - drawn))
    path.style.visibility = drawn > 0 ? 'visible' : 'hidden'
    return drawn
  }
  lines.forEach((line, j) => {
    const drawn = trace(line, j, 1.2)
    if (j > 3) return
    trace(halos[j], j, 7)
    const [from, to] = SEGMENTS[j].map((n) => POINTS[n])
    sparks[j].setAttribute('transform', `translate(${from[0] + (to[0] - from[0]) * drawn} ${from[1] + (to[1] - from[1]) * drawn}) scale(${1 / Math.sqrt(k)})`)
    sparks[j].style.visibility = drawn > 0 && drawn < 1 ? 'visible' : 'hidden'
  })
  let current = -1
  stars.forEach((star, j) => {
    const lit = p >= LIT[j]
    star.classList.toggle('is-lit', lit)
    view.lit[j] = lit
    if (lit) current = j
  })
  stars.forEach((star, j) => star.classList.toggle('is-past', j < current))
  captions.forEach((li, j) => li.classList.toggle('is-on', j === current))
  map.classList.toggle('is-overview', p > 0.93)
}

scrolly($('.stars'), {
  stage: $('.stars__stage'),
  render,
  end: 0.9,
  onDone: () => map.classList.add('is-overview'),
})

/* ---------- вечер: каждое время своим кадром ---------- */
const scenes = $$('.evening__sky img')
const slots = $$('.evening__list li')
// кадры догружаются заранее, чтобы круг открывался уже с картинкой
onceVisible($('.evening'), () => scenes.forEach((img) => (img.loading = 'eager')), '0px 0px 120% 0px')
if (preview) {
  scenes[0].classList.add('is-on')
  slots.forEach((li) => li.classList.add('is-seen'))
} else {
  // первый кадр раскрывается вместе с заголовком, не дожидаясь первой карточки
  onceVisible($('.evening'), () => scenes[0].classList.add('is-on'), '0px 0px -28% 0px')
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = slots.indexOf(entry.target)
        entry.target.classList.add('is-seen')
        scenes.forEach((img, j) => img.classList.toggle('is-on', j <= index))
      }
    },
    { rootMargin: '-55% 0px -40% 0px' },
  )
  slots.forEach((li) => seen.observe(li))
}

/* ---------- дом под звёздами: падает звезда ---------- */
const house = $('.house')
if (!preview) {
  onceVisible(house, () => house.classList.add('is-lit'), '0px 0px -35% 0px')
  gsap.fromTo('.house img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: house, start: 'top bottom', end: 'center 45%', scrub: true } })
}

/* ---------- ответ гостя: зажигается его звезда ---------- */
document.addEventListener('rsvp:done', (e) => {
  const going = e.detail.going
  const born = $('.born')
  const star = $('.born__star')
  $('.born__name').textContent = $('#name').value.trim()
  $('.form-box .lead').hidden = true
  $('.rsvp__big').textContent = { yes: 'Ждём вас!', plus: 'Ждём вас вдвоём!', no: 'Будем скучать' }[going]
  const line = document.createElement('p')
  line.textContent = { yes: 'Зажгли звезду в вашу честь.', plus: 'Зажгли две звезды.', no: 'Ваша звезда всё равно будет светить.' }[going]
  $('.rsvp__big').after(line)
  const list = [star]
  if (going === 'plus') {
    const second = star.cloneNode()
    second.classList.add('born__star--pair')
    star.style.marginLeft = '-44px'
    born.append(second)
    list.push(second)
  }
  $('.rsvp__done').scrollIntoView({ block: 'center' })
  gsap.fromTo(list, { scale: 0, rotation: -90 }, { scale: (i) => (i || going === 'no' ? 0.7 : 1), rotation: 0, duration: 1.4, ease: 'elastic.out(1, 0.6)', delay: 0.35, stagger: 0.18 })
  for (let i = 0; i < 26; i++) {
    const flake = document.createElement('i')
    flake.className = 'born__flake'
    const cell = Math.floor(Math.random() * 48)
    flake.style.backgroundPosition = `${-(cell % 8) * 20}px ${-Math.floor(cell / 8) * 20}px`
    born.append(flake)
    const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.4
    const reach = 50 + Math.random() * 80
    gsap.fromTo(
      flake,
      { x: 0, y: 0, scale: 0.3, autoAlpha: 0 },
      {
        keyframes: [
          { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.7, scale: 1, autoAlpha: 1, rotation: Math.random() * 360, duration: 0.6, ease: 'power3.out' },
          { y: `+=${30 + Math.random() * 40}`, autoAlpha: 0, rotation: '+=180', duration: 1.1, ease: 'power1.in' },
        ],
        delay: 0.4,
        onComplete: () => flake.remove(),
      },
    )
  }
})
