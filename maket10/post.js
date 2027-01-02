// Ответное письмо: лист складывается втрое, уходит в конверт, запечатывается сургучом,
// переворачивается адресом вверх и уплывает по морю к закату.
import { makeView, image, mix } from '../assets/invite/three/kit.js'
import { buildEnvelope, envelopeLights } from '../assets/invite/three/envelope.js'

const T = window.THREE
const WATER = -1.25
const ART = '../assets/invite/art/'

// та же волна, что и в шейдере: по ней конверт качается на воде
const wave = (x, z, t) =>
  0.06 * Math.sin(x * 1.4 + t * 1.1) + 0.045 * Math.sin(z * 1.9 + t * 1.5 + x * 0.6) + 0.02 * Math.sin((x - z) * 3.7 + t * 2.3)

const VERT = `
uniform float uTime;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec2 p = world.xz;
  world.y += 0.06 * sin(p.x * 1.4 + uTime * 1.1) + 0.045 * sin(p.y * 1.9 + uTime * 1.5 + p.x * 0.6) + 0.02 * sin((p.x - p.y) * 3.7 + uTime * 2.3);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

const FRAG = `
uniform float uTime;
uniform float uAlpha;
varying vec3 vWorld;
void main() {
  vec2 p = vWorld.xz;
  float t = uTime;
  float dist = length(p - cameraPosition.xz);
  float near = 1.0 - smoothstep(8.0, 26.0, dist);
  float a = p.y * 1.9 + t * 1.5 + p.x * 0.6;
  float b = (p.x - p.y) * 3.7 + t * 2.3;
  float dx = 0.084 * cos(p.x * 1.4 + t * 1.1) + 0.027 * cos(a) + 0.074 * cos(b);
  float dz = 0.086 * cos(a) - 0.074 * cos(b);
  // мелкая рябь ради блеска, вдали она только мерцала бы
  dx += near * (0.07 * cos(p.x * 7.3 + p.y * 2.1 + t * 3.1) + 0.05 * cos(p.x * 13.0 - p.y * 5.0 - t * 4.0));
  dz += near * (0.08 * cos(p.y * 8.7 - p.x * 1.7 + t * 2.7) + 0.05 * cos(p.y * 15.0 + p.x * 3.0 + t * 3.6));
  vec3 n = normalize(vec3(-dx, 1.0, -dz));
  vec3 v = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  vec3 col = mix(vec3(0.035, 0.18, 0.21), vec3(0.84, 0.62, 0.47), clamp(fres * 0.86 + 0.04, 0.0, 1.0));
  vec3 sun = normalize(vec3(0.06, 0.13, -1.0));
  col += vec3(1.0, 0.79, 0.5) * pow(max(dot(reflect(-v, n), sun), 0.0), 70.0) * 1.3;
  col = mix(col, vec3(0.88, 0.58, 0.36), smoothstep(12.0, 50.0, dist));
  // ближняя вода тает в бумагу, чтобы у картинки не было жёсткого нижнего края
  gl_FragColor = vec4(col, uAlpha * smoothstep(4.15, 5.5, dist));
}`

function buildSea() {
  const geo = new T.PlaneGeometry(50, 64, 170, 200)
  geo.rotateX(-Math.PI / 2)
  const uniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, uniforms, vertexShader: VERT, fragmentShader: FRAG }))
  mesh.position.set(0, WATER, -26)
  return { mesh, uniforms }
}

const INK = '#153a44'
const SOFT = 'rgba(21, 58, 68, 0.6)'

function letterPaint(name, lines) {
  return (ctx, w, h) => {
    ctx.fillStyle = INK
    ctx.textAlign = 'left'
    ctx.font = '700 108px Caveat, cursive'
    ctx.fillText('Марина и Тимур,', 110, 205)
    ctx.font = '400 92px Caveat, cursive'
    lines.forEach((line, i) => ctx.fillText(line, 110, 440 + i * 122, w - 220))
    ctx.textAlign = 'right'
    ctx.font = '700 100px Caveat, cursive'
    ctx.fillText(name, w - 120, h - 100, w * 0.72)
  }
}

function addressPaint(name, stamp) {
  return (ctx) => {
    ctx.textAlign = 'left'
    ctx.fillStyle = SOFT
    ctx.font = '400 40px "Golos Text", sans-serif'
    ctx.fillText('От кого', 84, 118)
    ctx.fillText('Кому', 540, 486)
    ctx.fillStyle = INK
    ctx.font = '700 82px Caveat, cursive'
    ctx.fillText(name, 84, 212, 620)
    ctx.font = '700 104px Caveat, cursive'
    ctx.fillText('Марине и Тимуру', 540, 590, 660)
    ctx.font = '400 80px Caveat, cursive'
    ctx.fillText('Анапа, дом у моря', 540, 700, 660)
    ctx.fillStyle = 'rgba(21, 58, 68, 0.28)'
    for (const y of [614, 724]) ctx.fillRect(540, y, 660, 2)
    ctx.fillRect(84, 236, 620, 2)
    if (stamp) ctx.drawImage(stamp, 1010, 62, 200, 200 * (stamp.height / stamp.width))
    // почтовый штемпель с волнами
    ctx.strokeStyle = 'rgba(40, 30, 24, 0.55)'
    ctx.lineWidth = 4
    for (const r of [92, 66]) {
      ctx.beginPath()
      ctx.arc(960, 250, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    for (const dy of [-34, 0, 34]) {
      ctx.beginPath()
      for (let x = 1055; x <= 1240; x += 6) ctx[x === 1055 ? 'moveTo' : 'lineTo'](x, 250 + dy + Math.sin(x / 17) * 9)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(40, 30, 24, 0.7)'
    ctx.textAlign = 'center'
    ctx.font = '700 30px "Golos Text", sans-serif'
    ctx.fillText('МОРСКАЯ', 960, 238)
    ctx.fillText('ПОЧТА', 960, 278)
  }
}

/** Ставит сцену в host и проигрывает отправку. Возвращает timeline. */
export async function sendByWater(host, { name, lines }, gsap) {
  await Promise.all([
    document.fonts.load('700 90px Caveat', 'Марина'),
    document.fonts.load('400 40px "Golos Text"', 'Кому'),
    document.fonts.load('400 190px Kurale', 'МТ'),
  ]).catch(() => {})
  const stamp = await image(`${ART}stamp-cross.webp`).catch(() => null)

  const env = buildEnvelope({
    paperUrl: `${ART}paper-cream.webp`,
    sealUrl: `${ART}m1-seal-blank.webp`,
    initials: 'МТ',
    font: 'Kurale',
    liner(ctx, w, h) {
      ctx.fillStyle = '#1f5b66'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(244, 226, 190, 0.5)'
      ctx.lineWidth = 3
      for (let row = 0; row * 26 < h + 40; row++) {
        for (let x = (row % 2) * 26; x < w + 52; x += 52) {
          for (const r of [26, 17, 8]) {
            ctx.beginPath()
            ctx.arc(x, row * 26, r, Math.PI, Math.PI * 2)
            ctx.stroke()
          }
        }
      }
    },
    front: addressPaint(name, stamp),
    letter: letterPaint(name, lines),
  })

  const scene = new T.Scene()
  envelopeLights(scene)
  const sea = buildSea()
  scene.add(sea.mesh, env.group, env.letter)
  const camera = new T.PerspectiveCamera(34, 0.8, 0.1, 120)

  const s = { letterY: 0.2, letterZ: 0.6, letterScale: 1, letter: 1, fold: 0, envY: -4.9, open: 1, seal: 0, press: 0, flip: 0, sea: 0, lie: 0, away: 0 }
  let time = 0

  function apply() {
    sea.uniforms.uTime.value = time
    sea.uniforms.uAlpha.value = s.sea
    sea.mesh.visible = s.sea > 0.001
    env.setFold(s.fold)
    env.setOpen(s.open)
    env.setSeal(s.seal)
    env.letter.position.set(0, s.letterY, s.letterZ)
    env.letter.scale.setScalar(s.letterScale)
    env.letter.visible = s.letter > 0.5
    const x = s.away * 0.5
    const z = -0.4 * s.lie - s.away * 9
    const y = mix(s.envY - s.press * 0.06, WATER + 0.3 + wave(x, z, time) * 1.3, s.lie)
    env.group.position.set(x, y, z + Math.sin(s.flip * Math.PI) * 0.7)
    // ложится на воду адресом вверх и покачивается
    env.group.rotation.set(
      s.lie * (-1.2 + Math.sin(time * 0.9) * 0.05),
      s.flip * Math.PI + s.away * 0.32,
      s.lie * Math.sin(time * 1.3) * 0.055,
    )
    env.group.scale.setScalar(1 - 0.14 * s.lie)
  }

  const view = makeView(host, {
    scene,
    camera,
    resize(cssW, cssH, cam) {
      cam.aspect = cssW / cssH
      const half = Math.tan((cam.fov * Math.PI) / 360)
      const dist = Math.max(3.72 / 2 / (half * cam.aspect), 4.5 / 2 / half)
      cam.position.set(0, 0, dist)
      cam.lookAt(0, 0, 0)
    },
    tick(dt) {
      time += dt
      apply()
      return true
    },
  })
  apply()

  const sky = host.querySelector('.post3d__sky')
  const tl = gsap.timeline()
  tl.from(s, { letterScale: 1.18, letterZ: 1.3, duration: 0.7, ease: 'power3.out' }, 0)
    .to(s, { fold: 1, duration: 1.25, ease: 'none' }, 0.75)
    .to(s, { envY: -0.35, duration: 0.95, ease: 'power3.out' }, 1.35)
    .to(s, { letterY: 0.74, letterScale: 0.97, letterZ: 0.25, duration: 0.7, ease: 'power2.inOut' }, 1.55)
    .to(s, { letterY: -0.5, letterZ: 0.012, duration: 0.75, ease: 'power2.inOut' }, 2.35)
    .to(s, { open: 0, duration: 0.8, ease: 'power2.inOut' }, 3.05)
    .set(s, { letter: 0 }, 3.85)
    .to(s, { seal: 1, duration: 0.42, ease: 'power3.in' }, 3.75)
    .to(s, { press: 1, duration: 0.09, yoyo: true, repeat: 1 }, 4.18)
    .to(s, { flip: 1, duration: 1.15, ease: 'power2.inOut' }, 4.75)
    .to(s, { sea: 1, duration: 0.9, ease: 'sine.inOut' }, 5.85)
    .to(sky, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 5.85)
    .to(s, { lie: 1, duration: 1.15, ease: 'power2.inOut' }, 6.1)
    .to(s, { away: 1, duration: 6, ease: 'power1.inOut' }, 6.9)
  view.invalidate()
  return tl
}
