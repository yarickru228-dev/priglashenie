// Бумажный журавлик оригами: плоские грани из настоящей бумаги, сгибы, крылья машут.
// Модель смотрит вдоль +x, спина вверх (+y), крылья в стороны по z; размах около 2.3.
import { texture } from './kit.js'

const T = window.THREE
const ROOT_Z = 0.08
const ROOT_Y = 0.01

const BODY = (() => {
  const F = [0.3, 0, 0]
  const B = [-0.3, 0, 0]
  const top = [0, 0.22, 0]
  const D = [0, -0.3, 0]
  const L = [0, -0.02, -0.13]
  const R = [0, -0.02, 0.13]
  const neckTop = [0.82, 0.62, 0]
  const tailTop = [-0.94, 0.68, 0]
  return [
    [F, top, R], [top, B, R], [F, R, D], [R, B, D],
    [top, F, L], [B, top, L], [L, F, D], [B, L, D],
    // шея и голова
    [[0.3, 0, 0.05], neckTop, [0.12, -0.1, 0]],
    [[0.12, -0.1, 0], neckTop, [0.3, 0, -0.05]],
    [[0.3, 0, -0.05], neckTop, [0.3, 0, 0.05]],
    [neckTop, [0.73, 0.53, 0.034], [1.06, 0.46, 0]],
    [neckTop, [1.06, 0.46, 0], [0.73, 0.53, -0.034]],
    // хвост
    [[-0.3, 0, 0.05], [-0.12, -0.1, 0], tailTop],
    [[-0.12, -0.1, 0], [-0.3, 0, -0.05], tailTop],
    [[-0.3, 0, -0.05], [-0.3, 0, 0.05], tailTop],
  ]
})()

// крыло: две грани с гребнем-сгибом от корня к кончику; side = 1 правое, -1 левое
function wingFaces(side) {
  const a = [0.29, 0, 0]
  const b = [-0.29, 0, 0]
  const ridge = [0, 0.075, 0.06 * side]
  const mid = [0.01, 0.04, 0.55 * side]
  const tip = [-0.12, 0.02, 1.12 * side]
  return side > 0
    ? [[a, tip, mid], [a, mid, ridge], [ridge, mid, b], [mid, tip, b]]
    : [[a, mid, tip], [a, ridge, mid], [ridge, b, mid], [mid, b, tip]]
}

function geometry(faces, offset = [0, 0, 0]) {
  const pos = []
  const uv = []
  const lines = []
  for (const face of faces) {
    for (const [x, y, z] of face) {
      pos.push(x, y, z)
      uv.push((x + offset[0]) * 0.42 + 0.5, (z + offset[2] + y * 0.6) * 0.42 + 0.5)
    }
    for (let i = 0; i < 3; i++) lines.push(...face[i], ...face[(i + 1) % 3])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const edges = new T.BufferGeometry()
  edges.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  return { geo, edges }
}

let parts = null
function shared() {
  parts ||= {
    body: geometry(BODY),
    right: geometry(wingFaces(1), [0, 0, ROOT_Z]),
    left: geometry(wingFaces(-1), [0, 0, -ROOT_Z]),
  }
  return parts
}

const PAPERS = {
  red: ['../assets/invite/art/m12-sw-vermilion.webp', 0xffffff, 0x6d0f14],
  indigo: ['../assets/invite/art/m12-sw-indigo.webp', 0xffffff, 0x101b3a],
  ivory: ['../assets/invite/art/paper-ivory.webp', 0xfffdf6, 0x8a7a60],
  gold: ['../assets/invite/art/paper-cream.webp', 0xf0bd5c, 0x7c5a1d],
}

const materials = new Map()
function paperMaterial(kind) {
  if (materials.has(kind)) return materials.get(kind)
  const [url, color, edge] = PAPERS[kind]
  const set = {
    face: new T.MeshStandardMaterial({ map: texture(url), color, roughness: 0.86, metalness: 0, side: T.DoubleSide, toneMapped: false, flatShading: true }),
    edge: new T.LineBasicMaterial({ color: edge, transparent: true, opacity: 0.4 }),
  }
  materials.set(kind, set)
  return set
}

/** Свет для журавликов: грани различаются по тону, цвет бумаги не искажается. */
export function craneLights(scene) {
  scene.add(new T.HemisphereLight(0xffffff, 0x9c8a74, 2.2))
  const key = new T.DirectionalLight(0xfff0da, 1.7)
  key.position.set(-3, 5, 4)
  scene.add(key)
}

export function buildCrane(kind = 'red', { creases = true } = {}) {
  const g = shared()
  const m = paperMaterial(kind)
  const group = new T.Group()
  const part = ({ geo, edges }) => {
    const mesh = new T.Mesh(geo, m.face)
    if (creases) mesh.add(new T.LineSegments(edges, m.edge))
    return mesh
  }
  group.add(part(g.body))
  const wings = [1, -1].map((side) => {
    const wing = part(side > 0 ? g.right : g.left)
    wing.position.set(0, ROOT_Y, ROOT_Z * side)
    group.add(wing)
    return wing
  })
  const api = {
    group,
    // a > 0 крылья подняты
    flap(a) {
      wings[0].rotation.x = -a
      wings[1].rotation.x = a
    },
  }
  api.flap(0.25)
  return api
}
