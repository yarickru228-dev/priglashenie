// Макет 8: обложка переворачивается как страница, фотосессия листается прокруткой, цитата проступает по словам.
import { $, $$, gate, start, fonts } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
const SplitText = window.SplitText
gsap.registerPlugin(ScrollTrigger, SplitText)
start()

const root = document.documentElement
const skip = root.classList.contains('skip-cover')

const ready = fonts([['500 60px "Noto Serif Display"', 'Алиса и Марк']])

// Буквы заголовка выезжают из-под линии, поэтому режем их только после загрузки шрифта.
let names = null
ready.then(() => {
  names = SplitText.create('.hero__names', { type: 'words,chars', mask: 'chars' })
  // Маска шире снизу, иначе срезается хвост «р».
  names.masks.forEach((mask) => Object.assign(mask.style, { paddingBottom: '0.24em', marginBottom: '-0.24em' }))
  if (!skip) gsap.set(names.chars, { yPercent: 135 })
  if (introWanted) intro()
})

let introDone = false
let introWanted = false
function intro() {
  introWanted = true
  if (introDone || !names) return
  introDone = true
  gsap.timeline()
    .fromTo('.hero__photo img', { scale: 1.18 }, { scale: 1, duration: 2.2, ease: 'power3.out' }, 0)
    .fromTo(names.chars, { yPercent: 135 }, { yPercent: 0, duration: 1, stagger: 0.05, ease: 'power4.out' }, 0.25)
    .fromTo('.hero__deck', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.8)
}

gsap.fromTo('.cover__photo', { scale: 1.08 }, { scale: 1, duration: 2.4, ease: 'power2.out' })
gsap.from('.cover__lines li', { x: -28, opacity: 0, duration: 0.8, stagger: 0.12, delay: 0.3, ease: 'power3.out' })

async function openCover() {
  const tl = gsap.timeline()
  tl.to('.cover__shade', { opacity: 1, duration: 0.9, ease: 'power1.in' }, 0)
  tl.to('.cover', { rotateY: -104, transformPerspective: 1700, transformOrigin: '0% 50%', duration: 1.35, ease: 'power2.inOut' }, 0)
  tl.add(intro, 0.55)
  tl.to('.cover', { opacity: 0, duration: 0.25 }, 1.1)
  await tl.then()
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
if (skip) intro()

/* ---------- цитата проступает по словам ---------- */

$$('[data-words]').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/)
  el.textContent = ''
  const spans = words.map((word, i) => {
    const span = document.createElement('span')
    span.textContent = word
    el.append(span, i < words.length - 1 ? ' ' : '')
    return span
  })
  gsap.fromTo(spans, { opacity: 0.16 }, { opacity: 1, stagger: 0.5, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'top 38%', scrub: true } })
})

/* ---------- фотосессия листается ---------- */

{
  const leaves = $$('.leaf')
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.flip', start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
  gsap.set(leaves, { transformPerspective: 1500 })
  leaves.slice(0, -1).forEach((leaf, i) => {
    tl.to(leaf, { rotateY: -168, duration: 1, ease: 'power1.inOut' }, i)
    tl.to(leaf, { zIndex: 1 + i, duration: 0.01 }, i + 0.5)
  })
  tl.to({}, { duration: 0.35 })
}

gsap.fromTo('.place__cover img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.place__cover', start: 'top bottom', end: 'bottom top', scrub: true } })

gsap.fromTo('.pick', { yPercent: 14 }, { yPercent: 0, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: '.picks', start: 'top 92%', end: 'top 45%', scrub: true } })

ready.then(() => ScrollTrigger.refresh())
