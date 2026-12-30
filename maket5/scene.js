// Макет 5: камера уходит в траву, ромашка гадает по прокрутке, день записан нотами из цветов,
// одуванчик разлетается от дуновения.
import { $, $$, preview, low, clamp, gate, onOpen, onceVisible, loop, rng, start } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { petals } from '../assets/invite/petals.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const ART = '../assets/invite/art/'
const rand = rng(27)
const between = (a, b) => a + rand() * (b - a)

/* ---------- бабочка летит по плавной кривой и садится ---------- */
function flight(el, points, duration = 3.2) {
  const n = points.length - 1
  const spline = (t) => {
    const i = Math.min(n - 1, Math.floor(t * n))
    const k = t * n - i
    const p = (j) => points[clamp(j, 0, n)]
    return [0, 1].map((axis) => {
      const [a, b, c, d] = [p(i - 1)[axis], p(i)[axis], p(i + 1)[axis], p(i + 2)[axis]]
      return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k)
    })
  }
  const o = { t: 0 }
  el.classList.remove('is-resting')
  gsap.set(el, { autoAlpha: 1, x: points[0][0], y: points[0][1] })
  return gsap.to(o, {
    t: 1,
    duration,
    ease: 'sine.inOut',
    onUpdate: () => {
      const [x, y] = spline(o.t)
      const [ahead] = spline(Math.min(1, o.t + 0.02))
      const wobble = Math.sin(o.t * duration * 13) * 7 * (1 - o.t)
      gsap.set(el, { x, y: y + wobble, rotation: clamp((ahead - x) * 1.6, -26, 26) })
    },
    onComplete: () => {
      el.classList.add('is-resting')
      gsap.to(el, { y: '+=5', rotation: 8, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    },
  })
}

/* ---------- обложка: шаг в поле ---------- */
const cover = $('.cover')
gsap.set('.g--r, .n--grass-r, .n--front-r', { scaleX: -1 })
gsap.set('.g, .n', { transformOrigin: '50% 100%' })
if (!preview && !document.documentElement.classList.contains('skip-cover')) {
  for (const el of $$('.cover .g, .cover .n')) {
    gsap.to(el, { rotation: between(1.4, 3.4) * (rand() > 0.5 ? 1 : -1), duration: between(2.4, 3.8), ease: 'sine.inOut', yoyo: true, repeat: -1 })
  }
}

function walkIn() {
  gsap.killTweensOf('.cover .g, .cover .n')
  const away = (el, k) => {
    const r = el.getBoundingClientRect()
    return (r.left + r.width / 2 - innerWidth / 2) * k
  }
  const tl = gsap.timeline()
  tl.to('.cover__open', { autoAlpha: 0, y: 14, duration: 0.25, ease: 'power2.out' }, 0)
    .to('.cover__text', { y: -70, scale: 1.08, autoAlpha: 0, duration: 0.8, ease: 'power2.in' }, 0.1)
    .to('.cover__far', { scale: 1.42, transformOrigin: '50% 58%', duration: 2, ease: 'power2.in' }, 0.05)
    .to('.g--l', { xPercent: -60, scaleX: 1.8, scaleY: 1.8, duration: 1.5, ease: 'power2.in' }, 0.3)
    .to('.g--r', { xPercent: 60, scaleX: -1.8, scaleY: 1.8, duration: 1.5, ease: 'power2.in' }, 0.36)
    .to('.g--low', { yPercent: 70, scale: 1.6, duration: 1.4, ease: 'power2.in' }, 0.3)
  $$('.cover .n').forEach((el, i) => {
    const mirrored = el.classList.contains('n--grass-r') ? -1 : 1
    tl.to(el, {
      x: away(el, 1.5),
      y: innerHeight * between(0.16, 0.34),
      scaleX: 2.6 * mirrored,
      scaleY: 2.6,
      rotation: between(-24, 24),
      duration: 1.3,
      ease: 'power2.in',
    }, 0.05 + i * 0.035)
  })
  tl.call(intro, null, 1.35)
    .to(cover, { autoAlpha: 0, duration: 0.6, ease: 'power1.inOut' }, 1.4)
  return tl
}

/* ---------- первый экран ---------- */
const hero = $('.hero')
const heroFly = $('.fly--hero')
let introduced = false
gsap.set('.hero__names, .hero__date, .hero__place', { autoAlpha: 0, y: 34 })
gsap.set('.hero__grass--r', { scaleX: -1 })
gsap.set('.hero__grass', { yPercent: 40, autoAlpha: 0 })
gsap.set('.hero__bg', { scale: 1.24, transformOrigin: '50% 60%' })
gsap.set(heroFly, { autoAlpha: 0 })

function intro() {
  if (introduced) return
  introduced = true
  gsap.to('.hero__bg', { scale: 1, duration: 2.8, ease: 'power2.out' })
  gsap.to('.hero__grass', { yPercent: 0, autoAlpha: 1, duration: 1.6, ease: 'power3.out', stagger: 0.12 })
  gsap.to('.hero__names, .hero__date, .hero__place', { autoAlpha: 1, y: 0, duration: 1.2, delay: 0.25, stagger: 0.16, ease: 'power3.out' })
  if (preview) return
  for (const [i, grass] of $$('.hero__grass').entries()) {
    gsap.to(grass, { rotation: i ? -2.4 : 2.2, duration: 3.1 + i * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 })
  }
  const W = hero.clientWidth
  const H = hero.clientHeight
  // бабочка садится на колосок под именами
  flight(heroFly, [[-100, H * 0.7], [W * 0.36, H * 0.6], [W * 0.78, H * 0.48], [W * 0.34, H * 0.3], [W * 0.66, H * 0.3], [W * 0.56, H * 0.44]], 4.4).delay(0.9)
}

if (!preview) {
  const onHero = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
  gsap.to('.hero__bg', { yPercent: 14, ease: 'none', scrollTrigger: onHero })
  gsap.to('.hero__text', { y: -50, autoAlpha: 0.2, ease: 'none', scrollTrigger: { ...onHero } })
}

/* ---------- записи проявляются слева направо, абзацы всплывают ---------- */
for (const title of $$('.title, .hand')) {
  gsap.set(title, { clipPath: 'inset(-15% 100% -25% -5%)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-15% -5% -25% -5%)', duration: 1.4, ease: 'power1.inOut', clearProps: 'clipPath' }))
}
for (const p of $$('.sec > p, .wish__lead')) {
  gsap.set(p, { autoAlpha: 0, y: 20 })
  onceVisible(p, () => gsap.to(p, { autoAlpha: 1, y: 0, duration: 0.9, delay: 0.2, ease: 'power3.out' }))
}

/* ---------- фотографии гербария: снимок проявляется, ленты прижимают ---------- */
for (const print of $$('.print')) {
  const window_ = $('.print__window', print)
  const photo = $('img', window_)
  const tapes = $$('.tape', print)
  const caption = $('figcaption', print)
  const turn = print.classList.contains('print--puppy') ? 7 : -7
  gsap.set(print, { autoAlpha: 0, y: 90, rotation: `+=${turn}` })
  gsap.set(window_, { clipPath: 'inset(100% 0 0 0)' })
  gsap.set(photo, { scale: 1.34 })
  gsap.set(tapes, { scaleX: 0, autoAlpha: 0 })
  gsap.set(caption, { autoAlpha: 0, y: 18 })
  onceVisible(print, () => {
    gsap.timeline()
      .to(print, { autoAlpha: 1, y: 0, rotation: `-=${turn}`, duration: 0.95, ease: 'power3.out' }, 0)
      .to(window_, { clipPath: 'inset(0% 0 0 0)', duration: 0.95, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.08)
      .to(photo, { scale: 1, duration: 2, ease: 'power2.out' }, 0.08)
      .to(tapes, { scaleX: 1, autoAlpha: 0.9, duration: 0.35, stagger: 0.14, ease: 'back.out(2)' }, 0.75)
      .to(caption, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.6)
      .call(() => {
        const fly = $('.fly', print)
        if (!fly || preview) return
        const w = print.clientWidth
        // бабочка садится на угол фотографии со щенком
        flight(fly, [[80, -40], [-w * 0.35, 110], [-w * 0.62, 30], [-w * 0.2, -16], [0, 0]], 3.6)
      }, null, 1.4)
  }, '0px 0px -10% 0px')
}
gsap.set('.fly--puppy', { autoAlpha: 0 })

/* ---------- ромашка ---------- */
// ромашка собрана из целых лепестков настоящего цветка: [ширина, высота, длина лепестка] картинки в пикселях
const LEAF = { a: [188, 496, 468], b: [198, 511, 483], c: [181, 500, 472], d: [190, 564, 536], e: [174, 475, 447], f: [193, 443, 415], g: [181, 536, 508], h: [165, 506, 478] }
// [лепесток, угол (0 вправо, 90 вниз), кончик в долях цветка, зеркально]
const BACK = [['f', -72, 0.5], ['h', -36, 0.49], ['d', 2, 0.5], ['f', 35, 0.47, true], ['h', 74, 0.49, true], ['a', 108, 0.48], ['c', 143, 0.49], ['e', 181, 0.47], ['b', 216, 0.5], ['d', 253, 0.48, true]]
const FRONT = [['a', -90, 0.49], ['b', -55, 0.47], ['c', -23, 0.495], ['e', 9, 0.48], ['g', 41, 0.49], ['d', 75, 0.465], ['a', 106, 0.495, true], ['c', 139, 0.475, true], ['b', 171, 0.495], ['e', 204, 0.47, true], ['g', 237, 0.49]]
const ROOT = 0.12 // основания спрятаны под сердцевиной
const fortune = $('.fortune')
const flower = $('.daisy__flower')
const word = $('.fortune__word')
function petal([name, angle, tip, mirror], back) {
  const [w, h, len] = LEAF[name]
  const scale = (tip - ROOT) / len // доля цветка на пиксель картинки
  const a = (angle * Math.PI) / 180
  const mid = ROOT + (tip - ROOT) / 2
  const img = document.createElement('img')
  img.src = `${ART}m5-petal-${name}.webp`
  img.alt = ''
  img.draggable = false
  if (back) img.className = 'is-back'
  img.style.width = `${w * scale * 100}%`
  img.style.left = `${(0.5 + Math.cos(a) * mid - (w * scale) / 2) * 100}%`
  img.style.top = `${(0.5 + Math.sin(a) * mid - (h * scale) / 2) * 100}%`
  flower.append(img)
  gsap.set(img, { rotation: angle + 90, scaleX: mirror ? -1 : 1, transformOrigin: '50% 50%' })
  return { el: img, angle: (angle + 360) % 360 }
}
const petalImgs = [...BACK.map((p) => petal(p, true)), ...FRONT.map((p) => petal(p, false))]
const heart = document.createElement('img')
heart.src = `${ART}m5-daisy-heart.webp`
heart.alt = ''
heart.draggable = false
heart.className = 'daisy__heart'
flower.append(heart)
// обрываем по кругу, начиная с верхнего
const order = [...petalImgs].sort((a, b) => ((a.angle - 270 + 360) % 360) - ((b.angle - 270 + 360) % 360))
const total = order.length
let plucked = 0
let loved = false

function pluck({ el, angle }, wait = 0) {
  const a = (angle * Math.PI) / 180
  const size = flower.clientWidth
  gsap.timeline({ delay: wait })
    .to(el, { x: Math.cos(a) * 16, y: Math.sin(a) * 16, duration: 0.16, ease: 'power2.out' })
    .to(el, { x: Math.cos(a) * size * 0.24 + between(-30, 30), rotation: `+=${between(-130, 130)}`, duration: 1.7, ease: 'sine.out' })
    .to(el, { y: Math.sin(a) * size * 0.14 + size * between(0.7, 0.95), duration: 1.7, ease: 'power1.in' }, '<')
    .to(el, { autoAlpha: 0, duration: 0.5 }, '-=0.5')
}

function setPetals(count) {
  const next = clamp(count, plucked, total)
  if (next === plucked) return
  for (let i = plucked; i < next; i++) pluck(order[i], (i - plucked) * 0.09)
  plucked = next
  word.textContent = plucked === total ? 'Любит!' : plucked % 2 ? 'Любит…' : 'не любит…'
  gsap.fromTo(word, { scale: 0.86, autoAlpha: 0.2 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)' })
  if (plucked === total) love()
}

function love() {
  if (loved) return
  loved = true
  fortune.classList.add('is-loved')
  gsap.fromTo('.daisy__ring', { autoAlpha: 0, scale: 0.2, rotation: -90 }, { autoAlpha: 1, scale: 1, rotation: -18, duration: 1.3, delay: 0.5, ease: 'back.out(1.5)' })
  gsap.fromTo('.daisy__gem', { y: -46 }, { y: 0, duration: 0.6, delay: 1.5, ease: 'power3.in' })
  gsap.fromTo(flower, { scale: 1 }, { scale: 1.06, duration: 0.5, delay: 2.05, ease: 'sine.inOut', yoyo: true, repeat: 1 })
}

gsap.set('.daisy__ring', { autoAlpha: 0 })
const story = scrolly(fortune, {
  stage: $('.fortune__stage'),
  render: (p) => setPetals(Math.floor(p * total + 0.001)),
  end: 0.86,
  lead: 0.12,
})
$('.daisy').addEventListener('click', () => {
  if (loved) return
  setPetals(plucked + 1)
  if (plucked === total) story.complete()
})
if (!preview) {
  gsap.from('.daisy', { scale: 0.7, rotation: -50, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: fortune, start: 'top 70%', once: true } })
}

/* ---------- календарь: василёк распускается на дне свадьбы ---------- */
gsap.set('.cal__flower', { scale: 0, rotation: -140 })
onceVisible($('.cal'), () => gsap.to('.cal__flower', { scale: 1, rotation: 0, duration: 1.4, delay: 0.3, ease: 'back.out(1.6)' }), '0px 0px -30% 0px')

/* ---------- васильки ---------- */
if (!preview) {
  gsap.fromTo('.band > img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } })
}
gsap.set('.band__text > *', { autoAlpha: 0, y: 26 })
onceVisible($('.band'), () => gsap.to('.band__text > *', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.16, ease: 'power3.out' }), '0px 0px -45% 0px')

/* ---------- партитура: на каждый час дня своя строка, ноты из цветов ---------- */
const HEADS = ['m5-cornflower', 'm5-buttercup', 'm5-daisy']
const STEM = 30
const at = (i, n, shift = 0) => `calc(38px + (100% - 56px) * ${((i + 0.5) / n).toFixed(4)} + ${shift}px)`
let beat = 0

for (const bar of $$('.bar')) {
  const staff = $('.staff', bar)
  const clef = $('.clef', bar)
  const notes = bar.dataset.notes.split(',').map(Number)
  const values = bar.dataset.values.split(',')
  const count = notes.length
  const top = (pos) => 36 - pos * 4.5
  const groups = []
  const beams = []
  notes.forEach((pos, i) => {
    const value = values[i]
    const note = document.createElement('span')
    note.className = `note${value === 'h' || value === 'f' ? ' note--big' : ''}`
    note.style.left = at(i, count)
    note.style.top = `${top(pos)}px`
    const head = document.createElement('img')
    head.src = `${ART}${HEADS[beat++ % HEADS.length]}.webp`
    head.alt = ''
    note.append(head)
    let stem = null
    if (value !== 'f') {
      stem = document.createElement('span')
      stem.className = 'note__stem'
      note.append(stem)
    }
    // восьмые связываются парами общей чертой
    let down = pos >= 4
    if (value === 'e') {
      if (i % 2 === 0) down = (pos + notes[i + 1]) / 2 >= 4
      else down = groups[i - 1].down
    }
    if (down) note.classList.add('note--down')
    staff.append(note)
    groups.push({ note, stem, down, pos })
    if (value === 'e' && i % 2 === 1) {
      const a = groups[i - 1]
      const b = groups[i]
      const y = down ? Math.max(top(a.pos), top(b.pos)) + STEM : Math.min(top(a.pos), top(b.pos)) - STEM
      for (const g of [a, b]) g.stem.style.height = `${Math.abs(top(g.pos) - y)}px`
      const beam = document.createElement('span')
      beam.className = 'beam'
      beam.style.left = at(i - 1, count, down ? -10.5 : 9.5)
      beam.style.width = `calc((100% - 56px) / ${count} + 1.5px)`
      beam.style.top = `${down ? y - 4 : y}px`
      staff.append(beam)
      beams.push(beam)
    }
  })
  const heads = groups.map((g) => g.note)
  const stems = groups.map((g) => g.stem).filter(Boolean)
  gsap.set(heads, { autoAlpha: 0, y: -44, scale: 1.7, rotation: -60 })
  gsap.set(beams, { scaleX: 0 })
  gsap.set(clef, { clipPath: 'inset(100% 0 0 0)' })
  for (const g of groups) if (g.stem) gsap.set(g.stem, { scaleY: 0, transformOrigin: g.down ? '50% 0' : '50% 100%' })
  const texts = $$('.bar__tempo, .bar__what, .bar__more', bar)
  gsap.set(texts, { autoAlpha: 0, x: -14 })
  onceVisible(bar, () => {
    const step = count > 5 ? 0.09 : 0.16
    gsap.to(clef, { clipPath: 'inset(0% 0 0 0)', duration: 0.8, ease: 'power2.inOut', clearProps: 'clipPath' })
    gsap.to(heads, { autoAlpha: 1, y: 0, scale: 1, rotation: 0, duration: 0.65, delay: 0.35, stagger: step, ease: 'back.out(2.2)' })
    gsap.to(stems, { scaleY: 1, duration: 0.3, delay: 0.75, stagger: step, ease: 'power2.out' })
    gsap.to(beams, { scaleX: 1, duration: 0.3, delay: 0.9, stagger: step * 2, ease: 'power2.out' })
    gsap.to(texts, { autoAlpha: 1, x: 0, duration: 0.7, delay: 0.3, stagger: 0.12, ease: 'power3.out' })
  }, '0px 0px -22% 0px')
}

/* ---------- цвета луга и бирки ---------- */
gsap.set('.swatch img', { scale: 0, rotation: -100, transformOrigin: '50% 100%' })
onceVisible($('.swatches'), () => {
  gsap.to('.swatch img', { scale: 1, rotation: 0, duration: 1.2, stagger: 0.11, ease: 'back.out(1.5)' })
  if (!preview) gsap.to('.swatch img', { rotation: 6, duration: 2.2, delay: 1.8, stagger: { each: 0.3, repeat: -1, yoyo: true }, ease: 'sine.inOut' })
})
$$('.tags li').forEach((li, i) => {
  gsap.set(li, { autoAlpha: 0, x: i % 2 ? 90 : -90, rotation: i % 2 ? 9 : -9 })
  onceVisible(li, () => gsap.to(li, { autoAlpha: 1, x: 0, rotation: 0, duration: 1.3, ease: 'elastic.out(1, 0.62)' }), '0px 0px -12% 0px')
})

/* ---------- одуванчик ---------- */
function dandelion(canvas) {
  const ctx = canvas.getContext('2d')
  const image = (name) => Object.assign(new Image(), { src: `${ART}${name}.webp` })
  const side = image('m5-seed')
  const face = image('m5-seed-top')
  const stem = image('m5-stem')
  const crown = image('m5-seedhead')
  const count = low ? 130 : 190
  const seeds = Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(1 - y * y)
    const a = i * Math.PI * (3 - Math.sqrt(5))
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, size: between(0.88, 1.1), jitter: between(-0.14, 0.14), free: false }
  }).sort((a, b) => a.z - b.z)
  // сперва улетают те, что ближе к ветру (справа сверху)
  const queue = [...seeds].sort((a, b) => (b.x - b.y * 0.5 + b.jitter * 4) - (a.x - a.y * 0.5 + a.jitter * 4))
  let released = 0
  let W = 0
  let H = 0
  let R = 0
  let cx = 0
  let cy = 0

  const resize = () => {
    const k = Math.min(window.devicePixelRatio || 1, 2)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.round(W * k)
    canvas.height = Math.round(H * k)
    ctx.setTransform(k, 0, 0, k, 0, 0)
    cx = W * 0.5
    cy = H * 0.52
    R = Math.min(W * 0.3, H * 0.24)
    draw(0, 0)
  }

  const sprite = (img, x, y, turn, w, h, ax, ay, alpha) => {
    if (!img.naturalWidth) return
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.drawImage(img, -w * ax, -h * ay, w, h)
    ctx.restore()
  }

  function draw(t, dt) {
    if (!W) return
    ctx.clearRect(0, 0, W, H)
    const sway = Math.sin(t * 0.9) * 0.022 + Math.sin(t * 2.3) * 0.006
    const headX = cx + Math.sin(sway) * (H - cy)
    if (stem.naturalWidth) {
      const k = (H - cy) / stem.naturalHeight
      ctx.save()
      ctx.translate(cx, H)
      ctx.rotate(sway)
      ctx.drawImage(stem, -stem.naturalWidth * k * 0.6, -(H - cy), stem.naturalWidth * k, stem.naturalHeight * k)
      ctx.restore()
    }
    // голое донце: его видно, когда семена улетели
    if (crown.naturalWidth) ctx.drawImage(crown, headX - R * 0.1, cy - R * 0.1, R * 0.2, R * 0.2)
    const h = R * 0.66
    for (const s of seeds) {
      if (!s.free) {
        const d = Math.hypot(s.x, s.y)
        const alpha = 0.34 + 0.62 * ((s.z + 1) / 2)
        if (d < 0.42 && s.z > 0) {
          sprite(face, headX + s.x * R, cy + s.y * R, s.jitter * 9 + sway, R * 0.42 * s.size, R * 0.31 * s.size, 0.5, 0.5, alpha)
        } else {
          const turn = Math.atan2(s.y, s.x) + Math.PI / 2 + s.jitter + sway
          const len = h * s.size * (0.6 + 0.4 * Math.min(1, d))
          sprite(side, headX + s.x * R * 0.84, cy + s.y * R * 0.84, turn, h * 0.75 * s.size, len, 0.53, 0.44, alpha)
        }
      } else if (s.alpha > 0) {
        if (s.wait > 0) {
          s.wait -= dt
          sprite(side, s.px, s.py, s.turn, h * 0.75 * s.size, h * s.size, 0.53, 0.44, s.alpha)
          continue
        }
        s.age += dt
        s.vx += (s.wind + Math.sin(s.age * s.sway + s.jitter * 30) * 34 - s.vx) * dt * 0.8
        s.vy += (s.lift + Math.cos(s.age * s.sway * 0.7) * 22 - s.vy) * dt * 0.8
        s.px += s.vx * dt
        s.py += s.vy * dt
        // в полёте семечко разворачивается зонтиком вверх
        s.turn += (Math.atan2(Math.sin(-s.turn), Math.cos(-s.turn))) * dt * 1.1
        if (s.px > W + 40 || s.py < -60) s.alpha = 0
        else if (s.age > 3.5) s.alpha -= dt * 0.35
        // у краёв холста семя тает, а не обрезается
        const edge = clamp(s.py / 90, 0, 1) * clamp((W - s.px) / 60, 0, 1)
        sprite(side, s.px, s.py, s.turn, h * 0.75 * s.size, h * s.size, 0.53, 0.44, clamp(s.alpha, 0, 1) * edge)
      }
    }
  }

  function release(n) {
    const until = Math.min(queue.length, n)
    for (let i = released; i < until; i++) {
      const s = queue[i]
      const turn = Math.atan2(s.y, s.x) + Math.PI / 2 + s.jitter
      Object.assign(s, {
        free: true,
        px: cx + s.x * R * 0.84,
        py: cy + s.y * R * 0.84,
        turn,
        vx: s.x * 60,
        vy: s.y * 40 - 20,
        wind: between(36, 120),
        lift: between(-86, -18),
        sway: between(1.2, 2.8),
        wait: (i - released) * between(0.004, 0.009),
        age: 0,
        alpha: 0.95,
      })
    }
    released = Math.max(released, until)
  }

  for (const img of [side, face, stem, crown]) img.addEventListener('load', () => draw(0, 0))
  new ResizeObserver(resize).observe(canvas)
  loop(canvas, draw)
  return { release, all: () => release(queue.length), share: (p) => release(Math.round(queue.length * p)) }
}

const wish = $('.wish')
const puff = dandelion($('.dandelion'))
let blown = false
function blow() {
  if (blown) return
  blown = true
  puff.all()
  wish.classList.add('is-blown')
}
$('.wish__blow').addEventListener('click', blow)
$('.dandelion').addEventListener('click', blow)
if (!preview) {
  ScrollTrigger.create({
    trigger: wish,
    start: 'top 45%',
    end: 'bottom top',
    onUpdate: (self) => {
      if (blown) return
      // лёгкий ветерок срывает несколько семян, а если гость листает дальше, желание улетает само
      if (self.progress > 0.14) puff.share(0.07)
      if (self.progress > 0.5) blow()
    },
  })
}

/* ---------- ответ отправлен: сверху летят цветы ---------- */
const sky = document.createElement('canvas')
sky.className = 'fx'
sky.setAttribute('aria-hidden', 'true')
document.body.append(sky)
const shower = petals(sky, { sprites: ['m5-cornflower', 'm5-buttercup', 'm5-daisy', 'm5-petal-a', 'm5-petal-e'].map((n) => `${ART}${n}.webp`), near: [`${ART}m5-cornflower.webp`, `${ART}m5-daisy.webp`] })
document.addEventListener('rsvp:done', () => shower.rain(46))

/* ---------- подвал ---------- */
gsap.set('.foot__grass', { yPercent: 45 })
onceVisible($('.foot__field'), () => {
  gsap.to('.foot__grass', { yPercent: 0, duration: 1.8, ease: 'power3.out' })
  if (!preview) gsap.to('.foot__grass', { rotation: 2.4, duration: 3.2, delay: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
}, '0px 0px -35% 0px')
if (!preview) {
  gsap.fromTo('.foot__photo', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.foot__field', start: 'top bottom', end: 'bottom bottom', scrub: true } })
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: walkIn })
onOpen(intro)
