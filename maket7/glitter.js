// Золотые блёстки: вихрь собирается в инициалы, при открытии взрывается, потом тихо парит.
import { rng, low, preview, dpr, pointer } from '../assets/invite/core.js'
import { stage } from '../assets/invite/fx.js'

const VERTEX = /* glsl */ `
attribute vec3 aTarget;
attribute vec4 aRand;
uniform float uTime;
uniform float uForm;
uniform float uExplode;
uniform float uDust;
uniform float uPx;
uniform vec2 uPointer;
varying float vGlow;
varying float vTone;
varying float vStar;
void main() {
  float r = 0.35 + aRand.x * aRand.x * 3.6;
  float a = aRand.y * 6.2831 + uTime * (0.22 + 0.75 / (r + 0.35));
  vec3 vortex = vec3(cos(a) * r, sin(a) * r * 0.55 + (aRand.z - 0.5) * 0.9, sin(a + 1.6) * r * 0.55);
  float f = smoothstep(0.0, 1.0, clamp(uForm * 1.7 - aRand.w * 0.7, 0.0, 1.0));
  vec3 jitter = vec3(sin(uTime * 1.7 + aRand.w * 40.0), cos(uTime * 1.4 + aRand.x * 50.0), 0.0) * 0.011;
  vec3 p = mix(vortex, aTarget + jitter, f);
  vec2 away = p.xy - uPointer;
  float d = length(away);
  p.xy += d < 0.7 ? normalize(away + 0.0001) * (0.7 - d) * 0.45 : vec2(0.0);
  vec3 dir = normalize(vec3(aRand.x - 0.5, aRand.y - 0.5, aRand.z - 0.35) + 0.0001);
  p += dir * uExplode * uExplode * (3.0 + aRand.w * 9.0);
  vec3 dust = vec3((aRand.x - 0.5) * 6.0 + sin(uTime * 0.3 + aRand.w * 20.0) * 0.25,
                   mod(aRand.z * 9.0 + uTime * (0.08 + aRand.y * 0.16), 9.0) - 4.5,
                   (aRand.w - 0.5) * 3.0);
  p = mix(p, dust, uDust);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = pow(0.5 + 0.5 * sin(uTime * (1.5 + aRand.y * 3.0) + aRand.x * 100.0), 6.0);
  vStar = step(0.985, aRand.w);
  float size = 0.018 + aRand.z * aRand.z * 0.03 + tw * 0.03 + vStar * 0.09;
  gl_PointSize = size * uPx / -mv.z;
  vGlow = 0.35 + tw * 0.9 + vStar * 0.3;
  vTone = aRand.y;
  gl_Position = projectionMatrix * mv;
}
`

const FRAGMENT = /* glsl */ `
uniform float uOpacity;
varying float vGlow;
varying float vTone;
varying float vStar;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.05, d);
  if (vStar > 0.5) {
    float rays = max(1.0 - abs(c.x) * 22.0, 0.0) * smoothstep(0.5, 0.0, abs(c.y))
               + max(1.0 - abs(c.y) * 22.0, 0.0) * smoothstep(0.5, 0.0, abs(c.x));
    a = smoothstep(0.22, 0.02, d) + rays * 0.9;
  }
  vec3 deep = vec3(0.79, 0.55, 0.22);
  vec3 gold = vec3(0.95, 0.77, 0.42);
  vec3 pale = vec3(1.0, 0.95, 0.80);
  vec3 col = vTone < 0.5 ? mix(deep, gold, vTone * 2.0) : mix(gold, pale, (vTone - 0.5) * 2.0);
  gl_FragColor = vec4(col * vGlow, a * uOpacity);
}
`

// Точки для инициалов: буквы рисуются на холсте, берутся случайные залитые пиксели, по кругу идёт кольцо.
function targets(count, R, width) {
  const size = 600
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '400 230px "Great Vibes", cursive'
  g.fillText('К', size * 0.37, size * 0.45)
  g.fillText('А', size * 0.64, size * 0.57)
  const data = g.getImageData(0, 0, size, size).data
  const filled = []
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      if (data[(y * size + x) * 4 + 3] > 140) filled.push(x, y)
    }
  }
  const out = new Float32Array(count * 3)
  const scale = width / size
  for (let i = 0; i < count; i++) {
    let x
    let y
    if (R() < 0.3 || !filled.length) {
      const a = R() * Math.PI * 2
      const rr = size * 0.46 * (1 + (R() - 0.5) * 0.02)
      x = size / 2 + Math.cos(a) * rr
      y = size / 2 + Math.sin(a) * rr
    } else {
      const k = Math.floor(R() * (filled.length / 2)) * 2
      x = filled[k] + (R() - 0.5) * 2.4
      y = filled[k + 1] + (R() - 0.5) * 2.4
    }
    out.set([(x - size / 2) * scale, (size / 2 - y) * scale, (R() - 0.5) * 0.06], i * 3)
  }
  return out
}

export function glitter(canvas) {
  const s = stage(canvas, { fov: 45, z: 7, antialias: false, alpha: true })
  if (!s) return null
  const { THREE, scene, camera } = s
  const R = rng(123)
  const count = low ? 9000 : 20000
  const view = s.view(7)
  const width = Math.min(view.w * 0.86, view.h * 0.42)
  const rand = new Float32Array(count * 4)
  for (let i = 0; i < count * 4; i++) rand[i] = R()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aTarget', new THREE.BufferAttribute(targets(count, R, width), 3))
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
  const uniforms = {
    uTime: { value: preview ? 4 : 0 },
    uForm: { value: preview ? 1 : 0 },
    uExplode: { value: 0 },
    uDust: { value: 0 },
    uOpacity: { value: 1 },
    uPx: { value: 500 },
    uPointer: { value: new THREE.Vector2(99, 99) },
  }
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  points.frustumCulled = false
  // Инициалы на обложке стоят чуть выше середины.
  points.position.y = view.h * 0.1
  scene.add(points)
  s.onResize((w, h) => {
    uniforms.uPx.value = h * Math.min(dpr, 2) * 1.2
  })
  const touch = pointer()
  return {
    uniforms,
    points,
    run() {
      let t = preview ? 4 : 0
      s.run((now, dt) => {
        t += dt
        uniforms.uTime.value = t
        if (touch.px > -1000 && uniforms.uDust.value < 0.5) {
          const rect = canvas.getBoundingClientRect()
          const v = s.view(7)
          uniforms.uPointer.value.set(((touch.px - rect.left) / rect.width - 0.5) * v.w, (0.5 - (touch.py - rect.top) / rect.height) * v.h - points.position.y)
        } else {
          uniforms.uPointer.value.set(99, 99)
        }
        camera.lookAt(0, 0, 0)
      })
    },
    // Дальше блёстки не складываются в буквы, а медленно поднимаются фоном первого экрана.
    toDust() {
      uniforms.uDust.value = 1
      uniforms.uExplode.value = 0
      points.position.y = 0
      geometry.setDrawRange(0, low ? 350 : 800)
    },
  }
}
