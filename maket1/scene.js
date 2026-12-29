// Макет 1 «Нежность розового»: лента развязывается, картуш проступает, записки ложатся стопкой.
import { $, $$, preview, gate, onOpen, onceVisible, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')

// Бант соскальзывает вниз, половинки ленты уезжают в стороны, открытая карточка растворяется в первый экран.
function unwrap() {
  return gsap
    .timeline()
    .to('.cover__open', { autoAlpha: 0, y: 8, duration: 0.25, ease: 'power2.out' }, 0)
    .to('.parcel__bow', { y: 16, rotation: 6, duration: 0.4, ease: 'power2.inOut' }, 0.05)
    .to('.parcel__bow', { yPercent: 75, rotation: 17, autoAlpha: 0, duration: 0.65, ease: 'power2.in' }, 0.45)
    .to('.ribbon--l', { xPercent: -135, duration: 0.75, ease: 'power3.inOut' }, 0.55)
    .to('.ribbon--r', { xPercent: 135, duration: 0.75, ease: 'power3.inOut' }, 0.62)
    .to('.parcel', { scale: 1.07, y: -12, duration: 0.9, ease: 'power3.inOut' }, 0.8)
    .to(cover, { autoAlpha: 0, duration: 0.6, ease: 'power1.inOut' }, 1.45)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: unwrap })

/* ---------- первый экран ---------- */
gsap.set('.crest__frame', { clipPath: 'inset(0% 0% 100% 0%)' })
gsap.set(['.crest__a', '.crest__m'], { autoAlpha: 0, y: 10 })
gsap.set(['.hero__pre', '.hero__names', '.hero__date'], { autoAlpha: 0, y: 12 })

onOpen(() => {
  gsap
    .timeline({ delay: 0.15 })
    .to('.hero__pre', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0)
    .to('.crest__frame', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.7, ease: 'power2.inOut' }, 0.1)
    .to('.crest__a', { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out' }, 0.9)
    .to('.crest__m', { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out' }, 1.1)
    .to('.hero__names', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' }, 1.25)
    .to('.hero__date', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' }, 1.4)
})

/* ---------- заголовки проступают слева направо, как чернила ---------- */
for (const title of $$('.title')) {
  gsap.set(title, { clipPath: 'inset(-20% 100% -30% 0%)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-20% -5% -30% 0%)', duration: 1.4, ease: 'power2.inOut' }))
}

/* ---------- печать ставится на день свадьбы ---------- */
const seal = $('.cal__seal')
if (seal) {
  gsap.set(seal, { autoAlpha: 0 })
  onceVisible($('.cal'), () => {
    gsap.fromTo(seal, { autoAlpha: 0, scale: 2.1, rotation: -35 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.7, delay: 0.5, ease: 'back.out(1.5)' })
  }, '0px 0px -30% 0px')
}

if (!preview) {
  /* записка уходит вглубь, когда на неё наезжает следующая */
  const notes = $$('.note')
  notes.slice(0, -1).forEach((note, i) => {
    gsap.to(note.querySelector('.note__face'), {
      scale: 0.92,
      ease: 'none',
      scrollTrigger: { trigger: notes[i + 1], start: 'top 75%', end: 'top 25%', scrub: true },
    })
  })

  /* веер лоскутов раскрывается под пальцем */
  gsap.fromTo('.swatch', { rotation: 0 }, {
    rotation: (i) => (i - 2) * 16,
    ease: 'none',
    scrollTrigger: { trigger: '.swatches', start: 'top 95%', end: 'center 55%', scrub: 0.5 },
  })

  /* снимки чуть отстают от рамок */
  for (const img of $$('.interlude img, .print__window img')) {
    gsap.fromTo(img, { yPercent: -6 }, {
      yPercent: 6,
      ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }
} else {
  gsap.set('.swatch', { rotation: (i) => (i - 2) * 16 })
}
