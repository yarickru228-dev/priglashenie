// Рябь на воде. Высоты считаются на мелкой сетке (алгоритм «двух кадров»), шейдер сдвигает картинку
// по наклону поверхности и добавляет блик. Расчёт на процессоре, поэтому не нужны float-текстуры:
// работает и в старом Android, и в браузере внутри Telegram на айфоне. Нет WebGL — возвращаем null.

const VERT = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`

const FRAG = `precision mediump float;
varying vec2 uv;
uniform sampler2D img, rip;
uniform vec2 res, fit;       // размер холста в css-пикселях, масштаб «cover»
uniform float tile, scroll;  // высота плитки воды в пикселях (0 — режим cover) и сдвиг
uniform float strength, top, glare, time, wave;
uniform vec3 hole;           // центр и радиус круглого окна, в пикселях
void main() {
  vec4 s = texture2D(rip, uv);
  vec2 g = vec2(s.r, s.a) - .5;
  float wet = smoothstep(top - .015, top + .05, uv.y);
  vec2 d = g * strength * wet;
  // мерцание: вода слегка колышется и без капель, отражения живые
  float wy = uv.y * res.y + scroll;
  d.x += wave * wet * (sin(wy * .085 + time * 1.7) * .6 + sin(wy * .021 - time * .9 + uv.x * 7.) * .4) / res.x;
  d.y += wave * wet * sin(wy * .047 + uv.x * 11. - time * 1.3) * .3 / res.y;
  vec2 q;
  if (tile > 0.) {
    float v = (uv.y * res.y + scroll) / tile + d.y * res.y / tile;
    v = 1. - abs(mod(v, 2.) - 1.);
    q = vec2(uv.x + d.x, v);
  } else {
    q = (uv + d - .5) * fit + .5;
  }
  vec3 c = texture2D(img, q).rgb;
  // блик: склон, повёрнутый к свету, чуть светлее, обратный чуть темнее
  float light = dot(g, vec2(-.55, -.83));
  c += glare * wet * (light > 0. ? light * light * 2.4 + light * .35 : light * .28);
  float a = 1.;
  if (hole.z > 0.) {
    float r = length(uv * res - hole.xy) - length(g) * 120.;
    a = smoothstep(hole.z - 22., hole.z + 2., r);
    c += (1. - smoothstep(0., 24., abs(r - hole.z - 6.))) * .15;
  }
  gl_FragColor = vec4(c * a, a);
}`

export function water(canvas, { source, strength = 0.085, damping = 0.982, cell = 3, top = 0, tile = 0, glare = 1, wave = 0 } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const shader = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const vs = shader(gl.VERTEX_SHADER, VERT)
  const fs = shader(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)

  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  const U = {}
  for (const n of ['img', 'rip', 'res', 'fit', 'tile', 'scroll', 'strength', 'top', 'glare', 'hole', 'time', 'wave']) U[n] = gl.getUniformLocation(prog, n)
  const texture = (unit) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const imgTex = texture(0)
  const ripTex = texture(1)
  gl.uniform1i(U.img, 0)
  gl.uniform1i(U.rip, 1)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)

  let W = 0
  let H = 0
  let gw = 0
  let gh = 0
  let a
  let b
  let data
  let ratio = 1
  let scroll = 0
  let hole = [0, 0, 0]
  let energy = 0
  let raf = 0
  let visible = true
  let src = source

  function upload(next = src) {
    src = next
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, imgTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src)
    ratio = (src.naturalWidth || src.width) / (src.naturalHeight || src.height)
    draw()
  }

  function resize() {
    const box = canvas.getBoundingClientRect()
    const w = Math.round(canvas.offsetWidth || box.width)
    const h = Math.round(canvas.offsetHeight || box.height)
    if (!w || !h || (w === W && h === H)) return
    W = w
    H = h
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gw = Math.max(32, Math.round(W / cell))
    gh = Math.max(32, Math.round(H / cell))
    a = new Float32Array(gw * gh)
    b = new Float32Array(gw * gh)
    data = new Uint8Array(gw * gh * 2).fill(128)
    draw()
  }

  function step() {
    energy = 0
    for (let y = 1; y < gh - 1; y++) {
      let i = y * gw + 1
      for (let x = 1; x < gw - 1; x++, i++) {
        const v = ((a[i - 1] + a[i + 1] + a[i - gw] + a[i + gw]) * 0.5 - b[i]) * damping
        b[i] = v
        const m = v < 0 ? -v : v
        if (m > energy) energy = m
      }
    }
    const t = a
    a = b
    b = t
    for (let y = 1; y < gh - 1; y++) {
      let i = y * gw + 1
      for (let x = 1; x < gw - 1; x++, i++) {
        const dx = (a[i + 1] - a[i - 1]) * 160
        const dy = (a[i + gw] - a[i - gw]) * 160
        data[i * 2] = dx < -127 ? 1 : dx > 127 ? 255 : 128 + dx
        data[i * 2 + 1] = dy < -127 ? 1 : dy > 127 ? 255 : 128 + dy
      }
    }
  }

  function draw() {
    if (!W || !ratio) return
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, ripTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, gw, gh, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, data)
    const ac = W / H
    gl.uniform2f(U.res, W, H)
    gl.uniform2f(U.fit, ac > ratio ? 1 : ac / ratio, ac > ratio ? ratio / ac : 1)
    gl.uniform1f(U.tile, tile ? W / ratio : 0)
    gl.uniform1f(U.scroll, scroll)
    gl.uniform1f(U.strength, strength)
    gl.uniform1f(U.top, top)
    gl.uniform1f(U.glare, glare)
    gl.uniform1f(U.time, (performance.now() / 1000) % 600)
    gl.uniform1f(U.wave, wave)
    gl.uniform3f(U.hole, hole[0], hole[1], hole[2])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  let pause = 0
  let odd = false
  function frame() {
    raf = 0
    if (!visible || !W) return
    const calm = pause >= 30
    // волны улеглись: считать их незачем, а мерцание хватает рисовать через кадр
    if (!calm) step()
    if (!calm || (odd = !odd)) draw()
    if (energy > 0.004) pause = 0
    else pause++
    if (pause < 30 || wave > 0) run()
  }
  function run() {
    if (!raf && visible) raf = requestAnimationFrame(frame)
  }

  // x, y, радиус — в css-пикселях холста
  function drop(x, y, radius = 9, amp = 0.35) {
    if (!a) return
    const cx = (x / W) * gw
    const cy = (y / H) * gh
    const r = Math.max(1.5, (radius / W) * gw)
    for (let j = Math.max(1, Math.floor(cy - r)); j < Math.min(gh - 1, cy + r); j++) {
      for (let i = Math.max(1, Math.floor(cx - r)); i < Math.min(gw - 1, cx + r); i++) {
        const d = Math.hypot(i - cx, j - cy) / r
        if (d < 1) a[j * gw + i] -= amp * (0.5 + 0.5 * Math.cos(Math.PI * d))
      }
    }
    pause = 0
    run()
  }

  resize()
  upload(source)
  if (wave > 0) run()

  return {
    drop,
    resize,
    upload,
    draw,
    get size() { return [W, H] },
    scroll(y) { scroll = y; run(); if (!raf) draw() },
    hole(x, y, r) { hole = [x, y, r]; draw() },
    top(v) { top = v; draw() },
    visible(v) { visible = v; if (v) run(); else { cancelAnimationFrame(raf); raf = 0 } },
    destroy() {
      visible = false
      cancelAnimationFrame(raf)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
