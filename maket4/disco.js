// Зеркальный шар из настоящего снимка: фото натянуто на сферу и крутится вокруг своей оси.
// Световые пятна вырезаны из отражений на том же снимке и ездят по залу вместе с шаром.
import { dpr, rng } from '../assets/invite/core.js'

const VERT = `attribute vec2 p; varying vec2 uv; void main() { uv = p; gl_Position = vec4(p, 0.0, 1.0); }`

// исходный снимок сделан сверху и с наклоном: эти углы возвращают ряды зеркал на место
const FRAG = `
precision highp float;
uniform sampler2D tex;
uniform float angle, px;
varying vec2 uv;
const float SRC_TILT = 0.42, SRC_ROLL = 0.34, TILT = -0.24, WIN = 1.7;

vec3 rotX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
vec3 rotZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }

vec3 take(float phi, float theta) {
  vec3 m = vec3(cos(phi) * sin(theta), sin(phi), cos(phi) * cos(theta));
  vec3 v = rotZ(rotX(m, SRC_TILT), SRC_ROLL);
  vec2 t = vec2(304.0 + 290.0 * v.x, 304.0 - 290.0 * v.y) / 608.0;
  return texture2D(tex, t).rgb;
}

void main() {
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  vec3 n = vec3(uv, sqrt(1.0 - r2));
  vec3 m = rotX(n, -TILT);
  float phi = asin(clamp(m.y, -1.0, 1.0)) * 0.74 + 0.16;
  float turn = atan(m.x, m.z) + angle;
  float a = fract(turn / WIN + 0.5);
  float b = fract(turn / WIN);
  float seam = 1.0 - smoothstep(0.0, 0.14, min(a, 1.0 - a));
  vec3 col = mix(take(phi, (a - 0.5) * WIN), take(phi, (b - 0.5) * WIN), seam);

  float lum = dot(col, vec3(0.3, 0.6, 0.1));
  col = col * 1.3 + smoothstep(0.55, 0.95, lum) * 0.45;
  // неподвижный блик от прожектора и мягкая тень по краю
  float spec = pow(max(dot(n, normalize(vec3(-0.5, 0.55, 0.66))), 0.0), 26.0);
  col += spec * (0.18 + lum * 0.9);
  col *= 0.62 + 0.38 * n.z;

  float alpha = smoothstep(1.0, 1.0 - px * 2.0, sqrt(r2));
  gl_FragColor = vec4(min(col, 1.0) * alpha, alpha);
}`

export function discoBall(canvas, image) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const uAngle = gl.getUniformLocation(program, 'angle')
  const uPx = gl.getUniformLocation(program, 'px')

  let ready = false
  let angle = 0.3
  const draw = (a = angle) => {
    angle = a
    if (!ready) return
    const size = Math.round(canvas.clientWidth * dpr)
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size
      gl.viewport(0, 0, size, size)
    }
    if (!canvas.width) return
    gl.uniform1f(uAngle, angle)
    gl.uniform1f(uPx, 1 / canvas.width)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const upload = () => {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    ready = true
    canvas.parentElement.classList.add('is-gl') // снимок под холстом больше не нужен
    draw()
  }
  // снимок ленивый, а холсту он нужен сразу
  image.loading = 'eager'
  if (image.complete && image.naturalWidth) upload()
  else image.addEventListener('load', upload, { once: true })
  return { draw }
}

const SPRITE = { w: 96, h: 64, count: 8 }

export function lightSpots(canvas, sheet) {
  const g = canvas.getContext('2d')
  const R = rng(22)
  const spots = Array.from({ length: 90 }, () => ({
    a: R() * Math.PI * 2,
    lift: (R() - 0.46) * 2,
    k: Math.floor(R() * SPRITE.count),
    size: 0.35 + R() * 0.75,
    tw: R() * Math.PI * 2,
  }))
  let width = 0
  let height = 0
  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  new ResizeObserver(resize).observe(canvas)

  // angle: поворот шара, power: сколько света в зале, cy: где висит шар (доля высоты)
  return function draw(angle, power, cy = 0.3) {
    if (!width || !sheet.complete || !sheet.naturalWidth) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, width, height)
    if (power <= 0.01) return
    g.globalCompositeOperation = 'lighter'
    const depth = width * 0.62
    for (const s of spots) {
      const az = s.a + angle
      const front = Math.cos(az)
      if (front < 0.3) continue
      const x = width / 2 + depth * Math.tan(az) * 0.9
      const y = height * cy + (s.lift * depth) / front
      if (x < -80 || x > width + 80 || y < -40 || y > height + 40) continue
      const stretch = 1 / front
      const w = SPRITE.w * 0.46 * s.size * stretch
      const h = SPRITE.h * 0.46 * s.size * Math.sqrt(stretch)
      g.globalAlpha = power * Math.min(1, (front - 0.3) * 2.2) * (0.5 + 0.3 * Math.sin(angle * 9 + s.tw))
      g.save()
      g.translate(x, y)
      g.rotate((x - width / 2) * 0.0009 * Math.sign(s.lift || 1))
      g.drawImage(sheet, s.k * SPRITE.w, 0, SPRITE.w, SPRITE.h, -w / 2, -h / 2, w, h)
      g.restore()
    }
    g.globalAlpha = 1
  }
}
