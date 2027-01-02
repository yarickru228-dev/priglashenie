// День по долькам в 3D: ломтик лимона из девяти долек на майоликовой тарелке.
// Сначала дольки сходятся в ломтик, потом тарелка поворачивает нужную к гостю, и та приподнимается.
import { makeView, environment, canvasTexture, softShadow, texture, mix } from '../assets/invite/three/kit.js'

const T = window.THREE
const ART = '../assets/invite/art/'
const R = 1.25 // радиус ломтика
const H = 0.18 // толщина
const S = R / 0.49 // сколько мировых единиц занимает вся фотография
const CORE = [((50.46 - 50) / 100) * S, ((52.87 - 50) / 100) * S]
const FACE = 0.02 // высота дна тарелки

// кожура с порами
const peel = () => canvasTexture(256, 64, (ctx, w, h) => {
  ctx.fillStyle = '#f1bd14'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(178,128,0,0.35)' : 'rgba(255,236,150,0.6)'
    ctx.beginPath()
    ctx.arc((i * 97.3) % w, (i * 31.7) % h, 0.7 + (i % 4) * 0.35, 0, Math.PI * 2)
    ctx.fill()
  }
})

// боковой срез дольки: соковые мешочки, белая мездра и полоска кожуры снаружи
const pulp = () => canvasTexture(256, 64, (ctx, w, h) => {
  ctx.fillStyle = '#f6cd2c'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 170; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,240,165,0.75)' : 'rgba(226,168,0,0.45)'
    ctx.beginPath()
    ctx.ellipse((i * 53.9) % (w * 0.86), 6 + ((i * 17.3) % (h - 12)), 9 + (i % 5) * 2, 2.6, ((i % 7) - 3) * 0.06, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#fbf0c4'
  ctx.fillRect(0, 0, w, 4)
  ctx.fillRect(0, h - 4, w, 4)
  ctx.fillRect(w * 0.85, 0, w * 0.1, h)
  ctx.fillStyle = '#f1bd14'
  ctx.fillRect(w * 0.94, 0, w * 0.06, h)
})

// клин от сердцевины до края: верх и низ с фотографией, кожура по дуге и два среза
function wedgeGeometry(from, to) {
  const STEPS = 14
  const arc = []
  for (let k = 0; k <= STEPS; k++) {
    const a = ((from + ((to - from) * k) / STEPS) * Math.PI) / 180
    const dx = Math.cos(a)
    const dz = Math.sin(a)
    const b = CORE[0] * dx + CORE[1] * dz
    const t = -b + Math.sqrt(b * b - (CORE[0] ** 2 + CORE[1] ** 2) + R * R)
    arc.push([CORE[0] + dx * t, CORE[1] + dz * t])
  }
  const pos = []
  const uv = []
  const vert = (p, y, u, v) => {
    pos.push(p[0], y, p[1])
    uv.push(u, v)
  }
  const photo = (p, y) => vert(p, y, p[0] / S + 0.5, 0.5 - p[1] / S)
  const quad = (a, b, ua, ub) => {
    vert(a, H, ua, 1)
    vert(b, H, ub, 1)
    vert(b, 0, ub, 0)
    vert(a, H, ua, 1)
    vert(b, 0, ub, 0)
    vert(a, 0, ua, 0)
  }
  for (let k = 0; k < STEPS; k++) {
    photo(CORE, H)
    photo(arc[k + 1], H)
    photo(arc[k], H)
  }
  const top = pos.length / 3
  for (let k = 0; k < STEPS; k++) quad(arc[k], arc[k + 1], k / STEPS, (k + 1) / STEPS)
  const rind = pos.length / 3 - top
  quad(CORE, arc[0], 0, 1)
  quad(CORE, arc[STEPS], 0, 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.addGroup(0, top, 0)
  geo.addGroup(top, rind, 1)
  geo.addGroup(top + rind, 12, 2)
  geo.computeVertexNormals()
  return geo
}

function plate() {
  const env = environment()
  const group = new T.Group()
  const profile = [[0.001, FACE], [1.45, FACE], [1.6, 0.035], [1.76, 0.09], [1.94, 0.17], [2.02, 0.188], [2.07, 0.165], [2.02, 0.12], [1.78, 0.005], [1.3, -0.1], [0.001, -0.1]]
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 96)
  // роспись проецируется сверху
  const p = geo.attributes.position
  const uv = geo.attributes.uv
  const k = 0.46 / 2.07
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) * k, 0.5 - p.getZ(i) * k)
  geo.computeVertexNormals()
  const glaze = { roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 0.28, toneMapped: false }
  group.add(new T.Mesh(geo, new T.MeshPhysicalMaterial({ map: texture(`${ART}m13-plate.webp`), side: T.DoubleSide, ...glaze })))

  // бусины по краю, как на настоящей майолике
  const beads = new T.InstancedMesh(new T.SphereGeometry(0.068, 16, 12), new T.MeshPhysicalMaterial({ color: 0x1d2f96, ...glaze }), 60)
  const m = new T.Matrix4()
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    beads.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 2.055, 0.17, Math.sin(a) * 2.055))
  }
  group.add(beads)
  return group
}

export function buildLemon(host, segments) {
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff, 0xd7c9a0, 2.25))
  const sun = new T.DirectionalLight(0xfff3da, 1.45)
  sun.position.set(-3, 5, 2.5)
  scene.add(sun)

  const under = softShadow(6, 6, 0.3)
  under.rotation.x = -Math.PI / 2
  under.position.set(0.25, -0.13, 0.3)
  scene.add(under)

  const table = new T.Group()
  table.add(plate())
  const spin = new T.Group()
  table.add(spin)
  scene.add(table)

  const lemonMap = texture(`${ART}m13-lemon.webp`)
  const peelMap = peel()
  const pulpMap = pulp()
  const wedges = segments.map(([a, b]) => {
    const materials = [lemonMap, peelMap, pulpMap].map((map, i) => new T.MeshStandardMaterial({ map, roughness: i === 1 ? 0.5 : 0.36, metalness: 0, side: T.DoubleSide, toneMapped: false }))
    const mid = (((a + b) / 2) * Math.PI) / 180
    const dir = new T.Vector3(Math.cos(mid), 0, Math.sin(mid))
    const centre = new T.Vector3(CORE[0], H / 2, CORE[1]).addScaledVector(dir, R * 0.55)
    const mesh = new T.Mesh(wedgeGeometry(a + 0.5, b - 0.5), materials)
    mesh.position.copy(centre).negate()
    const pivot = new T.Group()
    pivot.add(mesh)
    const shadow = softShadow(1.05, 1.05, 0)
    shadow.rotation.x = -Math.PI / 2
    spin.add(shadow, pivot)
    return { pivot, shadow, dir, centre, materials, lift: 0, tilt: new T.Vector3(Math.sin(mid), 0, -Math.cos(mid)) }
  })

  const state = { angle: 0, active: -1, gather: 0 }

  function place(w, i) {
    const loose = 1 - state.gather
    const out = 0.014 + w.lift * 0.34 + loose * (0.42 + (i % 3) * 0.12)
    const up = FACE + w.lift * 0.85 + loose * (0.35 + ((i * 5) % 4) * 0.14)
    w.pivot.position.copy(w.centre).addScaledVector(w.dir, out)
    w.pivot.position.y += up
    w.pivot.quaternion.setFromAxisAngle(w.tilt, w.lift * 0.48 + loose * ((i % 2 ? 1 : -1) * 0.7))
    w.pivot.scale.setScalar(1 + w.lift * 0.1)
    w.shadow.position.set(w.centre.x + w.dir.x * out, FACE + 0.006, w.centre.z + w.dir.z * out)
    w.shadow.material.opacity = Math.max(w.lift * 0.75, loose * 0.25)
    // остальные дольки чуть темнее, чтобы взгляд шёл к поднятой
    const shade = state.active < 0 ? 1 : mix(0.76, 1, w.lift)
    for (const m of w.materials) m.color.setScalar(shade)
  }

  const camera = new T.PerspectiveCamera(28, 1.25, 0.1, 100)
  const half = Math.tan((camera.fov * Math.PI) / 360)
  const view = makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      cam.aspect = w / h
      const dist = Math.max(4.72 / 2 / (half * cam.aspect), 3.75 / 2 / half)
      cam.position.set(0, Math.cos(0.76) * dist, Math.sin(0.76) * dist)
      cam.lookAt(0, 0.24, 0.08)
    },
    tick(dt) {
      let moving = false
      wedges.forEach((w, i) => {
        const goal = i === state.active ? 1 : 0
        w.lift += (goal - w.lift) * (1 - Math.exp(-dt * 9))
        if (Math.abs(goal - w.lift) < 0.002) w.lift = goal
        else moving = true
        place(w, i)
      })
      return moving
    },
  })

  return (next) => {
    Object.assign(state, next)
    spin.rotation.y = state.angle
    table.rotation.y = (1 - state.gather) * -0.6
    view.invalidate()
  }
}
