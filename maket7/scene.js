// Макет 7: вихрь блёсток складывается в инициалы, созвездие рисуется по прокрутке, кольца отсчитывают время.
import { $, $$, date, gate, start, fonts } from '../assets/invite/core.js'
import { glitter } from './glitter.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const root = document.documentElement
const skip = root.classList.contains('skip-cover')
const canvas = $('.cover__glitter')
let sparks = null
let opening = false

// Буквы инициалов берутся из шрифта, поэтому сначала ждём его.
const ready = fonts([['400 80px "Great Vibes"', 'КА']]).then(() => {
  sparks = glitter(canvas)
  if (!sparks) {
    root.classList.add('no-gl')
    return
  }
  sparks.run()
  if (!skip && !opening) gsap.to(sparks.uniforms.uForm, { value: 1, duration: 3.2, delay: 0.5, ease: 'power1.inOut' })
})

function toHero() {
  if (!sparks) return
  sparks.toDust()
  $('.hero').insertBefore(canvas, $('.hero__text'))
  canvas.classList.remove('cover__glitter')
  gsap.fromTo(sparks.uniforms.uOpacity, { value: 0 }, { value: 0.85, duration: 2 })
}

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.hero__night', { scale: 1.18, filter: 'brightness(0.4)' }, { scale: 1, filter: 'brightness(1)', duration: 2.6 }, 0)
    .fromTo('.hero__pre', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 0.4)
    .fromTo('.hero__names > *', { opacity: 0, y: 30, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.4, stagger: 0.25 }, 0.6)
    .fromTo('.hero__date', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.7)
}

async function openCover() {
  opening = true
  const tl = gsap.timeline()
  tl.to(['.cover__text', '.cover__open'], { opacity: 0, duration: 0.4 }, 0)
  if (sparks) {
    tl.to(sparks.uniforms.uForm, { value: 1, duration: 0.2 }, 0)
    tl.to(sparks.uniforms.uExplode, { value: 1, duration: 1.5, ease: 'power1.in' }, 0.2)
  }
  tl.to('.cover', { backgroundColor: 'rgba(7, 8, 12, 0)', duration: 0.9, ease: 'power1.in' }, 0.7)
  tl.add(intro, 0.9)
  tl.to(canvas, { opacity: 0, duration: 0.5 }, 1.45)
  await tl.then()
  toHero()
  gsap.set(canvas, { opacity: 1 })
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
if (skip) {
  ready.then(toHero)
  intro()
}

/* ---------- созвездие рисуется по прокрутке ---------- */

{
  const box = $('.sky')
  const svg = $('.sky__lines')
  const path = $('.sky__lines path')
  // Линия идёт от большой звезды вниз по краю, мимо текста, и только в промежутке уходит к следующей.
  const build = () => {
    const stars = $$('.star', box)
    const points = []
    $$('circle', svg).forEach((c) => c.remove())
    stars.forEach((li, i) => {
      const x = li.classList.contains('star--right') ? li.offsetLeft + li.offsetWidth - 7 : li.offsetLeft + 7
      const minor = (y) => {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
        dot.setAttribute('r', '2.5')
        svg.append(dot)
        points.push([x, y])
      }
      // Подход сверху, чтобы косая линия не пересекала год.
      if (i > 0) minor(li.offsetTop - 14)
      points.push([x, li.offsetTop + 13])
      if (i < stars.length - 1) minor(li.offsetTop + li.offsetHeight + 8)
    })
    svg.setAttribute('viewBox', `0 0 ${box.clientWidth} ${box.clientHeight}`)
    path.setAttribute('d', 'M' + points.map((p) => p.join(' ')).join(' L'))
  }
  new ResizeObserver(build).observe(box)
  build()
  gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: box, start: 'top 75%', end: 'bottom 70%', scrub: 0.4 } })
}

/* ---------- кольца: доля пройденного в каждой единице ---------- */

{
  const total = Math.max(1, Math.ceil((date.getTime() - Date.now()) / 86400000))
  const max = { days: total, hours: 24, minutes: 60, seconds: 60 }
  const set = (cell, value) => {
    const arc = cell.querySelector('.ring__arc')
    arc.style.strokeDashoffset = String(1 - Math.max(0.02, value / max[cell.dataset.unit]))
  }
  $$('.rings [data-unit]').forEach((cell) => set(cell, Number(cell.querySelector('[data-num]').textContent)))
  $('.rings').addEventListener('tick', (e) => set(e.target, e.detail.value))
}

gsap.fromTo('.place__photo img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.place__photo', start: 'top bottom', end: 'center center', scrub: true } })
