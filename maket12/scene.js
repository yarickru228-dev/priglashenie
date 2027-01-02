// Макет 12: два журавлика встречаются на обложке и улетают, а по прокрутке стая складывается в кольцо.
import { $, $$, start, gate, onOpen, onceVisible, clamp, lerp, preview, low, rng, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { has3d } from '../assets/invite/three/kit.js'
import { coverCranes, ringCranes, replyCrane } from './cranes.js'

const gsap = window.gsap
start()

/* ---------- обложка ---------- */
const red = $('.cover__crane--red')
const white = $('.cover__crane--white')
let hover = null
let pair = null
const skip = document.documentElement.classList.contains('skip-cover')
if (has3d && !skip && document.contains(red)) {
  red.remove()
  white.remove()
  pair = coverCranes($('.cover'), gsap, { still: preview })
}
if (document.contains($('.cover__sun')) && !preview && !skip) {
  if (!pair) {
    gsap.from(red, { x: '-85vw', y: 90, rotation: -18, duration: 2, ease: 'power3.out', delay: 0.15 })
    gsap.from(white, { x: '85vw', y: -70, rotation: 18, duration: 2, ease: 'power3.out', delay: 0.35 })
    hover = gsap.to([red, white], { y: '+=10', duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4, stagger: 0.5 })
  }
  gsap.from('.cover__sun', { scale: 0.6, autoAlpha: 0, duration: 1.6, ease: 'power2.out' })
  gsap.from('.cover__text > *', { y: 18, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 1.1 })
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
    const tl = gsap.timeline({
      onComplete: () => {
        pair?.dispose()
        done()
      },
    })
    tl.to('.cover__text', { autoAlpha: 0, y: 14, duration: 0.35, ease: 'power2.in' }, 0)
    // взмах и вдвоём вверх
    if (pair) pair.leave(tl)
    else {
      tl.to(red, { x: '+=18vw', y: '+=16', rotation: 6, duration: 0.45, ease: 'sine.inOut' }, 0.05)
        .to(white, { x: '-=14vw', y: '-=8', rotation: -6, duration: 0.45, ease: 'sine.inOut' }, 0.05)
        .to(red, { x: '+=40vw', y: '-=120vh', rotation: 24, scale: 0.55, duration: 1.15, ease: 'power2.in' }, 0.55)
        .to(white, { x: '+=18vw', y: '-=110vh', rotation: 16, scale: 0.5, duration: 1.15, ease: 'power2.in' }, 0.65)
    }
    tl.fromTo(portal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'sine.inOut' }, 0.7)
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
const N = has3d ? (low ? 24 : 30) : low ? 30 : 44
const COLORS = ['red', 'gold', 'red', 'ivory', 'red', 'indigo']
const random = rng(1000)
const birds = Array.from({ length: N }, (_, i) => {
  const color = COLORS[i % COLORS.length]
  let img = null
  if (!has3d) {
    img = new Image()
    img.src = `../assets/invite/art/m12-crane-${color}.webp`
    img.alt = ''
    flock.append(img)
  }
  const angle = (i / N) * Math.PI * 2 - Math.PI / 2
  return {
    img,
    color,
    angle,
    jitter: (random() - 0.5) * 0.09,
    size: 0.82 + random() * 0.34,
    from: { a: angle + (random() - 0.5) * 2.2, r: 1.7 + random() * 0.8, rot: (random() - 0.5) * 200 },
    start: (i / N) * 0.7 + random() * 0.04,
  }
})
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

const fly = has3d ? ringCranes(flock, birds, { still: preview }) : null

function layout(progress) {
  // первые журавлики уже в воздухе, когда блок только показался: пустого экрана с нулём нет
  const p = 0.12 + 0.88 * progress
  count.textContent = String(Math.round(clamp(p / 0.94, 0, 1) * 1000))
  section.classList.toggle('is-full', p > 0.94)
  if (fly) {
    fly(p)
    return
  }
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
}

scrolly(section, { stage: $('.ring__stage'), end: 0.9, lead: 0.35, render: layout })
window.addEventListener('resize', () => { if (section.classList.contains('is-static')) layout(1) })

/* ---------- солнце с датой, снимок, стая ---------- */
for (const [el, margin] of [[$('.sun'), '-24%'], [$('.place__scene'), '-30%'], [$('.flock'), '-8%']]) {
  onceVisible(el, () => el.classList.add('is-in'), `0px 0px ${margin} 0px`)
}

/* ---------- цвета: лист поворачивается уголком, складывается и взлетает журавликом ---------- */
if (!preview) {
  const papers = $('.papers')
  onceVisible(papers, () => {
    $$('.fold', papers).forEach((fold, i) => {
      const paper = $('.paper', fold)
      const bird = $('.fold__crane', fold)
      gsap.timeline({ delay: 0.35 + i * 0.22 })
        .to(paper, { rotation: 45, duration: 0.4, ease: 'power2.inOut' })
        .to(paper, { scaleY: 0.5, duration: 0.25, ease: 'power2.in' })
        .to(paper, { scaleX: 0.5, scaleY: 0.12, duration: 0.22, ease: 'power2.in' })
        .fromTo(bird, { autoAlpha: 0, scale: 0.25, rotation: -35, y: 18 }, { autoAlpha: 1, scale: 1, rotation: 0, y: 0, duration: 0.75, ease: 'back.out(1.7)' }, '-=0.14')
        .to(paper, { rotation: 0, scale: 0.3, yPercent: 62, duration: 0.5, ease: 'power2.out' }, '-=0.6')
        .to(bird, { y: -5, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: 3 })
    })
  }, '0px 0px -22% 0px')
}

/* ---------- ответ: лист с именем складывается в тысяча первого журавлика ---------- */
document.addEventListener('rsvp:done', () => {
  if (preview) return
  const done = $('.reply .rsvp__done')
  const bird = $('.rsvp__crane')
  const words = $$('p', done)
  if (has3d) {
    fold3d(done, bird, words)
    return
  }
  const sheet = document.createElement('div')
  sheet.className = 'sheet'
  for (const text of [$('#name').value.trim(), $('#wish').value.trim()]) {
    if (!text) continue
    const line = document.createElement('p')
    line.textContent = text
    sheet.append(line)
  }
  done.append(sheet)
  gsap.set([bird, ...words], { autoAlpha: 0 })
  gsap.timeline({ onComplete: () => sheet.remove() })
    .fromTo(sheet, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' })
    .to(sheet.children, { autoAlpha: 0, duration: 0.25 }, 1.1)
    .to(sheet, { rotation: 45, scale: 0.8, duration: 0.45, ease: 'power2.inOut' }, 1.2)
    .to(sheet, { scaleY: 0.4, duration: 0.3, ease: 'power2.in' }, 1.7)
    .to(sheet, { scaleX: 0.42, scaleY: 0.14, rotation: 12, duration: 0.28, ease: 'power2.in' }, 2.02)
    .to(sheet, { autoAlpha: 0, duration: 0.12 }, 2.26)
    .fromTo(bird, { autoAlpha: 0, scale: 0.3, rotation: -30 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.6)' }, 2.22)
    // пару взмахов, круг за край и обратно на место
    .to(bird, { scaleY: 0.72, duration: 0.16, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 2.9)
    .to(bird, { x: '62vw', y: -170, rotation: 18, scale: 0.55, duration: 0.85, ease: 'power2.in' }, 3.5)
    .set(bird, { x: '-70vw', y: -90, rotation: -14 })
    .to(bird, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.2, ease: 'power3.out' })
    .to(words, { autoAlpha: 1, duration: 0.7, stagger: 0.15 }, 3.7)
})

async function fold3d(done, bird, words) {
  const stage = document.createElement('div')
  stage.className = 'rsvp__stage'
  stage.setAttribute('aria-hidden', 'true')
  bird.replaceWith(stage)
  gsap.set(words, { autoAlpha: 0, y: 14 })
  stage.scrollIntoView({ block: 'center', behavior: 'smooth' })
  try {
    const tl = await replyCrane(stage, { name: $('#name').value.trim(), wish: $('#wish').value.trim() }, gsap)
    tl.to(words, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.15 }, 4.4)
  } catch {
    stage.replaceWith(bird)
    gsap.set(words, { autoAlpha: 1, y: 0 })
  }
}

fonts([['400 40px "Tenor Sans"', 'Мира Даниил'], ['italic 400 18px "EB Garamond"', 'сосна']]).then(() => window.ScrollTrigger?.refresh())
