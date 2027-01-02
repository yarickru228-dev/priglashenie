// 3D для зимней свадьбы: снежный шар с домиком вместо замёрзшего окна с датой
// и ёлочный шар с именем гостя вместо печати в ответе.
import { makeView, environment, canvasTexture, softShadow, ease, clamp01, mix } from '../assets/invite/three/kit.js'

const T = window.THREE

const shiny = (color, extra) => new T.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, envMap: environment(), envMapIntensity: 0.5, ...extra })
const matte = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra })
const brass = () => new T.MeshStandardMaterial({ color: 0xd7ad62, roughness: 0.24, metalness: 1, envMap: environment() })

const dot = () => canvasTexture(64, 64, (ctx) => {
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.75)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
})

const wood = () => canvasTexture(512, 128, (ctx, w, h) => {
  ctx.fillStyle = '#5b321d'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(30,12,4,0.45)' : 'rgba(170,110,62,0.3)'
    ctx.lineWidth = 1 + (i % 4)
    const y = (i * 37) % h
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(w * 0.3, y + ((i % 7) - 3) * 3, w * 0.65, y - ((i % 5) - 2) * 4, w, y)
    ctx.stroke()
  }
})

// брёвна домика
const logs = () => canvasTexture(256, 192, (ctx, w, h) => {
  const step = h / 6
  for (let i = 0; i < 6; i++) {
    const g = ctx.createLinearGradient(0, i * step, 0, (i + 1) * step)
    g.addColorStop(0, '#3e2414')
    g.addColorStop(0.35, '#8d5a34')
    g.addColorStop(0.7, '#6d4125')
    g.addColorStop(1, '#2a170c')
    ctx.fillStyle = g
    ctx.fillRect(0, i * step, w, step)
  }
})

/* ---------- снежный шар ---------- */
function house() {
  const group = new T.Group()
  const wallMap = logs()
  const wall = matte(0xffffff, { map: wallMap })
  const snow = matte(0xf4f8ff, { emissive: 0x223046, emissiveIntensity: 0.4 })
  const trim = matte(0x3a2213)

  const body = new T.Mesh(new T.BoxGeometry(0.46, 0.27, 0.32), wall)
  body.position.y = 0.135
  group.add(body)

  const rise = 0.17
  const gable = new T.Shape([new T.Vector2(-0.16, 0), new T.Vector2(0.16, 0), new T.Vector2(0, rise)])
  for (const s of [1, -1]) {
    const end = new T.Mesh(new T.ShapeGeometry(gable), matte(0x6d4125, { side: T.DoubleSide }))
    end.rotation.y = Math.PI / 2
    end.position.set(0.23 * s, 0.27, 0)
    const slope = new T.Mesh(new T.BoxGeometry(0.56, 0.05, 0.27), [trim, trim, snow, trim, trim, trim])
    const angle = Math.atan2(rise, 0.16)
    slope.rotation.x = angle * s
    slope.position.set(0, 0.27 + rise / 2 + 0.012, 0.1 * s)
    group.add(end, slope)
  }
  const chimney = new T.Mesh(new T.BoxGeometry(0.07, 0.16, 0.07), matte(0x7a3325))
  chimney.position.set(0.12, 0.42, -0.05)
  const cap = new T.Mesh(new T.BoxGeometry(0.09, 0.028, 0.09), snow)
  cap.position.set(0.12, 0.51, -0.05)
  group.add(chimney, cap)

  // окна светятся тёплым: это и есть «греться» из приглашения
  const light = new T.MeshBasicMaterial({ color: 0xffc66e, toneMapped: false })
  const bar = new T.MeshBasicMaterial({ color: 0x4a2a14, toneMapped: false })
  const pane = (x, y, z, turn) => {
    const win = new T.Group()
    win.add(new T.Mesh(new T.PlaneGeometry(0.088, 0.09), light))
    for (const [w, h] of [[0.1, 0.012], [0.012, 0.1]]) {
      const b = new T.Mesh(new T.PlaneGeometry(w, h), bar)
      b.position.z = 0.002
      win.add(b)
    }
    win.position.set(x, y, z)
    win.rotation.y = turn
    return win
  }
  group.add(pane(-0.13, 0.15, 0.162, 0), pane(0.13, 0.15, 0.162, 0), pane(0.232, 0.14, 0, Math.PI / 2), pane(-0.232, 0.14, 0, -Math.PI / 2))
  const door = new T.Mesh(new T.PlaneGeometry(0.085, 0.16), trim)
  door.position.set(0, 0.08, 0.162)
  group.add(door)
  const lamp = new T.PointLight(0xffa64a, 1.1, 1.5, 2)
  lamp.position.set(0, 0.16, 0.34)
  group.add(lamp)
  return group
}

// ель: три яруса, макушки ярусов в снегу
function pine(height) {
  const group = new T.Group()
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
  const green = new T.Color(0x1f4a3b)
  const white = new T.Color(0xeef5ff)
  for (let i = 0; i < 3; i++) {
    const h = height * (0.46 - i * 0.04)
    const r = height * (0.27 - i * 0.06)
    const geo = new T.ConeGeometry(r, h, 9, 3)
    const p = geo.attributes.position
    const colors = []
    for (let v = 0; v < p.count; v++) {
      const c = p.getY(v) > h * 0.12 ? white : green
      colors.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const tier = new T.Mesh(geo, material)
    tier.position.y = height * (0.24 + i * 0.25)
    group.add(tier)
  }
  return group
}

function plaque(text) {
  const map = canvasTexture(1024, 192, () => {})
  document.fonts.load('400 92px Forum', text).catch(() => {}).then(() => map.redraw((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#a9813f')
    g.addColorStop(0.3, '#f1d491')
    g.addColorStop(0.55, '#c79c50')
    g.addColorStop(0.8, '#f4dca0')
    g.addColorStop(1, '#9d7636')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(70,45,10,0.7)'
    ctx.lineWidth = 5
    ctx.strokeRect(16, 16, w - 32, h - 32)
    ctx.fillStyle = '#3d2708'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '400 92px Forum, serif'
    ctx.fillText(text, w / 2, h / 2 + 4, w - 90)
  }))
  const arc = 1.25
  return new T.Mesh(
    new T.CylinderGeometry(0.93, 0.945, 0.22, 48, 1, true, -arc / 2, arc),
    new T.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.55, envMap: environment(), envMapIntensity: 0.6, toneMapped: false }),
  )
}

// стекло без дорогого преломления: светящийся край и два блика
function glass() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() {
        vN = normalMatrix * normal;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.6);
        float a1 = pow(max(dot(n, normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 55.0);
        float a2 = pow(max(dot(n, normalize(vec3(0.62, -0.25, 0.74))), 0.0), 140.0);
        float wide = pow(max(dot(n, normalize(vec3(-0.6, 0.35, 0.72))), 0.0), 9.0);
        gl_FragColor = vec4(0.86, 0.93, 1.0, clamp(rim * 0.72 + a1 * 0.95 + a2 * 0.6 + wide * 0.1 + 0.035, 0.0, 1.0));
      }`,
  })
  const ball = new T.Mesh(new T.SphereGeometry(1, 72, 52), material)
  ball.renderOrder = 10
  return ball
}

export function buildGlobe(host, { text }) {
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xd8e6ff, 0x39415c, 1.75))
  const moon = new T.DirectionalLight(0xeaf1ff, 1.5)
  moon.position.set(-2, 3, 3)
  scene.add(moon)

  const globe = new T.Group()
  scene.add(globe)
  const CY = 0.88

  // подставка из дерева с латунными кольцами и табличкой
  const profile = [[0.001, -0.56], [1.02, -0.56], [1.07, -0.5], [1.0, -0.43], [0.93, -0.39], [0.9, -0.14], [0.86, -0.08], [0.78, -0.04], [0.72, 0.08], [0.62, 0.13], [0.001, 0.13]]
  const base = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 72), shiny(0xffffff, { map: wood() }))
  globe.add(base)
  for (const [radius, y, tube] of [[0.885, -0.085, 0.026], [1.035, -0.47, 0.03], [0.665, 0.125, 0.02]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, tube, 12, 80), brass())
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    globe.add(ring)
  }
  const label = plaque(text)
  label.position.y = -0.27
  globe.add(label)

  // внутри: сугроб, дом, ели
  const inner = new T.Group()
  globe.add(inner)
  const drift = new T.Mesh(new T.SphereGeometry(0.69, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), matte(0xf2f7ff, { emissive: 0x25324a, emissiveIntensity: 0.5 }))
  drift.scale.y = 0.3
  drift.position.y = 0.13
  inner.add(drift)
  const home = house()
  home.position.set(0.02, 0.3, 0.02)
  home.scale.setScalar(1.12)
  inner.add(home)
  for (const [x, y, z, h] of [[-0.5, 0.22, 0.12, 0.62], [0.52, 0.23, -0.06, 0.52], [-0.3, 0.29, -0.4, 0.78], [0.3, 0.29, -0.38, 0.56], [0.42, 0.22, 0.32, 0.3], [-0.24, 0.24, 0.46, 0.24]]) {
    const tree = pine(h)
    tree.position.set(x, y, z)
    inner.add(tree)
  }

  // снег: хлопья падают, а после встряски кружатся вихрем
  const N = window.navigator.hardwareConcurrency <= 4 ? 260 : 440
  const flakes = Array.from({ length: N }, (_, i) => {
    const a = i * 2.399963
    const r = Math.sqrt((i + 0.5) / N) * 0.86
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.24 + ((i * 0.618034) % 1) * 1.45, v: 0.09 + ((i * 7) % 11) * 0.011, k: 0.5 + ((i * 13) % 10) / 10, p: i * 0.7 }
  })
  const points = new Float32Array(N * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  const snowMap = dot()
  const snow = new T.Points(geo, new T.PointsMaterial({ map: snowMap, size: 0.066, transparent: true, depthWrite: false, toneMapped: false }))
  snow.frustumCulled = false
  globe.add(snow)

  const ball = glass()
  ball.position.y = CY
  globe.add(ball)

  const shade = softShadow(3.4, 0.9, 0.45)
  shade.rotation.x = -Math.PI / 2
  shade.position.set(0.1, -0.565, 0.1)
  scene.add(shade)

  let swirl = 0
  let lift = 0
  let rock = 0
  let phase = 0
  let time = 0
  let rise = 0
  let raising = false

  function step(dt) {
    time += dt
    swirl *= Math.exp(-dt * 0.75)
    lift *= Math.exp(-dt * 1.35)
    rock *= Math.exp(-dt * 2.1)
    phase += dt * 11
    if (raising) rise = Math.min(1, rise + dt * 0.9)
    const turn = swirl * dt
    flakes.forEach((f, i) => {
      if (turn > 0.0004) {
        const c = Math.cos(turn * f.k)
        const s = Math.sin(turn * f.k)
        const { x, z } = f
        f.x = x * c - z * s
        f.z = x * s + z * c
      }
      f.y += (lift * f.k - f.v) * dt
      if (f.y < 0.22 + 0.1 * (1 - Math.min(1, Math.hypot(f.x, f.z) / 0.7))) f.y = 1.68
      // не даём хлопьям выйти за стекло
      const dy = f.y - CY
      const limit = Math.sqrt(Math.max(0.02, 0.9 - dy * dy))
      const r = Math.hypot(f.x, f.z)
      if (r > limit) {
        f.x *= limit / r
        f.z *= limit / r
      }
      points[i * 3] = f.x + Math.sin(time * 1.3 + f.p) * 0.018
      points[i * 3 + 1] = Math.min(1.74, f.y)
      points[i * 3 + 2] = f.z + Math.cos(time * 1.1 + f.p) * 0.018
    })
    geo.attributes.position.needsUpdate = true
    inner.rotation.y = Math.sin(time * 0.35) * 0.32
    const t = ease.out(rise)
    globe.rotation.z = Math.sin(phase) * rock * 0.11
    globe.rotation.y = (1 - t) * -1.1
    globe.position.y = (1 - t) * -0.35
    globe.scale.setScalar(mix(0.82, 1, t))
  }

  const camera = new T.PerspectiveCamera(28, 1, 0.1, 100)
  const half = Math.tan((camera.fov * Math.PI) / 360)
  makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      cam.aspect = w / h
      const dist = Math.max(2.55 / 2 / (half * cam.aspect), 2.75 / 2 / half)
      cam.position.set(0, 0.64 + dist * 0.19, dist * 0.98)
      cam.lookAt(0, 0.64, 0)
    },
    tick(dt) {
      step(dt)
      return true
    },
  })
  step(0)

  function shake(strength = 1) {
    raising = true
    swirl = Math.min(9, swirl + 5.5 * strength)
    lift = Math.min(1.7, lift + 1.35 * strength)
    rock = Math.min(1, rock + strength)
  }
  host.addEventListener('pointerdown', () => shake(0.85))
  return { shake }
}

/* ---------- ёлочный шар с именем гостя ---------- */
function flake(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    ctx.moveTo(0, -r * 0.55)
    ctx.lineTo(r * 0.24, -r * 0.8)
    ctx.moveTo(0, -r * 0.55)
    ctx.lineTo(-r * 0.24, -r * 0.8)
  }
  ctx.stroke()
  ctx.restore()
}

function paintBall({ name, line, foot, coming }) {
  const W = 1024
  const H = 512
  const base = coming ? ['#a3263d', '#7d1a2e'] : ['#3d6084', '#27425f']
  const tex = canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = base[1]
    ctx.fillRect(0, 0, W, H)
  })
  Promise.all([document.fonts.load('600 104px Caveat', name), document.fonts.load('400 40px Forum', foot)]).catch(() => {}).then(() => tex.redraw((ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, base[1])
    g.addColorStop(0.5, base[0])
    g.addColorStop(1, base[1])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#f4d48c'
    ctx.fillStyle = '#f4d48c'
    ctx.lineCap = 'round'
    for (const [y, width] of [[128, 7], [146, 2.5], [384, 7], [366, 2.5]]) {
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    for (let i = 0; i < 40; i++) {
      ctx.beginPath()
      ctx.arc(i * 25.6 + 12, 112, 4, 0, Math.PI * 2)
      ctx.arc(i * 25.6 + 12, 400, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.lineWidth = 3
    // снежинки по бокам и сзади, имя остаётся спереди
    for (const [x, y, r] of [[120, 250, 46], [206, 190, 22], [214, 318, 30], [806, 190, 24], [902, 262, 46], [812, 320, 28], [30, 200, 26], [990, 190, 20], [512, 70, 30], [300, 440, 30], [720, 440, 30], [60, 440, 22], [960, 60, 22], [200, 60, 20]]) flake(ctx, x, y, r)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 3
    // на шаре видно не всю окружность: длинное имя уменьшаем, чтобы не уехало за край
    const write = (text, y, weight, size, family, width) => {
      ctx.font = `${weight} ${size}px ${family}`
      const wide = ctx.measureText(text).width
      if (wide > width) ctx.font = `${weight} ${Math.floor((size * width) / wide)}px ${family}`
      ctx.fillText(text, W / 2, y)
    }
    write(name, 228, 600, 104, 'Caveat, cursive', 272)
    write(line, 304, 600, 60, 'Caveat, cursive', 272)
    write(foot, 346, 400, 30, 'Forum, serif', 244)
  }))
  return tex
}

export function hangOrnament(host, data, gsap) {
  const env = environment()
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff, 0x8a7a70, 1.9))
  const key = new T.DirectionalLight(0xfff2dc, 1.6)
  key.position.set(-3, 4, 4)
  scene.add(key)

  // шар висит на нитке и качается вокруг верхней точки
  const pivot = new T.Group()
  pivot.position.y = 3.1
  scene.add(pivot)
  const drop = new T.Group()
  pivot.add(drop)
  const ornament = new T.Group()
  ornament.position.y = -3.1
  drop.add(ornament)

  const ball = new T.Mesh(
    new T.SphereGeometry(1, 72, 48),
    new T.MeshPhysicalMaterial({ map: paintBall(data), roughness: 0.22, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 0.75, toneMapped: false }),
  )
  const turner = new T.Group()
  ball.rotation.y = -Math.PI / 2
  turner.add(ball)
  ornament.add(turner)

  const gold = brass()
  const cap = new T.Mesh(new T.CylinderGeometry(0.2, 0.22, 0.2, 40), gold)
  cap.position.y = 1.05
  for (let i = 0; i < 3; i++) {
    const rib = new T.Mesh(new T.TorusGeometry(0.212, 0.014, 8, 48), gold)
    rib.rotation.x = Math.PI / 2
    rib.position.y = 0.99 + i * 0.065
    ornament.add(rib)
  }
  const loop = new T.Mesh(new T.TorusGeometry(0.11, 0.022, 10, 36), gold)
  loop.position.y = 1.25
  const thread = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 3, 6), gold)
  thread.position.y = 2.85
  ornament.add(cap, loop, thread)

  const shade = softShadow(2.4, 0.5, 0.22)
  shade.position.set(0, -1.42, -0.4)
  scene.add(shade)

  // искры вокруг
  const N = 46
  const sparks = new Float32Array(N * 3)
  const seeds = Array.from({ length: N }, (_, i) => {
    const a = i * 2.399963
    return { a, r: 1.25 + ((i * 0.618) % 1) * 0.75, y: -1.1 + ((i * 0.377) % 1) * 2.6, p: i * 1.7 }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(sparks, 3))
  const spark = new T.Points(geo, new T.PointsMaterial({ map: dot(), color: 0xffd98a, size: 0.12, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))
  spark.frustumCulled = false
  scene.add(spark)

  const s = { drop: 1, swing: 0, spin: -2.6, glow: 0 }
  let time = 0
  let since = -1

  function apply(dt) {
    time += dt
    if (s.swing >= 1 && since < 0) since = 0
    else if (since >= 0) since += dt
    drop.position.y = s.drop * 3.4
    const swing = since < 0 ? 0 : Math.sin(since * 4.1) * Math.exp(-since * 0.75) * 0.2 + Math.sin(since * 1.4) * 0.018
    pivot.rotation.z = swing
    turner.rotation.y = s.spin + Math.sin(time * 0.6) * 0.22 * clamp01(since)
    seeds.forEach((f, i) => {
      const a = f.a + time * 0.14
      sparks[i * 3] = Math.cos(a) * f.r
      sparks[i * 3 + 1] = f.y + Math.sin(time * 0.9 + f.p) * 0.12
      sparks[i * 3 + 2] = Math.sin(a) * f.r * 0.5
    })
    geo.attributes.position.needsUpdate = true
    spark.material.opacity = s.glow * (0.7 + Math.sin(time * 2.2) * 0.2)
    shade.material.opacity = 0.22 * (1 - s.drop)
  }

  const camera = new T.PerspectiveCamera(28, 1, 0.1, 100)
  const half = Math.tan((camera.fov * Math.PI) / 360)
  makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      cam.aspect = w / h
      const dist = Math.max(2.7 / 2 / (half * cam.aspect), 3.15 / 2 / half)
      cam.position.set(0, 0.12, dist)
      cam.lookAt(0, 0.12, 0)
    },
    tick(dt) {
      apply(dt)
      return true
    },
  })
  apply(0)

  return gsap
    .timeline()
    .to(s, { drop: 0, duration: 0.85, ease: 'power3.in' }, 0.15)
    .set(s, { swing: 1 }, 1.0)
    .to(s, { spin: 0, duration: 1.9, ease: 'power3.out' }, 0.3)
    .to(s, { glow: 1, duration: 0.6, ease: 'power2.out' }, 1.0)
}
