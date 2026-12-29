// Макет 7: занавес расходится и собирается в складки, за ним крутится вихрь блёсток,
// годы сменяются по прокрутке, золотая нить тянется по программе.
import { $, $$, gate, onOpen, onceVisible, preview, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

/* ---------- ролики: играют, только пока на экране ---------- */
const videos = $$('video')
for (const video of videos) video.muted = true
function play(video) {
  const attempt = video.play()
  if (attempt) attempt.catch(() => {}) // в режиме энергосбережения айфон не даёт играть: остаётся кадр-заставка
}
function watch() {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const video = entry.target.matches('video') ? entry.target : entry.target.querySelector('video')
      if (entry.isIntersecting) play(video)
      else video.pause()
    }
  })
  io.observe($('.hero'))
  io.observe($('.chapters'))
}
if (!preview) onOpen(watch)

/* ---------- занавес ---------- */
function part() {
  // нажатие пальцем разрешает айфону запустить ролик
  play($('.vortex__video'))
  return gsap
    .timeline()
    .to('.cover__text', { autoAlpha: 0, y: -14, duration: 0.45, ease: 'power2.in' }, 0)
    .to('.cover__glint', { autoAlpha: 0, duration: 0.9, ease: 'power1.in' }, 0)
    .to('.drape--l', { scaleX: 0.06, skewY: 2.2, duration: 1.7, ease: 'power2.inOut' }, 0.25)
    .to('.drape--r', { scaleX: 0.06, skewY: -2.2, duration: 1.7, ease: 'power2.inOut' }, 0.25)
    .to('.cover', { autoAlpha: 0, duration: 0.35 }, 1.75)
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: () => new Promise((resolve) => part().call(resolve, null, 1.5)) })

gsap.set('.hero__text > *', { autoAlpha: 0, y: 24 })
onOpen(() => {
  gsap.to('.hero__text > *', { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.18, delay: 0.1, ease: 'power3.out', clearProps: 'transform' })
  gsap.fromTo('.hero__names', { backgroundPosition: '-220px 50%' }, { backgroundPosition: '220px 50%', duration: 3.2, ease: 'power1.inOut' })
})

/* ---------- заголовки выплывают из темноты ---------- */
for (const title of $$('.title')) {
  if (title.closest('.chapters')) continue
  gsap.set(title, { autoAlpha: 0, y: 26 })
  onceVisible(title, () => gsap.to(title, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out' }))
}
for (const item of $$('.velvets li, .notes li, .coins > div')) {
  gsap.set(item, { autoAlpha: 0, y: 30 })
  onceVisible(item, () => gsap.to(item, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: [...item.parentElement.children].indexOf(item) * 0.09 }))
}

if (!preview) {
  /* ---------- главы созвездия ---------- */
  const chapters = $$('.chapters__list li')
  const dots = $$('.chapters__dots i')
  let current = -1
  const show = (index) => {
    if (index === current) return
    current = index
    chapters.forEach((li, i) => {
      li.classList.toggle('is-on', i === index)
      li.classList.toggle('is-past', i < index)
    })
    dots.forEach((dot, i) => dot.classList.toggle('is-on', i <= index))
  }
  ScrollTrigger.create({
    trigger: '.chapters',
    start: 'top 40%',
    end: 'bottom bottom',
    onUpdate: (self) => show(Math.min(chapters.length - 1, Math.floor(self.progress * chapters.length * 1.02))),
    onLeaveBack: () => show(-1),
  })

  gsap.fromTo('.night__sky', { yPercent: -4 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.night', start: 'top bottom', end: 'bottom top', scrub: true } })
  gsap.fromTo('.path__thread', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.path', start: 'top 72%', end: 'bottom 60%', scrub: 0.4 } })
  gsap.fromTo('.frame img', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.frame', start: 'top bottom', end: 'center center', scrub: true } })
}
