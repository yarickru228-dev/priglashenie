// Макет 2: занавес из жемчужных нитей с простой физикой, складное письмо, линия прилива.
import { $, $$, dpr, rng, loop, pointer, gate, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')

function pearlSprite(radius) {
  const c = document.createElement('canvas')
  const size = Math.ceil(radius * 2 * dpr) + 2
  c.width = c.height = size
  const g = c.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 1, 1)
  const grad = g.createRadialGradient(radius * 0.66, radius * 0.6, radius * 0.05, radius, radius, radius)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.35, '#eef1f3')
  grad.addColorStop(0.72, '#c3ced7')
  grad.addColorStop(1, '#8395a4')
  g.fillStyle = grad
  g.beginPath()
  g.arc(radius, radius, radius, 0, Math.PI * 2)
  g.fill()
  return { canvas: c, size: size / dpr }
}

function curtain() {
  const canvas = $('.cover__pearls')
  const g = canvas.getContext('2d')
  const touch = pointer()
  const sprites = [pearlSprite(5.5), pearlSprite(3.4), pearlSprite(7.5)]
  let W = 0
  let H = 0
  let strands = []
  const state = { gravity: 0.32, drop: 0 }

  const build = () => {
    const rect = canvas.getBoundingClientRect()
    W = rect.width
    H = rect.height
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const R = rng(5)
    const count = Math.max(11, Math.round(W / 27))
    const seg = 13
    strands = Array.from({ length: count }, (_, i) => {
      const x = ((i + 0.5) / count) * W
      const edge = Math.abs(x / W - 0.5) * 2
      // Посередине нити короткие, чтобы были видны имена.
      const length = H * (0.14 + 0.72 * Math.pow(edge, 2.1)) + R() * 50
      const n = Math.max(5, Math.round(length / seg))
      const points = Array.from({ length: n }, (_, k) => ({ x, y: -12 + k * seg, px: x, py: -12 + k * seg }))
      return { points, seg, anchor: x, home: x, phase: R() * 6 }
    })
  }
  new ResizeObserver(build).observe(canvas)
  build()

  const run = loop(canvas, (t) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    for (const strand of strands) {
      const p = strand.points
      p[0].x = strand.anchor
      p[0].y = -12 + state.drop
      for (let k = 1; k < p.length; k++) {
        const q = p[k]
        const vx = (q.x - q.px) * 0.982
        const vy = (q.y - q.py) * 0.982
        q.px = q.x
        q.py = q.y
        q.x += vx + Math.sin(t * 0.8 + strand.phase + k * 0.07) * 0.014
        q.y += vy + state.gravity
        const dx = q.x - touch.px
        const dy = q.y - touch.py
        const d2 = dx * dx + dy * dy
        if (d2 < 2500) {
          const d = Math.sqrt(d2) || 1
          const f = (50 - d) / 50
          q.x += (dx / d) * f * 7
          q.y += (dy / d) * f * 2.5
        }
      }
      for (let it = 0; it < 4; it++) {
        for (let k = 1; k < p.length; k++) {
          const a = p[k - 1]
          const b = p[k]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) || 1
          const diff = (d - strand.seg) / d
          if (k === 1) {
            b.x -= dx * diff
            b.y -= dy * diff
          } else {
            a.x += dx * diff * 0.5
            a.y += dy * diff * 0.5
            b.x -= dx * diff * 0.5
            b.y -= dy * diff * 0.5
          }
        }
      }
      g.strokeStyle = 'rgba(105, 128, 146, 0.45)'
      g.lineWidth = 0.8
      g.beginPath()
      g.moveTo(p[0].x, p[0].y)
      for (let k = 1; k < p.length; k++) g.lineTo(p[k].x, p[k].y)
      g.stroke()
      for (let k = 1; k < p.length; k++) {
        const last = k === p.length - 1
        const s = sprites[last ? 2 : k % 3 === 0 ? 0 : 1]
        g.drawImage(s.canvas, p[k].x - s.size / 2, p[k].y - s.size / 2, s.size, s.size)
      }
    }
  })

  return {
    open() {
      const tl = gsap.timeline()
      for (const strand of strands) {
        const side = strand.home < W / 2 ? -1 : 1
        const fromCenter = Math.abs(strand.home - W / 2) / (W / 2)
        tl.to(strand, {
          anchor: side < 0 ? -40 - (1 - fromCenter) * 20 : W + 40 + (1 - fromCenter) * 20,
          duration: 1.5,
          ease: 'power2.inOut',
        }, fromCenter * 0.35)
      }
      tl.to(state, { gravity: 0.7, duration: 1.2 }, 0)
      tl.to(state, { drop: H * 0.25, duration: 1.1, ease: 'power2.in' }, 1.1)
      return tl
    },
    stop: () => run.stop(),
  }
}

const pearls = curtain()

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.hero__sea', { scale: 1.12 }, { scale: 1, duration: 3 }, 0)
    .fromTo('.hero__pre', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 0.2)
    .fromTo('.hero__names > *', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.18 }, 0.35)
    .fromTo('.hero__date', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.2)
}

async function openCover() {
  const tl = gsap.timeline()
  tl.to(['.cover__text', '.cover__bottom'], { opacity: 0, duration: 0.45, ease: 'power2.in' }, 0)
  tl.add(pearls.open(), 0.1)
  tl.to('.cover__sea', { opacity: 0, duration: 0.9, ease: 'power1.inOut' }, 1.1)
  tl.to(cover, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.6 }, 1.1)
  tl.add(intro, 1.1)
  tl.to('.cover__pearls', { opacity: 0, duration: 0.5 }, 1.9)
  await tl.then()
  pearls.stop()
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: openCover })
if (document.documentElement.classList.contains('skip-cover')) {
  pearls.stop()
  intro()
}

/* ---------- письмо разворачивается по прокрутке ---------- */

{
  const top = $('.letter__flap--top')
  const bottom = $('.letter__flap--bottom')
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.letter', start: 'top 85%', end: 'top 25%', scrub: 0.6 } })
  tl.fromTo(top, { rotateX: -105, '--shade': 0.35 }, { rotateX: 0, '--shade': 0, ease: 'none' }, 0)
  tl.fromTo(bottom, { rotateX: 105, '--shade': 0.35 }, { rotateX: 0, '--shade': 0, ease: 'none' }, 0.25)
}

/* ---------- фото места плывёт чуть медленнее страницы ---------- */

gsap.fromTo('.place__photo img', { yPercent: -14 }, {
  yPercent: 0,
  ease: 'none',
  scrollTrigger: { trigger: '.place__photo', start: 'top bottom', end: 'bottom top', scrub: true },
})

/* ---------- линия прилива ---------- */

{
  const box = $('.tide')
  const svg = $('.tide__line')
  const path = $('.tide__line path')
  // Волна проходит ровно через центр каждой жемчужины.
  const build = () => {
    const h = box.clientHeight
    svg.setAttribute('viewBox', `0 0 56 ${h}`)
    let d = 'M 28 0'
    let prev = 0
    $$('li', box).forEach((li, i) => {
      const y = li.offsetTop + 13.5
      const side = i % 2 ? -18 : 18
      d += ` C ${28 + side} ${prev + (y - prev) * 0.33}, ${28 - side} ${prev + (y - prev) * 0.67}, 28 ${y}`
      prev = y
    })
    path.setAttribute('d', d)
  }
  new ResizeObserver(build).observe(box)
  build()
  gsap.to(path, {
    strokeDashoffset: 0,
    ease: 'none',
    scrollTrigger: { trigger: box, start: 'top 75%', end: 'bottom 60%', scrub: 0.5 },
  })
}

/* ---------- секунды перекатываются ---------- */

$('.columns').addEventListener('tick', (e) => {
  const num = e.target.querySelector('[data-num]')
  if (num) gsap.fromTo(num, { yPercent: 55, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' })
})
