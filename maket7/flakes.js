// Вихрь настоящих золотых конфетти. Атлас чешуек вырезан из фотографий, положения считает видеокарта:
// так на телефоне спокойно летают несколько тысяч блёсток. Фазы: кольцо → вихрь → имена → снегопад искр.
import { rng } from '../assets/invite/core.js'

const VERT = `
attribute vec4 a_seed;
attribute vec2 a_target;
attribute float a_kind;
uniform vec2 u_res;
uniform float u_dpr, u_time, u_vortex, u_text, u_drift, u_scroll;
uniform vec4 u_ring;
varying float v_kind, v_angle, v_flip, v_glint, v_alpha;

float easeOut(float t) { return 1.0 - pow(1.0 - t, 3.0); }

void main() {
  float bokeh = step(55.5, a_kind);
  float spread = (a_seed.y - 0.5) * (a_seed.z - 0.2) * 1.3;
  float a = a_seed.x * 6.28318 + u_time * (0.07 + a_seed.w * 0.09);
  float band = 1.0 + spread * 0.9;
  vec2 rel = vec2(cos(a) * u_ring.z * band, sin(a) * u_ring.w * band + cos(a) * u_ring.w * 0.42);
  rel += vec2(sin(u_time * 0.6 + a_seed.w * 20.0), cos(u_time * 0.8 + a_seed.x * 30.0)) * 4.0;
  float front = sin(a) * 0.5 + 0.5;

  // вихрь: кольцо раскручивается и стягивается в точку
  float v = clamp(u_vortex * 1.3 - a_seed.z * 0.3, 0.0, 1.0);
  float spin = v * v * v * (8.0 + a_seed.w * 6.0);
  float c = cos(spin), s = sin(spin);
  rel = mat2(c, s, -s, c) * rel * (1.0 - v * v * 0.98);
  vec2 pos = u_ring.xy + rel;

  // разлёт из точки и сборка в буквы по дуге
  float t = clamp((u_text - a_seed.w * 0.32) / 0.68, 0.0, 1.0);
  float e = easeOut(t);
  if (u_text > 0.0) {
    float b = a_seed.y * 6.28318;
    vec2 burst = u_ring.xy + vec2(cos(b), sin(b)) * (60.0 + a_seed.z * 230.0);
    pos = mix(mix(u_ring.xy, burst, e), mix(burst, a_target, e), e);
    pos += vec2(sin(u_time * 2.1 + a_seed.x * 50.0), cos(u_time * 1.7 + a_seed.y * 50.0)) * 0.6 * e;
  }

  // снегопад искр
  float d = clamp((u_drift - a_seed.z * 0.45) / 0.55, 0.0, 1.0);
  vec2 home = vec2(a_seed.x * u_res.x, mod(a_seed.y * u_res.y + u_time * (7.0 + a_seed.w * 16.0) - u_scroll * (0.2 + a_seed.z * 0.4), u_res.y + 40.0) - 20.0);
  home.x += sin(u_time * 0.45 + a_seed.w * 40.0) * 16.0;
  pos = mix(pos, home, easeOut(d));

  // крупные блики (боке) не складываются в буквы, а медленно плывут по краям
  vec2 haze = vec2(a_seed.x * u_res.x, mod(a_seed.y * u_res.y + u_time * (3.0 + a_seed.w * 5.0), u_res.y));
  pos = mix(pos, haze, bokeh);

  float ringSize = mix(3.5, 12.0, a_seed.w * a_seed.w * a_seed.w) * (0.65 + front * 0.6);
  float textSize = 3.2 + a_seed.w * 3.2;
  float driftSize = 3.0 + a_seed.w * a_seed.w * 8.0;
  float size = mix(ringSize, textSize, e);
  size = mix(size, driftSize, d);
  size = mix(size, 12.0 + a_seed.w * a_seed.w * 46.0, bokeh);

  float alpha = mix(0.55 + front * 0.45, 1.0, e);
  alpha = mix(alpha, step(fract(a_seed.z * 13.7 + a_seed.w * 5.3), 0.14) * 0.75, d);
  alpha *= mix(1.0, 1.0 - smoothstep(0.55, 1.0, v), step(u_text, 0.0));
  alpha = mix(alpha, 0.05 + a_seed.z * 0.13, bokeh);

  v_kind = a_kind;
  v_angle = a_seed.y * 6.28318 + u_time * (a_seed.z - 0.5) * 2.4;
  v_flip = abs(cos(u_time * (0.7 + a_seed.z * 2.2) + a_seed.w * 10.0));
  v_glint = pow(max(0.0, sin(u_time * (1.4 + a_seed.x * 2.6) + a_seed.y * 40.0)), 26.0);
  v_alpha = alpha;
  vec2 clip = pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = size * u_dpr * 1.4;
}`

const FRAG = `
precision mediump float;
uniform sampler2D u_atlas;
uniform float u_fade;
varying float v_kind, v_angle, v_flip, v_glint, v_alpha;

void main() {
  float bokeh = step(55.5, v_kind);
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(v_angle), s = sin(v_angle);
  p = mat2(c, s, -s, c) * p;
  p.x /= mix(v_flip * 0.75 + 0.25, 1.0, bokeh);
  p = p * mix(1.4, 1.0, bokeh) + 0.5;
  if (p.x < 0.02 || p.x > 0.98 || p.y < 0.02 || p.y > 0.98) discard;
  vec2 cell = vec2(mod(floor(v_kind + 0.5), 8.0), floor((v_kind + 0.5) / 8.0));
  vec4 tex = texture2D(u_atlas, (cell + p) / 8.0);
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 gold = mix(vec3(0.62, 0.42, 0.13), vec3(1.0, 0.88, 0.56), smoothstep(0.2, 0.75, lum));
  float a = tex.a * v_alpha * u_fade;
  vec3 color = gold * (0.9 + v_glint * 0.7) * a;
  color += vec3(1.0, 0.93, 0.74) * v_glint * a * 0.9;
  gl_FragColor = vec4(color, a * (1.0 - v_glint * 0.45));
}`

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader))
    return null
  }
  return shader
}

export function flakes(canvas, image, count) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const vert = compile(gl, gl.VERTEX_SHADER, VERT)
  const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG)
  if (!vert || !frag) return null
  const program = gl.createProgram()
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const seed = new Float32Array(count * 4)
  const kind = new Float32Array(count)
  const target = new Float32Array(count * 2)
  const random = rng(7)
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = random()
    // каждая семидесятая частица — крупный блик боке из последнего ряда атласа
    kind[i] = i % 70 === 0 ? 56 + Math.floor(random() * 8) : Math.floor(random() * 56)
  }

  const attribute = (name, data, size, usage) => {
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, usage)
    const location = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0)
    return buffer
  }
  attribute('a_seed', seed, 4, gl.STATIC_DRAW)
  attribute('a_kind', kind, 1, gl.STATIC_DRAW)
  const targetBuffer = attribute('a_target', target, 2, gl.DYNAMIC_DRAW)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)

  const uniform = (name) => gl.getUniformLocation(program, name)
  const u = {}
  for (const name of ['res', 'dpr', 'time', 'vortex', 'text', 'drift', 'scroll', 'ring', 'fade']) u[name] = uniform(`u_${name}`)

  const state = { vortex: 0, text: 0, drift: 0, fade: 1, scroll: 0 }
  const ring = { x: 0, y: 0, rx: 100, ry: 50 }
  let width = 0
  let height = 0
  let ratio = 1

  return {
    state,
    ring,
    resize(w, h, dpr) {
      width = w
      height = h
      ratio = dpr
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    // точки букв: блёстки разбирают их вперемешку, чтобы имена собирались сразу целиком
    setTargets(points) {
      const n = points.length / 2
      if (!n) return
      for (let i = 0; i < count; i++) {
        const j = Math.floor(((i * 0.6180339887) % 1) * n)
        target[i * 2] = points[j * 2] + (random() - 0.5) * 1.2
        target[i * 2 + 1] = points[j * 2 + 1] + (random() - 0.5) * 1.2
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, targetBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, target)
    },
    draw(time) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (state.fade <= 0) return
      gl.uniform2f(u.res, width, height)
      gl.uniform1f(u.dpr, ratio)
      gl.uniform1f(u.time, time % 1000)
      gl.uniform1f(u.vortex, state.vortex)
      gl.uniform1f(u.text, state.text)
      gl.uniform1f(u.drift, state.drift)
      gl.uniform1f(u.scroll, state.scroll)
      gl.uniform4f(u.ring, ring.x, ring.y, ring.rx, ring.ry)
      gl.uniform1f(u.fade, state.fade)
      gl.drawArrays(gl.POINTS, 0, count)
    },
  }
}

// Точки внутри букв тех надписей, что уже свёрстаны: так блёстки ложатся ровно туда, где появится золотой текст.
export function textPoints(elements, host) {
  const box = host.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.width)
  canvas.height = Math.ceil(box.height)
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#000'
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  for (const el of elements) {
    const r = el.getBoundingClientRect()
    const css = getComputedStyle(el)
    g.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    const text = el.textContent.trim()
    const m = g.measureText(text)
    const asc = m.fontBoundingBoxAscent ?? parseFloat(css.fontSize) * 0.8
    const desc = m.fontBoundingBoxDescent ?? parseFloat(css.fontSize) * 0.2
    const baseline = r.top - box.top + (r.height - asc - desc) / 2 + asc
    g.fillText(text, r.left - box.left + r.width / 2, baseline)
  }
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data
  const points = []
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 150) points.push(x, y)
    }
  }
  return points
}
