// Макет 1 «Нежность розового»: сургуч трескается, клапан открывается, открытка выезжает из конверта и
// становится первым экраном; кольца сходятся на бархате; программа разматывается по атласной ленте.
import { $, $$, preview, rng, gate, onceVisible, start } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const root = document.documentElement
const cover = $('.cover')
const env = $('.env')
const hero = $('.hero .card')
const button = $('.cover__open')
const withCover = !root.classList.contains('skip-cover')

/* ---------- открытка внутри конверта: копия первого экрана в том же размере ---------- */
let clone = null
let timeline = null

// в конверте видна только «горизонтальная» середина открытки: имена и дата, без обрезанных строк
let rest = 0
function placeClone() {
  if (!clone || timeline) return
  const w = hero.offsetWidth
  const h = hero.offsetHeight
  const names = $('.card__names', hero)
  const day = $('.card__day', hero)
  const top = Math.max(0, names.offsetTop - w * 0.05)
  const bottom = Math.max(0, h - (day.offsetTop + day.offsetHeight + w * 0.05))
  const scale = (env.offsetWidth * 0.9) / w
  rest = -((top - bottom) / 2) * scale
  gsap.set(clone, {
    width: w,
    height: h,
    xPercent: -50,
    yPercent: -50,
    y: rest,
    scale,
    clipPath: `inset(${((top / h) * 100).toFixed(2)}% 0% ${((bottom / h) * 100).toFixed(2)}% 0%)`,
  })
}

if (withCover) {
  clone = hero.cloneNode(true)
  clone.classList.add('card--fly')
  $('.env__card').append(clone)
  placeClone()
  gsap.set(hero, { visibility: 'hidden' }) // настоящую покажем, когда копия долетит
  window.addEventListener('resize', placeClone)
}

/* ---------- открытие ---------- */
function open() {
  env.classList.add('is-opening')
  placeClone()
  const flap = $('.env__flap')
  const front = $('.env__face--front')
  const back = $('.env__face--back')
  const sealTop = $('.env__half--top')
  const shadeFront = $('.env__shade--front')
  const shadeBack = $('.env__shade--back')
  const cast = $('.env__cast')
  const layers = ['.env__shadow', '.env__inner', '.env__pocket', '.env__half--bottom', '.env__cast', '.env__flap']
  const envH = env.offsetHeight
  const e = env.getBoundingClientRect()
  const h = hero.getBoundingClientRect()
  const dx = h.left + h.width / 2 - (e.left + e.width / 2)
  const dy = h.top + h.height / 2 - (e.top + e.height / 2)
  const sprigs = $$('.card__sprig', clone)

  gsap.set(flap, { transformPerspective: 1100, transformOrigin: '50% 0%' })
  const angle = { a: 0 }
  let over = false
  const turn = () => {
    const a = angle.a
    const sin = Math.sin((a * Math.PI) / 180)
    const cos = Math.cos((a * Math.PI) / 180)
    gsap.set(flap, { rotationX: a })
    shadeFront.style.opacity = (0.44 * Math.min(1, a / 90)).toFixed(3)
    shadeBack.style.opacity = (0.55 * Math.max(0, Math.min(1, (180 - a) / 90))).toFixed(3)
    // тень под клапаном укорачивается вместе с ним и тает, когда он встаёт ребром
    gsap.set(cast, { opacity: 0.6 * sin * Math.max(0, Math.min(1, (90 - a) / 25)), scaleY: Math.max(0.12, cos * 1.1), y: sin * 16 })
    if (a >= 90 === over) return
    over = a >= 90
    front.style.visibility = shadeFront.style.visibility = sealTop.style.visibility = over ? 'hidden' : 'visible'
    back.style.visibility = shadeBack.style.visibility = over ? 'visible' : 'hidden'
    flap.style.zIndex = over ? '1' : '5'
  }

  return new Promise((resolve) => {
    timeline = gsap.timeline({
      onComplete: () => {
        gsap.set(hero, { visibility: 'visible' })
        resolve()
      },
    })
    timeline
      .to('.cover__foot', { autoAlpha: 0, y: 14, duration: 0.3, ease: 'power2.out' }, 0)
      .to('.cover__head', { autoAlpha: 0, y: -22, duration: 0.6, ease: 'power2.in' }, 0.45)
      .to(env, { rotation: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
      .to('.env .petal', { x: (i) => [-70, 90, 60][i], y: (i) => [-50, 130, -90][i], rotation: '+=140', autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, 0.1)
      // сургуч проминается под пальцем и трескается
      .to(['.env__seal', '.env__shine'], { scale: 0.92, duration: 0.16, ease: 'power2.out' }, 0.06)
      .set(['.env__seal', '.env__shine'], { autoAlpha: 0 }, 0.24)
      .set('.env__half', { visibility: 'visible' }, 0.24)
      .fromTo('.env__half--top', { y: 0, rotation: 0 }, { y: -4, rotation: -5, duration: 0.24, ease: 'power3.out' }, 0.24)
      .fromTo('.env__half--bottom', { y: 0, rotation: 0 }, { y: 4, rotation: 3, duration: 0.24, ease: 'power3.out' }, 0.24)
      .fromTo(env, { x: 0 }, { x: 3, duration: 0.05, repeat: 3, yoyo: true, ease: 'none' }, 0.25)
      // клапан: не торопясь, чтобы было видно, как поднимается бумага и открывается подкладка
      .to(angle, { a: 180, duration: 1.15, ease: 'power2.inOut', onUpdate: turn }, 0.42)
      // открытка выезжает вверх, конверт уходит вниз
      .to(clone, { y: rest - envH * 0.6, duration: 0.9, ease: 'power3.inOut' }, 1.26)
      .to(layers, { y: envH * 0.46, duration: 0.9, ease: 'power3.inOut' }, 1.26)
      .set('.env__card', { zIndex: 9 }, 2.16)
      // конверт целиком уезжает за нижний край, не растворяясь: полупрозрачный выглядит как сбой
      .to(layers, { y: window.innerHeight, duration: 0.85, ease: 'power2.in' }, 2.16)
      // открытка раскрывается целиком и встаёт на своё место
      .to(clone, { x: dx, y: dy, scale: 1, duration: 1.15, ease: 'power3.inOut' }, 2.16)
      .to(clone, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' }, 2.18)
      .from(sprigs, { rotation: (i) => (i ? -20 : 20), scale: 0.84, duration: 1.6, ease: 'expo.out' }, 2.19)
      .add(() => clone.classList.add('is-free'), 2.84)
      .to('.cover .linen, .cover .shade', { autoAlpha: 0, duration: 0.55, ease: 'power1.inOut' }, 2.79)
      .add(petals, 1.84)
  })
}

// лепестки опадают поверх всего и живут чуть дольше обложки
function petals() {
  const box = document.createElement('div')
  box.className = 'petals'
  box.setAttribute('aria-hidden', 'true')
  document.body.append(box)
  const R = rng(17)
  const W = window.innerWidth
  const H = window.innerHeight
  for (let i = 0; i < 14; i++) {
    const img = document.createElement('img')
    img.src = `../assets/invite/art/m1-petal-${(i % 2) + 1}.webp`
    img.alt = ''
    img.width = Math.round(14 + R() * 28)
    box.append(img)
    const x = R() * W
    gsap.fromTo(
      img,
      { x, y: -60 - R() * H * 0.3, rotation: R() * 360, rotationY: R() * 180 },
      { x: x + (R() - 0.5) * 180, y: H + 60, rotation: '+=' + (R() * 360 - 180), rotationY: '+=' + (360 + R() * 360), duration: 2.8 + R() * 2.2, delay: R() * 0.7, ease: 'none' },
    )
  }
  setTimeout(() => box.remove(), 6200)
}

env.addEventListener('click', () => button.click())
// второе касание во время анимации ускоряет её
cover.addEventListener('pointerdown', () => {
  if (timeline?.isActive()) timeline.timeScale(2.6)
})
gate({ cover, button, content: $('.invite'), open })

/* ---------- кольца ---------- */
const ringA = $('.ring--a')
const ringB = $('.ring--b')
const rings = gsap
  .timeline({ paused: true })
  .fromTo('.vows__velvet', { scale: 1.2 }, { scale: 1, duration: 1, ease: 'none' }, 0)
  .fromTo('.vows__title', { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.02)
  // летят по дугам навстречу друг другу, под заголовком: по горизонтали тормозят, по вертикали плывут
  .fromTo(ringA, { xPercent: -175, rotation: -230, scale: 1.25 }, { xPercent: 0, rotation: 0, scale: 1, duration: 0.6, ease: 'power2.out' }, 0.05)
  .fromTo(ringA, { yPercent: -35 }, { yPercent: 0, duration: 0.6, ease: 'sine.inOut' }, 0.05)
  .fromTo(ringB, { xPercent: 185, rotation: 210, scale: 0.75 }, { xPercent: 0, rotation: 0, scale: 1, duration: 0.56, ease: 'power2.out' }, 0.11)
  .fromTo(ringB, { yPercent: 130 }, { yPercent: 0, duration: 0.56, ease: 'sine.inOut' }, 0.11)
  // коснулись и чуть качнулись
  .to([ringA, ringB], { rotation: (i) => (i ? 5 : -5), duration: 0.05, ease: 'power1.out' }, 0.66)
  .to([ringA, ringB], { rotation: 0, duration: 0.1, ease: 'sine.inOut' }, 0.71)
  .fromTo('.rings__shadow', { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'power1.out' }, 0.46)
  .fromTo('.ring span', { backgroundPosition: '170% 0%' }, { backgroundPosition: '-70% 0%', duration: 0.18, stagger: 0.05, ease: 'none' }, 0.7)
  .fromTo('.spark', { scale: 0, rotation: -45 }, { scale: 1, rotation: 0, duration: 0.07, stagger: 0.05, ease: 'power2.out' }, 0.73)
  .to('.spark', { scale: 0, rotation: 45, duration: 0.09, stagger: 0.05, ease: 'power2.in' }, 0.83)
  .fromTo('.vows__when', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 0.76)

scrolly($('.vows'), { stage: $('.vows__stage'), lead: 0.8, render: (p) => rings.progress(p) })

/* ---------- заголовки проступают слева направо, как чернила ---------- */
for (const title of $$('.title')) {
  if (preview) break
  gsap.set(title, { clipPath: 'inset(-20% 100% -30% 0%)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-20% -5% -30% 0%)', duration: 1.3, ease: 'power2.inOut' }))
}

if (!preview) {
  /* открытка уходит вглубь, когда на неё ложится следующая */
  const notes = $$('.note')
  notes.slice(0, -1).forEach((note, i) => {
    gsap.to(note.querySelector('.note__face'), {
      scale: 0.92,
      ease: 'none',
      scrollTrigger: { trigger: notes[i + 1], start: 'top 80%', end: 'top 30%', scrub: true },
    })
  })

  /* марки приклеиваются с хлопком */
  for (const stamp of $$('.note__stamp')) {
    gsap.set(stamp, { autoAlpha: 0 })
    onceVisible(stamp.closest('.note'), () => {
      gsap.fromTo(stamp, { autoAlpha: 0, scale: 2, rotation: 20 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.45, delay: 0.35, ease: 'power4.in' })
    }, '0px 0px -30% 0px')
  }

  /* снимки ложатся на стол, потом «пишется» подпись */
  for (const fig of $$('.snap, .print')) {
    const caption = $('figcaption', fig)
    gsap.set(fig, { autoAlpha: 0, y: 60, scale: 1.08 })
    gsap.set(caption, { clipPath: 'inset(-20% 100% -20% 0%)' })
    onceVisible(fig, () => {
      gsap
        .timeline()
        .to(fig, { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out' }, 0)
        .to(caption, { clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.4, ease: 'power1.inOut' }, 0.6)
    }, '0px 0px -12% 0px')
  }

  gsap.fromTo('.print__window img', { yPercent: -5, scale: 1.14 }, {
    yPercent: 5,
    scale: 1.14,
    ease: 'none',
    scrollTrigger: { trigger: '.print', start: 'top bottom', end: 'bottom top', scrub: true },
  })

  /* печать с монограммой ставится на день свадьбы */
  const seal = $('.cal__seal')
  if (seal) {
    gsap.set(seal, { autoAlpha: 0 })
    onceVisible($('.cal'), () => {
      gsap
        .timeline({ delay: 0.3 })
        .fromTo(seal, { autoAlpha: 0, scale: 2.6, rotation: -32 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.45, ease: 'power4.in' })
        .to('.cal__grid', { y: 3, duration: 0.06, repeat: 1, yoyo: true, ease: 'none' })
        .fromTo(seal, { scale: 0.93 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' }, '<')
    }, '0px 0px -30% 0px')
  }

  /* лента разматывается вместе с прокруткой, цветы раскрываются, когда она до них дошла */
  const day = $('.day')
  const ribbon = $('.day__ribbon')
  const blooms = $$('.times__bloom')
  const open_ = new Set()
  let drawn = 0
  gsap.set(ribbon, { clipPath: 'inset(0% -10px 100% -10px)' })
  gsap.set(blooms, { scale: 0, rotation: -140 })
  const draw = (p) => {
    if (p <= drawn) return
    drawn = p
    gsap.to(ribbon, { clipPath: `inset(0% -10px ${((1 - p) * 100).toFixed(2)}% -10px)`, duration: 0.5, ease: 'power2.out', overwrite: true })
    const box = ribbon.getBoundingClientRect()
    blooms.forEach((bloom, i) => {
      if (open_.has(i)) return
      const r = bloom.getBoundingClientRect()
      if ((r.top + r.bottom) / 2 - box.top > p * box.height + 4) return
      open_.add(i)
      gsap.to(bloom, { scale: 1, rotation: 0, duration: 1.1, delay: 0.12, ease: 'back.out(1.7)' })
    })
  }
  ScrollTrigger.create({ trigger: day, start: 'top 75%', end: 'bottom 64%', onUpdate: (s) => draw(s.progress), onRefresh: (s) => draw(s.progress) })

  /* веер лоскутов раскрывается */
  onceVisible($('.swatches'), () => {
    gsap.to('.swatch', { rotation: (i) => (i - 2) * 16, duration: 1.2, stagger: 0.05, ease: 'back.out(1.5)' })
  }, '0px 0px -20% 0px')
} else {
  gsap.set('.swatch', { rotation: (i) => (i - 2) * 16 })
}
