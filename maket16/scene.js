// Макет 16: часы открываются на обложке и переезжают на первый экран; дальше стрелки идут по программе дня.
import { $, $$, start, gate, clamp, lerp, pad, date, preview, onceVisible, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

const gsap = window.gsap
const root = document.documentElement
const skip = root.classList.contains('skip-cover')
start()

const heroWatch = $('.hero__watch')
const wedding = date.getHours() * 60 + date.getMinutes()

// ещё одни такие же часы внутри блока
function makeWatch(box, seconds = true) {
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
  watch.hourHand ??= watch.querySelector('.watch__hand--hour')
  watch.minHand ??= watch.querySelector('.watch__hand--min')
  watch.hourHand.style.transform = `translateY(-50%) rotate(${(((m * 0.5) % 360) - 90).toFixed(2)}deg)`
  watch.minHand.style.transform = `translateY(-50%) rotate(${((m % 60) * 6 - 90).toFixed(2)}deg)`
}

// секундная стрелка шагает с отдачей, как у механических часов
function tick(watch) {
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

const dayWatch = makeWatch($('.day__watch'))
const memories = $$('.mem').map((li) => ({ li, watch: makeWatch(li.querySelector('.mem__watch'), false), time: Number(li.dataset.time) }))
setTime(heroWatch, wedding)
tick(heroWatch)
tick(dayWatch)

/* ---------- обложка: крышка откидывается, стрелки добегают до четырёх, часы встают на первый экран ---------- */
const cover = $('.cover')
const coverWatch = $('.cover__watch')
const lid = coverWatch.querySelector('.watch__lid')
const lidOpen = coverWatch.querySelector('.watch__open')
const HERO = ['.hero__kicker', '.hero__names', '.hero__date', '.hero__sub']
let sway = null
setTime(coverWatch, 610) // закрытые часы стоят на 10:10

if (!skip && document.contains(cover) && !preview) {
  gsap.set(HERO, { autoAlpha: 0, y: 18 })
  gsap.set(heroWatch, { autoAlpha: 0 })
  gsap.from(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 14, duration: 1.1, ease: 'power3.out', delay: 0.25, stagger: 0.15 })
  gsap.from(coverWatch, { autoAlpha: 0, y: 26, duration: 1.3, ease: 'power3.out', delay: 0.1 })
  // часы чуть покачиваются, будто висят на цепочке
  sway = gsap.fromTo(coverWatch, { rotation: -1.3 }, { rotation: 1.3, transformOrigin: '50% 0%', duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    sway?.kill()
    const hands = { m: 610 }
    gsap.set(lidOpen, { rotationX: 90, transformOrigin: '50% 0%', autoAlpha: 0 })
    const tl = gsap.timeline({ onComplete: done })
    tl.to(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.in' }, 0)
    tl.to(coverWatch, { rotation: 0, autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
    tl.add(() => coverWatch.classList.remove('is-closed'), 0.25)
    // крышка на нижней петле: сначала встаёт ребром к зрителю, потом ложится вниз
    tl.fromTo(lid, { rotationX: 0 }, { rotationX: -90, duration: 0.55, ease: 'power2.in' }, 0.25)
    tl.set(lid, { visibility: 'hidden' }, 0.8)
    tl.set(lidOpen, { autoAlpha: 1 }, 0.8) // раньше времени открытая крышка видна тонкой полоской
    tl.to(lidOpen, { rotationX: 0, duration: 0.6, ease: 'back.out(1.6)' }, 0.8)
    tl.add(() => coverWatch.classList.add('is-glint'), 0.7)
    // стрелки пробегают почти шесть кругов и останавливаются на времени свадьбы
    tl.to(hands, { m: wedding, duration: 1.7, ease: 'power3.inOut', onUpdate: () => setTime(coverWatch, hands.m) }, 0.55)
    tl.add(() => {
      const from = coverWatch.getBoundingClientRect()
      const to = heroWatch.getBoundingClientRect()
      gsap.set(coverWatch, { transformOrigin: '0% 0%' })
      gsap.to(coverWatch, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, duration: 0.95, ease: 'power3.inOut' })
    }, 2.05)
    tl.set(heroWatch, { autoAlpha: 1 }, 3.02)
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
  const whole = Math.round(m)
  timeText.textContent = `${pad(Math.floor(whole / 60) % 24)}:${pad(whole % 60)}`
  noon.style.opacity = (1 - ramp(m, 1020, 1170)).toFixed(3)
  dusk.style.opacity = (ramp(m, 1020, 1140) * (1 - ramp(m, 1230, 1350))).toFixed(3)
  night.style.opacity = ramp(m, 1220, 1370).toFixed(3)
  caption(e > 0.5 ? i + 1 : i)
}

if (!preview) day.classList.add('is-live')
scrolly(day, { stage: $('.day__stage'), end: 0.95, render })

/* ---------- три минуты ---------- */
for (const { li, watch, time } of memories) {
  if (preview) {
    setTime(watch, time)
    continue
  }
  setTime(watch, 720)
  onceVisible(li, () => {
    // от двенадцати всегда вперёд по кругу
    const hands = { m: 720 }
    gsap.to(hands, { m: time <= 720 ? time + 720 : time, duration: 1.9, ease: 'power3.inOut', onUpdate: () => setTime(watch, hands.m) })
    watch.classList.add('is-glint')
  }, '0px 0px -20% 0px')
}

fonts([['400 40px Forum', 'Виктория и Лев'], ['400 16px "PT Serif"', 'Ответ']]).then(() => window.ScrollTrigger?.refresh())
