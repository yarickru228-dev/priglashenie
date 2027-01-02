// Макет 15: поднимается шторка иллюминатора, камера вылетает в небо; дальше самолёт летит по старой карте.
import { $, $$, start, gate, clamp, lerp, preview, rng, onceVisible, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { buildRoute, paperPlane } from './flight.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
const root = document.documentElement
const skip = root.classList.contains('skip-cover')
start()

/* ---------- обложка: шторка и вылет в небо ---------- */
const cover = $('.cover')
const zoom = $('.win__zoom')
const fabric = $('.win__fabric')
const drop = $('.win__drop')
const sky = $('.hero__sky')
const HERO = ['.hero__kicker', '.hero__names', '.hero__date', '.hero__sub']
// какой кусок фотографии иллюминатора стал небом первого экрана, в долях
const CROP = { x: 0.37083, y: 0.19688, w: 0.4125 }

if (!skip && document.contains(cover)) {
  gsap.set(fabric, { scaleY: 0.965 })
  gsap.set(drop, { yPercent: -3.5 })
  if (!preview) {
    gsap.set(HERO, { autoAlpha: 0, y: 20 })
    gsap.from(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 16, duration: 1.1, ease: 'power3.out', delay: 0.3, stagger: 0.15 })
  }
}

// приближаем окно так, чтобы кусок неба в стекле лёг точно на небо первого экрана
function landing() {
  const box = zoom.getBoundingClientRect()
  const hero = sky.getBoundingClientRect()
  const nw = sky.naturalWidth || 900
  const nh = sky.naturalHeight || 1418
  const scale = Math.max(hero.width / nw, hero.height / nh)
  const dx = hero.left + (hero.width - nw * scale) / 2
  const dy = hero.top + (hero.height - nh * scale) / 2
  const k = (nw * scale) / (CROP.w * box.width)
  return { x: dx - box.left - k * CROP.x * box.width, y: dy - box.top - k * CROP.y * box.height, scale: k }
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    const to = landing()
    const tl = gsap.timeline({ onComplete: done })
    tl.to(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.in' }, 0)
    // настоящая шторка сначала чуть поддаётся вниз, потом уходит вверх
    tl.to(fabric, { scaleY: 0.98, duration: 0.18, ease: 'power1.in' }, 0.05)
    tl.to(drop, { yPercent: -2, duration: 0.18, ease: 'power1.in' }, 0.05)
    tl.to(fabric, { scaleY: 0.045, duration: 1.15, ease: 'power3.inOut' }, 0.23)
    tl.to(drop, { yPercent: -95.5, duration: 1.15, ease: 'power3.inOut' }, 0.23)
    tl.to('.win__edge', { opacity: 0.2, duration: 0.8 }, 0.4)
    tl.to(zoom, { ...to, duration: 1.4, ease: 'power3.inOut' }, 1.35)
    tl.to(cover, { autoAlpha: 0, duration: 0.55, ease: 'sine.inOut' }, 2.5)
    tl.to(HERO, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.09 }, 2.55)
  }),
})

/* ---------- маршрут по карте ---------- */
const route = $('.route')
const map = $('.map')
const world = $('.map__world')
const reveal = $('.map__reveal')
const plane = $('.map__plane')
const shadow = $('.map__shadow')
const pins = $$('.map__pin')
const info = $('.route__info')
const stops = $$('.route__list li').map((li) => ({
  year: li.querySelector('time').textContent,
  city: li.querySelector('h3').textContent,
  text: li.querySelector('p').textContent,
}))

const P = [[279, 108], [888, 355], [496, 1070], [503, 386]]
const C = [[583, 61], [860, 760], [250, 700]]
const point = (i, t) => {
  const u = 1 - t
  return [u * u * P[i][0] + 2 * u * t * C[i][0] + t * t * P[i + 1][0], u * u * P[i][1] + 2 * u * t * C[i][1] + t * t * P[i + 1][1]]
}
const tangent = (i, t) => {
  const u = 1 - t
  const x = 2 * u * (C[i][0] - P[i][0]) + 2 * t * (P[i + 1][0] - C[i][0])
  const y = 2 * u * (C[i][1] - P[i][1]) + 2 * t * (P[i + 1][1] - C[i][1])
  return (Math.atan2(y, x) * 180) / Math.PI
}
// длины дуг, чтобы самолёт летел ровно, а пунктир рисовался вместе с ним
const legs = [0, 1, 2].map((i) => {
  const table = [0]
  let prev = point(i, 0)
  for (let k = 1; k <= 60; k++) {
    const next = point(i, k / 60)
    table.push(table[k - 1] + Math.hypot(next[0] - prev[0], next[1] - prev[1]))
    prev = next
  }
  return { table, length: table[60] }
})
const total = legs.reduce((s, l) => s + l.length, 0)
const along = (i, e) => {
  const { table, length } = legs[i]
  const s = e * length
  let k = 1
  while (k < 60 && table[k] < s) k++
  const span = table[k] - table[k - 1] || 1
  return (k - 1 + clamp((s - table[k - 1]) / span, 0, 1)) / 60
}
// кратчайший поворот между двумя углами
const turn = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t
const smooth = (t) => t * t * (3 - 2 * t)

// где на прокрутке идёт каждый перелёт
const FLY = [[0.06, 0.28], [0.34, 0.56], [0.62, 0.82]]

let W = 0
let H = 0
let PW = 0
let PH = 0
function measure() {
  W = map.clientWidth
  H = map.clientHeight
  PW = plane.offsetWidth
  PH = PW * (257 / 320)
}

let shown = -1
function caption(i) {
  if (i === shown) return
  shown = i
  info.children[0].textContent = stops[i].year
  info.children[1].textContent = stops[i].city
  info.children[2].textContent = stops[i].text
  info.classList.remove('is-new')
  void info.offsetWidth
  info.classList.add('is-new')
}

// вместо плоской картинки 3D: карта на столе и самолёт над ней; без WebGL остаётся прежняя сцена
let air = null
if (has3d && !preview) {
  map.classList.add('has-3d')
  air = buildRoute(map, {
    pins: [['2021', false], ['2023', false], ['2025', false], ['свадьба', true]].map(([text, home], k) => ({ x: P[k][0], y: P[k][1], text, home })),
    point,
    along,
    lengths: legs.map((l) => l.length),
  })
}

let last = 0
function render(p) {
  last = p
  if (!air) {
    if (!W) measure()
    if (!W) return
  }
  let i = 0
  while (i < 2 && p >= FLY[i + 1][0]) i++
  const [from, to] = FLY[i]
  const e = smooth(clamp((p - from) / (to - from), 0, 1))
  const t = along(i, e)
  const [x, y] = point(i, t)
  // на стоянке самолёт плавно разворачивается к следующему перелёту
  let heading = tangent(i, t)
  if (i < 2 && p > to) heading = turn(tangent(i, 1), tangent(i + 1, 0), smooth(clamp((p - to) / (FLY[i + 1][0] - to), 0, 1)))

  const drawn = legs.slice(0, i).reduce((s, l) => s + l.length, 0) + legs[i].length * e
  const alt = Math.sin(Math.PI * e)
  const over = smooth(clamp((p - 0.86) / 0.11, 0, 1))
  const reached = e > 0.94 ? i + 1 : i
  caption(e > 0.6 ? i + 1 : i)
  if (air) {
    // крен в повороте и тангаж на взлёте и посадке
    const bend = turn(tangent(i, Math.max(0, t - 0.04)), tangent(i, Math.min(1, t + 0.04)), 1) - tangent(i, Math.max(0, t - 0.04))
    const climb = Math.cos(Math.PI * e) * Math.sin(Math.PI * Math.min(1, e * 1.0)) * 0.5
    air({ x, y, heading, roll: clamp(bend * 0.035, -0.6, 0.6) * alt, climb, alt, over, drawn, reached })
    return
  }
  reveal.style.strokeDashoffset = (1000 * (1 - drawn / total)).toFixed(1)
  const s = lerp(2 - 0.7 * alt, 1, over)
  const fx = lerp(x, 550, over)
  const fy = lerp(y, 625, over)
  const base = W / 1100
  const tx = clamp(W / 2 - fx * base * s, W - s * W, 0)
  const ty = clamp(H / 2 - fy * base * s, H - s * H, 0)
  world.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${s.toFixed(4)})`

  const px = tx + x * base * s
  const py = ty + y * base * s
  const spin = heading + 43 // нос на снимке смотрит вверх и вправо
  plane.style.transform = `translate3d(${(px - PW / 2).toFixed(1)}px, ${(py - PH / 2).toFixed(1)}px, 0) rotate(${spin.toFixed(2)}deg) scale(${(1 + alt * 0.26 - over * 0.3).toFixed(3)})`
  shadow.style.transform = `translate3d(${(px - PW * 0.575 + 5 + alt * 16).toFixed(1)}px, ${(py - PH * 0.6 + 9 + alt * 26).toFixed(1)}px, 0) rotate(${spin.toFixed(2)}deg) scale(${(1 - over * 0.3).toFixed(3)})`
  shadow.style.opacity = (1 - alt * 0.45).toFixed(2)

  pins.forEach((pin, k) => pin.classList.toggle('is-on', k <= reached))
}

if (!preview) route.classList.add('is-live')
scrolly(route, { stage: $('.route__stage'), end: 0.96, lead: 0.12, render })
window.addEventListener('resize', () => {
  measure()
  render(last)
})
// в свёрнутом виде блок меняет высоту карты, самолёт надо поставить заново
new ResizeObserver(() => {
  measure()
  render(last)
}).observe(map)

/* ---------- вид с высоты ---------- */
if (!preview) {
  gsap.fromTo('.seat__glass img', { scale: 1.7 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.seat__win', start: 'top 88%', end: 'center 40%', scrub: 0.5 } })
}

/* ---------- табло вылета ---------- */
const CHARS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789'
const flaps = []
const random = rng(15)
$$('.flaps tbody tr').forEach((row, r) => {
  let col = 0
  for (const td of row.children) {
    const text = td.textContent
    td.setAttribute('aria-label', text)
    td.textContent = ''
    for (const ch of text) {
      const span = document.createElement('span')
      span.className = 'flap'
      span.setAttribute('aria-hidden', 'true')
      span.textContent = preview ? ch : ''
      td.append(span)
      flaps.push({ span, ch, at: r * 130 + col * 38, n: 5 + Math.floor(random() * 6), i: 0 })
      col++
    }
  }
})

function flip() {
  const t0 = performance.now()
  const step = (now) => {
    let left = 0
    for (const f of flaps) {
      if (f.i > f.n) continue
      left++
      if (now - t0 < f.at + f.i * 85) continue
      const final = f.i === f.n || f.ch === ' '
      f.span.textContent = final ? f.ch : CHARS[Math.floor(random() * CHARS.length)]
      f.i = final ? f.n + 1 : f.i + 1
      f.span.classList.remove('is-flip')
      if (f.ch !== ' ') {
        void f.span.offsetWidth
        f.span.classList.add('is-flip')
      }
    }
    if (left) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
if (!preview) onceVisible($('.flaps'), flip, '0px 0px -18% 0px')

/* ---------- корешок талона отрывается ---------- */
const ticket = $('.ticket')
if (preview) ticket.classList.add('is-torn')
else onceVisible(ticket, () => setTimeout(() => ticket.classList.add('is-torn'), 900), '0px 0px -30% 0px')

/* ---------- отсчёт на перекидном табло ---------- */
const count = $('.when__count')
for (const cell of $$('[data-unit]', count)) {
  const num = cell.querySelector('[data-num]')
  const tiles = document.createElement('div')
  tiles.className = 'tiles'
  tiles.setAttribute('aria-hidden', 'true')
  num.before(tiles)
  num.classList.add('vh')
  const draw = (flipped) => {
    const text = num.textContent
    while (tiles.children.length < text.length) tiles.append(document.createElement('i'))
    while (tiles.children.length > text.length) tiles.lastChild.remove()
    Array.from(text).forEach((ch, i) => {
      const tile = tiles.children[i]
      if (tile.textContent === ch) return
      tile.textContent = ch
      if (!flipped || preview) return
      tile.classList.remove('is-flip')
      void tile.offsetWidth
      tile.classList.add('is-flip')
    })
  }
  draw(false)
  cell.addEventListener('tick', () => draw(true))
}

/* ---------- самолёт в календаре, марки и самолёт в конце ---------- */
for (const [el, margin] of [[$('.cal'), '-22%'], [$('.airmail'), '-24%'], [$('.foot'), '-12%']]) {
  onceVisible(el, () => el.classList.add('is-in'), `0px 0px ${margin} 0px`)
}

/* ---------- ответ: печатается посадочный талон ---------- */
document.addEventListener('rsvp:done', (event) => {
  const done = $('.reply .rsvp__done')
  const coming = event.detail.going !== 'no'
  const name = $('#name').value.trim()
  const plus = $('input[name="going"]:checked')?.value === 'plus'
  $('.printed__name', done).textContent = name || 'Дорогой гость'
  $('.printed__seat', done).textContent = plus ? 'Два рядом с нами' : 'Рядом с нами'
  $('.printer', done).hidden = !coming
  $('.rsvp__big', done).textContent = coming ? 'Регистрация пройдена' : 'Будем скучать. Помашем вам из окна'
  if (preview || !coming) return
  const words = $$(':scope > p', done)
  gsap.set(words, { autoAlpha: 0, y: 12 })
  const tl = gsap.timeline()
  // сначала талон складывается в самолётик и улетает, потом печатается копия на память
  let start = 0.35
  if (has3d) {
    const stage = document.createElement('div')
    stage.className = 'rsvp__stage'
    stage.setAttribute('aria-hidden', 'true')
    done.prepend(stage)
    const data = { name: name || 'Дорогой гость', seat: $('.printed__seat', done).textContent.toLowerCase(), flight: $('.cover__flight [data-fill], .desk__head [data-fill]')?.textContent || '', date: $('.printed [data-fill="dot"]', done).textContent }
    stage.scrollIntoView({ block: 'center', behavior: 'smooth' })
    tl.add(paperPlane(stage, data, gsap), 0)
    // пустое место после отлёта убираем, принтер появляется следом
    const printer = $('.printer', done)
    gsap.set(printer, { autoAlpha: 0 })
    tl.to(stage, { height: 0, marginBottom: 0, duration: 0.6, ease: 'power2.inOut' }, 5.25)
      .to(printer, { autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 5.35)
    start = 5.55
  }
  // талон выползает рывками, как из настоящего принтера
  tl.fromTo($('.printed', done), { yPercent: -101 }, { yPercent: 0, duration: 2.1, ease: 'steps(22)' }, start)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, start + 2.15)
})

fonts([['300 40px Geologica', 'Полина Кирилл'], ['600 15px "Golos Text"', 'Регистрация']]).then(() => ScrollTrigger.refresh())
