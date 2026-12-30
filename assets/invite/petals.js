// Лепестки на холсте: фотоспрайты с переворотом «в глубину», вихрь при открытии и тихий листопад.
// Холст неподвижный, поверх страницы. Пока лепестков нет, кадры не считаются.
export function petals(canvas, { sprites, near = [] }) {
  const ctx = canvas.getContext('2d')
  const load = (src) => {
    const img = new Image()
    img.src = src
    return img
  }
  const soft = sprites.map(load)
  const big = near.map(load)
  let parts = []
  let raf = 0
  let last = 0
  let W = 0
  let H = 0
  let drift = null

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.round(W * ratio)
    canvas.height = Math.round(H * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resize()
  addEventListener('resize', resize)

  const rand = (a, b) => a + Math.random() * (b - a)

  function petal(extra) {
    const front = big.length && Math.random() < 0.16
    const depth = front ? 1 : Math.random()
    return {
      img: front ? big[(Math.random() * big.length) | 0] : soft[(Math.random() * soft.length) | 0],
      size: front ? rand(46, 78) : 11 + depth * 20,
      turn: rand(0, Math.PI * 2),
      spin: rand(-2.6, 2.6),
      flip: rand(0, Math.PI * 2),
      flipSpeed: rand(2, 6),
      alpha: front ? 0.95 : 0.55 + depth * 0.45,
      depth,
      age: 0,
      ...extra,
    }
  }

  function frame(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    ctx.clearRect(0, 0, W, H)
    if (drift && parts.length < drift.n && Math.random() < 0.06) parts.push(drifting())
    parts = parts.filter((p) => {
      p.age += dt
      p.turn += p.spin * dt
      p.flip += p.flipSpeed * dt
      if (p.swirl) {
        // вальс: полярное движение вокруг центра, со временем лепесток отпускается и падает
        const s = p.swirl
        s.r += s.vr * dt
        s.a += s.va * dt
        s.vr *= 1 - dt * 0.9
        s.va *= 1 - dt * 0.55
        s.drop += (30 + p.depth * 55) * dt * Math.min(1, p.age * 0.6)
        p.x = s.cx + Math.cos(s.a) * s.r
        p.y = s.cy + Math.sin(s.a) * s.r * 0.82 + s.drop
      } else {
        p.x += (p.vx + Math.sin(p.age * p.sway + p.turn) * 22) * dt
        p.y += p.vy * dt
      }
      const fade = p.life ? Math.min(1, (p.life - p.age) / 0.8) : 1
      if (fade <= 0 || p.y > H + 90) return false
      const img = p.img
      if (img.naturalWidth) {
        const k = p.size / Math.max(img.naturalWidth, img.naturalHeight)
        ctx.save()
        ctx.globalAlpha = p.alpha * Math.max(0, fade) * Math.min(1, p.age * 5)
        ctx.translate(p.x, p.y)
        ctx.rotate(p.turn)
        ctx.scale(Math.cos(p.flip) * 0.85 + 0.15, 1)
        ctx.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
        ctx.restore()
      }
      return true
    })
    if (parts.length || drift) raf = requestAnimationFrame(frame)
    else ctx.clearRect(0, 0, W, H)
  }

  function run() {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const drifting = () => petal({ x: rand(0, W), y: -40, vx: rand(-14, 14), vy: rand(34, 72), sway: rand(0.7, 1.8), life: 0 })

  return {
    // Вихрь из точки: лепестки разлетаются по кругу и постепенно оседают.
    swirl(x, y, n = 60, { radius = 110, speed = 260, turn = 2.6, life = 4.2 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2)
        parts.push(petal({
          x, y, life: life * rand(0.7, 1.15),
          swirl: { cx: x, cy: y, a, r: radius * rand(0.35, 1.05), vr: speed * rand(0.25, 1), va: turn * rand(0.55, 1.25), drop: 0 },
        }))
      }
      run()
    },
    // Короткий дождь сверху, например после отправленного ответа.
    rain(n = 36, life = 5) {
      for (let i = 0; i < n; i++) {
        parts.push(petal({ x: rand(0, W), y: rand(-H * 0.5, -20), vx: rand(-20, 20), vy: rand(90, 190), sway: rand(0.8, 2), life: life * rand(0.8, 1.3) }))
      }
      run()
    },
    drift(n) {
      drift = n ? { n } : null
      if (drift) run()
    },
    destroy() {
      cancelAnimationFrame(raf)
      removeEventListener('resize', resize)
      parts = []
      drift = null
    },
  }
}
