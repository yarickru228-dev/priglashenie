// Макет 16: часы открываются на обложке и переезжают на первый экран; дальше стрелки идут по программе дня.
import { $, $$, start, gate, clamp, lerp, pad, date, preview, onceVisible, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { mountWatch } from './watch.js'

const gsap = window.gsap
const root = document.documentElement
const skip = root.classList.contains('skip-cover')
start()

const heroWatch = $('.hero__watch')
const wedding = date.getHours() * 60 + date.getMinutes()

// часы в 3D вместо картинок; без WebGL остаются прежние картинки
function to3d(box, options) {
  if (!has3d) return box
  box.querySelectorAll('img, .watch__glint').forEach((node) => node.remove())
  box.classList.remove('is-closed')
  box.w3d = mountWatch(box, options)
  box.w3d.model.setTime(610)
  return box
}
// любое изменение часов перерисовывает холст
const redraw = (watch) => watch.w3d?.view.invalidate()

// ещё одни такие же часы внутри блока
function makeWatch(box, seconds = true, options) {
  if (has3d) {
    const node = document.createElement('div')
    node.className = 'watch'
    box.append(node)
    return to3d(node, options)
  }
  const copy = heroWatch.cloneNode(true)
  copy.classList.remove('hero__watch')
  copy.removeAttribute('role')
  copy.removeAttribute('aria-label')
  if (!seconds) copy.querySelector('.watch__hand--sec').remove()
  box.append(copy)
  return copy
}

// минуты от полуночи; на картинках стрелки смотрят вправо, отсюда минус 90 градусов
function setTime(watch, m) {
  if (watch.w3d) {
    watch.w3d.model.setTime(m)
    redraw(watch)
    return
  }
  watch.hourHand ??= watch.querySelector('.watch__hand--hour')
  watch.minHand ??= watch.querySelector('.watch__hand--min')
  watch.hourHand.style.transform = `translateY(-50%) rotate(${(((m * 0.5) % 360) - 90).toFixed(2)}deg)`
  watch.minHand.style.transform = `translateY(-50%) rotate(${((m % 60) * 6 - 90).toFixed(2)}deg)`
}

// секундная стрелка шагает с отдачей, как у механических часов
function tick(watch) {
  if (watch.w3d) {
    if (preview) return
    const state = { deg: new Date().getSeconds() * 6 }
    watch.w3d.model.setSeconds(state.deg)
    setInterval(() => {
      gsap.to(state, { deg: state.deg + 6, duration: 0.24, ease: 'back.out(3)', onUpdate: () => { watch.w3d.model.setSeconds(state.deg); redraw(watch) } })
    }, 1000)
    return
  }
  const hand = watch.querySelector('.watch__hand--sec')
  if (!hand || preview) return
  let angle = new Date().getSeconds() * 6
  const apply = () => {
    hand.style.transform = `translateY(-50%) rotate(${angle - 90}deg)`
  }
  apply()
  hand.style.transition = 'transform 0.2s cubic-bezier(0.3, 2.4, 0.55, 1)'
  setInterval(() => {
    angle += 6
    apply()
  }, 1000)
}

// крышка и колечко сверху, чтобы копия часов могла открываться и закрываться
function addLid(watch) {
  if (watch.w3d) {
    watch.w3d.model.setLid(0)
    redraw(watch)
    return watch
  }
  for (const [name, file, w, h] of [['lid', 'm16-lid', 720, 720], ['bow', 'm16-bow', 820, 311]]) {
    const img = new Image(w, h)
    img.className = `watch__${name}`
    img.alt = ''
    img.src = `../assets/invite/art/${file}.webp`
    watch.append(img)
  }
  return watch
}

// крышка на нижней петле: сначала встаёт ребром к зрителю, потом ложится вниз
function openLid(watch, tl, at) {
  if (watch.w3d) {
    const s = { o: watch.w3d.model.lidOpen }
    tl.to(s, { o: 1, duration: 1.15, ease: 'back.out(1.25)', onUpdate: () => { watch.w3d.model.setLid(s.o); redraw(watch) } }, at)
    return
  }
  const lid = watch.querySelector('.watch__lid')
  const open = watch.querySelector('.watch__open')
  gsap.set(open, { rotationX: 90, transformOrigin: '50% 0%', autoAlpha: 0 })
  tl.add(() => watch.classList.remove('is-closed'), at)
  tl.fromTo(lid, { rotationX: 0 }, { rotationX: -90, duration: 0.5, ease: 'power2.in' }, at)
  tl.set(lid, { visibility: 'hidden' }, at + 0.52)
  tl.set(open, { autoAlpha: 1 }, at + 0.52)
  tl.to(open, { rotationX: 0, duration: 0.55, ease: 'back.out(1.6)' }, at + 0.52)
}

to3d(heroWatch, { sway: preview ? 0 : 0.12 })
// блик: в 3D проезжает тёплый источник, на картинках полоса
function glint(watch) {
  if (!watch.w3d) {
    watch.classList.add('is-glint')
    return
  }
  const { sweep } = watch.w3d.model
  gsap.timeline({ onUpdate: () => redraw(watch) })
    .fromTo(sweep.position, { x: -2.6, y: 1.2 }, { x: 2.6, y: -0.4, duration: 1.15, ease: 'power2.inOut' }, 0)
    .fromTo(sweep, { intensity: 0 }, { intensity: 9, duration: 0.55, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
}

const dayWatch = makeWatch($('.day__watch'), true, { sway: preview ? 0 : 0.08 })
const memories = $$('.mem').map((li) => ({ li, watch: makeWatch(li.querySelector('.mem__watch'), false, { shade: 0.16 }), time: Number(li.dataset.time) }))
const replyWatch = makeWatch($('.reply__watch'), true, { shade: 0.16 })
const footWatch = makeWatch($('.foot__watch'), false)
setTime(heroWatch, wedding)
setTime(footWatch, wedding)
// на первом экране и в конце крышка открыта
heroWatch.w3d?.model.setLid(1)
// часы расписания без крышки: иначе она закрывает карточку с временем
if (dayWatch.w3d) dayWatch.w3d.model.lid.visible = false
replyWatch.w3d?.model.setLid(1)
footWatch.w3d?.model.setLid(1)
tick(heroWatch)
tick(dayWatch)

/* ---------- обложка: крышка откидывается, стрелки добегают до четырёх, часы встают на первый экран ---------- */
const cover = $('.cover')
const coverWatch = $('.cover__watch')
if (!skip && !preview) to3d(coverWatch, { chain: true, sway: 0.16 })
const HERO = ['.hero__kicker', '.hero__names', '.hero__date', '.hero__sub']
let sway = null
setTime(coverWatch, 610) // закрытые часы стоят на 10:10

if (!skip && document.contains(cover) && !preview) {
  gsap.set(HERO, { autoAlpha: 0, y: 18 })
  gsap.set(heroWatch, { autoAlpha: 0 })
  gsap.from(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 14, duration: 1.1, ease: 'power3.out', delay: 0.25, stagger: 0.15 })
  gsap.from(coverWatch, { autoAlpha: 0, y: 26, duration: 1.3, ease: 'power3.out', delay: 0.1 })
  // часы чуть покачиваются, будто висят на цепочке
  if (!coverWatch.w3d) sway = gsap.fromTo(coverWatch, { rotation: -1.3 }, { rotation: 1.3, transformOrigin: '50% 0%', duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    sway?.kill()
    const hands = { m: 610 }
    const tl = gsap.timeline({ onComplete: done })
    tl.to(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.in' }, 0)
    tl.to(coverWatch, { rotation: 0, autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
    openLid(coverWatch, tl, 0.25)
    tl.add(() => glint(coverWatch), 0.8)
    const motion = coverWatch.w3d?.motion
    if (motion) {
      // часы поворачиваются к гостю, цепочка уезжает вверх
      tl.to(motion, { sway: 0, duration: 1.2, ease: 'power2.inOut' }, 0.2)
      tl.to(coverWatch.w3d.model.chain.position, { y: 4, duration: 1.2, ease: 'power2.in', onUpdate: () => redraw(coverWatch) }, 1.7)
    }
    // стрелки пробегают почти шесть кругов и останавливаются на времени свадьбы
    tl.to(hands, { m: wedding, duration: 1.7, ease: 'power3.inOut', onUpdate: () => setTime(coverWatch, hands.m) }, 0.55)
    tl.add(() => {
      const from = coverWatch.getBoundingClientRect()
      const to = heroWatch.getBoundingClientRect()
      gsap.set(coverWatch, { transformOrigin: '0% 0%' })
      gsap.to(coverWatch, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, duration: 0.95, ease: 'power3.inOut' })
    }, 2.05)
    tl.set(heroWatch, { autoAlpha: 1 }, 3.02)
    if (heroWatch.w3d && !preview) {
      const hero = heroWatch.w3d.motion
      const amplitude = hero.sway
      hero.sway = 0
      tl.to(hero, { sway: amplitude, duration: 2, ease: 'sine.in', onStart: () => heroWatch.w3d.view.invalidate() }, 3.4)
    }
    tl.to(cover, { autoAlpha: 0, duration: 0.35, ease: 'sine.inOut' }, 3.05)
    tl.to(HERO, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09 }, 3.1)
  }),
})

/* ---------- день по часам ---------- */
const day = $('.day')
const card = $('.day__card')
const timeText = $('.day__time')
const nameText = $('.day__name')
const bodyText = $('.day__text')
const ticks = $('.day__ticks')
const noon = $('.day__light--noon')
const dusk = $('.day__light--dusk')
const night = $('.day__light--night')

let previous = 0
const steps = $$('.day__list li').map((li) => {
  const [h, min] = li.querySelector('time').textContent.split(':').map(Number)
  let t = h * 60 + min
  while (t < previous) t += 1440 // полночь идёт после 22:30, а не в начале суток
  previous = t
  return { t, name: li.querySelector('h3').textContent, text: li.querySelector('p').textContent }
})
const dots = steps.map(() => ticks.appendChild(document.createElement('i')))

const smooth = (t) => t * t * (3 - 2 * t)
const ramp = (m, a, b) => smooth(clamp((m - a) / (b - a), 0, 1))

let current = -1
function caption(i) {
  if (i === current) return
  current = i
  nameText.textContent = steps[i].name
  bodyText.textContent = steps[i].text
  dots.forEach((dot, k) => {
    dot.classList.toggle('is-on', k <= i)
    dot.classList.toggle('is-now', k === i)
  })
  card.classList.remove('is-new')
  void card.offsetWidth
  card.classList.add('is-new')
}

function render(p) {
  const u = p * (steps.length - 1)
  const i = Math.min(Math.floor(u), steps.length - 2)
  // на каждом пункте стрелки задерживаются, потом быстро идут к следующему
  const e = smooth(clamp((u - i - 0.28) / 0.5, 0, 1))
  const m = lerp(steps[i].t, steps[i + 1].t, e)
  setTime(dayWatch, m)
  if (dayWatch.w3d) {
    // пока листают, часы поворачиваются, и по золоту бежит свет
    dayWatch.w3d.motion.turn = Math.sin(p * Math.PI * 2.5) * 0.28
    dayWatch.w3d.motion.tilt = Math.sin(p * Math.PI) * 0.1
  }
  const whole = Math.round(m)
  timeText.textContent = `${pad(Math.floor(whole / 60) % 24)}:${pad(whole % 60)}`
  noon.style.opacity = (1 - ramp(m, 1020, 1170)).toFixed(3)
  dusk.style.opacity = (ramp(m, 1020, 1140) * (1 - ramp(m, 1230, 1350))).toFixed(3)
  night.style.opacity = ramp(m, 1220, 1370).toFixed(3)
  caption(e > 0.5 ? i + 1 : i)
}

if (!preview) day.classList.add('is-live')
scrolly(day, { stage: $('.day__stage'), end: 0.95, render })

/* ---------- три минуты: крышка открывается, стрелки идут к своему времени ---------- */
for (const { li, watch, time } of memories) {
  if (preview) {
    setTime(watch, time)
    continue
  }
  setTime(watch, 720)
  addLid(watch).classList.add('is-closed')
  onceVisible(li, () => {
    // от двенадцати всегда вперёд по кругу
    const hands = { m: 720 }
    const tl = gsap.timeline()
    openLid(watch, tl, 0.15)
    tl.to(hands, { m: time <= 720 ? time + 720 : time, duration: 1.9, ease: 'power3.inOut', onUpdate: () => setTime(watch, hands.m) }, 0.75)
    tl.add(() => glint(watch), 1)
  }, '0px 0px -20% 0px')
}

/* ---------- в конце часы закрываются ---------- */
if (!preview && footWatch.w3d) {
  onceVisible(footWatch, () => {
    const s = { o: 1 }
    gsap.timeline({ delay: 1.4 })
      .to(s, { o: 0, duration: 0.8, ease: 'power3.in', onUpdate: () => { footWatch.w3d.model.setLid(s.o); redraw(footWatch) } })
      .to(footWatch, { y: 5, duration: 0.07, yoyo: true, repeat: 1 })
      .add(() => glint(footWatch), '+=0.15')
  }, '0px 0px -30% 0px')
} else if (!preview) {
  addLid(footWatch)
  const lid = footWatch.querySelector('.watch__lid')
  const open = footWatch.querySelector('.watch__open')
  gsap.set(lid, { visibility: 'hidden', rotationX: -90 })
  onceVisible(footWatch, () => {
    gsap.timeline({ delay: 1.4 })
      .to(open, { rotationX: 90, transformOrigin: '50% 0%', duration: 0.5, ease: 'power2.in' }, 0)
      .set(open, { autoAlpha: 0 }, 0.5)
      .set(lid, { visibility: 'visible' }, 0.5)
      .to(lid, { rotationX: 0, duration: 0.42, ease: 'power3.in' }, 0.5)
      .add(() => footWatch.classList.add('is-closed'), 0.92)
      .to(footWatch, { y: 5, duration: 0.07, yoyo: true, repeat: 1 }, 0.92)
      .add(() => footWatch.classList.add('is-glint'), 1.1)
  }, '0px 0px -30% 0px')
}

/* ---------- отсчёт в латунных окошках ---------- */
for (const cell of $$('.when__count [data-unit]')) {
  const num = cell.querySelector('[data-num]')
  const drum = document.createElement('div')
  drum.className = 'drum'
  drum.setAttribute('aria-hidden', 'true')
  num.before(drum)
  num.classList.add('vh')
  const draw = (rolling) => {
    const text = num.textContent
    while (drum.children.length < text.length) drum.append(document.createElement('span'))
    while (drum.children.length > text.length) drum.lastChild.remove()
    Array.from(text).forEach((ch, i) => {
      const slot = drum.children[i]
      const before = slot.lastElementChild
      if (before?.textContent === ch) return
      const next = document.createElement('b')
      next.textContent = ch
      slot.append(next)
      if (!before) return
      if (!rolling || preview) {
        before.remove()
        return
      }
      const move = { duration: 480, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' }
      next.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], move)
      before.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { ...move, fill: 'forwards' }).onfinish = () => before.remove()
    })
  }
  draw(false)
  cell.addEventListener('tick', () => draw(true))
}

/* ---------- ответ: часы доводят стрелки до назначенного часа ---------- */
document.addEventListener('rsvp:done', (event) => {
  const done = $('.reply .rsvp__done')
  const name = $('#name').value.trim()
  const coming = event.detail.going !== 'no'
  const call = name ? `${name}, ` : ''
  const title = coming ? `${call}ждём вас в четыре` : `${call}в четыре поднимем за вас бокал`
  $('.rsvp__big', done).textContent = title.charAt(0).toUpperCase() + title.slice(1)
  if (preview) return
  const now = new Date()
  const from = now.getHours() * 60 + now.getMinutes()
  const to = from < wedding ? wedding : wedding + 1440
  setTime(replyWatch, from)
  tick(replyWatch)
  const words = $$('p', done)
  gsap.set(words, { autoAlpha: 0, y: 12 })
  const hands = { m: from }
  gsap.timeline()
    .to(hands, { m: to, duration: 2.2, ease: 'power3.inOut', onUpdate: () => setTime(replyWatch, hands.m) }, 0.3)
    .add(() => glint(replyWatch), 2.3)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 1.6)
})

fonts([['400 40px Forum', 'Виктория и Лев'], ['400 16px "PT Serif"', 'Ответ']]).then(() => window.ScrollTrigger?.refresh())
