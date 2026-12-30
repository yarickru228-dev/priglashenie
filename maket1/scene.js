// Макет 1 «Нежность розового»: на обложке конверт с печатью и объёмной открыткой (островок letter.js);
// дальше кольца сходятся на бархате, а программа разматывается по атласной ленте.
import { $, $$, preview, rng, gate, onceVisible, start } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')
const hero = $('.hero .card')
const button = $('.cover__open')

/* ---------- открытие: обложка с конвертом уходит, открытка первого экрана садится на место ---------- */
// Сам конверт живёт в островке ../assets/invite/islands/letter.js; кнопка появляется, когда письмо раскрыто.
function open() {
  return new Promise((resolve) => {
    gsap
      .timeline({ onComplete: resolve })
      .to(cover, { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut' }, 0)
      .fromTo(hero, { y: 46, scale: 1.06 }, { y: 0, scale: 1, duration: 1.5, ease: 'expo.out' }, 0.1)
      .from($$('.card__sprig', hero), { rotation: (i) => (i ? -20 : 20), scale: 0.84, duration: 1.7, ease: 'expo.out' }, 0.15)
      .add(petals, 0.2)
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
