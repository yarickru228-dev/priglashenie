// Книга сказок в 3D: кожаный переплёт раскрывается, страницы с рисунками Билибина перелистываются,
// камера подъезжает к деталям главы. Ответ гостя сворачивается в грамоту с сургучом и уезжает с гонцом.
import { makeView, canvasTexture, softShadow, texture, image, frameRect, mix, clamp01 } from '../assets/invite/three/kit.js'
import { sealTexture } from '../assets/invite/three/envelope.js'

const T = window.THREE
const ART = '../assets/invite/art/'
const PW = 2
const PH = 2.5
const BOARD = 0.07
const STACK = 0.16
const TOP = BOARD + STACK
const TEXW = 1024
const TEXH = 1280
const INSET = 46
const smooth = (t) => t * t * (3 - 2 * t)

const paperUrl = `${ART}paper-ivory.webp`

// страница: светлая бумага, двойная рамка и то, что нарисует paint
function page(paint, wait = []) {
  const blank = (ctx) => {
    ctx.fillStyle = '#f7ecd2'
    ctx.fillRect(0, 0, TEXW, TEXH)
  }
  const tex = canvasTexture(TEXW, TEXH, blank)
  Promise.all([image(paperUrl), ...wait]).then(([paper, ...rest]) => tex.redraw((ctx) => {
    blank(ctx)
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(paper, 0, 0, TEXW, TEXH)
    ctx.globalCompositeOperation = 'source-over'
    paint(ctx, ...rest)
    ctx.strokeStyle = '#6b4a2c'
    ctx.lineWidth = 4
    ctx.strokeRect(INSET - 12, INSET - 12, TEXW - (INSET - 12) * 2, TEXH - (INSET - 12) * 2)
    ctx.lineWidth = 2
    ctx.strokeRect(INSET - 2, INSET - 2, TEXW - (INSET - 2) * 2, TEXH - (INSET - 2) * 2)
    // тень у корешка, чтобы разворот не был плоским
    const gutter = ctx.createLinearGradient(0, 0, 150, 0)
    gutter.addColorStop(0, 'rgba(70,40,10,0.32)')
    gutter.addColorStop(1, 'rgba(70,40,10,0)')
    ctx.fillStyle = gutter
    ctx.fillRect(0, 0, 150, TEXH)
  })).catch(() => {})
  return tex
}

// рисунок заполняет поле страницы, точка (focus) держится в середине
function plateFit(iw, ih, fx, fy) {
  const w = TEXW - INSET * 2
  const h = TEXH - INSET * 2
  const k = Math.max(w / iw, h / ih)
  const ox = INSET + Math.min(0, Math.max(w - iw * k, w / 2 - fx * iw * k))
  const oy = INSET + Math.min(0, Math.max(h - ih * k, h / 2 - fy * ih * k))
  return { k, ox, oy, w, h }
}

function plate({ url, iw, ih, fx, fy }) {
  const fit = plateFit(iw, ih, fx, fy)
  const map = page((ctx, img) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(INSET, INSET, fit.w, fit.h)
    ctx.clip()
    ctx.drawImage(img, fit.ox, fit.oy, iw * fit.k, ih * fit.k)
    ctx.restore()
  }, [image(url)])
  // где на странице оказалась точка рисунка
  const at = (x, y) => ({ u: (fit.ox + x * iw * fit.k) / TEXW, v: (fit.oy + y * ih * fit.k) / TEXH })
  return { map, at }
}

function ornament() {
  return page((ctx, head) => {
    const w = TEXW - 200
    ctx.drawImage(head, 100, 140, w, (w * head.height) / head.width)
    ctx.fillStyle = '#6a1d14'
    ctx.textAlign = 'center'
    ctx.font = '400 92px Kurale, serif'
    ctx.fillText('Сказка', TEXW / 2, 620)
    ctx.fillText('о Василисе', TEXW / 2, 740)
    ctx.fillText('и Иване', TEXW / 2, 860)
    ctx.font = '400 110px Kurale, serif'
    ctx.fillStyle = '#b3862f'
    ctx.fillText('❦', TEXW / 2, 1060)
  }, [image(`${ART}m14-header.webp`), document.fonts.load('400 92px Kurale', 'Сказка о Василисе и Иване')])
}

// обложка: кожа и тиснение золотом
function coverTitle() {
  const tex = canvasTexture(TEXW, TEXH, (ctx) => {
    ctx.fillStyle = '#4a2215'
    ctx.fillRect(0, 0, TEXW, TEXH)
  })
  Promise.all([image(`${ART}leather.webp`), document.fonts.load('400 150px Kurale', 'Жар-птица')]).then(([leather]) => tex.redraw((ctx) => {
    ctx.drawImage(leather, 0, 0, TEXW, TEXH)
    const gold = ctx.createLinearGradient(0, 0, TEXW, TEXH)
    gold.addColorStop(0, '#f6dd9a')
    gold.addColorStop(0.45, '#c9953c')
    gold.addColorStop(0.7, '#f3d58a')
    gold.addColorStop(1, '#a9742a')
    ctx.strokeStyle = gold
    ctx.fillStyle = gold
    ctx.textAlign = 'center'
    for (const [inset, width] of [[66, 10], [96, 3]]) {
      ctx.lineWidth = width
      ctx.strokeRect(inset, inset, TEXW - inset * 2, TEXH - inset * 2)
    }
    for (const [x, y] of [[96, 96], [TEXW - 96, 96], [96, TEXH - 96], [TEXW - 96, TEXH - 96]]) {
      ctx.beginPath()
      ctx.arc(x, y, 22, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.shadowColor = 'rgba(0,0,0,0.5)'
    ctx.shadowOffsetY = 5
    ctx.shadowBlur = 3
    ctx.font = '400 150px Kurale, serif'
    ctx.fillText('Жар-птица', TEXW / 2, 520)
    ctx.font = '400 62px Kurale, serif'
    ctx.fillText('сказка о Василисе и Иване', TEXW / 2, 660, TEXW - 220)
    ctx.font = '400 150px Kurale, serif'
    ctx.fillText('❦', TEXW / 2, 960)
  })).catch(() => {})
  return tex
}

// обрез книги: тонкие полоски листов
function edges(vertical) {
  return canvasTexture(vertical ? 128 : 512, vertical ? 512 : 128, (ctx, w, h) => {
    ctx.fillStyle = '#e9d8ae'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(110,74,30,0.35)'
    for (let i = 4; i < (vertical ? w : h); i += 7) {
      if (vertical) ctx.fillRect(i, 0, 2, h)
      else ctx.fillRect(0, i, w, 2)
    }
  })
}

const flat = (map, extra) => new T.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, toneMapped: false, ...extra })

function lights(scene) {
  scene.add(new T.HemisphereLight(0xffffff, 0xc4ab84, 2.75))
  const key = new T.DirectionalLight(0xfff0d6, 1.45)
  key.position.set(-3, 2, 4)
  scene.add(key)
}

// лист, который переворачивается: изгибается по всей длине, свободный край отстаёт
function turningPage(front, back) {
  const cols = 36
  const rows = 10
  const count = (cols + 1) * (rows + 1)
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const normal = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const uvFront = new Float32Array(count * 2)
  const uvBack = new Float32Array(count * 2)
  const index = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const n = j * (cols + 1) + i
      uvFront.set([i / cols, j / rows], n * 2)
      uvBack.set([1 - i / cols, j / rows], n * 2)
      if (i < cols && j < rows) {
        const a = n
        const b = n + 1
        const c = n + cols + 1
        const d = c + 1
        index.push(a, b, d, a, d, c)
      }
    }
  }
  const make = (uv) => {
    const geo = new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position', position)
    geo.setAttribute('normal', normal)
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    return geo
  }
  const face = new T.Mesh(make(uvFront), flat(front, { side: T.FrontSide }))
  const verso = new T.Mesh(make(uvBack), flat(back, { side: T.BackSide }))
  face.frustumCulled = verso.frustumCulled = false
  const group = new T.Group()
  group.add(face, verso)

  function bend(t) {
    const a = Math.PI * t
    const lag = 1.25 * Math.sin(a)
    for (let j = 0; j <= rows; j++) {
      const y = (j / rows - 0.5) * PH
      // нижний угол идёт чуть впереди верхнего
      const skew = 1 + 0.4 * (j / rows - 0.5)
      let x = 0
      let z = TOP + 0.008
      for (let i = 0; i <= cols; i++) {
        position.setXYZ(j * (cols + 1) + i, x, y, z)
        const angle = a - lag * ((i + 0.5) / cols) * skew
        x += (Math.cos(angle) * PW) / cols
        z += (Math.sin(Math.max(0, angle)) * PW) / cols
      }
    }
    position.needsUpdate = true
    face.geometry.computeVertexNormals()
    normal.needsUpdate = true
  }
  bend(0)

  return {
    group,
    bend,
    setFront(map) {
      if (face.material.map === map) return
      face.material.map = map
    },
  }
}

/** Ставит книгу в host. chapters: {plate, fx, fy, s}; plates: имя → {url, iw, ih, fx, fy}. */
export function buildBook(host, { chapters, plates }) {
  const scene = new T.Scene()
  lights(scene)
  const pages = Object.fromEntries(Object.entries(plates).map(([name, p]) => [name, plate(p)]))
  const left = ornament()

  const leather = flat(texture(`${ART}leather.webp`), { roughness: 0.6 })
  const title = flat(coverTitle(), { roughness: 0.55 })
  const sideX = flat(edges(true))
  const sideY = flat(edges(false))
  const blank = new T.MeshBasicMaterial({ color: 0xf1e3bf, toneMapped: false })
  const block = () => new T.Mesh(new T.BoxGeometry(PW, PH, STACK), [sideX, sideX, sideY, sideY, blank, blank])
  const sheet = (map) => new T.Mesh(new T.PlaneGeometry(PW, PH), flat(map))

  const book = new T.Group()
  const boardR = new T.Mesh(new T.BoxGeometry(PW + 0.11, PH + 0.16, BOARD), leather)
  boardR.position.set(PW / 2 + 0.045, 0, BOARD / 2)
  const stackR = block()
  stackR.position.set(PW / 2, 0, BOARD + STACK / 2)
  const right = sheet(pages[chapters[0].plate].map)
  right.position.set(PW / 2, 0, TOP + 0.002)
  const under = softShadow(PW * 1.7, PH * 1.35, 0.4)
  under.position.set(PW / 2, -0.1, -0.02)
  book.add(under, boardR, stackR, right)

  // левая половина крутится вокруг корешка: закрытая книга лежит сверху
  const half = new T.Group()
  half.position.z = TOP
  const boardL = new T.Mesh(new T.BoxGeometry(PW + 0.11, PH + 0.16, BOARD), [leather, leather, leather, leather, leather, title])
  boardL.position.set(-PW / 2 - 0.045, 0, -TOP + BOARD / 2)
  const stackL = block()
  stackL.position.set(-PW / 2, 0, -STACK / 2)
  const pageL = sheet(left)
  pageL.position.set(-PW / 2, 0, 0.002)
  half.add(boardL, stackL, pageL)
  const spine = new T.Mesh(new T.BoxGeometry(0.11, PH + 0.16, 1), flat(texture(`${ART}leather-spine.webp`), { roughness: 0.55 }))
  const leaf = turningPage(pages[chapters[0].plate].map, left)
  const cast = softShadow(PW, PH * 1.15, 0)
  book.add(half, spine, cast, leaf.group)
  scene.add(book)

  const camera = new T.PerspectiveCamera(30, 0.8, 0.1, 100)
  const state = { k: 0, f: 0, e: 0, open: 0 }
  let aspect = 0.8

  // кадр главы: куда смотреть и насколько близко
  function frame(i) {
    const c = chapters[i]
    const { u, v } = pages[c.plate].at(c.fx, c.fy)
    // наезд мягче, чем в плоской версии: края книги остаются видны, и это всё ещё книга
    const zoom = 1 + (c.s - 1) * 0.5
    const vw = 2.5 / zoom
    const vh = 2.78 / zoom
    let x = PW * 0.47
    let y = 0
    if (zoom > 1.05) {
      x = Math.min(PW - vw / 2 + 0.16, Math.max(vw / 2 - 0.16, u * PW))
      y = Math.min(PH / 2 - vh / 2 + 0.14, Math.max(-PH / 2 + vh / 2 - 0.14, PH / 2 - v * PH))
    }
    return { x, y, vw, vh, tilt: 0.34 / zoom }
  }

  const half0 = Math.tan((30 * Math.PI) / 360)
  const blend = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), vw: mix(a.vw, b.vw, t), vh: mix(a.vh, b.vh, t), tilt: mix(a.tilt, b.tilt, t) })

  function apply() {
    const { k, f, e, open } = state
    const a = chapters[k]
    const b = chapters[k + 1] || a
    const turn = a.plate !== b.plate
    const t = turn ? e : 0

    right.material.map = pages[(turn && t > 0.001 ? b : a).plate].map
    leaf.setFront(pages[a.plate].map)
    leaf.group.visible = turn && t > 0.001 && t < 0.999
    if (leaf.group.visible) leaf.bend(t)
    if (turn && t >= 0.999) right.material.map = pages[b.plate].map
    cast.material.opacity = leaf.group.visible ? 0.42 * Math.sin(Math.PI * t) : 0
    cast.position.set(Math.cos(Math.PI * t) * PW * 0.55, -0.06, TOP + 0.005)

    half.rotation.y = Math.PI * (1 - open)
    const depth = mix(TOP * 2, BOARD, open)
    spine.scale.z = depth
    spine.position.set(-0.01, 0, depth / 2)

    let view
    if (turn) {
      // на время перелистывания отъезжаем, чтобы лист был виден целиком
      const wide = { x: PW * 0.4, y: 0, vw: 2.75, vh: 3, tilt: 0.34 }
      view = blend(blend(frame(k), frame(k + 1), e), wide, Math.sin(Math.PI * e))
    } else view = blend(frame(k), frame(Math.min(chapters.length - 1, k + 1)), e)
    view = blend({ x: PW / 2, y: 0, vw: 2.45, vh: 3.05, tilt: 0.42 }, view, open)
    const dist = Math.max(view.vh / 2 / half0, view.vw / 2 / (half0 * aspect))
    camera.position.set(view.x, view.y - Math.sin(view.tilt) * dist, TOP + Math.cos(view.tilt) * dist)
    camera.lookAt(view.x, view.y, TOP)
    book.rotation.z = (1 - open) * -0.05
    return f
  }

  const view = makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      aspect = w / h
      cam.aspect = aspect
      apply()
    },
  })
  apply()

  return {
    render(next) {
      Object.assign(state, next)
      apply()
      view.invalidate()
    },
  }
}

/* ---------- ответ: грамота сворачивается и уезжает с гонцом ---------- */
const SW = 1.9
const SH = 2.3
const ROLL = 0.14

function parchment({ name, lines }) {
  const w = 760
  const h = Math.round((w * SH) / SW)
  const blank = (ctx) => {
    ctx.fillStyle = '#f3e4bd'
    ctx.fillRect(0, 0, w, h)
  }
  const tex = canvasTexture(w, h, blank)
  Promise.all([
    image(`${ART}paper-ivory.webp`),
    image(`${ART}m14-header.webp`),
    document.fonts.load('400 60px Kurale', name),
    document.fonts.load('400 40px "Old Standard TT"', 'прямо'),
  ]).then(([paper, head]) => tex.redraw((ctx) => {
    blank(ctx)
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(paper, 0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(head, 50, 54, w - 100, ((w - 100) * head.height) / head.width)
    ctx.strokeStyle = '#6b4a2c'
    ctx.lineWidth = 4
    ctx.strokeRect(24, 24, w - 48, h - 48)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#6a1d14'
    ctx.font = '400 56px Kurale, serif'
    ctx.fillText('Василисе и Ивану', w / 2, 340)
    ctx.fillStyle = '#2b1d14'
    ctx.font = '400 50px "Old Standard TT", serif'
    lines.forEach((line, i) => ctx.fillText(line, w / 2, 490 + i * 76, w - 120))
    ctx.font = '400 60px Kurale, serif'
    ctx.fillText(name, w / 2, h - 110, w - 120)
  })).catch(() => {})
  return tex
}

export function sendScroll(host, data, gsap) {
  const scene = new T.Scene()
  lights(scene)
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 100)

  const rows = 120
  const geo = new T.PlaneGeometry(SW, SH, 1, rows)
  const position = geo.attributes.position
  const base = Float32Array.from(position.array)
  const face = new T.Mesh(geo, flat(parchment(data), { side: T.FrontSide }))
  const backing = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xe6cf9c, map: texture(paperUrl), roughness: 0.9, side: T.BackSide, toneMapped: false }))
  face.frustumCulled = backing.frustumCulled = false
  const scroll = new T.Group()
  const sheet = new T.Group()
  sheet.add(face, backing)
  scroll.add(sheet)

  // лента и печать появляются на свёрнутой грамоте
  const band = new T.Mesh(new T.CylinderGeometry(ROLL * 1.28, ROLL * 1.28, 0.2, 40, 1, true), new T.MeshStandardMaterial({ color: 0x9c1f1c, roughness: 0.45, side: T.DoubleSide, toneMapped: false }))
  band.rotation.z = Math.PI / 2
  const seal = new T.Mesh(
    new T.PlaneGeometry(0.46, 0.47),
    new T.MeshStandardMaterial({ map: sealTexture(`${ART}m1-seal-blank.webp`, 'ВИ', 'Kurale'), transparent: true, alphaTest: 0.05, roughness: 0.5, metalness: 0.2, toneMapped: false }),
  )
  seal.position.set(0, -0.02, ROLL * 1.35)
  const knot = new T.Group()
  knot.add(band, seal)
  scroll.add(knot)

  const feather = new T.Mesh(
    new T.PlaneGeometry(1.25, 1.25),
    new T.MeshBasicMaterial({ map: texture(`${ART}m14-feather.webp`), transparent: true, depthWrite: false, toneMapped: false }),
  )
  const shade = softShadow(2.4, 0.6, 0.22)
  shade.position.set(0, -1.28, -0.3)
  scene.add(shade, scroll, feather)

  const s = { in: 0, roll: 0, lift: 0, band: 0, seal: 0, go: 0, fly: 0, stay: 0 }
  let sway = 0

  function curl(amount) {
    const line = -SH / 2 + SH * amount
    for (let i = 0; i < position.count; i++) {
      const x = base[i * 3]
      const y = base[i * 3 + 1]
      let ny = y
      let nz = 0
      if (y < line) {
        const d = line - y
        // витки чуть расходятся, чтобы бумага не слипалась сама с собой
        const radius = ROLL * (0.82 + (d / SH) * 0.3)
        const angle = d / radius
        ny = line - Math.sin(angle) * radius
        nz = (1 - Math.cos(angle)) * radius
      }
      position.setXYZ(i, x, ny, nz)
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
  }

  function apply() {
    curl(s.roll)
    const lift = s.lift
    // свёрток опускается в середину кадра
    sheet.position.set(0, mix(0, -SH / 2, lift), mix(0, -ROLL, lift))
    sheet.scale.setScalar(mix(0.82, 1, s.in))
    knot.visible = s.band > 0.01
    knot.scale.setScalar(mix(1.7, 1, s.band))
    band.material.transparent = s.band < 1
    band.material.opacity = clamp01(s.band * 1.4)
    seal.visible = s.seal > 0.01
    seal.scale.setScalar(mix(2, 1, s.seal))
    seal.material.opacity = clamp01(s.seal * 1.6)
    scroll.position.set(s.fly * 3.4, s.fly * s.fly * 1.5, -s.fly * 1.4)
    scroll.rotation.set(0, -0.25 * lift - s.fly * 0.7, -0.08 * lift + s.fly * 0.5)
    feather.visible = s.go > 0.01 || s.stay > 0.01
    const x = mix(-2.6, -0.75, s.go) + s.fly * 3.6
    const y = mix(0.9, 0.42, s.go) + s.fly * s.fly * 1.4
    // после гонца перо прилетает обратно и остаётся
    feather.position.set(mix(x, 0, s.stay), mix(y, 0.05 + Math.sin(sway * 1.1) * 0.05, s.stay), -0.35 * (1 - s.stay))
    feather.rotation.z = mix(mix(0.9, -0.55, s.go) - s.fly * 0.4, -1.09 + Math.sin(sway * 0.8) * 0.05, s.stay)
    feather.scale.setScalar(mix(1, 1.45, s.stay))
    shade.material.opacity = 0.22 * s.in * (1 - clamp01(s.fly * 2.5))
    shade.scale.set(1, mix(1, 0.6, lift), 1)
    shade.position.y = mix(-1.28, -0.42, lift)
  }

  makeView(host, {
    scene,
    camera,
    resize(w, h, cam) {
      frameRect(cam, w, h, 2.5, 2.5)
    },
    tick(dt) {
      sway += dt
      apply()
      return true
    },
  })
  apply()

  return gsap
    .timeline()
    .to(s, { in: 1, duration: 0.6, ease: 'power3.out' }, 0)
    .to(s, { roll: 1, duration: 1.35, ease: 'power2.inOut' }, 1.1)
    .to(s, { lift: 1, duration: 0.7, ease: 'power2.inOut' }, 2.3)
    .to(s, { band: 1, duration: 0.45, ease: 'power3.out' }, 2.9)
    .to(s, { seal: 1, duration: 0.4, ease: 'power3.in' }, 3.3)
    .to(s, { go: 1, duration: 0.8, ease: 'power3.out' }, 3.7)
    .to(s, { fly: 1, duration: 1.05, ease: 'power2.in' }, 4.6)
    .to(s, { stay: 1, duration: 1.3, ease: 'power3.out' }, 5.5)
}
