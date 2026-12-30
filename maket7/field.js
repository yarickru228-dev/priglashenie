/*!
 * Золотое поле созвездия: переделка Constellation Field, MIT License, Copyright (c) 2026 Meng To.
 * https://github.com/MengTo/threeui · полный текст: app/invite/THIRD-PARTY.md
 * Изменено: рисуется в пределах раздела, а не всего окна; звёзды не перемешиваются, когда на телефоне
 * прячется адресная строка; скорость не зависит от частоты экрана; поле идёт за камерой карты,
 * а зажжённый год тянет нити к соседним звёздам.
 */
import { clamp, dpr, loop, rng } from '../assets/invite/core.js'

const GOLD = '#e6c879'

// view: камера карты в координатах её viewBox (390×720) и то, какие годы уже горят
export function field(canvas, stage, points, view) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const random = rng(23)
  let width = 0
  let height = 0
  let scale = 1
  let left = 0
  let top = 0

  // с запасом за краями карты, чтобы камера не открывала пустоту
  const nodes = Array.from({ length: window.innerWidth < 700 ? 56 : 90 }, () => ({
    x: random() * 600 - 105,
    y: random() * 900 - 90,
    vx: (random() - 0.5) * 9,
    vy: (random() - 0.5) * 9,
    r: 1 + random() * random() * 2.1,
    phase: random() * Math.PI * 2,
    pullX: 0,
    pullY: 0,
    sx: 0,
    sy: 0,
  }))
  const grown = points.map(() => 0)
  const finger = { x: 0, y: 0, on: false }

  const resize = () => {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = box.width
    height = box.height
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    scale = Math.min(width / 390, height / 720)
    left = (width - 390 * scale) / 2
    top = (height - 720 * scale) / 2
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  // палец или мышь слегка притягивают звёзды
  const move = (e) => {
    const box = canvas.getBoundingClientRect()
    finger.x = e.clientX - box.left
    finger.y = e.clientY - box.top
    finger.on = true
  }
  const release = () => (finger.on = false)
  stage.addEventListener('pointermove', move, { passive: true })
  stage.addEventListener('pointerdown', move, { passive: true })
  for (const type of ['pointerleave', 'pointercancel', 'pointerup']) stage.addEventListener(type, release, { passive: true })

  const line = (ax, ay, bx, by, alpha) => {
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.stroke()
  }
  const dot = (x, y, r, alpha) => {
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  loop(canvas, (time, dt) => {
    if (!width) return
    ctx.clearRect(0, 0, width, height)
    // поле дальше карты: за камерой идёт вполовину
    const zoom = 1 + (view.k - 1) * 0.35
    const camX = 195 + (view.x - 195) * 0.55
    const camY = 285 + (view.y - 285) * 0.55
    const ease = 1 - Math.exp(-dt * 6)

    for (const node of nodes) {
      node.x += node.vx * dt
      node.y += node.vy * dt
      if (node.x < -105 || node.x > 495) node.vx *= -1
      if (node.y < -90 || node.y > 810) node.vy *= -1
      const x = left + scale * (195 + zoom * (node.x - camX))
      const y = top + scale * (320 + zoom * (node.y - camY))
      const near = finger.on && Math.hypot(finger.x - x, finger.y - y) < 170
      node.pullX += ((near ? (finger.x - x) * 0.28 : 0) - node.pullX) * ease
      node.pullY += ((near ? (finger.y - y) * 0.28 : 0) - node.pullY) * ease
      node.sx = x + node.pullX
      node.sy = y + node.pullY
    }

    ctx.strokeStyle = GOLD
    ctx.fillStyle = GOLD
    ctx.lineWidth = 1
    const link = clamp(width * 0.27, 96, 156)
    const glow = view.overview ? 0.7 : 0.56
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]
        const d = Math.hypot(a.sx - b.sx, a.sy - b.sy)
        if (d < link) line(a.sx, a.sy, b.sx, b.sy, (1 - d / link) * glow)
      }
    }

    // нити от зажжённых лет: вырастают из звезды года
    const reach = clamp(width * 0.34, 120, 200)
    points.forEach(([px, py], i) => {
      grown[i] += ((view.lit[i] ? 1 : 0) - grown[i]) * (1 - Math.exp(-dt * 2.4))
      const g = grown[i]
      if (g < 0.02) return
      const x = left + scale * (195 + view.k * (px - view.x))
      const y = top + scale * (320 + view.k * (py - view.y))
      for (const node of nodes) {
        const d = Math.hypot(node.sx - x, node.sy - y)
        if (d > reach) continue
        line(x, y, x + (node.sx - x) * g, y + (node.sy - y) * g, (1 - d / reach) * 0.75 * g)
      }
    })

    for (const node of nodes) {
      const twinkle = 0.7 + 0.3 * Math.sin(time * 1.4 + node.phase)
      dot(node.sx, node.sy, node.r * 3, twinkle * 0.2)
      dot(node.sx, node.sy, node.r, twinkle)
    }
    ctx.globalAlpha = 1
  })
}
