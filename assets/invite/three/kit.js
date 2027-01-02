// Общая основа 3D-сцен в приглашениях. window.THREE лежит в ../lib/three.min.js.
// Рисует один WebGL-контекст на всю страницу, а картинка копируется в обычные canvas по месту:
// у телефонов число WebGL-контекстов ограничено, а так сцен может быть сколько угодно.
const T = window.THREE

export const has3d = (() => {
  if (!T) return false
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
})()

const views = new Set()
let renderer = null
let frame = 0
let last = 0

function getRenderer() {
  if (renderer) return renderer
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(8, 8, false)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = false
  return renderer
}

let envTexture = null
export function environment() {
  if (envTexture) return envTexture
  const pm = new T.PMREMGenerator(getRenderer())
  envTexture = pm.fromScene(new T.RoomEnvironment(), 0.04).texture
  pm.dispose()
  return envTexture
}

function ensureSize(w, h) {
  const r = getRenderer()
  const size = r.getSize(new T.Vector2())
  if (w > size.x || h > size.y) r.setSize(Math.max(w, size.x), Math.max(h, size.y), false)
}

function draw(view) {
  const { canvas, ctx, scene, camera } = view
  const w = canvas.width
  const h = canvas.height
  if (!w || !h) return
  const r = getRenderer()
  ensureSize(w, h)
  const full = r.getSize(new T.Vector2())
  r.setViewport(0, 0, w, h)
  r.setScissor(0, 0, w, h)
  r.setScissorTest(true)
  r.toneMappingExposure = view.exposure
  r.clear()
  r.render(scene, camera)
  ctx.clearRect(0, 0, w, h)
  // в WebGL начало координат внизу, поэтому берём нижнюю полосу общего холста
  ctx.drawImage(r.domElement, 0, full.y - h, w, h, 0, 0, w, h)
}

function loop(now) {
  frame = 0
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
  last = now
  let again = false
  for (const view of views) {
    if (!view.visible) continue
    const moving = view.tick ? view.tick(dt, now / 1000) : false
    // спрятанное (за обложкой, до появления) не перерисовываем каждый кадр
    if (view.dirty || (moving && getComputedStyle(view.canvas).visibility !== 'hidden')) {
      view.dirty = false
      draw(view)
    }
    again = again || !!moving
  }
  if (again) wake()
  else last = 0
}

function wake() {
  if (!frame) frame = requestAnimationFrame(loop)
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    for (const view of views) view.dirty = true
    wake()
  }
})

/**
 * Ставит canvas в host и рисует в нём сцену.
 * tick(dt, t) вызывается перед кадром; вернуть true, пока сцена движется.
 * resize(w, h, camera) настраивает камеру под размер блока.
 */
export function makeView(host, { scene, camera, tick, resize, exposure = 1, maxRatio = 2, margin = '15%' }) {
  const canvas = document.createElement('canvas')
  canvas.className = 'gl'
  canvas.setAttribute('aria-hidden', 'true')
  // холст бывает шире блока, а base.css ограничивает картинки и холсты его шириной
  canvas.style.maxWidth = canvas.style.maxHeight = 'none'
  host.append(canvas)
  const ctx = canvas.getContext('2d')
  const view = {
    host, canvas, ctx, scene, camera, tick, exposure, visible: false, dirty: true,
    invalidate() {
      view.dirty = true
      wake()
    },
    dispose() {
      views.delete(view)
      ro.disconnect()
      io.disconnect()
      canvas.remove()
    },
  }
  const fit = () => {
    const box = canvas.getBoundingClientRect()
    // размер берём без учёта transform: часы и конверты иногда едут по экрану
    const cssW = canvas.offsetWidth || box.width
    const cssH = canvas.offsetHeight || box.height
    if (!cssW || !cssH) return
    const ratio = Math.min(window.devicePixelRatio || 1, maxRatio)
    const w = Math.round(cssW * ratio)
    const h = Math.round(cssH * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    resize?.(cssW, cssH, camera, canvas)
    camera.updateProjectionMatrix?.()
    view.invalidate()
  }
  const ro = new ResizeObserver(fit)
  ro.observe(canvas)
  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting
    if (view.visible) {
      view.dirty = true
      wake()
    }
  }, { rootMargin: margin })
  io.observe(canvas)
  views.add(view)
  fit()
  return view
}

/** Готовый кадр как картинка: для маленьких неподвижных копий. */
export function snapshot(scene, camera, w, h, exposure = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw({ canvas, ctx: canvas.getContext('2d'), scene, camera, exposure })
  return canvas.toDataURL('image/png')
}

const loader = T && new T.TextureLoader()
const textures = new Map()
export function texture(url, { srgb = true, repeat } = {}) {
  const key = `${url}|${srgb}|${repeat || ''}`
  if (textures.has(key)) return textures.get(key)
  const tex = loader.load(url, () => {
    for (const view of views) view.invalidate()
  })
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  if (repeat) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  tex.anisotropy = 8
  textures.set(key, tex)
  return tex
}

/** Картинка, загруженная целиком: чтобы рисовать её на canvas-текстуре. */
export function image(url) {
  return new Promise((done, fail) => {
    const img = new Image()
    img.onload = () => done(img)
    img.onerror = fail
    img.src = url
  })
}

/** Текстура, нарисованная на canvas. redraw() перерисовывает после загрузки шрифтов и картинок. */
export function canvasTexture(w, h, paint, { srgb = true } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  paint(ctx, w, h)
  const tex = new T.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  tex.redraw = (next = paint) => {
    ctx.clearRect(0, 0, w, h)
    next(ctx, w, h)
    tex.needsUpdate = true
    for (const view of views) view.invalidate()
  }
  return tex
}

/** Мягкая тень-пятно: плоскость с радиальным градиентом. */
export function softShadow(w, h, opacity = 0.45) {
  const map = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(0.55, 'rgba(0,0,0,0.45)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }))
  mesh.renderOrder = -1
  return mesh
}

/** Камера, в кадр которой целиком помещается прямоугольник w×h вокруг точки (0, cy). */
export function frameRect(camera, cssW, cssH, w, h, cy = 0) {
  camera.aspect = cssW / cssH
  const half = Math.tan((camera.fov * Math.PI) / 360)
  const dist = Math.max(h / 2 / half, w / 2 / (half * camera.aspect))
  camera.position.set(0, cy, dist)
  camera.lookAt(0, cy, 0)
  camera.updateProjectionMatrix()
}

export const ease = {
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
}
export const clamp01 = (t) => Math.min(1, Math.max(0, t))
export const mix = (a, b, t) => a + (b - a) * t
/** Доля отрезка [a, b] внутри 0..1. */
export const span = (p, a, b) => clamp01((p - a) / (b - a))
