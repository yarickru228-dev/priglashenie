// Конверт в 3D: клапан на сгибе, письмо, сложенное втрое, сургуч с инициалами и адрес на лицевой стороне.
// Фактуры настоящие (бумага и сургуч из art/), размеры в условных единицах: конверт 3.2 × 2.16.
import { canvasTexture, image, softShadow, ease, clamp01 } from './kit.js'

const T = window.THREE
export const ENV_W = 3.2
export const ENV_H = 2.16
const FLAP = 1.3
const LETTER_W = 2.9
const LETTER_H = 1.92

// плоская часть по точкам; фактура ложится по прямоугольнику конверта и не растягивается на треугольниках
function flat(points, shiftY = 0) {
  const geo = new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))))
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / ENV_W + 0.5, (pos.getY(i) + shiftY) / ENV_H + 0.5)
  return geo
}

function outline(points, color, opacity) {
  const geo = new T.BufferGeometry().setFromPoints(points.map(([x, y]) => new T.Vector3(x, y, 0.001)))
  return new T.Line(geo, new T.LineBasicMaterial({ color, transparent: true, opacity }))
}

function paperTexture(url, tint, paint, w = 1280, h = 864) {
  const base = (ctx) => {
    ctx.fillStyle = tint
    ctx.fillRect(0, 0, w, h)
  }
  const tex = canvasTexture(w, h, (ctx) => {
    base(ctx)
    paint?.(ctx, w, h)
  })
  const ready = Promise.all([image(url), document.fonts.ready])
  ready.then(([img]) => tex.redraw((ctx) => {
    ctx.drawImage(img, 0, 0, w, h)
    ctx.globalCompositeOperation = 'multiply'
    base(ctx)
    ctx.globalCompositeOperation = 'source-over'
    paint?.(ctx, w, h)
  })).catch(() => {})
  return tex
}

export function sealTexture(url, initials, font) {
  const size = 512
  const tex = canvasTexture(size, size, () => {})
  Promise.all([image(url), document.fonts.load(`400 200px ${font}`, initials)]).then(([img]) => tex.redraw((ctx) => {
    ctx.drawImage(img, 0, 0, size, size)
    ctx.font = `400 190px ${font}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // вдавленные инициалы: тень снизу, блик сверху, сверху цвет воска
    ctx.fillStyle = 'rgba(52, 26, 8, 0.62)'
    ctx.fillText(initials, size / 2 + 4, size / 2 + 10)
    ctx.fillStyle = 'rgba(255, 238, 214, 0.75)'
    ctx.fillText(initials, size / 2 - 3, size / 2 + 2)
    ctx.fillStyle = 'rgba(176, 128, 92, 0.92)'
    ctx.fillText(initials, size / 2, size / 2 + 6)
  })).catch(() => {})
  return tex
}

// без тонмаппинга: бумага должна совпадать по цвету с бумагой страницы
const paper = (map, extra) => new T.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, toneMapped: false, ...extra })

/** Свет для сцены с конвертом: бумага читается своим цветом, клапаны различаются по тону. */
export function envelopeLights(scene) {
  scene.add(new T.HemisphereLight(0xffffff, 0xd3c4ac, 2.65))
  const key = new T.DirectionalLight(0xfff1dc, 1.35)
  key.position.set(-2, 3, 4)
  scene.add(key)
}

export function buildEnvelope({ paperUrl, tint = '#f7f0e1', liner, sealUrl, initials, font, front, letter }) {
  const group = new T.Group()
  const skin = paperTexture(paperUrl, tint)
  const inside = canvasTexture(640, 432, liner)
  const w = ENV_W / 2
  const h = ENV_H / 2

  const back = new T.Mesh(flat([[-w, -h], [w, -h], [w, h], [-w, h]]), paper(inside, { color: 0xdedede }))
  const face = new T.Mesh(new T.PlaneGeometry(ENV_W, ENV_H), paper(paperTexture(paperUrl, tint, front)))
  face.rotation.y = Math.PI
  face.position.z = -0.006
  group.add(back, face)

  const shade = new T.MeshBasicMaterial({ color: 0x3b2a18, transparent: true, opacity: 0.16, depthWrite: false })
  const addFlap = (points, z, tone, dx, dy) => {
    const geo = flat(points)
    const drop = new T.Mesh(geo, shade)
    drop.position.set(dx, dy, z - 0.004)
    const mesh = new T.Mesh(geo, paper(skin, { color: tone }))
    mesh.position.z = z
    mesh.add(outline([points[0], points[2], points[1]], 0x7a5a36, 0.3))
    group.add(drop, mesh)
  }
  addFlap([[-w, -h], [-w, h], [0.06, -0.06]], 0.02, 0xf1ece2, 0.03, -0.01)
  addFlap([[w, h], [w, -h], [-0.06, -0.06]], 0.024, 0xe8e2d6, -0.03, -0.01)
  addFlap([[w, -h], [-w, -h], [0, 0.2]], 0.03, 0xffffff, 0, 0.032)

  // верхний клапан: сгиб по верхней кромке
  const flap = new T.Group()
  flap.position.set(0, h, 0.044)
  const tip = [[-w, 0], [w, 0], [0.1, -FLAP + 0.03], [-0.1, -FLAP + 0.03]]
  const flapGeo = flat(tip, h)
  const flapOut = new T.Mesh(flapGeo, paper(skin, { color: 0xfffaf0 }))
  const flapIn = new T.Mesh(flapGeo, paper(inside, { side: T.BackSide }))
  const flapShade = new T.Mesh(flapGeo, shade.clone())
  flapShade.position.set(0, -0.045, -0.006)
  flapOut.add(outline([[-w, 0], [-0.1, -FLAP + 0.03], [0.1, -FLAP + 0.03], [w, 0]], 0x7a5a36, 0.34))
  flap.add(flapShade, flapOut, flapIn)
  group.add(flap)

  // сургуч на кончике клапана
  const seal = new T.Group()
  const wax = new T.Mesh(
    new T.PlaneGeometry(0.82, 0.835),
    new T.MeshStandardMaterial({ map: sealTexture(sealUrl, initials, font), transparent: true, alphaTest: 0.05, roughness: 0.46, metalness: 0.25 }),
  )
  const waxShade = softShadow(1.08, 1.08, 0.34)
  waxShade.position.set(0.04, -0.05, -0.012)
  seal.add(waxShade, wax)
  seal.position.set(0, h - FLAP + 0.13, 0.085)
  seal.visible = false
  group.add(seal)

  // письмо из трёх частей: середина неподвижна, низ и верх складываются к зрителю
  const note = new T.Group()
  const third = LETTER_H / 3
  const text = paperTexture(paperUrl, '#fffaf0', letter, 1450, 960)
  const reverse = paper(skin, { side: T.BackSide, color: 0xfbf8f1 })
  const part = (index) => {
    const geo = new T.PlaneGeometry(LETTER_W, third)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (2 - index + uv.getY(i)) / 3)
    const pair = new T.Group()
    const x = LETTER_W / 2
    const y = third / 2
    const edge = outline([[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]], 0x8a6f4c, 0.22)
    pair.add(new T.Mesh(geo, paper(text)), new T.Mesh(geo, reverse), edge)
    return pair
  }
  const top = new T.Group()
  top.position.set(0, third / 2, 0.008)
  const topPart = part(0)
  topPart.position.y = third / 2
  top.add(topPart)
  const bottom = new T.Group()
  bottom.position.set(0, -third / 2, 0.004)
  const bottomPart = part(2)
  bottomPart.position.y = -third / 2
  bottom.add(bottomPart)
  note.add(part(1), top, bottom)

  return {
    group,
    letter: note,
    seal,
    // 0: клапан закрыт, 1: открыт и отведён назад
    setOpen(o) {
      flap.rotation.x = -Math.PI * 1.035 * o
      flapShade.material.opacity = 0.18 * (1 - clamp01(o * 3))
    },
    // 0: письмо развёрнуто, 1: сложено втрое
    setFold(f) {
      bottom.rotation.x = -Math.PI * 0.992 * ease.inOut(clamp01(f / 0.6))
      top.rotation.x = Math.PI * 0.984 * ease.inOut(clamp01((f - 0.4) / 0.6))
    },
    // 0..1: сургуч опускается и прижимается
    setSeal(s) {
      seal.visible = s > 0.001
      const k = 1 + (1 - s) * 0.9
      seal.scale.set(k, k, 1)
      seal.position.z = 0.085 + (1 - s) * 0.5
      wax.material.opacity = clamp01(s * 1.6)
      waxShade.material.opacity = 0.34 * clamp01(s * 1.4 - 0.4)
    },
  }
}
