// Макет 2 «Гармония серо-голубого»: калька сползает с картины, туман рассеивается над снимками.
import { $, $$, preview, gate, onOpen, onceVisible, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')
const vellum = $('.vellum')

// Лист кальки уходит вниз, размытая копия под ним едет навстречу и остаётся на месте картины.
function peel() {
  const drop = () => vellum.offsetHeight * 1.06
  return gsap
    .timeline()
    .to('.vellum__text', { autoAlpha: 0, y: -10, duration: 0.45, ease: 'power2.out' }, 0)
    .to(vellum, { y: drop, duration: 1.35, ease: 'power3.inOut' }, 0.2)
    .to('.vellum__blur', { y: () => -drop(), duration: 1.35, ease: 'power3.inOut' }, 0.2)
    .to(cover, { autoAlpha: 0, duration: 0.55, ease: 'power1.inOut' }, 1.45)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: peel })

/* ---------- первый экран: имена проступают из тумана ---------- */
const heroBits = ['.hero__names span', '.hero__names i', '.hero__date']
gsap.set(heroBits, { autoAlpha: 0, y: 14, filter: 'blur(12px)' })
onOpen(() => {
  gsap.fromTo('.hero__art', { scale: 1.14 }, { scale: 1.02, duration: 5, ease: 'power2.out' })
  gsap.to(heroBits, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.8, ease: 'power3.out', stagger: 0.22, delay: 0.2, clearProps: 'filter' })
})

/* ---------- капли краски проступают по очереди ---------- */
gsap.set('.pigment', { autoAlpha: 0, y: 24 })
onceVisible($('.pigments'), () => gsap.to('.pigment', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.09 }))

/* ---------- заголовки выплывают из тумана ---------- */
for (const title of $$('.title, .until h2, .foot__sign')) {
  gsap.set(title, { autoAlpha: 0, x: -18 })
  onceVisible(title, () => gsap.to(title, { autoAlpha: 1, x: 0, duration: 1.3, ease: 'power3.out' }))
}

if (!preview) {
  /* туман над снимком рассеивается, пока он поднимается к середине экрана */
  for (const haze of $$('.work__haze')) {
    gsap.fromTo(haze, { opacity: 1 }, {
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: haze.parentElement, start: 'top 85%', end: 'top 30%', scrub: true },
    })
  }
  /* картины медленно смещаются внутри своих рам */
  for (const art of $$('.until__art, .foot__art')) {
    gsap.fromTo(art, { scale: 1.16, yPercent: -4 }, {
      scale: 1.16,
      yPercent: 4,
      ease: 'none',
      scrollTrigger: { trigger: art.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }
  gsap.to('.hero__art', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
} else {
  gsap.set('.work__haze', { opacity: 0 })
}
