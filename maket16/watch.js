// Карманные часы в 3D: золотой корпус с насечкой, эмалевый циферблат, крышка с монограммой на петле,
// стрелки из воронёной стали. Всё строится здесь, без готовых моделей.
import { makeView, environment, canvasTexture, softShadow } from '../assets/invite/three/kit.js'
import { date, pad } from '../assets/invite/core.js'

const T = window.THREE

// мир: корпус радиусом 1 с центром в начале координат, лицом к камере (+Z)
const GOLD = 0xd9b16a
const STEEL = 0x24376a

let shared = null
function parts() {
  if (shared) return shared
  const gold = new T.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.24 })
  const goldSoft = new T.MeshStandardMaterial({ color: 0xcfa75f, metalness: 1, roughness: 0.42 })
  const steel = new T.MeshStandardMaterial({ color: STEEL, metalness: 0.85, roughness: 0.26 })

  // корпус: профиль вращения, потом ось вращения смотрит на зрителя
  const profile = [
    [0.001, -0.25], [0.55, -0.242], [0.82, -0.205], [0.96, -0.135], [1.035, -0.045], [1.048, 0.03],
    [1.025, 0.092], [0.975, 0.132], [0.925, 0.128], [0.9, 0.088], [0.884, 0.05],
  ].map(([r, y]) => new T.Vector2(r, y))
  const body = new T.LatheGeometry(profile, 560)
  body.rotateX(Math.PI / 2)
  // насечка по ребру
  const pos = body.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const r = Math.hypot(x, y)
    if (r < 1.005) continue
    const k = 1 + 0.0042 * Math.sin(Math.atan2(y, x) * 140) * Math.min(1, (r - 1.005) / 0.03)
    pos.setXY(i, x * k, y * k)
  }
  body.computeVertexNormals()

  const dialTex = canvasTexture(1024, 1024, paintDial)
  const engraveBump = canvasTexture(1024, 1024, paintEngraving, { srgb: false })
  const engraveColor = canvasTexture(1024, 1024, paintEngravingColor)
  const innerTex = canvasTexture(1024, 1024, paintInner)
  const redraw = () => {
    dialTex.redraw()
    engraveBump.redraw()
    engraveColor.redraw()
    innerTex.redraw()
  }
  Promise.all([document.fonts.load('400 90px Forum', 'Виктория Лев XII'), document.fonts.load('400 40px "PT Serif"', 'Ждём')])
    .then(redraw)
    .catch(() => {})

  const dial = new T.MeshStandardMaterial({ map: dialTex, roughness: 0.34, metalness: 0, envMapIntensity: 0.4, color: 0xece6da })
  const lidFace = new T.MeshStandardMaterial({ color: 0xffffff, map: engraveColor, metalness: 1, roughness: 0.3, bumpMap: engraveBump, bumpScale: 2.2 })
  const lidInner = new T.MeshStandardMaterial({ map: innerTex, metalness: 0.8, roughness: 0.42, envMapIntensity: 0.8 })

  // блик стекла: мягкие косые полосы, складываются с тем, что под ними
  const glintTex = canvasTexture(512, 512, (ctx) => {
    ctx.save()
    ctx.beginPath()
    ctx.arc(256, 256, 250, 0, Math.PI * 2)
    ctx.clip()
    const g = ctx.createLinearGradient(40, 40, 470, 470)
    g.addColorStop(0.0, 'rgba(255,255,255,0.5)')
    g.addColorStop(0.18, 'rgba(255,255,255,0.14)')
    g.addColorStop(0.38, 'rgba(255,255,255,0)')
    g.addColorStop(0.66, 'rgba(255,255,255,0)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.12)')
    g.addColorStop(0.83, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
    ctx.restore()
  })
  const glass = new T.MeshBasicMaterial({ map: glintTex, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })

  shared = { gold, goldSoft, steel, body, dial, lidFace, lidInner, glass }
  return shared
}

// ---------- рисунки на циферблате и крышке ----------
function ring(ctx, x, y, r, width, color) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

function paintDial(ctx, w) {
  const c = w / 2
  const g = ctx.createRadialGradient(c * 0.8, c * 0.7, 40, c, c, c)
  g.addColorStop(0, '#fffdf7')
  g.addColorStop(0.75, '#f4eedf')
  g.addColorStop(1, '#ddd3bd')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, w)
  const ink = '#1c1a1f'
  ring(ctx, c, c, 470, 3, ink)
  ring(ctx, c, c, 430, 2, ink)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const big = i % 5 === 0
    ctx.beginPath()
    ctx.moveTo(c + Math.sin(a) * (big ? 430 : 438), c - Math.cos(a) * (big ? 430 : 438))
    ctx.lineTo(c + Math.sin(a) * 470, c - Math.cos(a) * 470)
    ctx.lineWidth = big ? 10 : 3
    ctx.strokeStyle = ink
    ctx.stroke()
  }
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '400 104px Forum, serif'
  const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  roman.forEach((n, i) => {
    if (i === 6) return // на месте шести стоит секундный циферблат
    const a = (i / 12) * Math.PI * 2
    ctx.save()
    ctx.translate(c + Math.sin(a) * 362, c - Math.cos(a) * 362)
    ctx.rotate(a > Math.PI / 2 && a < Math.PI * 1.5 ? a - Math.PI : a)
    ctx.fillText(n, 0, 6)
    ctx.restore()
  })
  ctx.font = '400 66px Forum, serif'
  ctx.fillText('Виктория & Лев', c, c - 184)
  ctx.font = '400 38px "PT Serif", serif'
  ctx.fillStyle = '#6d6455'
  ctx.fillText(`${pad(date.getDate())} · ${pad(date.getMonth() + 1)} · ${date.getFullYear()}`, c, c - 118)
  // малый секундный циферблат
  const sy = c + 238
  const sr = 118
  ring(ctx, c, sy, sr, 2.5, ink)
  ring(ctx, c, sy, sr - 16, 1.5, ink)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(c + Math.sin(a) * (sr - 16), sy - Math.cos(a) * (sr - 16))
    ctx.lineTo(c + Math.sin(a) * sr, sy - Math.cos(a) * sr)
    ctx.lineWidth = i % 5 === 0 ? 4 : 1.5
    ctx.stroke()
  }
  ctx.fillStyle = ink
  ctx.font = '400 30px Forum, serif'
  for (const [n, a] of [['60', 0], ['15', Math.PI / 2], ['30', Math.PI], ['45', Math.PI * 1.5]]) {
    ctx.fillText(n, c + Math.sin(a) * (sr - 42), sy - Math.cos(a) * (sr - 42) + 2)
  }
}

// гильошированный узор крышки: в bump светлое выше
function ornament(ctx, w, line, fill) {
  const c = w / 2
  ctx.save()
  ctx.translate(c, c)
  ctx.strokeStyle = line
  ctx.lineWidth = 3
  for (let i = 0; i < 48; i++) {
    ctx.rotate((Math.PI * 2) / 48)
    ctx.beginPath()
    ctx.ellipse(0, -292, 58, 150, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (const r of [486, 462, 448]) ring(ctx, 0, 0, r, r === 462 ? 12 : 4, line)
  // бусины по краю
  ctx.fillStyle = line
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * 475, Math.sin(a) * 475, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  // медальон с инициалами
  ctx.beginPath()
  ctx.arc(0, 0, 178, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ring(ctx, 0, 0, 178, 14, line)
  ring(ctx, 0, 0, 152, 4, line)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * 196, Math.sin(a) * 196, 9, 0, Math.PI * 2)
    ctx.fillStyle = line
    ctx.fill()
  }
  ctx.fillStyle = line
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '400 150px Forum, serif'
  ctx.fillText('В', -52, -10)
  ctx.fillText('Л', 54, 26)
  ctx.font = '400 62px Forum, serif'
  ctx.fillText('&', 4, 74)
  ctx.restore()
}

function paintEngraving(ctx, w) {
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, w, w)
  ornament(ctx, w, '#f2f2f2', '#6a6a6a')
}

function paintEngravingColor(ctx, w) {
  ctx.fillStyle = '#d9b16a'
  ctx.fillRect(0, 0, w, w)
  ornament(ctx, w, '#f0d59a', '#c79a52')
}

// внутренняя сторона крышки: надпись. Крышка откинута вниз, поэтому рисуем перевёрнуто.
function paintInner(ctx, w) {
  const c = w / 2
  const g = ctx.createRadialGradient(c, c, 60, c, c, c)
  g.addColorStop(0, '#d9b469')
  g.addColorStop(1, '#a27a36')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, w)
  ctx.save()
  ctx.translate(c, c)
  ctx.rotate(Math.PI)
  ring(ctx, 0, 0, 440, 4, '#7a5a24')
  ring(ctx, 0, 0, 415, 2, '#7a5a24')
  ctx.fillStyle = '#33220a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '400 128px Forum, serif'
  ctx.fillText('Ждём вас', 0, -110)
  ctx.fillText('к четырём', 0, 24)
  ctx.font = '400 50px "PT Serif", serif'
  ctx.fillText(`${pad(date.getDate())} · ${pad(date.getMonth() + 1)} · ${date.getFullYear()}`, 0, 130)
  ctx.restore()
}

// ---------- стрелки ----------
function flat(shape, depth = 0.01) {
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 20 })
}

function disk(x, y, r, hole = 0, hx = 0, hy = 0) {
  const s = new T.Shape()
  s.absarc(x, y, r, 0, Math.PI * 2, false)
  if (hole) {
    const h = new T.Path()
    h.absarc(x + hx, y + hy, hole, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  return s
}

function taper(y0, y1, w0, w1) {
  const s = new T.Shape()
  s.moveTo(-w0 / 2, y0)
  s.lineTo(w0 / 2, y0)
  s.lineTo(w1 / 2, y1)
  s.lineTo(-w1 / 2, y1)
  s.closePath()
  return s
}

// стрелка Бреге: кольцо со смещённым отверстием ближе к острию
function breguet(mat, { len, ring: r, at, width, tail }) {
  const g = new T.Group()
  const add = (shape) => g.add(new T.Mesh(flat(shape), mat))
  add(taper(-tail, at - r * 0.92, width * 1.25, width * 0.7))
  add(disk(0, at, r, r * 0.6, 0, r * 0.16))
  const tip = new T.Shape()
  tip.moveTo(-width * 0.38, at + r * 0.92)
  tip.lineTo(width * 0.38, at + r * 0.92)
  tip.lineTo(width * 0.55, at + r * 1.5)
  tip.lineTo(0, len)
  tip.lineTo(-width * 0.55, at + r * 1.5)
  tip.closePath()
  add(tip)
  add(disk(0, -tail, width * 1.35))
  return g
}

// ---------- сборка часов ----------
export function buildWatch({ chain = false, monogram = true, shade = 0.5 } = {}) {
  const p = parts()
  const scene = new T.Scene()
  scene.environment = environment()
  const key = new T.DirectionalLight(0xfff1dc, 1.5)
  key.position.set(-2.5, 3, 4)
  const rim = new T.DirectionalLight(0xbfd4ff, 1.1)
  rim.position.set(3, 1, -2)
  const sweep = new T.PointLight(0xffe6b0, 0, 8, 1.6)
  sweep.position.set(-3, 0.5, 1.6)
  scene.add(key, rim, sweep)

  const watch = new T.Group()
  scene.add(watch)
  watch.add(new T.Mesh(p.body, p.gold))

  const bezel = new T.Mesh(new T.TorusGeometry(0.93, 0.046, 20, 180), p.gold)
  bezel.position.z = 0.108
  const inner = new T.Mesh(new T.TorusGeometry(0.874, 0.014, 12, 180), p.goldSoft)
  inner.position.z = 0.078
  const dial = new T.Mesh(new T.CircleGeometry(0.874, 128), p.dial)
  dial.position.z = 0.068
  watch.add(bezel, inner, dial)

  // стрелки
  const hour = breguet(p.steel, { len: 0.53, ring: 0.075, at: 0.34, width: 0.036, tail: 0.1 })
  hour.position.z = 0.078
  const minute = breguet(p.steel, { len: 0.77, ring: 0.058, at: 0.57, width: 0.027, tail: 0.13 })
  minute.position.z = 0.098
  const second = new T.Group()
  second.add(new T.Mesh(flat(taper(-0.07, 0.19, 0.012, 0.004), 0.005), p.steel))
  second.add(new T.Mesh(flat(disk(0, -0.05, 0.022), 0.005), p.steel))
  second.position.set(0, -0.406, 0.082) // центр малого циферблата на текстуре
  const cap = new T.Mesh(new T.SphereGeometry(0.042, 24, 16), p.gold)
  cap.position.z = 0.112
  cap.scale.z = 0.6
  const capSmall = new T.Mesh(new T.SphereGeometry(0.018, 16, 10), p.gold)
  capSmall.position.set(second.position.x, second.position.y, 0.09)
  watch.add(hour, minute, second, cap, capSmall)

  const glass = new T.Mesh(new T.CircleGeometry(0.874, 96), p.glass)
  glass.position.z = 0.135
  watch.add(glass)

  // заводная головка и кольцо
  const neck = new T.Mesh(new T.CylinderGeometry(0.07, 0.085, 0.11, 32), p.gold)
  neck.position.y = 1.08
  const crownGeo = new T.CylinderGeometry(0.115, 0.115, 0.12, 96, 1)
  const cpos = crownGeo.attributes.position
  for (let i = 0; i < cpos.count; i++) {
    const x = cpos.getX(i)
    const z = cpos.getZ(i)
    const r = Math.hypot(x, z)
    if (r < 0.1) continue
    const k = 1 + 0.07 * Math.sign(Math.sin(Math.atan2(z, x) * 24))
    cpos.setXYZ(i, x * k, cpos.getY(i), z * k)
  }
  crownGeo.computeVertexNormals()
  const crown = new T.Mesh(crownGeo, p.goldSoft)
  crown.position.y = 1.19
  const dome = new T.Mesh(new T.SphereGeometry(0.105, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), p.gold)
  dome.position.y = 1.25
  dome.scale.y = 0.45
  const bow = new T.Mesh(new T.TorusGeometry(0.17, 0.03, 16, 72), p.gold)
  bow.position.y = 1.38
  watch.add(neck, crown, dome, bow)

  const links = new T.Group()
  watch.add(links)
  if (chain) {
    // цепочка ложится вправо и кончается бруском для петли жилета: до имён на обложке не дотягивается
    const path = new T.CatmullRomCurve3(
      [[0, 1.52, 0], [0.17, 1.9, -0.02], [0.6, 2.08, -0.05], [1.04, 1.9, -0.05], [1.27, 1.45, -0.04], [1.3, 0.98, -0.04]]
        .map(([x, y, z]) => new T.Vector3(x, y, z)))
    const link = new T.TorusGeometry(0.068, 0.017, 10, 32)
    const up = new T.Vector3(0, 1, 0)
    const count = Math.round(path.getLength() / 0.128)
    for (let i = 0; i <= count; i++) {
      const m = new T.Mesh(link, p.gold)
      path.getPointAt(i / count, m.position)
      m.quaternion.setFromUnitVectors(up, path.getTangentAt(i / count))
      m.rotateY(i % 2 ? Math.PI / 2.3 : 0.14)
      m.scale.y = 1.35
      links.add(m)
    }
    const bar = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.34, 20), p.goldSoft)
    bar.rotation.z = Math.PI / 2
    bar.position.set(1.3, 0.87, -0.04)
    links.add(bar)
    for (const side of [-1, 1]) {
      const knob = new T.Mesh(new T.SphereGeometry(0.05, 20, 12), p.gold)
      knob.position.set(1.3 + side * 0.17, 0.87, -0.04)
      links.add(knob)
    }
  }

  // крышка на нижней петле
  const pivot = new T.Group()
  pivot.position.set(0, -1.02, 0.13)
  const lid = new T.Group()
  lid.position.y = 1.02
  // от края к центру: тогда нормали крышки смотрят наружу
  const lidProfile = [[0.965, -0.028], [1.005, -0.01], [0.975, 0.02], [0.86, 0.058], [0.66, 0.088], [0.35, 0.108], [0.001, 0.115]]
    .map(([r, y]) => new T.Vector2(r, y))
  const lidGeo = new T.LatheGeometry(lidProfile, 128)
  lidGeo.rotateX(Math.PI / 2)
  // развёртка сверху: узор не растягивается по кругу
  const lpos = lidGeo.attributes.position
  const uv = lidGeo.attributes.uv
  for (let i = 0; i < lpos.count; i++) uv.setXY(i, lpos.getX(i) / 2.01 + 0.5, lpos.getY(i) / 2.01 + 0.5)
  const lidOuter = new T.Mesh(lidGeo, monogram ? p.lidFace : p.gold)
  const back = new T.Mesh(new T.CircleGeometry(0.965, 96), p.lidInner)
  back.rotation.y = Math.PI
  back.position.z = -0.022
  const rimRing = new T.Mesh(new T.TorusGeometry(0.975, 0.028, 16, 160), p.gold)
  rimRing.position.z = -0.012
  lid.add(lidOuter, back, rimRing)
  pivot.add(lid)
  const hinge = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 0.34, 20), p.goldSoft)
  hinge.rotation.z = Math.PI / 2
  hinge.position.set(0, -1.035, 0.11)
  watch.add(pivot, hinge)

  const shadow = softShadow(3.1, 3.1, shade)
  shadow.position.set(0.12, -0.28, -0.45)
  scene.add(shadow)

  const api = {
    scene,
    watch,
    sweep,
    chain: links,
    lid: pivot,
    minutes: 610,
    lidOpen: 0,
    seconds: 0,
    // минуты от полуночи
    setTime(m) {
      api.minutes = m
      hour.rotation.z = -(((m / 60) % 12) / 12) * Math.PI * 2
      minute.rotation.z = -((((m % 60) + 60) % 60) / 60) * Math.PI * 2
    },
    setSeconds(deg) {
      api.seconds = deg
      second.rotation.z = (-deg * Math.PI) / 180
    },
    setLid(o) {
      api.lidOpen = o
      pivot.rotation.x = o * 2.02
    },
  }
  api.setTime(610)
  api.setSeconds(210)
  api.setLid(0)
  return api
}

/**
 * Часы в блоке host (бывшая .watch с картинками). Возвращает модель и canvas.
 * chain: цепочка над кольцом; sway: лёгкое покачивание; top/bottom: на сколько холст выше и ниже блока.
 */
export function mountWatch(host, { chain = false, sway = 0, tilt = 0, elevation = 0.17, shade } = {}) {
  const model = buildWatch({ chain, shade })
  const camera = new T.PerspectiveCamera(22, 1, 0.5, 60)
  host.classList.add('has-3d')
  if (chain) host.classList.add('has-chain')
  let t = Math.random() * 10
  const motion = { sway, tilt, turn: 0, lean: 0 }
  const view = makeView(host, {
    scene: model.scene,
    camera,
    resize(cssW, cssH, cam, canvas) {
      // в блоке часов центр корпуса на 58% высоты, а холст шире и выше блока (style.css)
      const ppu = host.clientWidth / 2.5
      const cy = (host.clientHeight * 0.58 - (canvas.offsetTop + cssH / 2)) / ppu
      const dist = cssH / ppu / 2 / Math.tan((cam.fov * Math.PI) / 360)
      cam.aspect = cssW / cssH
      cam.position.set(0, cy + Math.sin(elevation) * dist, Math.cos(elevation) * dist)
      cam.lookAt(0, cy, 0)
    },
    tick(dt) {
      t += dt
      const w = model.watch
      w.rotation.y = motion.turn + Math.sin(t * 0.55) * motion.sway
      w.rotation.x = motion.lean - motion.tilt
      w.rotation.z = Math.sin(t * 0.8) * motion.sway * 0.22
      return motion.sway > 0
    },
  })
  return { model, view, motion }
}
