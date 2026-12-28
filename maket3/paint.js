// Акварель кодом: каждое пятно собирается из полупрозрачных слоёв с неровным краем.
// Приём с рекурсивной деформацией многоугольника описал художник Тайлер Хоббс.
import { rng, dpr, low } from '../assets/invite/core.js'

export const SCALE = Math.min(dpr, low ? 1.25 : 1.75)
const TAU = Math.PI * 2

const gauss = (R) => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R())

function deform(points, depth, variance, R) {
  let pts = points
  let v = variance
  for (let d = 0; d < depth; d++) {
    const next = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % pts.length]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      next.push(a, [(a[0] + b[0]) / 2 + gauss(R) * v * len, (a[1] + b[1]) / 2 + gauss(R) * v * len])
    }
    pts = next
    v *= 0.7
  }
  return pts
}

function trace(g, pts) {
  g.beginPath()
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
  g.closePath()
}

export function wash(g, outline, color, R, { layers = 12, alpha = 0.08, variance = 0.16, edge = 0.16 } = {}) {
  const base = deform(outline, 2, variance, R)
  g.fillStyle = color
  g.globalAlpha = alpha
  for (let i = 0; i < layers; i++) {
    trace(g, deform(base, 2, variance * 0.55, R))
    g.fill()
  }
  if (edge) {
    // На настоящей бумаге пигмент собирается у края мазка.
    g.strokeStyle = color
    g.globalAlpha = edge
    g.lineWidth = 1
    trace(g, deform(base, 1, variance * 0.3, R))
    g.stroke()
  }
  g.globalAlpha = 1
}

function circle(cx, cy, r, n = 10) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
}

const PETAL = [[0, 0], [0.22, -0.34], [0.58, -0.52], [0.9, -0.38], [1, -0.08], [0.94, 0.06], [0.9, 0.36], [0.58, 0.52], [0.22, 0.34]]
const LEAF = [[0, 0], [0.2, -0.3], [0.48, -0.4], [0.76, -0.26], [1, 0], [0.76, 0.24], [0.48, 0.4], [0.2, 0.3]]

function shape(template, cx, cy, angle, len, wid) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return template.map(([u, v]) => [cx + u * len * c - v * wid * s, cy + u * len * s + v * wid * c])
}

function ring(g, R, cx, cy, count, len, wid, colors, opts, phase = 0) {
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * TAU + gauss(R) * 0.08
    wash(g, shape(PETAL, cx, cy, a, len * (0.9 + R() * 0.2), wid * (0.9 + R() * 0.2)), colors[i % colors.length], R, opts)
  }
}

function dots(g, R, cx, cy, radius, count, color, size, spread = 1) {
  g.fillStyle = color
  for (let i = 0; i < count; i++) {
    const a = R() * TAU
    const r = radius * (spread === 1 ? Math.sqrt(R()) : 1 - R() * spread)
    g.globalAlpha = 0.55 + R() * 0.45
    g.beginPath()
    g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, size * (0.6 + R() * 0.8), 0, TAU)
    g.fill()
  }
  g.globalAlpha = 1
}

function strand(g, from, ctrl, to, color, width, alpha = 0.6) {
  g.strokeStyle = color
  g.lineCap = 'round'
  g.lineWidth = width
  g.globalAlpha = alpha
  g.beginPath()
  g.moveTo(from[0], from[1])
  g.quadraticCurveTo(ctrl[0], ctrl[1], to[0], to[1])
  g.stroke()
  g.globalAlpha = 1
}

function leafAt(g, R, x, y, angle, len, color) {
  wash(g, shape(LEAF, x, y, angle, len, len * 0.62), color, R, { layers: 9, alpha: 0.09, variance: 0.11 })
  strand(g, [x, y], [x + Math.cos(angle + 0.1) * len * 0.5, y + Math.sin(angle + 0.1) * len * 0.5], [x + Math.cos(angle) * len * 0.86, y + Math.sin(angle) * len * 0.86], '#3f6148', 0.8, 0.35)
}

function smallBloom(g, R, x, y, r, colors, center = '#e8a93e') {
  const phase = R() * TAU
  for (let i = 0; i < 5; i++) {
    const a = phase + (i / 5) * TAU
    wash(g, shape(PETAL, x, y, a, r, r * 1.05), colors[i % colors.length], R, { layers: 8, alpha: 0.11, variance: 0.1, edge: 0.1 })
  }
  dots(g, R, x, y, r * 0.2, 6, center, r * 0.09)
}

/* ---------- цветы и листья, рисуются в квадрате s × s ---------- */

export const PAINTERS = {
  peony(g, s, R) {
    const c = s / 2
    ring(g, R, c, c, 7, s * 0.46, s * 0.42, ['#ec9fb1', '#f2b3c0'], { layers: 11, alpha: 0.08 }, 0.2)
    ring(g, R, c, c, 6, s * 0.33, s * 0.32, ['#e37f98', '#ea93a8'], { layers: 11, alpha: 0.085 }, 0.75)
    ring(g, R, c, c, 5, s * 0.2, s * 0.23, ['#c9506d', '#d6657f'], { layers: 11, alpha: 0.1 }, 0.1)
    wash(g, circle(c, c, s * 0.07), '#9d3352', R, { layers: 10, alpha: 0.14 })
    dots(g, R, c, c, s * 0.085, 30, '#dd9a2f', s * 0.011)
  },
  anemone(g, s, R) {
    const c = s / 2
    ring(g, R, c, c, 6, s * 0.46, s * 0.48, ['#c8bee6', '#dad0f0', '#b7aedd'], { layers: 12, alpha: 0.075, variance: 0.12 }, 0.3)
    wash(g, circle(c, c, s * 0.18), '#7b3f73', R, { layers: 10, alpha: 0.055 })
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + gauss(R) * 0.08
      const r = s * (0.13 + R() * 0.06)
      strand(g, [c, c], [c, c], [c + Math.cos(a) * r, c + Math.sin(a) * r], '#3a1f42', 0.8, 0.5)
      g.fillStyle = '#2b1530'
      g.beginPath()
      g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, s * 0.012, 0, TAU)
      g.fill()
    }
    wash(g, circle(c, c, s * 0.085), '#2b1530', R, { layers: 14, alpha: 0.2 })
  },
  ranunculus(g, s, R) {
    const c = s / 2
    const tones = [['#f4bb55', '#f7c96a'], ['#f09f40', '#f3ac4a'], ['#e8843b', '#ec9145'], ['#dd6b37', '#e2763c'], ['#c95332', '#d15d33']]
    const counts = [9, 8, 7, 6, 4]
    const radius = [0.45, 0.36, 0.28, 0.19, 0.11]
    tones.forEach((t, k) => ring(g, R, c, c, counts[k], s * radius[k], s * radius[k] * 0.94, t, { layers: 8, alpha: 0.1, variance: 0.1, edge: 0.22 }, k * 0.5))
    wash(g, circle(c, c, s * 0.04), '#8a3a24', R, { layers: 8, alpha: 0.16 })
  },
  daisy(g, s, R) {
    const c = s / 2
    ring(g, R, c, c, 13, s * 0.46, s * 0.16, ['#e86e55', '#ef8a6a', '#dd5c4c'], { layers: 9, alpha: 0.1, variance: 0.09 }, 0.1)
    wash(g, circle(c, c, s * 0.11), '#6e3b2c', R, { layers: 12, alpha: 0.15 })
    dots(g, R, c, c, s * 0.1, 60, '#f1bd48', s * 0.008)
  },
  blossom(g, s, R) {
    const root = [s * 0.5, s * 0.97]
    const tips = [[0.22, 0.34], [0.4, 0.14], [0.62, 0.22], [0.8, 0.42], [0.55, 0.42], [0.3, 0.56], [0.72, 0.64]]
    for (const [x, y] of tips) strand(g, root, [s * (0.5 + (x - 0.5) * 0.25), s * 0.6], [s * x, s * y], '#5d8a63', s * 0.008, 0.75)
    leafAt(g, R, s * 0.49, s * 0.82, -2.5, s * 0.26, '#7ba377')
    leafAt(g, R, s * 0.52, s * 0.76, -0.6, s * 0.24, '#6e9a6a')
    for (const [x, y] of tips) {
      smallBloom(g, R, s * x, s * y, s * (0.085 + R() * 0.02), ['#7696d4', '#93aee2', '#6a86c6'])
      if (R() > 0.45) smallBloom(g, R, s * (x + (R() - 0.5) * 0.14), s * (y + 0.07), s * 0.05, ['#9ab4e2', '#aec3ea'])
    }
  },
  leaf(g, s, R) {
    const from = [s * 0.08, s * 0.86]
    const angle = Math.atan2(-s * 0.72, s * 0.84)
    const len = Math.hypot(s * 0.84, s * 0.72)
    wash(g, shape(LEAF, from[0], from[1], angle, len, len * 0.62), '#6e9a68', R, { layers: 14, alpha: 0.07, variance: 0.1, edge: 0.22 })
    wash(g, shape(LEAF, from[0], from[1], angle - 0.06, len * 0.86, len * 0.3), '#3f6b4b', R, { layers: 7, alpha: 0.05, variance: 0.12 })
    const tip = [from[0] + Math.cos(angle) * len * 0.92, from[1] + Math.sin(angle) * len * 0.92]
    strand(g, from, [s * 0.46, s * 0.58], tip, '#3c6046', 1.4, 0.55)
    for (let i = 1; i < 6; i++) {
      const k = i / 6.6
      const x = from[0] + (tip[0] - from[0]) * k
      const y = from[1] + (tip[1] - from[1]) * k
      for (const side of [-1, 1]) strand(g, [x, y], [x + s * 0.05, y - s * 0.03], [x + Math.cos(angle + side * 0.75) * s * 0.17, y + Math.sin(angle + side * 0.75) * s * 0.17], '#3c6046', 0.8, 0.3)
    }
  },
  eucalyptus(g, s, R) {
    const a = [s * 0.1, s * 0.9]
    const b = [s * 0.36, s * 0.38]
    const c = [s * 0.9, s * 0.1]
    strand(g, a, b, c, '#6f8a78', s * 0.01, 0.8)
    for (let i = 1; i <= 9; i++) {
      const t = i / 10
      const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0]
      const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]
      const r = s * (0.1 - t * 0.055)
      for (const side of [-1, 1]) {
        const angle = -0.8 + side * 1.35 + (R() - 0.5) * 0.3
        wash(g, circle(x + Math.cos(angle) * r * 1.15, y + Math.sin(angle) * r * 1.15, r), R() > 0.5 ? '#8aaa9d' : '#a8c0ac', R, { layers: 10, alpha: 0.085, variance: 0.1, edge: 0.3 })
      }
    }
  },
  blot(g, s, R, color) {
    const c = s / 2
    wash(g, circle(c, c, s * 0.38), color, R, { layers: 20, alpha: 0.07, variance: 0.2, edge: 0.2 })
    wash(g, circle(c + s * 0.07, c - s * 0.05, s * 0.2), color, R, { layers: 8, alpha: 0.06, variance: 0.25, edge: 0 })
  },
}

function grain(g, w, h, R, amount) {
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = '#000'
  for (let i = 0; i < amount; i++) {
    g.globalAlpha = 0.1 + R() * 0.3
    g.fillRect(R() * w, R() * h, 1, 1)
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
}

function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * SCALE)
  c.height = Math.ceil(h * SCALE)
  const g = c.getContext('2d')
  g.scale(SCALE, SCALE)
  g.globalCompositeOperation = 'multiply'
  return { c, g }
}

export function sprite(type, size, seed, color) {
  const { c, g } = surface(size, size)
  const R = rng(seed)
  PAINTERS[type](g, size, R, color)
  grain(g, size, size, R, size * 6)
  return c
}

// Рисует на готовом холсте в его текущем размере.
export function paint(canvas, draw) {
  const rect = canvas.getBoundingClientRect()
  if (!rect.width) return
  canvas.width = Math.ceil(rect.width * SCALE)
  canvas.height = Math.ceil(rect.height * SCALE)
  const g = canvas.getContext('2d')
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  g.globalCompositeOperation = 'multiply'
  draw(g, rect.width, rect.height)
  grain(g, rect.width, rect.height, rng(3), rect.width * rect.height * 0.02)
}

// Гирлянда дугой: листья вдоль линии и мелкие цветы.
export function garland(g, w, h, seed) {
  const R = rng(seed)
  const at = (t) => [w * (0.03 + 0.94 * t), h * (0.82 - 0.62 * Math.sin(Math.PI * t))]
  for (let i = 0; i < 24; i++) {
    const t = i / 23
    const [x, y] = at(t)
    const [nx, ny] = at(Math.min(1, t + 0.02))
    const dir = Math.atan2(ny - y, nx - x) + (t > 0.5 ? Math.PI : 0)
    const len = h * (0.3 + R() * 0.18)
    leafAt(g, R, x, y, dir + (i % 2 ? 0.8 : -0.8), len, i % 3 ? '#7ba377' : '#a8c0ac')
  }
  for (const [t, kind] of [[0.12, 0], [0.3, 1], [0.5, 2], [0.7, 1], [0.88, 0]]) {
    const [x, y] = at(t)
    const colors = [['#7696d4', '#93aee2'], ['#e37f98', '#ec9fb1'], ['#f09f40', '#f4bb55']][kind]
    smallBloom(g, R, x, y, h * (kind === 2 ? 0.27 : 0.2), colors, kind === 0 ? '#e8a93e' : '#7b2f46')
    smallBloom(g, R, x + h * 0.26, y + h * 0.12, h * 0.1, ['#c8bee6', '#dad0f0'])
  }
}

// Лоза сверху вниз с цветком у каждого пункта программы.
export function vine(g, w, h, marks, seed) {
  const R = rng(seed)
  const x = w * 0.5
  let prev = [x, 0]
  const points = [...marks, h]
  points.forEach((y, i) => {
    const side = i % 2 ? -1 : 1
    const next = [x, y]
    strand(g, prev, [x + side * w * 0.42, (prev[1] + y) / 2], next, '#6e9a6a', 1.6, 0.85)
    const mid = [x + side * w * 0.2, (prev[1] + y) / 2]
    leafAt(g, R, mid[0], mid[1], side > 0 ? -0.5 : -2.6, w * 0.4, '#86ad7f')
    prev = next
  })
  marks.forEach((y, i) => {
    const colors = [['#e37f98', '#ec9fb1'], ['#f09f40', '#f4bb55'], ['#7696d4', '#93aee2'], ['#e86e55', '#ef8a6a'], ['#a99bd6', '#c8bee6'], ['#c9506d', '#d6657f']]
    smallBloom(g, R, x, y, w * 0.25, colors[i % colors.length], '#7a4a1c')
  })
}

// Мазок кистью по кругу для дня свадьбы.
export function brushRing(g, w, h, color) {
  const R = rng(17)
  g.globalCompositeOperation = 'source-over'
  g.strokeStyle = color
  g.lineCap = 'round'
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.07 + R() * 0.12
    g.lineWidth = 0.8 + R() * 1.6
    g.beginPath()
    g.ellipse(w / 2 + (R() - 0.5) * 2, h / 2 + (R() - 0.5) * 2, w * (0.4 + R() * 0.05), h * (0.37 + R() * 0.06), -0.25, -1.8 + R() * 0.5, 4.3 + R() * 0.6)
    g.stroke()
  }
  g.globalAlpha = 1
}

// Маска с неровным акварельным краем для фотографий.
export function photoMask(w, h, seed) {
  const R = rng(seed)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  const m = Math.min(w, h) * 0.055
  const rect = [[m, m], [w * 0.35, m * 0.7], [w * 0.68, m * 1.2], [w - m, m], [w - m * 0.7, h * 0.34], [w - m * 1.2, h * 0.68], [w - m, h - m], [w * 0.66, h - m * 0.7], [w * 0.32, h - m * 1.2], [m, h - m], [m * 0.7, h * 0.66], [m * 1.2, h * 0.33]]
  wash(g, rect, '#000', R, { layers: 34, alpha: 0.2, variance: 0.045, edge: 0 })
  g.fillStyle = '#000'
  g.fillRect(m * 1.9, m * 1.9, w - m * 3.8, h - m * 3.8)
  return c.toDataURL('image/png')
}

// Четыре лепестка в одной текстуре для трёхмерного листопада.
export function petalAtlas() {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const R = rng(91)
  const half = size / 2
  const colors = [['#e8849d', '#c9506d'], ['#f0a24a', '#dd6b37'], ['#b3a6dc', '#8f7fc4'], ['#f4b9c6', '#e37f98']]
  colors.forEach(([light, deep], i) => {
    const x = (i % 2) * half + half / 2
    const y = Math.floor(i / 2) * half + half * 0.93
    wash(g, shape(PETAL, x, y, -Math.PI / 2, half * 0.84, half * 0.78), light, R, { layers: 16, alpha: 0.2, variance: 0.07, edge: 0.3 })
    wash(g, shape(PETAL, x, y, -Math.PI / 2, half * 0.5, half * 0.4), deep, R, { layers: 8, alpha: 0.13, variance: 0.1, edge: 0 })
  })
  return c
}
