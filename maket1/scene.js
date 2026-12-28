// Макет 1: атласный занавес на three.js, монограмма, жемчужная нить.
import { $, $$, low, fonts, gate, start } from '../assets/invite/core.js'
import { stage, vec3, NOISE } from '../assets/invite/fx.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')

const VERT = /* glsl */ `
uniform float uTime, uOpen, uHalfW, uH, uSide;
varying vec3 vPos;
varying vec3 vN;
varying float vY;
${NOISE}
vec3 drape(float s, float y01){
  float y = (y01 - 0.5) * uH * 1.12;
  // Занавес подхвачен шнуром на трети высоты: там ткань собирается сильнее.
  float tie = exp(-pow((y01 - 0.36) * 2.4, 2.0));
  float gather = uOpen * mix(0.66, 0.92, tie) + uOpen * 0.06 * (1.0 - y01);
  float x = -uHalfW * 1.08 + s * uHalfW * 1.16 * (1.0 - gather);
  x -= smoothstep(0.42, 1.0, uOpen) * uHalfW * (0.5 + 0.12 * tie);
  float seed = uSide * 3.1;
  // Неровный шаг складок, иначе ткань читается как полоски.
  float sw = s + 0.055 * snoise(vec3(s * 2.6 + seed, y * 0.09, 0.0));
  float n = snoise(vec3(sw * 1.6 + seed, y * 0.14, uTime * 0.1));
  float amp = (0.25 + gather * 0.34) * (0.82 + 0.3 * snoise(vec3(sw * 4.0, y * 0.16, 2.0 + seed)));
  float z = sin(sw * 21.0 + n * 1.7 + uTime * 0.3 + seed) * amp;
  z += sin(sw * 47.0 - y * 0.22 + n * 2.4) * amp * 0.09;
  z += snoise(vec3(sw * 2.2, y * 0.36 + seed, uTime * 0.16)) * 0.16;
  return vec3(x, y - uOpen * (1.0 - y01) * 0.25 * s, z);
}
void main(){
  float s = uSide < 0.0 ? uv.x : 1.0 - uv.x;
  vec3 p = drape(s, uv.y);
  vec3 n = normalize(cross(drape(s + 0.003, uv.y) - p, drape(s, uv.y + 0.003) - p));
  if (n.z < 0.0) n = -n;
  if (uSide > 0.0) { p.x = -p.x; n.x = -n.x; p.z += 0.22; }
  vPos = p;
  vN = n;
  vY = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const FRAG = /* glsl */ `
uniform vec3 uDeep, uBase, uSheen;
varying vec3 vPos;
varying vec3 vN;
varying float vY;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vPos);
  vec3 L = normalize(vec3(-0.55, 0.35, 0.72));
  float d = clamp(dot(N, L) * 0.72 + 0.3, 0.0, 1.0);
  vec3 col = mix(uDeep, uBase, smoothstep(0.12, 0.82, d));
  float nh = max(dot(N, normalize(L + V)), 0.0);
  col += uSheen * (pow(nh, 22.0) * 0.36 + pow(nh, 5.0) * 0.1);
  float nh2 = max(dot(N, normalize(vec3(0.75, -0.1, 0.55) + V)), 0.0);
  col += uSheen * pow(nh2, 28.0) * 0.2;
  col *= 0.9 + 0.1 * smoothstep(-0.5, 0.5, vPos.z);
  col *= 0.93 + 0.07 * smoothstep(0.0, 0.6, vY);
  float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}
`

function curtains() {
  const s = stage($('.cover__canvas'), { fov: 30, z: 20 })
  if (!s) return null
  const { THREE, scene } = s
  const shared = {
    uTime: { value: 0 },
    uOpen: { value: 0 },
    uHalfW: { value: 2 },
    uH: { value: 10 },
    uBase: { value: vec3('#f2cccd') },
    uDeep: { value: vec3('#bd7884') },
    uSheen: { value: vec3('#fff3ef') },
  }
  const geometry = new THREE.PlaneGeometry(1, 1, low ? 70 : 140, low ? 60 : 110)
  for (const side of [-1, 1]) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uSide: { value: side } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  s.onResize(() => {
    const v = s.view()
    shared.uHalfW.value = v.w / 2
    shared.uH.value = v.h
  })
  s.run((t) => {
    shared.uTime.value = t
  })
  return { s, shared }
}

const drape = curtains()
if (drape) cover.classList.add('gl')

fonts([["400 100px 'Great Vibes'", 'АМ Алина Михаил и']]).then(() => {
  if (!cover.isConnected) return
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
  tl.to('.mono .mono__ring', { strokeDashoffset: 0, duration: 1.4 }, 0.1)
    .to('.mono text', { opacity: 1, duration: 0.9, stagger: 0.25 }, 0.5)
    .to('.mono .mono__swirl', { strokeDashoffset: 0, duration: 1.2 }, 0.9)
})

let introDone = false
function intro() {
  if (introDone) return
  introDone = true
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  tl.to('.hero__pre', { opacity: 1, duration: 0.8 }, 0)
    .to('.hero__name', { clipPath: 'inset(-20% -10% -30% -10%)', duration: 1.5, ease: 'power1.inOut', stagger: 0.55 }, 0.1)
    .to('.hero__amp', { opacity: 1, duration: 0.7 }, 0.75)
    .to('.hero .arch', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power3.inOut' }, 0.6)
    .from('.hero .arch img', { scale: 1.2, duration: 2.4 }, 0.6)
    .to('.arch__frame path', { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.15 }, 1)
    .to('.hero__date', { opacity: 1, duration: 0.8 }, 1.5)
}

async function openCover() {
  const tl = gsap.timeline()
  tl.to('.cover__card', { opacity: 0, scale: 0.94, y: -18, duration: 0.5, ease: 'power2.in' })
  if (drape) tl.to(drape.shared.uOpen, { value: 1, duration: 2.6, ease: 'power2.inOut' }, 0.3)
  else tl.add(() => cover.classList.add('is-open'), 0.3)
  tl.add(intro, drape ? 1.2 : 0.8)
  tl.to({}, { duration: 0.1 }, drape ? 2.9 : 2.1)
  await tl.then()
  drape?.s.dispose()
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: openCover })
if (document.documentElement.classList.contains('skip-cover')) {
  drape?.s.dispose()
  intro()
}

/* ---------- жемчужная нить по истории ---------- */

function thread() {
  const box = $('.thread')
  const svg = $('.thread__line')
  const moments = $$('.moment', box)
  const NS = 'http://www.w3.org/2000/svg'
  const make = (tag, attrs) => {
    const el = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    return el
  }
  const defs = make('defs', {})
  const gradient = make('radialGradient', { id: 'pearl', cx: '36%', cy: '30%', r: '70%' })
  gradient.append(
    make('stop', { offset: '0', 'stop-color': '#ffffff' }),
    make('stop', { offset: '0.5', 'stop-color': '#f2dcdb' }),
    make('stop', { offset: '1', 'stop-color': '#b98590' }),
  )
  defs.append(gradient)
  const path = make('path', { fill: 'none', stroke: 'rgba(168,125,79,0.35)', 'stroke-width': '1' })
  const beads = make('g', {})
  svg.append(defs, path, beads)
  let shown = 0
  let progress = 0

  const paint = () => {
    const list = beads.children
    const n = Math.round(progress * list.length)
    for (let i = Math.min(shown, n); i < Math.max(shown, n); i++) if (list[i]) list[i].style.opacity = i < n ? '1' : '0'
    shown = n
  }
  const build = () => {
    const w = box.clientWidth
    const h = box.clientHeight
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    const points = moments.map((m, i) => ({ x: i % 2 ? w * 0.1 : w * 0.9, y: m.offsetTop + m.offsetHeight / 2 }))
    let prev = { x: w / 2, y: 0 }
    let d = `M ${prev.x} ${prev.y}`
    for (const p of [...points, { x: w / 2, y: h }]) {
      const mid = (prev.y + p.y) / 2
      d += ` C ${prev.x} ${mid}, ${p.x} ${mid}, ${p.x} ${p.y}`
      prev = p
    }
    path.setAttribute('d', d)
    const length = path.getTotalLength()
    const list = []
    for (let l = 4, i = 0; l < length; l += 12, i++) {
      const pt = path.getPointAtLength(l)
      const bead = make('circle', { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r: i % 9 === 4 ? '7' : '4.4', fill: 'url(#pearl)' })
      bead.style.opacity = '0'
      list.push(bead)
    }
    beads.replaceChildren(...list)
    shown = 0
    paint()
  }
  new ResizeObserver(build).observe(box)
  ScrollTrigger.create({
    trigger: box,
    start: 'top 80%',
    end: 'bottom 55%',
    onUpdate: (self) => {
      progress = Math.max(progress, self.progress)
      paint()
    },
  })
}
thread()
