// Макет 4: конверт с сургучом, крупный набор, лента кадров по горизонтали и табло отсчёта.
import { $, $$, dpr, rng, gate, start, fonts, onOpen } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

/* ---------- сургуч: рисуется один раз и делится трещиной пополам ---------- */

const SEAL = 260

function paintSeal() {
  const c = document.createElement('canvas')
  c.width = c.height = SEAL
  const g = c.getContext('2d')
  const R = rng(8)
  const m = SEAL / 2
  const blob = (radius, wobble) => {
    g.beginPath()
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const r = radius * (1 + Math.sin(a * 3 + 1.4) * wobble + Math.sin(a * 7) * wobble * 0.5 + (R() - 0.5) * wobble)
      const x = m + Math.cos(a) * r
      const y = m + Math.sin(a) * r
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.closePath()
  }
  const body = g.createRadialGradient(m * 0.62, m * 0.55, 4, m, m, m)
  body.addColorStop(0, '#4c4c4c')
  body.addColorStop(0.45, '#232323')
  body.addColorStop(1, '#0d0d0d')
  g.fillStyle = body
  blob(m * 0.93, 0.045)
  g.fill()
  const press = g.createRadialGradient(m, m, 0, m, m, m * 0.68)
  press.addColorStop(0, '#202020')
  press.addColorStop(1, '#161616')
  g.fillStyle = press
  g.beginPath()
  g.arc(m, m, m * 0.66, 0, Math.PI * 2)
  g.fill()
  for (const [offset, color] of [[-2.5, 'rgba(0,0,0,0.85)'], [2.5, 'rgba(255,255,255,0.22)']]) {
    g.strokeStyle = color
    g.lineWidth = 4
    g.beginPath()
    g.arc(m + offset, m + offset, m * 0.67, 0, Math.PI * 2)
    g.stroke()
  }
  g.font = `400 ${SEAL * 0.3}px "Prata", serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = 'rgba(0,0,0,0.9)'
  g.fillText('ДР', m - 2, m + 2)
  g.fillStyle = 'rgba(255,255,255,0.18)'
  g.fillText('ДР', m + 2, m + 8)
  g.fillStyle = '#3a3a3a'
  g.fillText('ДР', m, m + 5)
  g.strokeStyle = 'rgba(255,255,255,0.16)'
  g.lineWidth = 7
  g.lineCap = 'round'
  g.beginPath()
  g.arc(m, m, m * 0.8, Math.PI * 1.08, Math.PI * 1.38)
  g.stroke()
  return c
}

function splitSeal(source) {
  // при ?open=1 обложки уже нет
  if (!$('.seal__half--l')) return
  const crack = [[0.52, 0], [0.47, 0.2], [0.55, 0.36], [0.45, 0.52], [0.54, 0.7], [0.48, 0.86], [0.5, 1]]
  for (const [canvas, side] of [[$('.seal__half--l'), 0], [$('.seal__half--r'), 1]]) {
    canvas.width = canvas.height = SEAL
    const g = canvas.getContext('2d')
    g.beginPath()
    g.moveTo(side ? SEAL : 0, 0)
    for (const [x, y] of crack) g.lineTo(x * SEAL, y * SEAL)
    g.lineTo(side ? SEAL : 0, SEAL)
    g.closePath()
    g.clip()
    g.drawImage(source, 0, 0)
  }
}

fonts([['400 80px "Prata"', 'ДР']]).then(() => splitSeal(paintSeal()))

/* ---------- открытие ---------- */

const cover = $('.cover')
let introDone = false

function intro() {
  if (introDone) return
  introDone = true
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo('.hero__photo', { clipPath: 'inset(18% 14% 18% 14%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0)
    .fromTo('.hero__photo img', { scale: 1.25 }, { scale: 1, duration: 2.4 }, 0)
    .fromTo('.line > span', { y: 0, yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.12 }, 0.45)
    .fromTo('.hero__date', { opacity: 0 }, { opacity: 1, duration: 1 }, 1.3)
}

async function openCover() {
  const tl = gsap.timeline()
  tl.to(['.cover__top', '.cover__hint'], { opacity: 0, duration: 0.3 }, 0)
  tl.to('.env__seal', { scale: 1.08, duration: 0.18, ease: 'power2.out' }, 0)
  tl.to('.seal__half--l', { x: -34, y: 90, rotate: -38, opacity: 0, duration: 0.85, ease: 'power2.in' }, 0.18)
  tl.to('.seal__half--r', { x: 40, y: 110, rotate: 46, opacity: 0, duration: 0.85, ease: 'power2.in' }, 0.22)
  tl.to('.env__flap', { rotateX: 180, duration: 0.75, ease: 'power2.inOut' }, 0.5)
  tl.set('.env__flap', { zIndex: 1 }, 0.88)
  tl.to('.env__letter', { yPercent: -62, duration: 0.8, ease: 'power3.inOut' }, 1.05)
  tl.to('.env__letter', { scale: 1.12, duration: 0.8, ease: 'power3.inOut' }, 1.05)
  tl.to(['.env__back', '.env__pocket', '.env__flap', '.env__seal'], { y: '60vh', opacity: 0, duration: 0.8, ease: 'power3.in' }, 1.7)
  tl.to('.env__letter', { yPercent: -40, scale: 4.2, duration: 0.9, ease: 'power3.in' }, 1.85)
  tl.to('.env__letter > span', { opacity: 0, duration: 0.3 }, 1.95)
  tl.add(intro, 2.45)
  tl.to(cover, { opacity: 0, duration: 0.55, ease: 'power1.inOut' }, 2.55)
  await tl.then()
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: openCover })
if (document.documentElement.classList.contains('skip-cover')) intro()

/* ---------- бегущая строка ускоряется от прокрутки ---------- */

{
  const track = $('.marquee__track')
  const loopTween = gsap.to(track, { xPercent: -50, duration: 18, ease: 'none', repeat: -1 })
  ScrollTrigger.create({
    onUpdate: (self) => {
      const boost = 1 + Math.min(4, Math.abs(self.getVelocity()) / 500)
      gsap.to(loopTween, { timeScale: boost, duration: 0.2, overwrite: true, onComplete: () => gsap.to(loopTween, { timeScale: 1, duration: 0.8 }) })
    },
  })
}

/* ---------- кадры едут вбок, пока секция приклеена ---------- */

onOpen(() => {
  const section = $('.film')
  const pin = $('.film__pin')
  const track = $('.film__track')
  const bar = $('.film__bar i')
  const distance = () => Math.max(0, track.scrollWidth - pin.clientWidth)
  const size = () => {
    section.style.height = `${pin.offsetHeight + distance()}px`
  }
  size()
  addEventListener('resize', size)
  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        bar.style.transform = `scaleX(${self.progress})`
      },
    },
  })
  ScrollTrigger.refresh()
})

gsap.fromTo('.place__photo img', { yPercent: -12 }, {
  yPercent: 0,
  ease: 'none',
  scrollTrigger: { trigger: '.place__photo', start: 'top bottom', end: 'bottom top', scrub: true },
})

/* ---------- текущая строка расписания инвертируется ---------- */

$$('.hours li').forEach((li) => {
  ScrollTrigger.create({
    trigger: li,
    start: 'top 58%',
    end: 'bottom 58%',
    toggleClass: 'is-now',
  })
})

/* ---------- табло ---------- */

function half(cls, text) {
  const el = document.createElement('span')
  el.className = `half ${cls}`
  const inner = document.createElement('span')
  inner.textContent = text
  el.append(inner)
  return el
}

$$('.board [data-unit]').forEach((cell) => {
  const tile = cell.querySelector('.tile')
  let value = cell.querySelector('[data-num]').textContent
  const top = half('top', value)
  const bottom = half('bottom', value)
  const leaf = document.createElement('span')
  leaf.className = 'leaf'
  const front = half('top', value)
  const back = half('bottom', value)
  leaf.append(front, back)
  tile.append(top, bottom, leaf)
  gsap.set(leaf, { autoAlpha: 0 })
  cell.addEventListener('tick', (e) => {
    const next = e.detail.text
    if (next === value) return
    front.firstChild.textContent = value
    back.firstChild.textContent = next
    top.firstChild.textContent = next
    bottom.firstChild.textContent = value
    value = next
    gsap.fromTo(leaf, { rotateX: 0, autoAlpha: 1 }, {
      rotateX: -180,
      duration: 0.55,
      ease: 'power2.in',
      overwrite: true,
      onComplete: () => {
        bottom.firstChild.textContent = next
        gsap.set(leaf, { autoAlpha: 0 })
      },
    })
  })
})
