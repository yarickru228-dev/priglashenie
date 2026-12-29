// Макет 6: переплёт открывается, с первого снимка поднимается калька, листы альбома ложатся стопкой,
// плёнка едет за прокруткой, с календаря отрываются листки, открытка переворачивается.
import { $, $$, date, gate, onOpen, onceVisible, preview, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

/* ---------- обложка и калька ---------- */
const cover = $('.cover')
const wipeFrom = { clipPath: 'inset(-30% 100% -40% 0)' }
const wipeTo = { clipPath: 'inset(-30% 0% -40% 0)' }
gsap.set('.hero__names', wipeFrom)
gsap.set('.hero__date', { autoAlpha: 0 })

let unveiled = false
function unveil() {
  if (unveiled) return
  unveiled = true
  gsap
    .timeline()
    .to('.hero .tissue', { rotationX: 104, duration: 1.3, ease: 'power2.inOut' }, 0.2)
    .to('.hero .tissue', { autoAlpha: 0, duration: 0.25 }, 1.25)
    .to('.hero__names', { ...wipeTo, duration: 1.3, ease: 'power1.inOut', clearProps: 'clipPath' }, 0.7)
    .to('.hero__date', { autoAlpha: 1, duration: 0.8 }, 1.6)
}

function openAlbum() {
  return gsap
    .timeline()
    .to('.album', { rotationY: -104, duration: 1.35, ease: 'power2.inOut' }, 0)
    .to('.album__shade', { opacity: 0.5, duration: 1.1, ease: 'power1.in' }, 0.2)
    .to(cover, { autoAlpha: 0, duration: 0.22 }, 1.15)
    .call(unveil, null, 0.75)
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: openAlbum })
onOpen(unveil)

/* ---------- заголовки мелом пишутся слева направо ---------- */
for (const title of $$('.title, .hand')) {
  gsap.set(title, wipeFrom)
  onceVisible(title, () => gsap.to(title, { ...wipeTo, duration: 1.2, ease: 'power1.inOut', clearProps: 'clipPath' }))
}

/* ---------- отрывной календарь: три листка улетают, остаётся день свадьбы ---------- */
const stack = $('.tear__stack')
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' })
const weekdayName = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' })
const leaves = [3, 2, 1, 0].map((back, i) => {
  const day = new Date(date)
  day.setDate(day.getDate() - back)
  const leaf = document.createElement('div')
  leaf.className = 'tear__leaf'
  leaf.style.zIndex = String(4 - i)
  const month = document.createElement('span')
  const name = monthName.format(day)
  month.textContent = name.charAt(0).toUpperCase() + name.slice(1)
  const number = document.createElement('b')
  number.textContent = String(day.getDate())
  const weekday = document.createElement('span')
  weekday.textContent = weekdayName.format(day)
  leaf.append(month, number, weekday)
  stack.append(leaf)
  return leaf
})
onceVisible(
  stack,
  () => {
    leaves.slice(0, -1).forEach((leaf, i) => {
      const side = i % 2 ? -1 : 1
      gsap
        .timeline({ delay: 0.3 + i * 0.55 })
        .to(leaf, { rotationX: 22, rotation: side * 5, y: 10, duration: 0.3, ease: 'power1.out', transformPerspective: 600 })
        .to(leaf, { y: 170, x: side * 110, rotation: side * 30, duration: 0.8, ease: 'power2.in' })
        .to(leaf, { autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, '<0.15')
    })
  },
  '0px 0px -38% 0px',
)

/* ---------- листы альбома, открытка, плёнка ---------- */
const pages = $$('.page6')
const card = $('.postcard__inner')
const front = $('.postcard__front')
const back = $('.postcard__back')

if (!preview) {
  const stickyTop = (i) => (parseFloat(getComputedStyle(pages[i]).top) || 0)
  const step = () => pages[0].offsetHeight + (parseFloat(getComputedStyle(pages[0]).marginBottom) || 0)
  pages.forEach((page, i) => {
    if (!pages[i + 1]) return
    const shade = document.createElement('i')
    shade.className = 'page6__shade'
    page.append(shade)
    // позиции считаем от списка: сами листы прилипают, и по ним ScrollTrigger ошибается при пересчёте
    const range = () => ({
      trigger: '.pages',
      start: () => `top+=${(i + 1) * step()} bottom`,
      end: () => `top+=${(i + 1) * step()} ${stickyTop(i + 1)}px`,
      scrub: true,
      invalidateOnRefresh: true,
    })
    gsap.to(page, { scale: 0.92, ease: 'none', scrollTrigger: range() })
    gsap.to(shade, { opacity: 0.62, ease: 'none', scrollTrigger: range() })
  })

  gsap.fromTo('.strip__run', { xPercent: 0 }, { xPercent: -46, ease: 'none', scrollTrigger: { trigger: '.strip', start: 'top bottom', end: 'bottom top', scrub: 0.5 } })

  const flip = () => {
    const turned = gsap.getProperty(card, 'rotationY') > 90
    front.style.visibility = turned ? 'hidden' : 'visible'
    back.style.visibility = turned ? 'visible' : 'hidden'
  }
  back.style.visibility = 'hidden'
  gsap.to(card, {
    rotationY: 180,
    ease: 'power1.inOut',
    onUpdate: flip,
    scrollTrigger: { trigger: '.postcard', start: 'center 66%', end: 'center 30%', scrub: 0.6 },
  })
}
