// Макет 13: стена из майоликовой плитки переворачивается в фото пары, дальше день идёт по долькам лимона.
import { $, $$, start, gate, onOpen, onceVisible, clamp, lerp, preview, loop, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { arcGallery } from '../assets/invite/arc.js'
import { has3d } from '../assets/invite/three/kit.js'
import { buildLemon } from './lemon.js'

const gsap = window.gsap
start()

// альбом листается по дуге, как веер открыток
arcGallery($('.story'), { label: 'Фото с озера' })

/* ---------- плиточная стена ---------- */
const mosaic = $('.mosaic')
const PHOTO = { src: '../assets/invite/photos/m13-hero.webp', w: 1100, h: 1650 }
let tiles = []
let diagonals = 0

function build() {
  if (!document.contains(mosaic)) return
  const hero = $('.hero').getBoundingClientRect()
  const W = mosaic.clientWidth
  const H = mosaic.clientHeight
  const size = hero.width / 3
  const startX = hero.left - Math.ceil(hero.left / size) * size
  const rows = Math.ceil(H / size)
  const cols = Math.ceil((W - startX) / size)
  // кадрирование как у фото первого экрана (object-fit: cover по центру)
  const k = Math.max(hero.width / PHOTO.w, hero.height / PHOTO.h)
  const dw = PHOTO.w * k
  const dh = PHOTO.h * k
  const ox = (hero.width - dw) / 2
  const oy = (hero.height - dh) / 2
  const frag = document.createDocumentFragment()
  tiles = []
  let first = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * size
      const y = r * size
      const inside = x > hero.left - 2 && x + size < hero.left + hero.width + 2
      if (inside && !first) first = c
      const tile = document.createElement('div')
      tile.className = 'tile'
      Object.assign(tile.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` })
      const turn = document.createElement('div')
      turn.className = 'tile__in'
      const front = document.createElement('div')
      front.className = 'tile__face tile__face--front'
      turn.append(front)
      let back = null
      if (inside) {
        back = document.createElement('div')
        back.className = 'tile__face tile__face--back'
        // грань чуть шире плитки, чтобы между кусками фото не было щелей
        Object.assign(back.style, {
          inset: '-0.5px',
          backgroundImage: `url(${PHOTO.src})`,
          backgroundSize: `${dw}px ${dh}px`,
          backgroundPosition: `${ox - (x - hero.left) + 0.5}px ${oy - y + 0.5}px`,
        })
        turn.append(back)
      }
      tile.append(turn)
      frag.append(tile)
      tiles.push({ el: tile, turn, front, back, col: c, row: r })
    }
  }
  diagonals = 0
  for (const t of tiles) {
    if (!t.back) continue
    t.order = t.col - first + (rows - 1 - t.row)
    diagonals = Math.max(diagonals, t.order)
  }
  mosaic.textContent = ''
  mosaic.append(frag)
}
build()
let resizeTimer = 0
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => { if (!opening) build() }, 150)
})

// на половине оборота меняем видимую сторону (Safari не всегда прячет изнанку сам)
function half(t) {
  const past = gsap.getProperty(t.turn, 'rotationY') > 90
  t.front.style.visibility = past ? 'hidden' : 'visible'
  t.back.style.visibility = past ? 'visible' : 'hidden'
}

let opening = false
if (!preview && document.contains(mosaic)) {
  gsap.from('.cover__card', { y: 40, autoAlpha: 0, duration: 1.1, ease: 'power3.out', delay: 0.25 })
  gsap.set(['.hero__names', '.hero__label'], { autoAlpha: 0, y: 26 })
}

gate({
  cover: $('.cover'),
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    opening = true
    const tl = gsap.timeline({ onComplete: done })
    tl.to('.cover__card', { autoAlpha: 0, y: 30, scale: 0.94, duration: 0.4, ease: 'power2.in' }, 0)
    for (const t of tiles) {
      if (!t.back) continue
      const at = 0.2 + t.order * 0.09
      tl.to(t.turn, { rotationY: 180, duration: 0.85, ease: 'power2.inOut', onUpdate: () => half(t) }, at)
      tl.to(t.turn, { z: 70, duration: 0.42, ease: 'sine.inOut', yoyo: true, repeat: 1 }, at)
    }
    const rest = tiles.filter((t) => !t.back).map((t) => t.el)
    if (rest.length) tl.to(rest, { opacity: 0, duration: 0.7, ease: 'sine.inOut' }, 0.6)
    tl.to({}, { duration: 0.45 }, 0.2 + diagonals * 0.09 + 0.85)
  }),
})

onOpen(() => {
  if (preview) return
  gsap.to('.hero__names', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', delay: 0.15 })
  gsap.to('.hero__label', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', delay: 0.4 })
})

/* ---------- день по долькам ---------- */
// углы долек на фото (по часовой от «трёх часов»), в порядке дня: первая смотрит вверх
const SEGMENTS = [[234, 273.5], [273.5, 317], [317, 359], [359, 394.5], [34.5, 68], [68, 101], [101, 145], [145, 189], [189, 234]]
const CORE = [50.46, 52.87]
const section = $('.wheel')
const spin = $('.lemon__spin')
const info = $('.wheel__info')
const counter = $('[data-n]')
const rad = (a) => (a * Math.PI) / 180
const items = $$('.wheel__list li').map((li) => ({
  time: li.querySelector('time').textContent,
  name: li.querySelector('h3').textContent,
  text: li.querySelector('p').textContent,
}))

const mids = SEGMENTS.map(([a, b]) => (a + b) / 2)
const rots = [270 - mids[0]]
for (let i = 1; i < mids.length; i++) rots.push(rots[i - 1] - ((mids[i] - mids[i - 1] + 360) % 360))

const wedges = SEGMENTS.map(([a, b], i) => {
  const points = [`${CORE[0]}% ${CORE[1]}%`]
  const from = a - 0.4
  const to = b + 0.4
  for (let s = 0; s <= 4; s++) {
    const t = rad(from + ((to - from) * s) / 4)
    points.push(`${(CORE[0] + Math.cos(t) * 90).toFixed(2)}% ${(CORE[1] + Math.sin(t) * 90).toFixed(2)}%`)
  }
  const el = document.createElement('div')
  el.className = 'wedge'
  el.style.clipPath = `polygon(${points.join(',')})`
  el.dataset.shift = `${(Math.cos(rad(mids[i])) * 6).toFixed(2)}% ${(Math.sin(rad(mids[i])) * 6).toFixed(2)}%`
  spin.append(el)
  return el
})

// вместо плоского круга тарелка с лимоном в 3D; без WebGL остаётся прежний круг
let lemon3d = null
const turns = [mids[0] - 90]
for (let i = 1; i < mids.length; i++) turns.push(turns[i - 1] + ((mids[i] - mids[i - 1] + 360) % 360))
if (has3d && !preview) {
  const box = $('.lemon')
  box.classList.add('has-3d')
  lemon3d = buildLemon(box, SEGMENTS)
}

let current = -1
function setActive(i) {
  current = i
  wedges.forEach((w, j) => {
    w.classList.toggle('is-on', j === i)
    w.style.translate = j === i ? w.dataset.shift : 'none'
  })
  const item = items[i]
  info.children[0].textContent = item.time
  info.children[1].textContent = item.name
  info.children[2].textContent = item.text
  info.classList.remove('is-new')
  void info.offsetWidth
  info.classList.add('is-new')
  counter.textContent = String(i + 1)
}

const smooth = (t) => t * t * (3 - 2 * t)
function turn(p) {
  // в 3D сначала дольки сходятся в ломтик, потом начинается день
  const from = lemon3d ? 0.09 : 0
  const x = clamp((p - from) / (0.93 - from), 0, 1) * (SEGMENTS.length - 1)
  const k = Math.min(SEGMENTS.length - 2, Math.floor(x))
  const e = smooth(clamp((x - k - 0.28) / 0.44, 0, 1))
  spin.style.transform = `rotate(${lerp(rots[k], rots[k + 1], e).toFixed(2)}deg)`
  const active = e < 0.5 ? k : k + 1
  if (active !== current) setActive(active)
  if (lemon3d) {
    const gather = smooth(clamp(p / 0.085, 0, 1))
    lemon3d({ angle: rad(lerp(turns[k], turns[k + 1], e)), active: gather > 0.97 ? active : -1, gather })
  }
}

if (!preview) section.classList.add('is-live')
scrolly(section, {
  stage: $('.wheel__stage'),
  end: 0.95,
  lead: 0.15,
  render: turn,
})
// когда блок ушёл за экран и стал списком, ломтик снова целый
if (lemon3d) {
  const rest = new MutationObserver(() => {
    if (!section.classList.contains('is-static')) return
    rest.disconnect()
    lemon3d({ angle: rad(turns[0]), active: -1, gather: 1 })
  })
  rest.observe(section, { attributes: true, attributeFilter: ['class'] })
}

/* ---------- дерево: картинка едет медленнее страницы ---------- */
const tree = $('.tree')
const treeImg = $('img', tree)
loop(tree, () => {
  const r = tree.getBoundingClientRect()
  const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1)
  treeImg.style.transform = `translate3d(0, ${(-(1 - p) * 13).toFixed(2)}%, 0)`
})

/* ---------- долька в календаре и плитки в подвале ---------- */
for (const [el, margin] of [[$('.cal'), '-22%'], [$('.band'), '-6%']]) {
  onceVisible(el, () => el.classList.add('is-in'), `0px 0px ${margin} 0px`)
}

/* ---------- ответ: плитки переворачиваются, за ними озеро ---------- */
const DRINKS = {
  limoncello: 'Лимончелло уже в холодильнике.',
  wine: 'Бокал вина ждёт вас на террасе.',
  lemonade: 'Сделаем лимонад из своих лимонов.',
}
document.addEventListener('rsvp:done', (event) => {
  const done = $('.reply .rsvp__done')
  const name = $('#name').value.trim()
  const drink = $('input[name="drink"]:checked')
  const coming = event.detail.going !== 'no'
  $('.rsvp__big', done).textContent = coming ? `${name}, до встречи на причале!` : `${name}, будем скучать!`
  $('.rsvp__drink', done).textContent = coming && drink ? DRINKS[drink.value] : ''
  if (preview) return
  const frame = $('.reveal-tiles', done)
  const tiles = []
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tile = document.createElement('i')
      tile.style.left = `${c * 25}%`
      tile.style.top = `${r * 33.33}%`
      frame.append(tile)
      tiles.push({ el: tile, order: c + r })
    }
  }
  const words = $$('p', done)
  gsap.set(words, { autoAlpha: 0, y: 14 })
  const tl = gsap.timeline({ onComplete: () => tiles.forEach((t) => t.el.remove()) })
  for (const t of tiles) tl.to(t.el, { rotationY: 92, duration: 0.75, ease: 'power2.in' }, 0.35 + t.order * 0.13)
  tl.to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 1.15)
})

fonts([['400 40px "Yeseva One"', 'Лера Антон июня'], ['400 17px Onest', 'озеро']]).then(() => window.ScrollTrigger?.refresh())
