// Макет 4: жалюзи из портрета, кадр на весь экран и горизонтальная лента по мере прокрутки.
import { $, $$, preview, gate, onOpen, onceVisible, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')

// Полосы разъезжаются через одну: чётные вниз, нечётные вверх, от середины к краям.
function shutters() {
  const slats = $$('.slat')
  return gsap
    .timeline()
    .to('.cover__text', { autoAlpha: 0, y: 30, duration: 0.45, ease: 'power2.in' }, 0)
    .to(slats, { yPercent: (i) => (i % 2 ? 101 : -101), duration: 1.15, ease: 'expo.inOut', stagger: { each: 0.07, from: 'center' } }, 0.2)
    .set(cover, { backgroundColor: 'transparent' }, 0.2)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: shutters })

/* ---------- первый экран: имена поднимаются из строки ---------- */
const names = $$('.frame__name > span')
gsap.set(names, { yPercent: 108 })
gsap.set('.frame__name', { overflow: 'hidden' })
gsap.set('.frame__win', { clipPath: 'inset(23% 12% 23% 12%)' })
gsap.set('.frame__win img', { scale: 1.28 })
onOpen(() => {
  gsap.to(names, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.14, delay: 0.1 })
  gsap.fromTo('.frame__win', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' })
})

/* ---------- строки заголовков выезжают из-за среза ---------- */
for (const title of $$('.huge')) {
  const lines = $$('span', title)
  gsap.set(lines, { clipPath: 'inset(0 0 100% 0)', y: 34 })
  onceVisible(title, () => gsap.to(lines, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12, clearProps: 'clipPath' }))
}

const film = $('.film')
const stick = $('.film__stick')
const track = $('.film__track')
const distance = () => Math.max(0, track.offsetWidth - stick.clientWidth)

if (!preview) {
  /* кадр растёт, имена расходятся, поверх фото проступает подпись */
  gsap
    .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.frame', start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
    .to('.frame__win', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, 0)
    .to('.frame__win img', { scale: 1, duration: 1 }, 0)
    .to('.frame__name--top', { yPercent: -130, duration: 0.55 }, 0.05)
    .to('.frame__name--bottom', { yPercent: 130, duration: 0.55 }, 0.05)
    .fromTo('.frame__cap', { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 0.78)
    .to({}, { duration: 0.3 })

  /* вертикальная прокрутка ведёт ленту вбок */
  const size = () => {
    film.style.height = `${stick.offsetHeight + distance()}px`
  }
  size()
  ScrollTrigger.addEventListener('refreshInit', size)
  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
  })

  gsap.fromTo('.place__photo img', { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.place', start: 'top bottom', end: 'center center', scrub: true } })
  gsap.fromTo('.foot__photo img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.foot__photo', start: 'top bottom', end: 'bottom bottom', scrub: true } })
  gsap.from('.dress__word', {
    xPercent: (i) => (i ? 26 : -26),
    ease: 'none',
    scrollTrigger: { trigger: '.dress', start: 'top 85%', end: 'center 55%', scrub: 0.4 },
  })
} else {
  gsap.set(stick, { position: 'relative' })
  gsap.set(track, { width: 'auto', overflowX: 'auto' })
}
