// Макет 5: крафтовая папка откидывается вверх, растения ложатся на лист и прихватываются полосками.
import { $, $$, preview, gate, onOpen, onceVisible, rng, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')
const folder = $('.folder')

function lift() {
  return gsap
    .timeline()
    .to('.folder__label', { y: -8, duration: 0.25, ease: 'power2.out' }, 0)
    .to(folder, { rotationX: 98, duration: 1.2, ease: 'power2.inOut' }, 0.15)
    .to('.folder__shade', { opacity: 0.16, duration: 0.6, ease: 'power1.in' }, 0.8)
    .to(cover, { autoAlpha: 0, duration: 0.2 }, 1.2)
    // растения начинают ложиться, пока папка ещё поднимается
    .call(() => intro(), null, 0.55)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: lift })

// Засушенное растение опускается на лист: сперва крупнее и с тенью подальше, потом прижимается.
function press(el, delay = 0) {
  return gsap.fromTo(
    el,
    { autoAlpha: 0, scale: 1.16, y: -26, rotation: `+=${el.dataset.turn || 7}` },
    { autoAlpha: 1, scale: 1, y: 0, rotation: `-=${el.dataset.turn || 7}`, duration: 1.1, delay, ease: 'power3.out' },
  )
}
function stick(el, delay = 0) {
  return gsap.fromTo(el, { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 0.95, scaleX: 1, duration: 0.35, delay, ease: 'power2.out' })
}

/* ---------- первый экран: растения ложатся по одному ---------- */
const heroPlants = $$('.hero .sp')
const heroTape = $$('.hero .tape')
const rand = rng(7)
heroPlants.forEach((el) => { el.dataset.turn = String(Math.round((rand() - 0.5) * 24)) })
gsap.set([...heroPlants, ...heroTape], { autoAlpha: 0 })
gsap.set('.hero__names, .hero__label', { autoAlpha: 0 })
let introduced = false
function intro() {
  if (introduced) return
  introduced = true
  gsap.to('.hero__names', { autoAlpha: 1, duration: 0.9, ease: 'power2.out' })
  heroPlants.forEach((el, i) => press(el, 0.1 + i * 0.12))
  heroTape.forEach((el, i) => stick(el, 1.05 + i * 0.1))
  gsap.fromTo('.hero__label', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, delay: 0.9, ease: 'power3.out' })
}
onOpen(intro)

/* ---------- гербарий: растение, полоска, потом запись ---------- */
for (const leaf of $$('.leaf')) {
  const plant = $('.leaf__img', leaf)
  const tape = $('.tape', leaf)
  const label = $('.leaf__label', leaf)
  gsap.set([plant, tape], { autoAlpha: 0 })
  gsap.set(label, { clipPath: 'inset(0 100% 0 0)' })
  onceVisible(leaf, () => {
    press(plant)
    stick(tape, 0.85)
    gsap.to(label, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, delay: 0.7, ease: 'power1.inOut', clearProps: 'clipPath' })
  }, '0px 0px -28% 0px')
}

/* ---------- записи от руки проявляются слева направо ---------- */
for (const title of $$('.title, .hand')) {
  gsap.set(title, { clipPath: 'inset(-10% 100% -20% 0)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-10% 0% -20% 0)', duration: 1.3, ease: 'power1.inOut', clearProps: 'clipPath' }))
}

gsap.set('.swatch img', { autoAlpha: 0 })
onceVisible($('.swatches'), () => $$('.swatch img').forEach((el, i) => press(el, i * 0.12)))

if (!preview) {
  gsap.fromTo('.band img', { yPercent: -15 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } })
  for (const el of $$('.bouquet img')) {
    gsap.fromTo(el, { rotation: -35 }, { rotation: 35, ease: 'none', scrollTrigger: { trigger: '.bouquet', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
  }
  gsap.fromTo('.greet__sprig', { rotation: 24 }, { rotation: 52, ease: 'none', scrollTrigger: { trigger: '.greet', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
  /* растения на первом листе чуть расходятся при прокрутке */
  heroPlants.forEach((el, i) => {
    gsap.to(el, { yPercent: -6 - (i % 3) * 5, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  })
}
