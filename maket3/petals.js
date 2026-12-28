// Лепестки в трёхмерном пространстве: взрыв при открытии и тихий листопад на первом экране.
import { rng, low, preview } from '../assets/invite/core.js'
import { stage } from '../assets/invite/fx.js'
import { petalAtlas } from './paint.js'

const vertexShader = /* glsl */ `
attribute vec3 aStart;
attribute vec3 aVel;
attribute vec4 aSpin;
attribute float aTile;
attribute float aScale;
uniform float uT;
uniform float uFall;
uniform float uHeight;
varying vec2 vUv;
varying float vShade;
mat3 turn(vec3 a, float t) {
  a = normalize(a);
  float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c,     o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s,
              o*a.x*a.y+a.z*s, o*a.y*a.y+c,     o*a.y*a.z-a.x*s,
              o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c);
}
void main() {
  vec3 p = position;
  p.z += (p.x * p.x) * 0.55 - (p.y * p.y) * 0.18;
  mat3 r = turn(aSpin.xyz, aSpin.w * uT + aStart.x * 3.0);
  p = r * (p * aScale);
  vec3 pos;
  if (uFall > 0.5) {
    float y = mod(aStart.y - aVel.y * uT, uHeight) - uHeight * 0.5;
    pos = vec3(aStart.x + sin(uT * aVel.x + aStart.z * 9.0) * 0.45, y, aStart.z);
  } else {
    float drag = (1.0 - exp(-uT * 1.5)) / 1.5;
    pos = aStart + aVel * drag + vec3(sin(uT * 2.0 + aStart.x * 5.0) * 0.18, -0.55 * uT * uT, 0.0);
  }
  vec3 n = r * vec3(0.0, 0.0, 1.0);
  vShade = 0.82 + 0.18 * abs(n.z);
  vUv = uv * 0.5 + vec2(mod(aTile, 2.0), floor(aTile / 2.0)) * 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos + p, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
varying vec2 vUv;
varying float vShade;
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.03) discard;
  gl_FragColor = vec4(c.rgb * vShade, c.a * uOpacity);
}
`

let atlas = null

// fall = true: бесконечный листопад, иначе однократный взрыв от краёв экрана.
export function petals(canvas, { fall = false, count, opacity = 1 } = {}) {
  const s = stage(canvas, { fov: 40, z: 10, antialias: false })
  if (!s) return null
  const { THREE, scene } = s
  const R = rng(fall ? 41 : 29)
  const n = count || (fall ? (low ? 12 : 22) : low ? 70 : 150)
  atlas = atlas || petalAtlas()
  const map = new THREE.CanvasTexture(atlas)
  const base = new THREE.PlaneGeometry(1, 1.15, 3, 3)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setIndex(base.index)
  geometry.setAttribute('position', base.getAttribute('position'))
  geometry.setAttribute('uv', base.getAttribute('uv'))
  const start = new Float32Array(n * 3)
  const vel = new Float32Array(n * 3)
  const spin = new Float32Array(n * 4)
  const tile = new Float32Array(n)
  const scale = new Float32Array(n)
  const view = s.view()
  for (let i = 0; i < n; i++) {
    if (fall) {
      start.set([(R() - 0.5) * view.w * 1.1, R() * (view.h + 2), (R() - 0.6) * 2], i * 3)
      vel.set([0.5 + R() * 0.8, 0.35 + R() * 0.45, 0], i * 3)
      scale[i] = 0.14 + R() * 0.2
    } else {
      const side = i % 4
      const x = side < 2 ? (side === 0 ? -1 : 1) * view.w * (0.3 + R() * 0.25) : (R() - 0.5) * view.w
      const y = side >= 2 ? (side === 2 ? -1 : 1) * view.h * (0.3 + R() * 0.2) : (R() - 0.5) * view.h
      start.set([x, y, (R() - 0.5) * 1.5], i * 3)
      vel.set([-x * (0.3 + R() * 1.4) + (R() - 0.5) * 3, -y * (0.2 + R()) + 2 + R() * 3.5, 1 + R() * 6], i * 3)
      scale[i] = 0.18 + R() * 0.42
    }
    spin.set([R() - 0.5, R() - 0.5, R() - 0.5, 0.8 + R() * 2.6], i * 4)
    tile[i] = Math.floor(R() * 4)
  }
  geometry.setAttribute('aStart', new THREE.InstancedBufferAttribute(start, 3))
  geometry.setAttribute('aVel', new THREE.InstancedBufferAttribute(vel, 3))
  geometry.setAttribute('aSpin', new THREE.InstancedBufferAttribute(spin, 4))
  geometry.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 1))
  geometry.setAttribute('aScale', new THREE.InstancedBufferAttribute(scale, 1))
  geometry.instanceCount = n
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: map },
      uT: { value: 0 },
      uFall: { value: fall ? 1 : 0 },
      uHeight: { value: view.h + 2 },
      uOpacity: { value: opacity },
    },
    vertexShader,
    fragmentShader,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let t = preview ? 2 : 0
  return {
    play() {
      s.run((now, dt) => {
        t += dt
        material.uniforms.uT.value = t
      })
    },
    dispose: () => s.dispose(),
  }
}
