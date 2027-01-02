// 3D для рейса: старинная карта на столе, авиалайнер с тенью и метками городов,
// а в ответе посадочный талон складывается в бумажный самолётик и улетает.
import { makeView, environment, canvasTexture, softShadow, texture, ease, clamp01, mix } from '../assets/invite/three/kit.js'

const T = window.THREE
const CORAL = 0xc4492c
const flatMat = (map, extra) => new T.MeshBasicMaterial({ map, toneMapped: false, ...extra })

/* ---------- авиалайнер ---------- */
function plate(points, depth, material) {
  const geo = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), { depth, bevelEnabled: false })
  geo.translate(0, 0, -depth / 2)
  return new T.Mesh(geo, material)
}

function airliner() {
  const env = environment()
  const paint = (color, roughness = 0.34, metalness = 0.18) => new T.MeshStandardMaterial({ color, roughness, metalness, envMap: env, envMapIntensity: 0.55 })
  const white = paint(0xf6f3ec)
  const coral = paint(CORAL, 0.4)
  const dark = paint(0x1b2044, 0.25, 0.4)
  const plane = new T.Group()

  // фюзеляж: тело вращения, нос смотрит вдоль +x
  const profile = [[0.001, -0.82], [0.028, -0.76], [0.066, -0.6], [0.104, -0.38], [0.118, -0.1], [0.118, 0.42], [0.11, 0.6], [0.084, 0.72], [0.042, 0.8], [0.001, 0.825]]
  const body = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40), white)
  body.rotation.z = -Math.PI / 2
  plane.add(body)

  // крылья и стабилизаторы: контур вида сверху, выдавленный в тонкую пластину
  const wing = [[0.24, 0], [-0.22, 0.98], [-0.34, 0.98], [-0.2, 0.34], [-0.17, 0]]
  const tail = [[-0.54, 0], [-0.76, 0.4], [-0.86, 0.4], [-0.75, 0]]
  for (const side of [1, -1]) {
    for (const [points, y, depth] of [[wing, -0.03, 0.022], [tail, 0.04, 0.016]]) {
      const part = plate(points, depth, white)
      part.rotation.x = (Math.PI / 2) * side
      part.position.y = y
      plane.add(part)
    }
    const winglet = plate([[-0.22, 0], [-0.34, 0], [-0.4, 0.12], [-0.34, 0.12]], 0.014, coral)
    winglet.position.set(0, -0.03, 0.975 * side)
    plane.add(winglet)

    const engine = new T.Mesh(new T.CylinderGeometry(0.062, 0.05, 0.25, 24), white)
    engine.rotation.z = -Math.PI / 2
    engine.position.set(0.08, -0.105, 0.34 * side)
    const lip = new T.Mesh(new T.TorusGeometry(0.057, 0.012, 10, 28), coral)
    lip.rotation.y = Math.PI / 2
    lip.position.set(0.205, -0.105, 0.34 * side)
    const intake = new T.Mesh(new T.CircleGeometry(0.052, 24), dark)
    intake.rotation.y = Math.PI / 2
    intake.position.set(0.208, -0.105, 0.34 * side)
    plane.add(engine, lip, intake)

    for (let i = 0; i < 11; i++) {
      const port = new T.Mesh(new T.SphereGeometry(0.014, 8, 6), dark)
      port.position.set(0.5 - i * 0.084, 0.032, 0.113 * side)
      plane.add(port)
    }
  }
  // киль и кабина
  plane.add(plate([[-0.5, 0.07], [-0.78, 0.52], [-0.9, 0.52], [-0.76, 0.05]], 0.026, coral))
  const cockpit = new T.Mesh(new T.SphereGeometry(0.075, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.3), dark)
  cockpit.scale.set(1.25, 0.62, 1.12)
  cockpit.position.set(0.66, 0.05, 0)
  cockpit.rotation.z = -0.35
  plane.add(cockpit)
  return plane
}

// тень самолёта: его силуэт с мягким краем
function planeShadow() {
  const map = canvasTexture(256, 256, (ctx) => {
    const k = 120
    const at = (x, z) => [128 + x * k - 1000, 128 + z * k]
    const poly = (points) => {
      ctx.beginPath()
      points.forEach(([x, z], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(x, z)))
      ctx.fill()
    }
    // сам контур уводим за край, на холсте остаётся только размытая тень
    ctx.shadowColor = 'rgba(40,26,8,1)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetX = 1000
    ctx.fillStyle = '#000'
    poly([[0.82, 0], [0.6, 0.11], [-0.8, 0.07], [-0.8, -0.07], [0.6, -0.11]])
    for (const s of [1, -1]) {
      poly([[0.24, 0], [-0.22, 0.98 * s], [-0.34, 0.98 * s], [-0.17, 0]])
      poly([[-0.54, 0], [-0.76, 0.4 * s], [-0.86, 0.4 * s], [-0.75, 0]])
    }
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(256 / 120, 256 / 120), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
  mesh.rotation.x = -Math.PI / 2
  const holder = new T.Group()
  holder.add(mesh)
  return { holder, material: mesh.material }
}

/* ---------- карта ---------- */
const X = (px) => px / 100 - 5.5
const Z = (py) => py / 100 - 6.25

function label(text, big) {
  const map = canvasTexture(512, 160, () => {})
  document.fonts.load('600 78px Geologica', text).catch(() => {}).then(() => map.redraw((ctx) => {
    ctx.font = `600 ${big ? 116 : 112}px Geologica, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 22
    ctx.strokeStyle = 'rgba(247,240,222,0.95)'
    ctx.strokeText(text, 256, 82)
    ctx.fillStyle = big ? '#a3301a' : '#1b2044'
    ctx.fillText(text, 256, 82)
  }))
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, toneMapped: false }))
  sprite.scale.set(1.9, 0.594, 1)
  return sprite
}

function pin(text, home) {
  const group = new T.Group()
  const env = environment()
  const stem = new T.Mesh(new T.CylinderGeometry(0.022, 0.012, 0.42, 10), new T.MeshStandardMaterial({ color: 0x6e5a3e, roughness: 0.4, metalness: 0.6, envMap: env }))
  stem.position.y = 0.21
  const head = new T.Mesh(
    new T.SphereGeometry(home ? 0.2 : 0.14, 28, 20),
    new T.MeshStandardMaterial({ color: home ? 0xd8401f : CORAL, roughness: 0.18, metalness: 0.2, envMap: env }),
  )
  head.position.y = home ? 0.52 : 0.47
  const name = label(text, home)
  name.position.set(0.2, home ? 1.0 : 0.88, 0)
  const spot = softShadow(0.6, 0.6, 0.35)
  spot.rotation.x = -Math.PI / 2
  spot.position.set(0.08, 0.012, 0.05)
  group.add(spot, stem, head, name)
  return { group, name }
}

export function buildRoute(host, { pins, point, lengths, along }) {
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff, 0xbfa77a, 1.6))
  const sun = new T.DirectionalLight(0xfff1d6, 1.7)
  sun.position.set(-4, 8, 3)
  scene.add(sun)

  const ground = new T.Mesh(new T.PlaneGeometry(11, 12.5), flatMat(texture('../assets/invite/art/m15-map.webp')))
  ground.rotation.x = -Math.PI / 2
  const edge = new T.Mesh(new T.BoxGeometry(11.06, 0.16, 12.56), new T.MeshBasicMaterial({ color: 0xd9c79c, toneMapped: false }))
  edge.position.y = -0.09
  const leather = texture('../assets/invite/art/leather.webp', { repeat: true })
  leather.repeat.set(5, 5)
  const desk = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ map: leather, color: 0x8d7358, toneMapped: false }))
  desk.rotation.x = -Math.PI / 2
  desk.position.y = -0.3
  const lift = softShadow(13.6, 15.4, 0.75)
  lift.rotation.x = -Math.PI / 2
  lift.position.set(0.35, -0.24, 0.45)
  scene.add(desk, lift, edge, ground)

  // пунктир маршрута из отдельных штрихов: дорисовывается вместе с самолётом
  const STEP = 31
  const total = lengths.reduce((s, l) => s + l, 0)
  const spots = []
  for (let d = 8; d < total; d += STEP) {
    let leg = 0
    let rest = d
    while (leg < lengths.length - 1 && rest > lengths[leg]) rest -= lengths[leg++]
    const t = along(leg, rest / lengths[leg])
    const [x, y] = point(leg, t)
    const [nx, ny] = point(leg, Math.min(1, t + 0.01))
    const [bx, by] = point(leg, Math.max(0, t - 0.01))
    spots.push({ x: X(x), z: Z(y), angle: -Math.atan2(ny - by, nx - bx), d })
  }
  const dashes = new T.InstancedMesh(new T.BoxGeometry(0.17, 0.03, 0.062), new T.MeshBasicMaterial({ color: 0xbd3f22, toneMapped: false }), spots.length)
  const m = new T.Matrix4()
  const q = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0)
  const one = new T.Vector3(1, 1, 1)
  spots.forEach((s, i) => dashes.setMatrixAt(i, m.compose(new T.Vector3(s.x, 0.025, s.z), q.setFromAxisAngle(up, s.angle), one)))
  dashes.frustumCulled = false
  dashes.count = 0
  scene.add(dashes)

  const marks = pins.map(({ x, y, text, home }) => {
    const { group: mark, name } = pin(text, home)
    mark.position.set(X(x), 0, Z(y))
    mark.scale.setScalar(0.001)
    scene.add(mark)
    return { mark, name, home, k: 0, on: false }
  })

  const plane = airliner()
  plane.rotation.order = 'YXZ'
  plane.scale.setScalar(1.22)
  const shade = planeShadow()
  scene.add(shade.holder, plane)

  const camera = new T.PerspectiveCamera(32, 0.88, 0.5, 200)
  const half = Math.tan((camera.fov * Math.PI) / 360)
  let aspect = 0.88
  let state = null

  function apply() {
    if (!state) return
    const { x, y, heading, roll, climb, alt, over, drawn, reached } = state
    const px = X(x)
    const pz = Z(y)
    const height = 0.95 + alt * 0.65
    plane.position.set(px, height, pz)
    plane.rotation.set(roll, (-heading * Math.PI) / 180, climb)
    shade.holder.position.set(px + height * 0.34, 0.03, pz + height * 0.2)
    shade.holder.rotation.y = (-heading * Math.PI) / 180
    shade.holder.scale.setScalar(1.22 * (1 - alt * 0.14))
    shade.material.opacity = 0.42 - alt * 0.2

    // пока летим, камера над самолётом; в конце поднимается и показывает весь путь
    const width = mix(5.8, 10.6, over)
    const tilt = mix(0.66, 0.36, over)
    const limit = Math.max(0, 5.5 - width / 2 + 0.4)
    const tx = mix(Math.max(-limit, Math.min(limit, px)), 0.3, over)
    const tz = mix(Math.max(-3.3, Math.min(3.4, pz - 0.5)), 0, over)
    const dist = width / 2 / (half * aspect)
    camera.position.set(tx, Math.cos(tilt) * dist, tz + Math.sin(tilt) * dist)
    camera.lookAt(tx, 0, tz)

    dashes.count = spots.filter((s) => s.d <= drawn).length
    marks.forEach((mk, i) => {
      mk.on = i <= reached
      const near = clamp01((Math.hypot(mk.mark.position.x - px, mk.mark.position.z - pz) - 0.5) / 1.1)
      // на общем плане подписи крупнее, чтобы читались с высоты
      const size = mix(1, 1.55, over)
      mk.name.material.opacity = Math.max(near, over)
      mk.name.scale.set(1.9 * size, 0.594 * size, 1)
      mk.name.position.z = mk.home ? -1.1 * over : 0
    })
  }

  const view = makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      aspect = w / h
      cam.aspect = aspect
      apply()
    },
    tick(dt) {
      apply()
      let moving = false
      for (const mk of marks) {
        const goal = mk.on ? 1 : 0
        if (mk.k === goal) continue
        mk.k = goal > mk.k ? Math.min(1, mk.k + dt * 2.2) : Math.max(0, mk.k - dt * 3)
        mk.mark.scale.setScalar(Math.max(0.001, goal ? ease.back(mk.k) : mk.k))
        moving = true
      }
      return moving
    },
  })

  return (next) => {
    state = next
    view.invalidate()
  }
}

/* ---------- бумажный самолётик из талона ---------- */
const L = 1.25
const W = 0.72

function ticketTexture({ name, seat, flight, date }) {
  const w = 1250
  const h = Math.round((w * W) / L)
  const blank = (ctx) => {
    ctx.fillStyle = '#fbf6ea'
    ctx.fillRect(0, 0, w, h)
  }
  const tex = canvasTexture(w, h, blank)
  Promise.all([document.fonts.load('500 90px Geologica', name), document.fonts.load('600 40px "Golos Text"', 'Посадочный')]).catch(() => {}).then(() => tex.redraw((ctx) => {
    blank(ctx)
    ctx.fillStyle = '#1b2044'
    ctx.fillRect(0, 0, w, 130)
    ctx.fillStyle = '#c4492c'
    ctx.fillRect(0, 130, w, 14)
    ctx.fillStyle = '#fff'
    ctx.textBaseline = 'middle'
    ctx.font = '600 46px "Golos Text", sans-serif'
    ctx.fillText('Посадочный талон', 60, 68)
    ctx.textAlign = 'right'
    ctx.fillText(`Рейс ПК ${flight}`, w - 60, 68)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#1b2044'
    ctx.font = '500 96px Geologica, sans-serif'
    ctx.fillText(name, 60, 260, w - 120)
    ctx.font = '500 150px Geologica, sans-serif'
    ctx.fillText('ДОМ', 60, 440)
    ctx.textAlign = 'right'
    ctx.fillText('МЫ', w - 60, 440)
    ctx.strokeStyle = '#c4492c'
    ctx.lineWidth = 8
    ctx.setLineDash([26, 20])
    ctx.beginPath()
    ctx.moveTo(470, 440)
    ctx.lineTo(w - 360, 440)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.textAlign = 'left'
    ctx.font = '400 44px "Golos Text", sans-serif'
    ctx.fillStyle = '#5a5f80'
    ctx.fillText(`Дата: ${date}`, 60, h - 80)
    ctx.textAlign = 'right'
    ctx.fillText(`Место: ${seat}`, w - 60, h - 80)
  }))
  return tex
}

export function paperPlane(host, data, gsap) {
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff, 0x9a93a8, 2.3))
  const key = new T.DirectionalLight(0xfff4e4, 1.4)
  key.position.set(-2, 5, 3)
  scene.add(key)
  const front = new T.MeshStandardMaterial({ map: ticketTexture(data), roughness: 0.8, side: T.FrontSide, toneMapped: false })
  const back = new T.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.85, side: T.BackSide, toneMapped: false })
  const line = new T.LineBasicMaterial({ color: 0x8c7f66, transparent: true, opacity: 0.4 })

  // плоский кусок листа; точки заданы на листе (x, z), начало сетки переносится в origin
  const piece = (points, origin) => {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
    const geo = new T.ShapeGeometry(shape)
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + L) / (L * 2), (pos.getY(i) + W) / (W * 2))
    geo.rotateX(-Math.PI / 2)
    geo.translate(-origin[0], 0, -origin[1])
    const group = new T.Group()
    group.add(new T.Mesh(geo, front), new T.Mesh(geo, back))
    // обводим только края самого листа, линии сгибов поверх текста не нужны
    const onEdge = ([ax, az], [bx, bz]) => (ax === bx && Math.abs(ax) === L) || (az === bz && Math.abs(az) === W)
    const rim = []
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]
      if (onEdge(a, b)) for (const [x, z] of [a, b]) rim.push(new T.Vector3(x - origin[0], 0.002, z - origin[1]))
    })
    if (rim.length) group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(rim), line))
    return group
  }

  const nose = [L, 0]
  const T8 = Math.tan(Math.PI / 8)
  const halves = [1, -1].map((s) => {
    const crease = [-L, 0.17 * s]
    const b = [L - W, W * s] // конец первого сгиба на длинной кромке
    const c = [L - W / T8, W * s] // конец второго сгиба
    const e = [L - W * T8, W * s] // где второй сгиб пересекает уже отогнутый уголок
    const axis = ([x, z]) => new T.Vector3(x - nose[0], 0, z - nose[1]).normalize()
    // все сгибы сходятся в носу, поэтому группы вращаются вокруг него
    const at = (...children) => {
      const group = new T.Group()
      group.add(...children)
      return group
    }
    const flapA = at(piece([nose, [L, W * s], e], nose))
    const flapB = at(piece([nose, e, b], nose))
    const second = at(piece([nose, b, c], nose), flapB)
    const wing = at(piece([nose, c, [-L, W * s], crease], nose), flapA, second)
    wing.position.set(nose[0], 0, nose[1])
    const half = at(piece([[-L, 0], nose, crease], [0, 0]), wing)
    return { s, half, wing, flapA, flapB, second, creaseAxis: axis(crease), firstAxis: axis(b), secondAxis: axis(c) }
  })
  const model = new T.Group()
  model.add(...halves.map((h) => h.half))
  const pose = new T.Group()
  pose.add(model)
  pose.rotation.order = 'YXZ'
  const shade = softShadow(2.5, 1.1, 0.14)
  shade.rotation.x = -Math.PI / 2
  shade.position.set(0, -0.75, 0.15)
  scene.add(shade, pose)

  const camera = new T.PerspectiveCamera(32, 1.4, 0.1, 100)
  const s = { in: 0, corner: 0, point: 0, fold: 0, turn: 0, loop: 0, away: 0 }
  const xAxis = new T.Vector3(1, 0, 0)

  function apply() {
    for (const h of halves) {
      h.flapA.quaternion.setFromAxisAngle(h.firstAxis, h.s * s.corner * (Math.PI - 0.02))
      h.flapB.quaternion.copy(h.flapA.quaternion)
      h.second.quaternion.setFromAxisAngle(h.secondAxis, h.s * s.point * (Math.PI - 0.08))
      h.half.quaternion.setFromAxisAngle(xAxis, -h.s * s.fold * 1.42)
      h.wing.quaternion.setFromAxisAngle(h.creaseAxis, -h.s * s.fold * 1.3)
    }
    // крылья сложенного самолётика выше центра, поэтому опускаем модель
    model.position.y = -0.18 * s.fold
    // круг над столом с креном в повороте, потом уход вправо и вверх
    const a = s.loop * Math.PI * 2
    const x = Math.sin(a) * 0.55 + s.away * 5.5
    const y = (1 - Math.cos(a)) * 0.16 + s.away * 1.8
    const z = (Math.cos(a) - 1) * 0.45 - s.away * 3
    pose.position.set(x, mix(-0.15, 0, s.in) + y, z)
    pose.scale.setScalar(mix(0.8, 1, s.in) * mix(1, 0.84, s.turn))
    const bank = -0.55 * Math.sin(Math.PI * s.loop)
    pose.rotation.set(-0.42 * s.turn + bank, a + 0.3 * s.turn + 0.35 * s.away, 0.3 * s.away)
    shade.position.set(x * 0.8, -0.75, 0.15 + z * 0.8)
    shade.material.opacity = 0.14 * s.in * (1 - clamp01(s.away * 2))
  }

  makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      cam.aspect = w / h
      const half = Math.tan((cam.fov * Math.PI) / 360)
      const dist = Math.max(3.65 / 2 / (half * cam.aspect), 2.5 / 2 / half)
      cam.position.set(0, dist * 0.78, dist * 0.63)
      cam.lookAt(0, 0.12, 0)
    },
    tick() {
      apply()
      return s.away < 0.999
    },
  })
  apply()

  return gsap
    .timeline()
    .to(s, { in: 1, duration: 0.55, ease: 'power3.out' }, 0)
    .to(s, { corner: 1, duration: 0.6, ease: 'power2.inOut' }, 0.7)
    .to(s, { point: 1, duration: 0.55, ease: 'power2.inOut' }, 1.35)
    .to(s, { fold: 1, duration: 0.75, ease: 'power2.inOut' }, 1.95)
    .to(s, { turn: 1, duration: 0.55, ease: 'power2.inOut' }, 2.7)
    .to(s, { loop: 1, duration: 1.3, ease: 'power1.inOut' }, 3.25)
    .to(s, { away: 1, duration: 0.8, ease: 'power2.in' }, 4.5)
}
