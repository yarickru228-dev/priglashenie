// Макет 12: два журавлика встречаются на обложке и улетают, а по прокрутке стая складывается в кольцо.
import { $, $$, start, gate, onOpen, clamp, lerp, preview, low, rng, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

const gsap = window.gsap
start()

/* ---------- обложка ---------- */
const red = $('.cover__crane--red')
const white = $('.cover__crane--white')
let hover = null
if (document.contains(red) && !preview) {
  gsap.from(red, { x: '-85vw', y: 90, rotation: -18, duration: 2, ease: 'power3.out', delay: 0.15 })
  gsap.from(white, { x: '85vw', y: -70, rotation: 18, duration: 2, ease: 'power3.out', delay: 0.35 })
  gsap.from('.cover__sun', { scale: 0.6, autoAlpha: 0, duration: 1.6, ease: 'power2.out' })
  gsap.from('.cover__text > *', { y: 18, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 1.1 })
  hover = gsap.to([red, white], { y: '+=10', duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4, stagger: 0.5 })
  gsap.set(['.hero__card', '.hero__caption'], { autoAlpha: 0, y: 30 })
  gsap.set('.hero__print', { scale: 1.12 })
}

gate({
  cover: $('.cover'),
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    hover?.kill()
    // солнце становится окном в гравюру: круг растёт из его центра на весь первый экран
    const portal = $('.cover__portal')
    const print = $('.cover__portal img')
    const hero = $('.hero').getBoundingClientRect()
    const sun = $('.cover__sun').getBoundingClientRect()
    portal.style.left = `${hero.left}px`
    portal.style.width = `${hero.width}px`
    const cx = sun.left + sun.width / 2 - hero.left
    const cy = sun.top + sun.height / 2
    const full = Math.hypot(Math.max(cx, hero.width - cx), Math.max(cy, portal.offsetHeight - cy)) + 4
    const ring = { r: sun.width / 2 }
    const clip = () => { portal.style.clipPath = `circle(${ring.r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` }
    clip()
    gsap.timeline({ onComplete: done })
      .to('.cover__text', { autoAlpha: 0, y: 14, duration: 0.35, ease: 'power2.in' }, 0)
      // взмах и вдвоём вверх
      .to(red, { x: '+=18vw', y: '+=16', rotation: 6, duration: 0.45, ease: 'sine.inOut' }, 0.05)
      .to(white, { x: '-=14vw', y: '-=8', rotation: -6, duration: 0.45, ease: 'sine.inOut' }, 0.05)
      .to(red, { x: '+=40vw', y: '-=120vh', rotation: 24, scale: 0.55, duration: 1.15, ease: 'power2.in' }, 0.55)
      .to(white, { x: '+=18vw', y: '-=110vh', rotation: 16, scale: 0.5, duration: 1.15, ease: 'power2.in' }, 0.65)
      .fromTo(portal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'sine.inOut' }, 0.7)
      .to(ring, { r: full, duration: 1.35, ease: 'power3.inOut', onUpdate: clip }, 0.95)
      .fromTo(print, { scale: 1.45 }, { scale: 1.12, duration: 1.6, ease: 'power2.out' }, 0.7)
  }),
})

onOpen(() => {
  if (preview) return
  gsap.timeline()
    .to('.hero__print', { scale: 1, duration: 2.6, ease: 'power3.out' }, 0)
    .to('.hero__card', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.5)
    .to('.hero__caption', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.9)
})

/* ---------- кольцо из тысячи ---------- */
const flock = $('.ring__flock')
const count = $('[data-count]')
const section = $('.ring')
const N = low ? 30 : 44
const COLORS = ['red', 'gold', 'red', 'ivory', 'red', 'indigo']
const random = rng(1000)
const birds = Array.from({ length: N }, (_, i) => {
  const img = new Image()
  img.src = `../assets/invite/art/m12-crane-${COLORS[i % COLORS.length]}.webp`
  img.alt = ''
  flock.append(img)
  const angle = (i / N) * Math.PI * 2 - Math.PI / 2
  return {
    img,
    angle,
    jitter: (random() - 0.5) * 0.09,
    size: 0.82 + random() * 0.34,
    from: { a: angle + (random() - 0.5) * 2.2, r: 1.7 + random() * 0.8, rot: (random() - 0.5) * 200 },
    start: (i / N) * 0.7 + random() * 0.04,
  }
})
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

function layout(p) {
  const w = flock.clientWidth
  const h = flock.clientHeight
  const R = Math.min(w * 0.4, h * 0.3)
  for (const b of birds) {
    const t = easeOut(clamp((p - b.start) / 0.24, 0, 1))
    const target = { x: Math.cos(b.angle) * R * (1 + b.jitter), y: Math.sin(b.angle) * R * (1 + b.jitter) }
    const x = lerp(Math.cos(b.from.a) * R * b.from.r * 1.6, target.x, t)
    const y = lerp(Math.sin(b.from.a) * R * b.from.r * 1.6, target.y, t)
    // летят по кругу головой вперёд
    const heading = (b.angle * 180) / Math.PI + 90
    const rot = lerp(b.from.rot, heading, t)
    b.img.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${(b.size * (0.6 + 0.4 * t)).toFixed(3)})`
    b.img.style.opacity = t > 0.02 ? '1' : '0'
  }
  count.textContent = String(Math.round(clamp(p / 0.94, 0, 1) * 1000))
  section.classList.toggle('is-full', p > 0.94)
}

scrolly(section, { stage: $('.ring__stage'), end: 0.9, lead: 0.35, render: layout })
window.addEventListener('resize', () => { if (section.classList.contains('is-static')) layout(1) })

/* ---------- журавлик после анкеты ---------- */
document.addEventListener('rsvp:done', () => {
  if (preview) return
  gsap.fromTo('.rsvp__crane', { x: -160, y: 80, rotation: -20, scale: 0.4 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.4, ease: 'power3.out' })
})

fonts([['400 40px "Tenor Sans"', 'Мира Даниил'], ['italic 400 18px "EB Garamond"', 'сосна']]).then(() => window.ScrollTrigger?.refresh())
