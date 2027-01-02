// Воздушный шар в 3D: ткань из клиньев со швами и именами на полосе, стропы, плетёная корзина,
// горелка с пламенем, которое подсвечивает ткань изнутри. Строится здесь, без готовых моделей.
import { makeView, environment, canvasTexture, snapshot } from '../assets/invite/three/kit.js'
import { date, pad } from '../assets/invite/core.js'

const T = window.THREE
const GORES = 24
const NAMES = 'Алёна & Степан'

export const COLORS = {
  top: '#d0714a',
  stripe: '#efe4cb',
  bottom: '#7da39c',
  skirt: '#c9734c',
}

// профиль оболочки снизу вверх: [радиус, высота]
const PROFILE = [[0.2, -1.34], [0.235, -1.22], [0.28, -1.1], [0.44, -0.94], [0.62, -0.74], [0.84, -0.42], [1.0, -0.06], [1.08, 0.32], [1.07, 0.62], [0.97, 0.9], [0.78, 1.14], [0.5, 1.31], [0.23, 1.4], [0.002, 1.425]]

let shape = null
function profile() {
  if (shape) return shape
  const curve = new T.CatmullRomCurve3(PROFILE.map(([r, y]) => new T.Vector3(r, y, 0)), false, 'centripetal')
  const points = curve.getSpacedPoints(110).map((v) => new T.Vector2(Math.max(v.x, 0.002), v.y))
  // доля высоты профиля, на которой находится отметка y (совпадает с v на развёртке)
  const at = (y) => {
    const i = points.findIndex((p) => p.y >= y)
    return i < 0 ? 1 : i / (points.length - 1)
  }
  shape = { points, at, length: curve.getLength() }
  return shape
}

// ткань: полосы цвета, объём клиньев, швы, фактура и имена
function paintFabric(colors, words) {
  return (ctx, W, H) => {
    const { at, length } = profile()
    const y = (v) => (1 - at(v)) * H
    const band = (color, from, to) => {
      ctx.fillStyle = color
      ctx.fillRect(0, y(to), W, y(from) - y(to) + 1)
    }
    band(colors.skirt, -2, -1.08)
    band(colors.bottom, -1.08, 0.3)
    band(colors.stripe, 0.3, 0.68)
    band(colors.top, 0.68, 2)
    const gore = W / GORES
    for (let g = 0; g < GORES; g++) {
      const x = g * gore
      const grad = ctx.createLinearGradient(x, 0, x + gore, 0)
      grad.addColorStop(0, 'rgba(50,20,20,0.2)')
      grad.addColorStop(0.3, 'rgba(255,255,255,0.1)')
      grad.addColorStop(0.62, 'rgba(255,255,255,0.02)')
      grad.addColorStop(1, 'rgba(50,20,20,0.2)')
      ctx.fillStyle = grad
      ctx.fillRect(x, 0, gore + 1, H)
      if (g % 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.045)'
        ctx.fillRect(x, 0, gore, H)
      }
    }
    // прошитые ленты по стыкам клиньев и поперечные швы
    for (let g = 0; g <= GORES; g++) {
      ctx.fillStyle = 'rgba(70,40,38,0.42)'
      ctx.fillRect(g * gore - 2, 0, 4, H)
      ctx.fillStyle = 'rgba(255,245,230,0.28)'
      ctx.fillRect(g * gore + 3, 0, 1.5, H)
    }
    for (const v of [-1.08, -0.66, -0.2, 0.3, 0.68, 1.02]) {
      ctx.fillStyle = 'rgba(70,40,38,0.34)'
      ctx.fillRect(0, y(v) - 1.5, W, 3)
      ctx.fillStyle = 'rgba(255,245,230,0.22)'
      ctx.fillRect(0, y(v) + 2.5, W, 1.5)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    for (let x = 0; x < W; x += 11) ctx.fillRect(x, 0, 1, H)
    for (let yy = 0; yy < H; yy += 11) ctx.fillRect(0, yy, W, 1)
    ctx.fillStyle = 'rgba(40,20,20,0.04)'
    for (let x = 5; x < W; x += 11) ctx.fillRect(x, 0, 1, H)
    // крышка купола
    band(colors.skirt, 1.36, 2)
    if (!words) return
    // имена и дата на кремовой полосе, дважды по кругу
    const middle = (y(0.3) + y(0.68)) / 2
    const stretch = W / (Math.PI * 2 * 1.075) / (H / length)
    const size = (y(0.3) - y(0.68)) * 0.66
    ctx.fillStyle = ctx.strokeStyle = '#7c3320'
    ctx.lineWidth = 2
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const text = (x, value, px) => {
      ctx.save()
      ctx.translate(x, middle)
      ctx.scale(stretch, 1)
      ctx.font = `400 ${px}px "Dita Sweet", serif`
      ctx.fillText(value, 0, px * 0.08, (W * 0.21) / stretch)
      ctx.strokeText(value, 0, px * 0.08, (W * 0.21) / stretch)
      ctx.restore()
    }
    const day = `${pad(date.getDate())} · ${pad(date.getMonth() + 1)} · ${date.getFullYear()}`
    for (const x of [0, W / 2, W]) text(x, words, size)
    for (const x of [W / 4, (W * 3) / 4]) text(x, day, size * 0.72)
  }
}

function paintWicker(ctx, w, h) {
  ctx.fillStyle = '#5b3418'
  ctx.fillRect(0, 0, w, h)
  const row = h / 14
  for (let r = 0; r < 14; r++) {
    const off = (r % 2) * 20
    for (let x = -40; x < w + 40; x += 40) {
      const g = ctx.createLinearGradient(0, r * row, 0, (r + 1) * row)
      g.addColorStop(0, '#dcab68')
      g.addColorStop(0.5, '#a9713b')
      g.addColorStop(1, '#5e3718')
      ctx.fillStyle = g
      ctx.fillRect(x + off + 2, r * row + 1.5, 34, row - 3)
    }
  }
}

function paintFlame(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h * 0.72, 1, w / 2, h * 0.58, h * 0.44)
  g.addColorStop(0, 'rgba(255,255,235,1)')
  g.addColorStop(0.22, 'rgba(255,215,120,0.95)')
  g.addColorStop(0.55, 'rgba(255,130,40,0.5)')
  g.addColorStop(1, 'rgba(255,80,20,0)')
  ctx.save()
  ctx.translate(w / 2, 0)
  ctx.scale((w / h) * 1.15, 1)
  ctx.fillStyle = g
  ctx.translate(-w / 2, 0)
  ctx.fillRect(-w, 0, w * 3, h)
  ctx.restore()
}

// цилиндр между двумя точками: стропы и стойки
function rod(a, b, r, material) {
  const from = new T.Vector3(...a)
  const to = new T.Vector3(...b)
  const dir = to.clone().sub(from)
  const mesh = new T.Mesh(new T.CylinderGeometry(r, r, dir.length(), 8), material)
  mesh.position.copy(from.add(to).multiplyScalar(0.5))
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  return mesh
}

let envelopeShape = null
function envelopeGeometry() {
  if (envelopeShape) return envelopeShape
  const geo = new T.LatheGeometry(profile().points, GORES * 8)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = pos.getY(i)
    // клинья надуты: между швами ткань выпирает
    const puff = Math.min(1, Math.max(0, (y + 1.1) / 0.8)) * Math.min(1, Math.max(0, (1.42 - y) / 0.4))
    const k = 1 + 0.034 * puff * (Math.abs(Math.sin((Math.atan2(x, z) * GORES) / 2)) - 0.62)
    pos.setX(i, x * k)
    pos.setZ(i, z * k)
  }
  geo.computeVertexNormals()
  envelopeShape = geo
  return geo
}

const fabrics = new Map()
function fabric(colors, words) {
  const key = JSON.stringify([colors, words])
  if (fabrics.has(key)) return fabrics.get(key)
  const tex = canvasTexture(2048, 1024, paintFabric(colors, words))
  tex.anisotropy = 4
  if (words) {
    document.fonts.load('400 80px "Dita Sweet"', words).then(() => tex.redraw()).catch(() => {})
  }
  fabrics.set(key, tex)
  return tex
}

let common = null
function materials() {
  if (common) return common
  const wicker = canvasTexture(256, 256, paintWicker)
  common = {
    wicker: new T.MeshStandardMaterial({ map: wicker, roughness: 0.75 }),
    leather: new T.MeshStandardMaterial({ color: 0x6d3e20, roughness: 0.55 }),
    rope: new T.MeshStandardMaterial({ color: 0x54463c, roughness: 0.8 }),
    steel: new T.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.9, roughness: 0.35 }),
    sand: new T.MeshStandardMaterial({ color: 0xc9a77c, roughness: 0.95 }),
    flame: new T.MeshBasicMaterial({ map: canvasTexture(128, 256, paintFlame), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
  }
  return common
}

export function buildBalloon({ colors = COLORS, words = NAMES, shade = true } = {}) {
  const m = materials()
  const scene = new T.Scene()
  scene.environment = environment()
  scene.add(new T.HemisphereLight(0xe4ecff, 0x7a5844, shade ? 0.62 : 0.9))
  const sun = new T.DirectionalLight(0xffd6a8, 1.65)
  sun.position.set(-3, 1.4, 2.6)
  const rim = new T.DirectionalLight(0xbcd2ff, 0.7)
  rim.position.set(3, 0.6, -2)
  scene.add(sun, rim)

  const group = new T.Group()
  scene.add(group)

  const map = fabric(colors, words)
  const skin = new T.MeshStandardMaterial({
    map, roughness: 0.56, metalness: 0, envMapIntensity: 0.22, side: T.DoubleSide,
    emissive: new T.Color(0xff9a4a), emissiveMap: map, emissiveIntensity: 0,
  })
  group.add(new T.Mesh(envelopeGeometry(), skin))

  const mouth = new T.Mesh(new T.TorusGeometry(0.2, 0.018, 8, 64), m.leather)
  mouth.rotation.x = Math.PI / 2
  mouth.position.y = -1.34
  group.add(mouth)

  // корзина и снасти
  const basket = new T.Mesh(new T.RoundedBoxGeometry(0.4, 0.3, 0.4, 3, 0.035), m.wicker)
  basket.position.y = -1.9
  group.add(basket)
  for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    group.add(rod([x * 0.14, -1.35, z * 0.14], [x * 0.185, -1.75, z * 0.185], 0.006, m.rope))
    group.add(rod([x * 0.185, -1.75, z * 0.185], [x * 0.075, -1.55, z * 0.075], 0.008, m.steel))
    const bag = new T.Mesh(new T.SphereGeometry(0.04, 14, 10), m.sand)
    bag.scale.y = 1.35
    bag.position.set(x * 0.235, -1.9, z * 0.16)
    group.add(bag, rod([x * 0.2, -1.76, z * 0.16], [x * 0.235, -1.85, z * 0.16], 0.004, m.rope))
  }
  const rimBar = (a, b) => group.add(rod(a, b, 0.024, m.leather))
  rimBar([-0.2, -1.75, 0.2], [0.2, -1.75, 0.2])
  rimBar([-0.2, -1.75, -0.2], [0.2, -1.75, -0.2])
  rimBar([-0.2, -1.75, -0.2], [-0.2, -1.75, 0.2])
  rimBar([0.2, -1.75, -0.2], [0.2, -1.75, 0.2])

  const burner = new T.Mesh(new T.CylinderGeometry(0.07, 0.085, 0.06, 20), m.steel)
  burner.position.y = -1.54
  group.add(burner)
  const flameGeo = new T.PlaneGeometry(0.22, 0.42)
  flameGeo.translate(0, 0.21, 0)
  const flames = new T.Group()
  for (let i = 0; i < 3; i++) {
    const plane = new T.Mesh(flameGeo, m.flame)
    plane.rotation.y = (i * Math.PI) / 3
    flames.add(plane)
  }
  flames.position.y = -1.52
  group.add(flames)
  const glow = new T.PointLight(0xffa24a, 0, 3.4, 1.6)
  glow.position.y = -1.22
  group.add(glow)

  const api = {
    scene,
    group,
    // burn 0..1: как сильно открыта горелка
    flame(burn, t = 0) {
      const flick = 0.9 + Math.sin(t * 31) * 0.06 + Math.sin(t * 17.3) * 0.05
      flames.scale.set((0.35 + burn * 0.75) * flick, (0.18 + burn * 1.05) * flick, (0.35 + burn * 0.75) * flick)
      glow.intensity = 0.25 + burn * 3.2
      skin.emissiveIntensity = burn * 0.34
    },
  }
  api.flame(0)
  return api
}

// кадр: шар целиком вместе с корзиной, взгляд чуть снизу
function frameBalloon(camera, cssW, cssH) {
  camera.aspect = cssW / cssH
  const half = Math.tan((camera.fov * Math.PI) / 360)
  const dist = Math.max(3.58 / 2 / half, 2.3 / 2 / (half * camera.aspect))
  const center = -0.31
  camera.position.set(0, center - Math.sin(0.05) * dist, Math.cos(0.05) * dist)
  camera.lookAt(0, center, 0)
}

/** Живой шар в блоке host. */
export function mountBalloon(host, { spin = 0.16, autoBurn = false, colors, words } = {}) {
  const model = buildBalloon({ colors, words })
  const camera = new T.PerspectiveCamera(18, 720 / 953, 0.5, 80)
  let t = Math.random() * 6
  // angle копится от spin, turn задают снаружи (прокрутка)
  const motion = { spin, turn: 0, angle: 0, autoBurn, burn: 0 }
  const view = makeView(host, {
    scene: model.scene,
    camera,
    resize: (cssW, cssH, cam) => frameBalloon(cam, cssW, cssH),
    tick(dt) {
      t += dt
      motion.angle += dt * motion.spin
      model.group.rotation.y = motion.turn + motion.angle
      let burn = motion.burn
      if (motion.autoBurn) {
        const c = t % 5.2
        if (c < 1.3) burn = Math.max(burn, Math.sin((Math.PI * c) / 1.3))
      }
      model.flame(burn, t)
      return motion.spin !== 0 || motion.autoBurn || motion.burn > 0.02
    },
  })
  return { model, view, motion }
}

/** Неподвижный снимок шара для маленьких копий: календарь, журнал, ткани дресс-кода. */
export function balloonPicture({ colors = COLORS, words = '', turn = 0, width = 240 } = {}) {
  const model = buildBalloon({ colors, words, shade: false })
  model.group.rotation.y = turn
  const height = Math.round((width * 953) / 720)
  const camera = new T.PerspectiveCamera(18, width / height, 0.5, 80)
  frameBalloon(camera, width, height)
  camera.updateProjectionMatrix()
  return snapshot(model.scene, camera, width, height)
}
