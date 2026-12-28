// Макет 6: кожаный альбом перелистывается, листки календаря отрываются, плёнка едет за прокруткой.
import { $, $$, date, rng, gate, start, fonts } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)

/* ---------- отрывной календарь: листки за несколько дней до свадьбы ---------- */

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEK = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']
const pad = $('.tear__pad')
for (let back = 0; back <= 4; back++) {
  const d = new Date(date)
  d.setDate(d.getDate() - back)
  const sheet = document.createElement('div')
  sheet.className = back === 0 ? 'sheet-day is-wedding' : 'sheet-day'
  const month = document.createElement('span')
  month.textContent = MONTHS[d.getMonth()]
  const num = document.createElement('b')
  num.textContent = String(d.getDate())
  const day = document.createElement('em')
  day.textContent = back === 0 ? 'наша свадьба' : WEEK[d.getDay()]
  sheet.append(month, num, day)
  // Листок дня свадьбы кладётся первым и остаётся внизу.
  pad.append(sheet)
}
start()

/* ---------- кожа: зерно и складки рисуются кодом ---------- */

{
  const canvas = $('.leather__grain')
  const draw = () => {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width) return
    const k = Math.min(1.5, devicePixelRatio || 1)
    canvas.width = Math.round(rect.width * k)
    canvas.height = Math.round(rect.height * k)
    const g = canvas.getContext('2d')
    g.setTransform(k, 0, 0, k, 0, 0)
    const W = rect.width
    const H = rect.height
    const R = rng(77)
    g.fillStyle = '#5a2317'
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < W * H * 0.05; i++) {
      const x = R() * W
      const y = R() * H
      const r = 0.6 + R() * 2.2
      g.fillStyle = R() > 0.5 ? `rgba(150, 70, 45, ${0.05 + R() * 0.12})` : `rgba(20, 4, 0, ${0.06 + R() * 0.16})`
      g.beginPath()
      g.ellipse(x, y, r, r * (0.5 + R() * 0.5), R() * 3, 0, Math.PI * 2)
      g.fill()
    }
    g.lineCap = 'round'
    for (let i = 0; i < 90; i++) {
      let x = R() * W
      let y = R() * H
      let a = R() * Math.PI * 2
      g.strokeStyle = `rgba(15, 3, 0, ${0.1 + R() * 0.16})`
      g.lineWidth = 0.6 + R()
      g.beginPath()
      g.moveTo(x, y)
      for (let k2 = 0; k2 < 6; k2++) {
        a += (R() - 0.5) * 1.3
        x += Math.cos(a) * 7
        y += Math.sin(a) * 7
        g.lineTo(x, y)
      }
      g.stroke()
    }
    const light = g.createRadialGradient(W * 0.3, H * 0.2, 10, W * 0.45, H * 0.45, H * 0.8)
    light.addColorStop(0, 'rgba(255, 190, 150, 0.22)')
    light.addColorStop(1, 'rgba(0, 0, 0, 0.35)')
    g.fillStyle = light
    g.fillRect(0, 0, W, H)
  }
  new ResizeObserver(draw).observe(canvas)
}

/* ---------- открытие альбома ---------- */

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.hero__pre', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8 }, 0.1)
    .fromTo('.hero__polaroid', { opacity: 0, y: 90, rotate: 9, scale: 1.1 }, { opacity: 1, y: 0, rotate: -3.5, scale: 1, duration: 1.3, ease: 'back.out(1.25)' }, 0.15)
    .fromTo('.hero__names', { opacity: 1, clipPath: 'inset(-20% 100% -30% -5%)' }, { clipPath: 'inset(-20% -5% -30% -5%)', duration: 1.4, ease: 'power1.inOut' }, 0.8)
}

async function openCover() {
  const tl = gsap.timeline()
  tl.to('.cover__open', { opacity: 0, y: 14, duration: 0.3 }, 0)
  tl.to('.album', { rotateX: 0, xPercent: 16, duration: 1.1, ease: 'power2.inOut' }, 0)
  tl.to('.album__front', { rotateY: -162, duration: 1.25, ease: 'power2.inOut' }, 0.15)
  tl.to('.album__leaf--1', { rotateY: -158, duration: 0.95, ease: 'power2.inOut' }, 1.15)
  tl.to('.album__leaf--2', { rotateY: -154, duration: 0.95, ease: 'power2.inOut' }, 1.65)
  tl.to('.album', { scale: 2.6, xPercent: 0, yPercent: 8, duration: 1.1, ease: 'power3.in' }, 2.55)
  tl.add(intro, 3.35)
  tl.to('.cover', { opacity: 0, duration: 0.5 }, 3.3)
  await tl.then()
}

gate({ cover: $('.cover'), button: $('.cover__open'), content: $('.invite'), open: openCover })
if (document.documentElement.classList.contains('skip-cover')) intro()

/* ---------- плёнка едет вбок по мере прокрутки ---------- */

{
  const strip = $('.reel__strip')
  gsap.fromTo(strip, { x: () => innerWidth * 0.06 }, {
    x: () => -(strip.scrollWidth - $('.reel').clientWidth),
    ease: 'none',
    scrollTrigger: { trigger: '.reel', start: 'top 85%', end: 'bottom 10%', scrub: 0.6, invalidateOnRefresh: true },
  })
}

/* ---------- листки отрываются ---------- */

{
  const sheets = $$('.sheet-day')
  // Последним в DOM лежит самый ранний день, он сверху и отрывается первым.
  const torn = sheets.slice(1).reverse()
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.tear', start: 'top 72%', end: 'top 12%', scrub: 0.5 } })
  const R = rng(4)
  torn.forEach((sheet) => {
    tl.to(sheet, { rotate: 14 + R() * 26, rotateX: 35, y: 190 + R() * 90, x: (R() - 0.5) * 120, opacity: 0, duration: 1, ease: 'power2.in' })
  })
}

fonts([['400 40px "Bad Script"', 'Елена и Павел']]).then(() => ScrollTrigger.refresh())
