// Трёхмерный луг: тысячи травинок на ветру, цветы, бабочки и пыльца.
import { rng, low, preview, dpr, pointer } from '../assets/invite/core.js'
import { stage, vec3 } from '../assets/invite/fx.js'

const WIND = /* glsl */ `
uniform float uTime;
uniform vec3 uTouch;
vec2 wind(vec3 root, float h) {
  float gust = sin(uTime * 0.7 + root.x * 0.35 + root.z * 0.25) * 0.5 + 0.5;
  float sway = sin(uTime * 1.9 + root.x * 1.3 + root.z * 0.9) * 0.08 + gust * gust * 0.17;
  vec2 away = root.xz - uTouch.xz;
  float d = length(away);
  vec2 push = d < 1.3 && d > 0.001 ? away / d * (1.3 - d) * 0.55 : vec2(0.0);
  return (vec2(sway, sway * 0.35) + push) * h;
}
`

const GRASS_VERTEX = WIND + /* glsl */ `
attribute vec3 aRoot;
attribute vec4 aShape; // высота, ширина, поворот, оттенок
varying float vY;
varying float vTone;
varying float vFog;
void main() {
  float y = position.y;
  float w = aShape.y * (1.0 - y * 0.92);
  vec3 p = vec3(position.x * w * cos(aShape.z), y * aShape.x, position.x * w * sin(aShape.z));
  vec2 bend = wind(aRoot, aShape.x) * y * y;
  p.xz += bend;
  p.y -= length(bend) * 0.25 * y;
  vec4 mv = modelViewMatrix * vec4(aRoot + p, 1.0);
  vFog = clamp((-mv.z - 5.0) / 15.0, 0.0, 1.0);
  vY = y;
  vTone = aShape.w;
  gl_Position = projectionMatrix * mv;
}
`

const GRASS_FRAGMENT = /* glsl */ `
uniform vec3 uDark;
uniform vec3 uLight;
uniform vec3 uDry;
uniform vec3 uHaze;
varying float vY;
varying float vTone;
varying float vFog;
void main() {
  vec3 tip = vTone < 0.0 ? uDark * 1.35 : mix(uLight, uDry, vTone);
  vec3 col = mix(uDark, tip, vY);
  col = mix(col, uHaze, vFog * 0.82);
  gl_FragColor = vec4(col, 1.0);
}
`

const HEAD_VERTEX = WIND + /* glsl */ `
attribute vec3 aRoot;
attribute vec4 aShape; // высота стебля, размер, вид цветка, фаза
varying vec2 vUv;
varying float vFog;
void main() {
  vec2 bend = wind(aRoot, aShape.x);
  vec3 center = aRoot + vec3(bend.x, aShape.x - length(bend) * 0.25, bend.y);
  vec4 mv = modelViewMatrix * vec4(center, 1.0);
  float a = sin(uTime * 1.3 + aShape.w) * 0.16 + sin(aShape.w * 7.0) * 0.4;
  vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
  q.y *= 0.8;
  mv.xy += q * aShape.y;
  gl_Position = projectionMatrix * mv;
  float tile = aShape.z;
  vUv = (uv + vec2(mod(tile, 3.0), 1.0 - floor(tile / 3.0))) / vec2(3.0, 2.0);
  vFog = clamp((-mv.z - 5.0) / 15.0, 0.0, 1.0);
}
`

const HEAD_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uHaze;
varying vec2 vUv;
varying float vFog;
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.45) discard;
  gl_FragColor = vec4(mix(c.rgb, uHaze, vFog * 0.7), 1.0);
}
`

const FLAT_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FLAT_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.35) discard;
  gl_FragColor = c;
}
`

const POLLEN_VERTEX = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uPx;
varying float vA;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTime * (0.08 + aSeed * 0.12), 3.2);
  p.x += sin(uTime * 0.6 + aSeed * 30.0) * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPx * (0.02 + aSeed * 0.03) / -mv.z;
  vA = 0.35 + 0.65 * abs(sin(uTime * 1.4 + aSeed * 20.0));
  gl_Position = projectionMatrix * mv;
}
`

const POLLEN_FRAGMENT = /* glsl */ `
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vA;
  gl_FragColor = vec4(1.0, 0.97, 0.84, a);
}
`

/* ---------- цветы для текстуры: 3 × 2 клетки ---------- */

function petal(g, x, y, angle, len, wid, fill) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.fillStyle = fill
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(len * 0.25, -wid, len * 0.95, -wid * 0.85, len, 0)
  g.bezierCurveTo(len * 0.95, wid * 0.85, len * 0.25, wid, 0, 0)
  g.fill()
  g.restore()
}

function disc(g, x, y, r, fill) {
  g.fillStyle = fill
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

function flowerAtlas() {
  const S = 200
  const c = document.createElement('canvas')
  c.width = S * 3
  c.height = S * 2
  const g = c.getContext('2d')
  const R = rng(5)
  const TAU = Math.PI * 2
  const radial = (x, y, inner, outer) => {
    const gr = g.createRadialGradient(x, y, 4, x, y, S * 0.48)
    gr.addColorStop(0, inner)
    gr.addColorStop(1, outer)
    return gr
  }
  const tile = (i) => [(i % 3) * S + S / 2, Math.floor(i / 3) * S + S / 2]
  // мак
  let [x, y] = tile(0)
  for (let k = 0; k < 5; k++) petal(g, x, y, (k / 5) * TAU + 0.3, S * 0.46, S * 0.34, radial(x, y, '#8e1a12', '#ee4a31'))
  disc(g, x, y, S * 0.1, '#1d0f0f')
  for (let k = 0; k < 24; k++) disc(g, x + Math.cos(k) * S * 0.13, y + Math.sin(k) * S * 0.13, 3, '#24140f')
  // ромашка
  ;[x, y] = tile(1)
  for (let k = 0; k < 18; k++) petal(g, x, y, (k / 18) * TAU + R() * 0.12, S * (0.42 + R() * 0.06), S * 0.075, radial(x, y, '#e9e6da', '#ffffff'))
  disc(g, x, y, S * 0.14, '#f2b21c')
  for (let k = 0; k < 40; k++) disc(g, x + (R() - 0.5) * S * 0.2, y + (R() - 0.5) * S * 0.2, 2.5, '#d18a0e')
  // василёк
  ;[x, y] = tile(2)
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * TAU + R() * 0.2
    for (const [off, len] of [[-0.14, 0.4], [0, 0.47], [0.14, 0.4]]) petal(g, x, y, a + off, S * len, S * 0.045, radial(x, y, '#2a2f8f', '#5b7ee8'))
  }
  disc(g, x, y, S * 0.1, '#33216b')
  for (let k = 0; k < 30; k++) disc(g, x + (R() - 0.5) * S * 0.18, y + (R() - 0.5) * S * 0.18, 2.6, '#8e5bd0')
  // лютик
  ;[x, y] = tile(3)
  for (let k = 0; k < 5; k++) petal(g, x, y, (k / 5) * TAU, S * 0.42, S * 0.3, radial(x, y, '#f2a80c', '#ffd83d'))
  disc(g, x, y, S * 0.09, '#d98a05')
  // белый зонтик
  ;[x, y] = tile(4)
  for (let k = 0; k < 70; k++) {
    const a = R() * TAU
    const r = Math.sqrt(R()) * S * 0.42
    for (let j = 0; j < 5; j++) disc(g, x + Math.cos(a) * r + Math.cos((j / 5) * TAU) * 5, y + Math.sin(a) * r * 0.7 + Math.sin((j / 5) * TAU) * 5, 4.4, j % 2 ? '#fffdf4' : '#f1eee0')
  }
  // клевер
  ;[x, y] = tile(5)
  for (let k = 0; k < 90; k++) {
    const a = R() * TAU
    const r = Math.sqrt(R()) * S * 0.26
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r * 1.1
    petal(g, px, py, -Math.PI / 2 + (px - x) / S, S * 0.14, S * 0.03, k % 3 ? '#c4569b' : '#e490c0')
  }
  return c
}

function wingTexture(main, edge) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')
  const wing = (cx, cy, rx, ry, rot) => {
    g.beginPath()
    g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2)
  }
  g.fillStyle = edge
  wing(62, 44, 62, 40, -0.35)
  g.fill()
  wing(48, 90, 44, 30, 0.45)
  g.fill()
  g.fillStyle = main
  wing(56, 46, 50, 30, -0.35)
  g.fill()
  wing(42, 88, 33, 21, 0.45)
  g.fill()
  for (const [px, py] of [[96, 30], [104, 44], [70, 100]]) disc(g, px, py, 4, '#fffaf0')
  return c
}

export function meadow(canvas) {
  const s = stage(canvas, { fov: 45, z: 4.6, antialias: true, alpha: true })
  if (!s) return null
  const { THREE, scene, camera } = s
  const R = rng(19)
  const haze = vec3('#dfe9df')
  const uniforms = {
    uTime: { value: preview ? 3 : 0 },
    uTouch: { value: new THREE.Vector3(99, 0, 99) },
    uDark: { value: vec3('#24461f') },
    uLight: { value: vec3('#7fa343') },
    uDry: { value: vec3('#c9c46a') },
    uHaze: { value: haze },
    uMap: { value: new THREE.CanvasTexture(flowerAtlas()) },
  }
  const aspect = Math.max(0.5, canvas.clientWidth / Math.max(1, canvas.clientHeight))
  const span = Math.max(5.5, aspect * 8)
  const blades = Math.round((low ? 2200 : 5200) * Math.min(2.4, Math.max(1, aspect * 1.3)))
  const heads = low ? 110 : Math.round(230 * Math.min(2.2, Math.max(1, aspect)))

  const instanced = (base, count) => {
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setIndex(base.index)
    geometry.setAttribute('position', base.getAttribute('position'))
    geometry.setAttribute('uv', base.getAttribute('uv'))
    geometry.instanceCount = count
    return geometry
  }
  const attribute = (geometry, name, data, size) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(data, size))
  const place = (i, data, near = 3.4, far = -15) => {
    // Ближе к камере гуще: так луг выглядит плотным.
    const t = Math.pow(R(), 1.35)
    data.set([(R() - 0.5) * span * (1 + t * 1.6), 0, near + (far - near) * t], i * 3)
  }

  const bladeBase = new THREE.PlaneGeometry(1, 1, 1, 4)
  bladeBase.translate(0, 0.5, 0)
  const flowerRoot = new Float32Array(heads * 3)
  const flowerShape = new Float32Array(heads * 4)
  const root = new Float32Array((blades + heads) * 3)
  const shape = new Float32Array((blades + heads) * 4)
  for (let i = 0; i < blades; i++) {
    place(i, root)
    shape.set([0.35 + Math.pow(R(), 2) * 0.85, 0.035 + R() * 0.045, R() * Math.PI, R()], i * 4)
  }
  for (let i = 0; i < heads; i++) {
    place(i, flowerRoot, 2.9, -13)
    const height = 0.55 + R() * 0.6
    const kind = [0, 1, 1, 2, 2, 3, 4, 5][Math.floor(R() * 8)]
    const size = [0.24, 0.22, 0.2, 0.15, 0.25, 0.15][kind] * (0.8 + R() * 0.45)
    flowerShape.set([height, size, kind, R() * 6.28], i * 4)
    root.set(flowerRoot.subarray(i * 3, i * 3 + 3), (blades + i) * 3)
    shape.set([height, 0.022, R() * Math.PI, -1], (blades + i) * 4)
  }
  const grass = instanced(bladeBase, blades + heads)
  attribute(grass, 'aRoot', root, 3)
  attribute(grass, 'aShape', shape, 4)
  const grassMesh = new THREE.Mesh(grass, new THREE.ShaderMaterial({ uniforms, vertexShader: GRASS_VERTEX, fragmentShader: GRASS_FRAGMENT, side: THREE.DoubleSide }))
  grassMesh.frustumCulled = false
  scene.add(grassMesh)

  const headGeometry = instanced(new THREE.PlaneGeometry(1, 1), heads)
  attribute(headGeometry, 'aRoot', flowerRoot, 3)
  attribute(headGeometry, 'aShape', flowerShape, 4)
  const headMesh = new THREE.Mesh(headGeometry, new THREE.ShaderMaterial({ uniforms, vertexShader: HEAD_VERTEX, fragmentShader: HEAD_FRAGMENT }))
  headMesh.frustumCulled = false
  scene.add(headMesh)

  // Бабочки: два крыла на общей оси.
  const textures = [wingTexture('#f08a24', '#3a2014'), wingTexture('#8fb4f0', '#2b3a66'), wingTexture('#fdf6e2', '#7b7262')].map((c) => new THREE.CanvasTexture(c))
  const wingGeometry = new THREE.PlaneGeometry(0.17, 0.17)
  wingGeometry.translate(0.085, 0, 0)
  wingGeometry.rotateX(-Math.PI / 2)
  const butterflies = Array.from({ length: low ? 3 : 6 }, (_, i) => {
    const material = new THREE.ShaderMaterial({ uniforms: { uMap: { value: textures[i % 3] } }, vertexShader: FLAT_VERTEX, fragmentShader: FLAT_FRAGMENT, side: THREE.DoubleSide })
    const group = new THREE.Group()
    const wings = [1, -1].map((side) => {
      const mesh = new THREE.Mesh(wingGeometry, material)
      mesh.scale.x = side
      group.add(mesh)
      return mesh
    })
    group.scale.setScalar(0.85 + R() * 0.5)
    scene.add(group)
    return { group, wings, cx: (R() - 0.5) * 3.2, cy: 1.15 + R() * 0.9, cz: -0.5 - R() * 3.5, rx: 0.6 + R() * 1.4, rz: 0.5 + R(), k: 0.7 + R() * 0.7, p: R() * 6.28, lift: 0 }
  })

  const pollenCount = low ? 30 : 80
  const pollenPos = new Float32Array(pollenCount * 3)
  const pollenSeed = new Float32Array(pollenCount)
  for (let i = 0; i < pollenCount; i++) {
    pollenPos.set([(R() - 0.5) * 7, R() * 3, 2 - R() * 7], i * 3)
    pollenSeed[i] = R()
  }
  const pollen = new THREE.BufferGeometry()
  pollen.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3))
  pollen.setAttribute('aSeed', new THREE.BufferAttribute(pollenSeed, 1))
  const pollenUniforms = { uTime: uniforms.uTime, uPx: { value: 600 } }
  const points = new THREE.Points(pollen, new THREE.ShaderMaterial({ uniforms: pollenUniforms, vertexShader: POLLEN_VERTEX, fragmentShader: POLLEN_FRAGMENT, transparent: true, depthWrite: false }))
  points.frustumCulled = false
  scene.add(points)
  s.onResize((w, h) => {
    pollenUniforms.uPx.value = h * dpr * 1.4
  })

  const pose = { x: 0, y: 1.75, z: 4.6, tx: 0, ty: 1.45, tz: -4 }
  const touch = pointer()
  const ray = new THREE.Vector3()
  const api = {
    pose,
    scatter: 0,
    run() {
      let t = preview ? 3 : 0
      s.run((now, dt) => {
        t += dt
        uniforms.uTime.value = t
        touch.update(0.04)
        camera.position.set(pose.x + touch.x * 0.18, pose.y - touch.y * 0.07, pose.z)
        camera.lookAt(pose.tx, pose.ty, pose.tz)
        // Палец раздвигает траву: переносим его на землю.
        if (touch.px > -1000) {
          const rect = canvas.getBoundingClientRect()
          ray.set(((touch.px - rect.left) / rect.width) * 2 - 1, -((touch.py - rect.top) / rect.height) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize()
          const k = (0.45 - camera.position.y) / ray.y
          if (k > 0 && k < 20) uniforms.uTouch.value.set(camera.position.x + ray.x * k, 0, camera.position.z + ray.z * k)
        } else {
          uniforms.uTouch.value.set(99, 0, 99)
        }
        for (const b of butterflies) {
          const tt = t * 0.45 * b.k + b.p
          const x = b.cx + Math.sin(tt) * b.rx + Math.sin(tt * 2.7) * 0.2
          const z = b.cz + Math.cos(tt * 0.8) * b.rz
          const y = b.cy + Math.sin(t * 1.3 * b.k + b.p) * 0.18 + api.scatter * (1.2 + b.rz)
          const dx = x - b.group.position.x
          const dz = z - b.group.position.z
          if (Math.abs(dx) + Math.abs(dz) > 0.0005) b.group.rotation.y = Math.atan2(dx, dz)
          b.group.position.set(x + api.scatter * (x - 0) * 0.8, y, z)
          const flap = Math.sin(t * (14 + b.k * 5) + b.p) * 0.95 + 0.25
          b.wings[0].rotation.z = flap
          b.wings[1].rotation.z = -flap
        }
      })
    },
  }
  return api
}
