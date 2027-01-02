// Три сцены с 3D-журавликами: пара на обложке, стая в кольце и ответ гостя,
// где лист с именем складывается в тысяча первого журавлика.
import { makeView, softShadow, canvasTexture, texture, image, frameRect, mix, clamp01 } from '../assets/invite/three/kit.js'
import { buildCrane, craneLights } from '../assets/invite/three/crane.js'

const T = window.THREE
const TAU = Math.PI * 2

function stageIn(host, className) {
  const el = document.createElement('div')
  el.className = className
  el.setAttribute('aria-hidden', 'true')
  host.append(el)
  return el
}

// камера, у которой единица мира равна пикселю блока, начало координат в его центре
function pixelCamera() {
  const camera = new T.PerspectiveCamera(30, 1, 10, 20000)
  const resize = (w, h, cam) => {
    cam.aspect = w / h
    cam.position.set(0, 0, h / 2 / Math.tan((cam.fov * Math.PI) / 360))
  }
  return { camera, resize }
}

/* ---------- обложка ---------- */
export function coverCranes(cover, gsap, { still = false } = {}) {
  const stage = stageIn(cover, 'cover__cranes')
  const scene = new T.Scene()
  craneLights(scene)
  const { camera, resize } = pixelCamera()

  const birds = [
    { kind: 'red', yaw: -0.48, side: -1, top: 0.43, phase: 0 },
    { kind: 'ivory', yaw: Math.PI + 0.48, side: 1, top: 0.25, phase: 2.1 },
  ].map((b) => {
    const crane = buildCrane(b.kind)
    const shade = softShadow(1.7, 0.6, 0.11)
    scene.add(crane.group, shade)
    const s = { dx: 0, dy: 0, dz: 0, roll: 0, pitch: 0.5, turn: 0, size: 1, beat: 0.3, speed: 2.4, clock: b.phase }
    return { ...b, crane, shade, s, home: { x: 0, y: 0, k: 100 } }
  })

  function place() {
    const W = cover.clientWidth
    const H = cover.clientHeight
    const width = Math.min(window.innerWidth * 0.56, 290)
    const reach = Math.min(window.innerWidth * 0.5, 260)
    for (const b of birds) {
      const center = W / 2 + b.side * (reach - width / 2)
      b.home = { x: center - W / 2, y: H / 2 - (H * b.top + width * 0.28), k: width / 2.05 }
    }
  }
  place()

  function apply(dt, t) {
    for (const b of birds) {
      const s = b.s
      s.clock += dt * s.speed
      const bob = still ? 0 : Math.sin(t * 1.3 + b.phase) * 7
      const x = b.home.x + s.dx
      const y = b.home.y + s.dy + bob
      const k = b.home.k * s.size
      b.crane.group.position.set(x, y, s.dz)
      b.crane.group.scale.setScalar(k)
      b.crane.group.rotation.set(s.pitch, b.yaw + s.turn, s.roll)
      b.crane.flap(0.3 + Math.sin(s.clock) * s.beat)
      b.shade.position.set(x + k * 0.1, y - k * 0.78, s.dz - k * 1.2)
      b.shade.scale.setScalar(k)
    }
  }

  const view = makeView(stage, {
    scene,
    camera,
    resize(w, h, cam) {
      resize(w, h, cam)
      place()
      apply(0, 0)
    },
    tick(dt, t) {
      apply(dt, t)
      return !still
    },
  })
  apply(0, 0)

  if (!still) {
    const W = window.innerWidth
    for (const b of birds) {
      const delay = b.side < 0 ? 0.15 : 0.35
      gsap.from(b.s, { dx: b.side * W * 0.9, dy: b.side < 0 ? -110 : 80, dz: -500, roll: b.side * 0.35, duration: 2.2, ease: 'power3.out', delay })
      gsap.from(b.s, { beat: 0.75, speed: 8, duration: 2.6, ease: 'power2.inOut', delay })
    }
  }

  return {
    // взмах и вдвоём вверх; tl живёт в обложке, положения те же, что раньше у картинок
    leave(tl) {
      const W = window.innerWidth
      const H = window.innerHeight
      birds.forEach((b, i) => {
        const s = b.s
        const dir = b.side < 0 ? 1 : -1
        tl.to(s, { beat: 0.8, speed: 11, duration: 0.4 }, 0)
          .to(s, { dx: dir * W * 0.16, dy: -14, roll: -dir * 0.12, duration: 0.45, ease: 'sine.inOut' }, 0.05)
          .to(s, { dx: dir * W * (i ? 0.34 : 0.55), dy: H * 1.15, dz: -H * 0.7, roll: -dir * 0.4, pitch: 0.9, duration: 1.2, ease: 'power2.in' }, 0.55 + i * 0.1)
      })
    },
    dispose() {
      view.dispose()
      stage.remove()
    },
  }
}

/* ---------- кольцо из тысячи ---------- */
export function ringCranes(flock, birds, { still = false } = {}) {
  const stage = stageIn(flock, 'ring__gl')
  const scene = new T.Scene()
  craneLights(scene)
  const ring = new T.Group()
  ring.rotation.x = -0.24
  scene.add(ring)
  const { camera, resize } = pixelCamera()

  const list = birds.map((b, i) => {
    const crane = buildCrane(b.color, { creases: false })
    ring.add(crane.group)
    return { ...b, crane, t: 0, depth: ((i * 7) % 11) / 11 - 0.5, bank: ((i * 5) % 9) / 9 - 0.5, phase: i * 1.7 }
  })

  const f = new T.Vector3()
  const up = new T.Vector3(0, 0, 1)
  const right = new T.Vector3()
  const basis = new T.Matrix4()
  const roll = new T.Quaternion()
  const axis = new T.Vector3(1, 0, 0)
  let progress = 0.12

  function place(clock) {
    const w = stage.clientWidth
    const h = stage.clientHeight
    if (!w || !h) return
    const column = Math.min(w, 480)
    const R = Math.min(column * 0.41, h * 0.3)
    const unit = (column * 0.185) / 2
    for (const b of list) {
      const t = 1 - (1 - clamp01((progress - b.start) / 0.24)) ** 3
      b.t = t
      const tx = Math.cos(b.angle) * R * (1 + b.jitter)
      const ty = -Math.sin(b.angle) * R * (1 + b.jitter)
      const fx = Math.cos(b.from.a) * R * b.from.r * 1.6
      const fy = -Math.sin(b.from.a) * R * b.from.r * 1.6
      const g = b.crane.group
      g.visible = t > 0.02
      // в пути журавлик поднимается к зрителю и садится на своё место в кольце
      g.position.set(mix(fx, tx, t), mix(fy, ty, t), Math.sin(Math.PI * t) * R * 0.9 * (0.4 + b.depth) + b.depth * R * 0.16)
      g.scale.setScalar(unit * b.size * (0.6 + 0.4 * t))
      // головой по ходу круга
      const goal = Math.atan2(-Math.cos(b.angle), -Math.sin(b.angle))
      const origin = (-b.from.rot * Math.PI) / 180
      const turn = ((((goal - origin) % TAU) + TAU * 1.5) % TAU) - Math.PI
      const heading = origin + turn * t
      f.set(Math.cos(heading), Math.sin(heading), 0)
      // спина смотрит наполовину на зрителя, наполовину наружу: виден силуэт, а не только крылья сверху
      const lift = 0.95 + b.bank * 0.5
      up.set(f.y * Math.sin(lift), -f.x * Math.sin(lift), Math.cos(lift))
      if (up.x * g.position.x + up.y * g.position.y < 0) up.set(-up.x, -up.y, up.z)
      right.crossVectors(f, up)
      basis.makeBasis(f, up, right)
      g.quaternion.setFromRotationMatrix(basis)
      // в пути кренится, на месте выравнивается
      g.quaternion.multiply(roll.setFromAxisAngle(axis, (1 - t) * b.bank * 2.4))
      const beat = 0.16 + (1 - t) * 0.45
      b.crane.flap(0.3 + Math.sin(clock * (3 + (1 - t) * 6) + b.phase) * beat)
    }
  }

  const view = makeView(stage, {
    scene,
    camera,
    maxRatio: 1.75,
    resize(w, h, cam) {
      resize(w, h, cam)
      place(0)
    },
    tick(dt, t) {
      place(still ? 0 : t)
      return !still
    },
  })

  return (p) => {
    progress = p
    view.invalidate()
  }
}

/* ---------- ответ: лист складывается в журавлика ---------- */
const SIDE = 0.92

// треугольник листа: лицом светлая бумага с текстом, изнанкой красная
function leaf(points, edge, front, back) {
  const geo = new T.BufferGeometry()
  const pos = []
  const uv = []
  for (const [x, y] of points) {
    pos.push(x, y, 0)
    uv.push(x / (SIDE * 2) + 0.5, y / (SIDE * 2) + 0.5)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const group = new T.Group()
  group.add(new T.Mesh(geo, front), new T.Mesh(geo, back))
  // обводим только внешнюю кромку листа: будущие сгибы заранее не рисуем
  const line = new T.BufferGeometry().setFromPoints(edge.map(([x, y]) => new T.Vector3(x, y, 0.002)))
  group.add(new T.Line(line, new T.LineBasicMaterial({ color: 0xa8743f, transparent: true, opacity: 0.55 })))
  return group
}

function wrap(ctx, text, width) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

export async function replyCrane(host, { name, wish }, gsap) {
  await Promise.all([document.fonts.load('400 80px "Tenor Sans"', name), document.fonts.load('italic 400 52px "EB Garamond"', wish || 'а')]).catch(() => {})
  const paper = await image('../assets/invite/art/paper-ivory.webp').catch(() => null)
  const note = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f6ead0'
    ctx.fillRect(0, 0, w, h)
    if (paper) {
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(paper, 0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = '#b4272f'
    ctx.font = '400 104px "Tenor Sans", sans-serif'
    ctx.fillText(name, w / 2, 390, w - 140)
    ctx.fillStyle = '#4a3f33'
    ctx.font = 'italic 400 68px "EB Garamond", serif'
    wrap(ctx, wish, w - 200).slice(0, 5).forEach((line, i) => ctx.fillText(line, w / 2, 530 + i * 86, w - 160))
  })
  const front = new T.MeshBasicMaterial({ map: note, side: T.FrontSide, toneMapped: false })
  const back = new T.MeshStandardMaterial({ map: texture('../assets/invite/art/m12-sw-vermilion.webp'), roughness: 0.85, side: T.BackSide, toneMapped: false })

  const scene = new T.Scene()
  craneLights(scene)
  const s = SIDE
  // две половинки листа по высоте из угла, в каждой уголок, который складывается по диагонали первым
  const halves = [
    { still: [[-s, -s], [s, -s], [0, 0]], rim: [[-s, -s], [s, -s]], flap: [[-s, -s], [0, 0], [-s, s]], side: [[-s, -s], [-s, s]] },
    { still: [[0, 0], [s, -s], [s, s]], rim: [[s, -s], [s, s]], flap: [[0, 0], [s, s], [-s, s]], side: [[s, s], [-s, s]] },
  ].map(({ still, rim, flap, side }) => {
    const half = new T.Group()
    const hinge = leaf(flap, side, front, back)
    half.add(leaf(still, rim, front, back), hinge)
    return { half, hinge }
  })
  const sheet = new T.Group()
  sheet.add(...halves.map((h) => h.half))
  const crane = buildCrane('red')
  const shade = softShadow(2.4, 0.7, 0.18)
  shade.position.set(0.1, -0.86, -0.6)
  const under = softShadow(2.5, 2.5, 0.16)
  under.position.set(0.06, -0.08, -0.08)
  sheet.add(under)
  scene.add(sheet, crane.group, shade)

  const diagonal = new T.Vector3(1, 1, 0).normalize()
  const altitude = new T.Vector3(1, -1, 0).normalize()
  const camera = new T.PerspectiveCamera(32, 1.3, 0.1, 100)
  const state = { in: 0, one: 0, two: 0, spin: 0, swap: 0, x: 0, y: -0.05, z: 0, turn: 0, beat: 0.05, speed: 2.5, shade: 1 }
  let clock = 0

  function apply() {
    sheet.visible = state.swap < 0.5
    sheet.position.set(0, mix(-0.5, 0, state.in), 0)
    sheet.scale.setScalar(mix(0.7, 1, state.in) * (1 - state.swap * 1.3))
    sheet.rotation.set(-0.18 * state.one, state.spin * TAU, -0.78 * state.two)
    for (const h of halves) h.hinge.quaternion.setFromAxisAngle(diagonal, state.one * (Math.PI - 0.04))
    halves[0].half.quaternion.setFromAxisAngle(altitude, -state.two * (Math.PI - 0.08))
    const grow = clamp01((state.swap - 0.45) / 0.55)
    crane.group.visible = grow > 0.01
    crane.group.position.set(state.x, state.y + Math.sin(clock * 0.55) * 0.04, state.z)
    crane.group.scale.setScalar(grow * 1.06)
    crane.group.rotation.set(0.48, -0.55 + (1 - grow) * 4 + state.turn, 0)
    crane.flap(0.3 + Math.sin(clock) * state.beat)
    shade.material.opacity = 0.18 * state.shade
    under.material.opacity = 0.16 * (1 - clamp01(state.one * 3))
  }

  makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      frameRect(cam, w, h, 2.7, 2.4)
    },
    tick(dt) {
      clock += dt * state.speed
      apply()
      return true
    },
  })
  apply()

  return gsap
    .timeline()
    .to(state, { in: 1, duration: 0.55, ease: 'power3.out' }, 0)
    .to(state, { one: 1, duration: 0.7, ease: 'power2.inOut' }, 0.85)
    .to(state, { two: 1, duration: 0.65, ease: 'power2.inOut' }, 1.6)
    .to(state, { spin: 1.5, duration: 0.9, ease: 'power1.in' }, 2.15)
    .to(state, { swap: 1, duration: 0.8, ease: 'power2.inOut' }, 2.55)
    .to(state, { beat: 0.75, speed: 10, duration: 0.3 }, 3.15)
    // круг за край и обратно на место
    .to(state, { x: 3.4, y: 1.1, z: -2.6, turn: 0.5, shade: 0, duration: 1, ease: 'power2.in' }, 3.6)
    .set(state, { x: -3.6, y: 0.7, z: -2, turn: -0.2 })
    .to(state, { x: 0, y: -0.05, z: 0, turn: 0, shade: 1, duration: 1.4, ease: 'power3.out' })
    .to(state, { beat: 0.28, speed: 2.8, duration: 0.9 }, '-=0.7')
}
