// Настенный ковёр рисуется по узлам: симметричный узор, потом увеличение без сглаживания и ворс.
import { rng } from '../assets/invite/core.js'

const PALETTE = [
  [58, 10, 18], // 0 тёмный край
  [142, 24, 38], // 1 красный
  [232, 212, 168], // 2 кремовый
  [30, 38, 80], // 3 синий
  [197, 139, 42], // 4 золотой
  [47, 90, 70], // 5 зелёный
  [185, 71, 90], // 6 розовый
]

const step = (n) => Math.floor(n / 3) * 3

function knot(i, j, w, h) {
  const u = Math.min(i, w - 1 - i)
  const v = Math.min(j, h - 1 - j)
  const d = Math.min(u, v)
  const along = u < v ? v : u
  if (d < 2) return 0
  if (d < 6) return d - 2 <= Math.min(along % 6, 5 - (along % 6)) * 1.6 ? 2 : 1
  if (d < 8) return 3
  if (d < 24) {
    const s = Math.abs((along % 18) - 9)
    const t = Math.abs(d - 15.5)
    const q = s + t
    if (q <= 2) return 4
    if (q <= 4.5) return 1
    if (q <= 6.5) return 2
    if (t > 6) return 1
    return (s + d) % 4 < 1 ? 5 : 3
  }
  if (d < 26) return 2
  if (d < 29) return 0
  const dx = Math.abs(i - (w - 1) / 2)
  const dy = Math.abs(j - (h - 1) / 2)
  const m = step(dx) / (w * 0.3) + step(dy) / (h * 0.25)
  if (m < 1.04) {
    if (m > 0.92) return 2
    if (m > 0.82) return 3
    if (m > 0.73) return 4
    if (m > 0.52) return (i + j) % 6 < 2 ? 2 : 1
    if (m > 0.42) return 2
    if (m > 0.2) return (step(dx) + step(dy)) % 9 < 3 ? 6 : 3
    return (step(dx) + step(dy)) % 8 < 4 ? 4 : 1
  }
  const c = step(u - 29) + step(v - 29)
  if (c < 34) {
    if (c > 27) return 2
    if (c > 20) return 3
    if (c > 10) return 5
    return ((u - 29) ^ (v - 29)) & 2 ? 4 : 1
  }
  const q = Math.abs((i % 16) - 8) + Math.abs((j % 16) - 8)
  if (q === 0) return 2
  if (q <= 2) return 4
  if (q === 5) return 0
  return 1
}

export function carpet(canvas, knotSize = 2.4) {
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const w = Math.max(90, Math.round(rect.width / knotSize))
  const h = Math.max(90, Math.round(rect.height / knotSize))
  const small = document.createElement('canvas')
  small.width = w
  small.height = h
  const sg = small.getContext('2d')
  const img = sg.createImageData(w, h)
  const R = rng(1990)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const c = PALETTE[knot(i, j, w, h)]
      const k = 0.86 + R() * 0.24
      const o = (j * w + i) * 4
      img.data[o] = c[0] * k
      img.data[o + 1] = c[1] * k
      img.data[o + 2] = c[2] * k
      img.data[o + 3] = 255
    }
  }
  sg.putImageData(img, 0, 0)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  const g = canvas.getContext('2d')
  g.imageSmoothingEnabled = false
  g.drawImage(small, 0, 0, canvas.width, canvas.height)
  // ворс: короткие светлые и тёмные штрихи
  const count = Math.round((rect.width * rect.height) / 26)
  g.scale(dpr, dpr)
  g.lineWidth = 0.7
  for (let n = 0; n < count; n++) {
    const x = R() * rect.width
    const y = R() * rect.height
    g.strokeStyle = R() > 0.5 ? 'rgba(255, 240, 220, 0.12)' : 'rgba(0, 0, 0, 0.18)'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (R() - 0.5) * 1.5, y + 1.5 + R() * 2.5)
    g.stroke()
  }
  const light = g.createRadialGradient(rect.width / 2, rect.height * 0.4, rect.width * 0.1, rect.width / 2, rect.height * 0.5, rect.height * 0.75)
  light.addColorStop(0, 'rgba(255, 220, 180, 0.08)')
  light.addColorStop(1, 'rgba(0, 0, 0, 0.45)')
  g.fillStyle = light
  g.fillRect(0, 0, rect.width, rect.height)
}
