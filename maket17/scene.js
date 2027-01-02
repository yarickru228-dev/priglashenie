// Макет 17: шар отпускают на обложке и поднимаются за ним; дальше высота растёт вместе с историей пары.
import { $, $$, start, gate, clamp, lerp, preview, onceVisible, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { mountBalloon, balloonPicture } from './balloon.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
const root = document.documentElement
const skip = root.classList.contains('skip-cover')
start()

const smooth = (t) => t * t * (3 - 2 * t)

// объёмный шар на месте картинки; без WebGL остаётся картинка
function to3d(img, options) {
  if (!has3d || !img) return { el: img }
  const box = document.createElement('div')
  box.className = `${img.className} balloon3d`
  if (img.alt) {
    box.setAttribute('role', 'img')
    box.setAttribute('aria-label', img.alt)
  } else box.setAttribute('aria-hidden', 'true')
  img.replaceWith(box)
  return { el: box, ...mountBalloon(box, options) }
}

/* ---------- обложка: шар отпускают, камера поднимается вместе с ним сквозь облака ---------- */
const cover = $('.cover')
const coverB = skip ? { el: $('.cover__balloon') } : to3d($('.cover__balloon'), { spin: preview ? 0 : 0.2, autoBurn: !preview })
const balloon = coverB.el
const ground = $('.cover__ground')
const heroB = to3d($('.hero__balloon'), { spin: preview ? 0 : 0.18 })
const heroBalloon = heroB.el
const HERO = ['.hero__kicker', '.hero__names', '.hero__date', '.hero__sub']
let idle = []

if (!skip && !preview && document.contains(cover)) {
  gsap.set(HERO, { autoAlpha: 0, y: 18 })
  gsap.set(heroBalloon, { autoAlpha: 0 })
  gsap.from(balloon, { y: 46, autoAlpha: 0, duration: 1.5, ease: 'power3.out' })
  gsap.from(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 14, duration: 1.1, delay: 0.35, ease: 'power3.out', stagger: 0.14 })
  // привязанный шар покачивается вокруг корзины
  idle = [
    gsap.fromTo(balloon, { rotation: -1.5 }, { rotation: 1.5, transformOrigin: '50% 96%', duration: 2.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    gsap.to(balloon, { yPercent: -2.4, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
  ]
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    idle.forEach((tween) => tween.kill())
    const far = () => window.innerHeight * 1.5
    const tl = gsap.timeline({ onComplete: done })
    tl.to(['.cover__top', '.cover__foot'], { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.in' }, 0)
    // горелка ревёт, шар раскручивается
    if (coverB.motion) {
      coverB.motion.autoBurn = false
      tl.to(coverB.motion, { burn: 1, spin: 0.7, duration: 0.5, ease: 'sine.out' }, 0)
      tl.to(coverB.motion, { burn: 0.25, spin: 0.25, duration: 1.4, ease: 'sine.inOut' }, 1.4)
      // перед подменой на шар первого экрана оба повёрнуты одинаково
      tl.add(() => { heroB.motion.angle = coverB.motion.angle }, 2.58)
    }
    // стропы натягиваются: шар чуть проседает и только потом идёт вверх
    tl.to(balloon, { rotation: 0, yPercent: 0, y: 16, autoAlpha: 1, duration: 0.45, ease: 'sine.inOut' }, 0)
    tl.to(balloon, { y: -26, duration: 1.1, ease: 'power2.inOut' }, 0.45)
    // долина уходит вниз, навстречу летят облака
    tl.to(ground, { yPercent: 58, scale: 1.2, transformOrigin: '50% 100%', duration: 1.8, ease: 'power2.in' }, 0.4)
    tl.to(ground, { autoAlpha: 0, duration: 0.6, ease: 'sine.in' }, 1.6)
    tl.set('.cover__cloud', { opacity: 1 }, 0.45)
    tl.to('.cover__cloud--a', { y: far, duration: 1.7, ease: 'power1.inOut' }, 0.45)
    tl.to('.cover__cloud--b', { y: far, duration: 1.6, ease: 'power1.inOut' }, 0.85)
    // шар встаёт на своё место первого экрана (размер у них один, нужен только сдвиг)
    const away = () => {
      const from = balloon.getBoundingClientRect()
      const to = heroBalloon.getBoundingClientRect()
      return { x: to.left - from.left, y: to.top - from.top }
    }
    tl.to(balloon, { x: () => `+=${away().x}`, y: () => `+=${away().y}`, duration: 1, ease: 'power3.inOut' }, 1.55)
    tl.set(heroBalloon, { autoAlpha: 1 }, 2.6)
    tl.to(cover, { autoAlpha: 0, duration: 0.45, ease: 'sine.inOut' }, 2.6)
    tl.to(HERO, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.09 }, 2.7)
  }),
})

// на первом экране шар продолжает подниматься, пока его провожают прокруткой
if (!preview) {
  const away = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  gsap.to(heroBalloon, { y: () => -window.innerHeight * 0.14, ease: 'none', scrollTrigger: { ...away } })
  gsap.to('.hero__cloud--a, .hero__cloud--c', { y: 70, ease: 'none', scrollTrigger: { ...away } })
  gsap.to('.hero__cloud--b', { y: 140, ease: 'none', scrollTrigger: { ...away } })
}

/* ---------- набор высоты ---------- */
const climb = $('.climb')
const stage = $('.climb__stage')
const skies = ['.sky--day', '.sky--gold', '.sky--dusk'].map((s) => $(s))
const clouds = $$('.climb__cloud').map((el) => ({ el, speed: Number(el.dataset.speed), from: Number(el.dataset.y) }))
const climbB = to3d($('.climb__balloon'), { spin: 0 })
const big = climbB.el
const altText = $('.alt__num')
const card = $('.climb__card')
const yearText = $('.climb__year')
const storyText = $('.climb__text')
const steps = $$('.climb__list li').map((li) => ({
  alt: Number(li.dataset.alt),
  year: li.querySelector('time').textContent,
  text: li.querySelector('p').textContent,
}))

let current = -1
function caption(i) {
  if (i === current) return
  current = i
  yearText.textContent = steps[i].year
  storyText.textContent = steps[i].text
  card.classList.remove('is-new')
  void card.offsetWidth
  card.classList.add('is-new')
}

function render(p) {
  const u = p * (steps.length - 1)
  const i = Math.min(Math.floor(u), steps.length - 2)
  // на каждой отметке шар задерживается, потом быстро набирает следующую
  const e = smooth(clamp((u - i - 0.25) / 0.55, 0, 1))
  const alt = lerp(steps[i].alt, steps[i + 1].alt, e)
  altText.textContent = (Math.round(alt / 10) * 10).toLocaleString('ru-RU')
  // небо: рассвет, день, золотой час, сумерки
  skies.forEach((sky, k) => { sky.style.opacity = smooth(clamp(i + e - k, 0, 1)).toFixed(3) })
  const height = stage.clientHeight
  for (const cloud of clouds) {
    cloud.el.style.transform = `translate3d(0, ${((p * 2.6 * cloud.speed + cloud.from) * height).toFixed(1)}px, 0)`
  }
  const sway = p * Math.PI * 3
  big.style.transform = `translate3d(${(Math.sin(sway) * 16).toFixed(1)}px, 0, 0) rotate(${(Math.sin(sway + 0.6) * 2.2).toFixed(2)}deg) scale(${(1 - 0.08 * p).toFixed(3)})`
  if (climbB.motion) {
    // шар поворачивается, открывая имена и дату, а горелка включается на каждом подъёме
    climbB.motion.turn = p * Math.PI * 2.5
    climbB.motion.burn = Math.sin(Math.PI * e)
    climbB.view.invalidate()
  }
  caption(e > 0.5 ? i + 1 : i)
}

if (!preview) climb.classList.add('is-live')
scrolly(climb, { stage, end: 0.94, render })

/* ---------- бортовой журнал: шар идёт по программе ---------- */
const list = $('.log__list')
const marker = $('.log__balloon')
const items = $$('li', list)
const dot = (li) => li.querySelector('div').offsetTop + 12.5

function place(p) {
  const y = lerp(dot(items[0]), dot(items[items.length - 1]), p)
  marker.style.transform = `translate3d(0, ${(y - 14).toFixed(1)}px, 0)`
  for (const li of items) li.classList.toggle('is-passed', dot(li) <= y + 2)
}

if (preview) place(0)
else ScrollTrigger.create({ trigger: list, start: 'top 66%', end: 'bottom 62%', onUpdate: (s) => place(s.progress), onRefresh: (s) => place(s.progress) })

/* ---------- посадка: облака расходятся ---------- */
if (!preview) {
  const fall = { trigger: '.land__photo', start: 'top 74%', end: 'top 6%', scrub: 0.6 }
  gsap.fromTo('.land__view', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.land__photo', start: 'top bottom', end: 'center 45%', scrub: true } })
  gsap.to('.land__cloud--l', { xPercent: -88, yPercent: -12, autoAlpha: 0, ease: 'none', scrollTrigger: { ...fall } })
  gsap.to('.land__cloud--r', { xPercent: 96, yPercent: -8, autoAlpha: 0, ease: 'none', scrollTrigger: { ...fall } })
}

/* ---------- дата: маленький шар прилетает на число ---------- */
const mark = $('.cal__mark')
if (mark && !preview) {
  gsap.set(mark, { autoAlpha: 0, x: -40, y: 70 })
  onceVisible($('.cal'), () => gsap.to(mark, { autoAlpha: 1, x: 0, y: 0, duration: 1.8, delay: 0.2, ease: 'power3.out' }), '0px 0px -28% 0px')
}

/* ---------- ответ: шар уносит бирку с именем ---------- */
document.addEventListener('rsvp:done', (event) => {
  const done = $('.reply .rsvp__done')
  const name = $('#name').value.trim()
  const coming = event.detail.going !== 'no'
  $('.flight__tag', done).textContent = name || 'Ваше место'
  to3d($('img.flight__balloon', done), { spin: preview ? 0 : 0.28, autoBurn: !preview })
  $('.rsvp__big', done).textContent = coming ? 'Место за вами' : 'Помашем вам сверху'
  if (preview) return
  const words = $$(':scope > p', done)
  gsap.set(words, { autoAlpha: 0, y: 12 })
  gsap.timeline()
    .fromTo($('.flight__lift', done), { y: () => $('.flight', done).clientHeight }, { y: 0, duration: 2.6, ease: 'power2.out' }, 0.2)
    .fromTo($$('.flight__cloud', done), { y: -60 }, { y: 0, duration: 2.8, ease: 'power2.out' }, 0.2)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 1.5)
})

/* ---------- маленькие копии того же шара: календарь, журнал, цвета, подвал ---------- */
function copies() {
  const own = balloonPicture({ turn: 0.35 })
  $$('.log__balloon, .cal__mark, .foot__balloon').forEach((img) => { img.src = own })
  const tint = (top, bottom, skirt) => ({ top, bottom, skirt, stripe: '#f3e9d4' })
  const b = $('.foot__balloon--b')
  const c = $('.foot__balloon--c')
  if (b) b.src = balloonPicture({ colors: tint('#7da39c', '#8fb0da', '#66857f'), turn: 1.1 })
  if (c) c.src = balloonPicture({ colors: tint('#e9a27a', '#d0714a', '#b9633f'), turn: 2 })
  const swatches = [['#d8815a', '#c06a45'], ['#f3b695', '#dd9873'], ['#93ac9b', '#768f7f'], ['#a1c1e8', '#84a3cb']]
  $$('.puff').forEach((puff, k) => {
    const [main, dark] = swatches[k]
    puff.classList.add('is-3d')
    puff.querySelector('img').src = balloonPicture({ colors: tint(main, main, dark), turn: 0.2 + k * 0.4 })
  })
}
if (has3d && !preview) {
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 300))
  later(copies, { timeout: 2000 })
}

fonts([['400 40px "Dita Sweet"', 'Алёна и Степан'], ['400 16px Onest', 'высота']]).then(() => ScrollTrigger.refresh())
