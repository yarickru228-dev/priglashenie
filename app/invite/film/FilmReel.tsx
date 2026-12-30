/*!
 * Киноплёнка: переделка Film Reel, MIT License, Copyright (c) 2026 ReactHive.
 * https://21st.dev/@reacthive/components/film-reel · полный текст: app/invite/THIRD-PARTY.md
 * Что изменено: вертикальные кадры под портреты, титры-карточки, русские подписи, свой ракорд на краю,
 * въезд начинается, когда плёнка на экране, стили в отдельном файле.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

export type ReelItem = {
  src?: string
  alt: string
  caption: string
  /** Титр вместо снимка: крупное название и строчка под ним. */
  card?: { title: string; note: string }
}

/** Размеры кадра в долях высоты плёнки: кадр 4:5, на ячейку пять отверстий перфорации. */
const CELL = 0.63
const FRAME_H = 0.7
const FRAME_W = FRAME_H * 0.8
const HOLES = 5
/** Половина вертикального угла камеры 15°: там, где плёнка плоская, единица равна пикселю. */
const FOCAL = 1 / Math.tan((15 * Math.PI) / 180)

const vertex = `#version 300 es
in vec2 aPos;
uniform float uS, uW, uCanvasH, uH, uU, uTime, uVel, uBend, uHoverS, uHover;
out vec2 vUv;
out float vShade;
out float vS;
void main() {
  vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);
  float S = uS + aPos.x * uU;
  float ly = aPos.y * uH;
  vS = S;
  float n = S / (uW * 0.5);
  float a = uBend * (0.2 * n * abs(n) + 0.07 * sin(uTime * 0.45 + S * 0.0032)) + uVel * 0.006 * n;
  float wave = uBend * (0.09 + abs(uVel) * 0.006) * sin(S * 0.0042 - uTime * 0.6) * uH;
  float g = exp(-pow((S - uHoverS) / (uU * 0.85), 2.0));
  vec3 p = vec3(S, ly * cos(a) + wave + uHover * 0.03 * uH * g, ly * sin(a) - uBend * 0.07 * n * n * uW + uHover * 34.0 * g);
  vShade = (0.8 + 0.2 * cos(a)) * clamp(1.0 + p.z / (uW * 0.9), 0.55, 1.0) * (1.0 + uHover * (0.05 * g - 0.16 * (1.0 - g)));
  float f = ${FOCAL.toFixed(6)};
  gl_Position = vec4(f * p.x * uCanvasH / uW, f * p.y, 0.0, uCanvasH * 0.5 * f - p.z);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 vUv;
in float vShade;
in float vS;
uniform sampler2D uTex;
uniform float uHead;
out vec4 outColor;
void main() {
  if (vS < uHead) discard;
  vec4 c = texture(uTex, vUv);
  if (c.a < 0.5) discard;
  outColor = vec4(c.rgb * vShade, 1.0);
}`

const mod = (n: number, m: number) => ((n % m) + m) % m

/** Строки титра: переносим по словам под ширину кадра. */
function lines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const out: string[] = []
  for (const word of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}

/** Один кадр плёнки целиком: основа, перфорация, цифры по краю и снимок или титр. */
function drawCell(C: number, item: ReelItem, img: HTMLImageElement | null, index: number, label: string) {
  const w = Math.round(C * CELL)
  const c = document.createElement('canvas')
  c.width = w
  c.height = C
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#1d1712'
  ctx.fillRect(0, 0, w, C)
  const pitch = w / HOLES
  ctx.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < HOLES; k++) {
    for (const y of [C * 0.03, C * (1 - 0.03 - 0.05)]) {
      ctx.beginPath()
      ctx.roundRect(k * pitch + pitch * 0.27, y, pitch * 0.46, C * 0.05, C * 0.009)
      ctx.fill()
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = '#c59a57'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${Math.round(C * 0.028)}px ui-monospace, Menlo, Consolas, monospace`
  const fw = C * FRAME_W
  const fh = C * FRAME_H
  const fx = (w - fw) / 2
  const fy = (C - fh) / 2
  ctx.fillText(`${index + 4} ▸ ${index + 4}A`, fx, C * 0.885)
  if (index % 3 === 0) ctx.fillText(label, fx, C * 0.115)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(fx, fy, fw, fh, C * 0.012)
  ctx.clip()
  if (item.card) {
    ctx.fillStyle = '#241a11'
    ctx.fillRect(fx, fy, fw, fh)
    ctx.strokeStyle = 'rgba(208, 168, 98, 0.7)'
    ctx.lineWidth = 2
    ctx.strokeRect(fx + C * 0.022, fy + C * 0.022, fw - C * 0.044, fh - C * 0.044)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ede4d0'
    // длинное слово вроде «Продолжение» не должно упираться в рамку
    const room = fw - C * 0.1
    ctx.font = `400 ${C * 0.09}px Oranienbaum, Georgia, serif`
    const widest = Math.max(...item.card.title.split(' ').map((word) => ctx.measureText(word).width))
    const size = C * 0.09 * Math.min(1, room / widest)
    ctx.font = `400 ${size}px Oranienbaum, Georgia, serif`
    const title = lines(ctx, item.card.title, room)
    const top = fy + fh / 2 - (title.length * size * 1.05) / 2
    title.forEach((t, i) => ctx.fillText(t, w / 2, top + i * size * 1.05 + size * 0.3))
    ctx.fillStyle = '#d0a862'
    ctx.font = `400 ${C * 0.042}px Oranienbaum, Georgia, serif`
    ctx.fillText(item.card.note, w / 2, top + title.length * size * 1.05 + C * 0.05)
  } else if (img) {
    const scale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight)
    const sw = fw / scale
    const sh = fh / scale
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, fx, fy, fw, fh)
  }
  ctx.restore()
  return c
}

export function FilmReel({ items, label, drift = 18, bend = 0.85 }: { items: ReelItem[]; label: string; drift?: number; bend?: number }) {
  const band = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const go = useRef<(i: number) => void>(() => {})
  const [current, setCurrent] = useState(0)
  const [ready, setReady] = useState(false)
  const [plain, setPlain] = useState(false)
  const [restored, setRestored] = useState(0)

  useEffect(() => {
    const host = band.current
    const el = canvas.current
    if (!host || !el) return
    const gl = el.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true })
    if (!gl) {
      setPlain(true)
      return
    }
    const onLost = (e: Event) => e.preventDefault()
    const onRestored = () => setRestored((r) => r + 1)
    el.addEventListener('webglcontextlost', onLost)
    el.addEventListener('webglcontextrestored', onRestored)

    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      return s
    }
    const program = gl.createProgram()!
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment))
    gl.linkProgram(program)
    const uniforms = new Map<string, WebGLUniformLocation | null>()
    const u = (name: string) => {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name))
      return uniforms.get(name)!
    }

    // одна плоскость из 40 полос, чтобы гнуться, общая для всех кадров
    const columns = 40
    const verts: number[] = []
    for (let c = 0; c < columns; c++) {
      const x0 = c / columns - 0.5
      const x1 = (c + 1) / columns - 0.5
      verts.push(x0, -0.5, x1, -0.5, x0, 0.5, x0, 0.5, x1, -0.5, x1, 0.5)
    }
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)

    const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    const textures = items.map(() => {
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([29, 23, 18, 255]))
      return tex
    })

    const n = items.length
    const slots = n * Math.ceil(24 / n)
    const along = new Float32Array(slots)
    let bumpS = 0
    let bump = 0
    // въезд: ждёт, пока плёнка появится на экране, потом вливается справа
    let waiting = true
    let intro = -1
    let pull = 0
    let width = 1
    let height = 1
    let stripH = 1
    let unit = 1
    let time = 0
    let vel = 0
    let hover = -1
    let focus = -1
    let shown = -1
    let x = 0
    let v = 0
    let hovered = false
    let moved = false
    let drag: { start: number; x: number; last: number; t: number } | null = null
    let built = false
    let seen = false

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = el.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      stripH = host.offsetHeight * 0.86
      const first = unit === 1
      unit = stripH * CELL
      // первым в середине окажется титр
      if (first) x = width / 2 - unit / 2
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)

    const centre = (k: number) => {
      const loop = unit * slots
      return mod(k * unit + x + pull + unit / 2 - width / 2 + loop / 2, loop) - loop / 2
    }

    const project = (S: number, ly: number) => {
      const nn = S / (width * 0.5)
      const a = bend * (0.2 * nn * Math.abs(nn) + 0.07 * Math.sin(time * 0.45 + S * 0.0032)) + vel * 0.006 * nn
      const wave = bend * (0.09 + Math.abs(vel) * 0.006) * Math.sin(S * 0.0042 - time * 0.6) * stripH
      const py = ly * Math.cos(a) + wave
      const pz = ly * Math.sin(a) - bend * 0.07 * nn * nn * width
      const w = height * 0.5 * FOCAL - pz
      return { x: (((FOCAL * S * height) / width / w + 1) / 2) * width, y: ((1 - (FOCAL * py) / w) / 2) * height }
    }
    // какой кадр под пальцем: ближайший к середине из тех, что его накрывают
    const pick = (px: number, py: number) => {
      const fw = stripH * FRAME_W
      const fh = stripH * FRAME_H
      let best = -1
      for (let k = 0; k < slots; k++) {
        const s = along[k]
        if (Math.abs(s) > width * 0.75) continue
        const poly: { x: number; y: number }[] = []
        for (const side of [1, -1]) {
          for (let i = 0; i <= 6; i++) {
            const t = side === 1 ? i / 6 : 1 - i / 6
            poly.push(project(s - fw / 2 + fw * t, (side * fh) / 2))
          }
        }
        let inside = false
        for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
          const pa = poly[a]
          const pb = poly[b]
          if (pa.y > py !== pb.y > py && px < ((pb.x - pa.x) * (py - pa.y)) / (pb.y - pa.y) + pa.x) inside = !inside
        }
        if (inside && (best < 0 || Math.abs(s) < Math.abs(along[best]))) best = k
      }
      return best
    }

    const draw = () => {
      gl.viewport(0, 0, el.width, el.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform1f(u('uW'), width)
      gl.uniform1f(u('uCanvasH'), height)
      gl.uniform1f(u('uH'), stripH)
      gl.uniform1f(u('uU'), unit)
      gl.uniform1f(u('uTime'), time)
      gl.uniform1f(u('uVel'), vel)
      gl.uniform1f(u('uBend'), bend)
      gl.uniform1f(u('uHoverS'), bumpS)
      gl.uniform1f(u('uHover'), bump)
      gl.uniform1f(u('uHead'), waiting || intro >= 0 ? pull - width * 1.2 : -1e9)
      gl.uniform1i(u('uTex'), 0)
      gl.activeTexture(gl.TEXTURE0)
      const order = Array.from({ length: slots }, (_, k) => k)
        .filter((k) => Math.abs(along[k]) < width * 1.6)
        .sort((a, b) => Math.abs(along[b]) - Math.abs(along[a]))
      for (const k of order) {
        gl.uniform1f(u('uS'), along[k])
        gl.bindTexture(gl.TEXTURE_2D, textures[k % n])
        gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2)
      }
      gl.bindVertexArray(null)
    }

    let raf = 0
    let last = 0
    let onScreen = false
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      const k = dt * 60
      if (waiting && built && seen) {
        waiting = false
        intro = 0
        setReady(true)
      }
      if (!drag) {
        x += v * k
        v *= 0.94 ** k
        if (Math.abs(v) < 0.02) v = 0
        if (!hovered && v === 0 && !waiting) x -= drift * dt
      }
      time += dt
      let pulled = 0
      if (waiting) pull = width * 1.8
      else if (intro >= 0) {
        intro += dt
        const t = Math.min(1, intro / 1.8)
        const before = pull || width * 1.8
        pull = width * 1.8 * (1 - t) ** 3
        pulled = (pull - before) / k
        if (t >= 1) {
          intro = -1
          pull = 0
        }
      }
      vel += (Math.max(-10, Math.min(10, v + pulled)) - vel) * (1 - 0.88 ** k)
      for (let s = 0; s < slots; s++) along[s] = centre(s)
      const target = hover >= 0 ? hover : focus
      if (target >= 0) {
        bumpS = bump < 0.02 ? along[target] : bumpS + (along[target] - bumpS) * (1 - 0.8 ** k)
        bump += (1 - bump) * (1 - 0.9 ** k)
      } else bump += (0 - bump) * (1 - 0.88 ** k)
      draw()
      let middle = 0
      for (let s = 1; s < slots; s++) if (Math.abs(along[s]) < Math.abs(along[middle])) middle = s
      const next = (hover >= 0 ? hover : middle) % n
      if (!waiting && next !== shown) setCurrent((shown = next))
      raf = onScreen && !document.hidden ? requestAnimationFrame(tick) : 0
      if (!raf) last = 0
    }
    const run = () => {
      if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      run()
    })
    io.observe(el)
    const enterIo = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        seen = true
        enterIo.disconnect()
        run()
      },
      { threshold: 0.45 },
    )
    enterIo.observe(host)
    document.addEventListener('visibilitychange', run)

    let stopped = false
    const build = async () => {
      await document.fonts.load('400 64px Oranienbaum', 'Лишний билет')
      await Promise.all(
        items.map(async (item, i) => {
          let img: HTMLImageElement | null = null
          if (item.src) {
            img = await new Promise<HTMLImageElement | null>((resolve) => {
              const im = new Image()
              im.decoding = 'async'
              im.onload = () => resolve(im)
              im.onerror = () => resolve(null)
              im.src = item.src!
            })
            await img?.decode().catch(() => {})
          }
          if (stopped || gl.isContextLost()) return
          const cell = drawCell(768, item, img, i, label)
          gl.bindTexture(gl.TEXTURE_2D, textures[i])
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cell)
          gl.generateMipmap(gl.TEXTURE_2D)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
        }),
      )
      built = true
      run()
    }
    void build()

    const local = (e: PointerEvent | MouseEvent) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      drag = { start: e.clientX, x, last: e.clientX, t: performance.now() }
      moved = false
      v = 0
    }
    const move = (e: PointerEvent) => {
      if (!drag) {
        if (hovered && e.pointerType === 'mouse') {
          const p = local(e)
          hover = pick(p.x, p.y)
          if (hover >= 0) host.dataset.over = ''
          else delete host.dataset.over
        }
        return
      }
      const dx = e.clientX - drag.start
      if (Math.abs(dx) > 6 && !moved) {
        moved = true
        try {
          host.setPointerCapture(e.pointerId)
        } catch {
          /* указатель уже ушёл: тянем без захвата */
        }
        host.dataset.dragging = ''
        hover = -1
        focus = -1
      }
      const now = performance.now()
      v = ((e.clientX - drag.last) / Math.max(now - drag.t, 1)) * 16
      drag.last = e.clientX
      drag.t = now
      x = drag.x + dx
    }
    const up = () => {
      drag = null
      delete host.dataset.dragging
    }
    // касание кадра подтягивает его в середину
    const centreOn = (k: number) => {
      x -= centre(k)
      v = 0
    }
    let tween = 0
    const click = (e: MouseEvent) => {
      if (moved) return
      const p = local(e)
      const k = pick(p.x, p.y)
      if (k < 0) return
      cancelAnimationFrame(tween)
      const from = x
      const to = x - centre(k)
      const t0 = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 600)
        x = from + (to - from) * (1 - (1 - t) ** 3)
        if (t < 1 && !drag) tween = requestAnimationFrame(step)
      }
      v = 0
      tween = requestAnimationFrame(step)
    }
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      v -= e.deltaX * 0.08
    }
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hovered = true
    }
    const leave = () => {
      hovered = false
      hover = -1
      delete host.dataset.over
    }
    go.current = (i) => {
      let best = i
      for (let k = i; k < slots; k += n) if (Math.abs(centre(k)) < Math.abs(centre(best))) best = k
      centreOn(best)
      focus = best
      run()
    }

    host.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    host.addEventListener('click', click)
    host.addEventListener('wheel', wheel, { passive: false })
    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointerleave', leave)
    resize()
    run()

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      cancelAnimationFrame(tween)
      ro.disconnect()
      io.disconnect()
      enterIo.disconnect()
      document.removeEventListener('visibilitychange', run)
      el.removeEventListener('webglcontextlost', onLost)
      el.removeEventListener('webglcontextrestored', onRestored)
      host.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      host.removeEventListener('click', click)
      host.removeEventListener('wheel', wheel)
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointerleave', leave)
      textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }, [items, label, drift, bend, restored])

  const now = items[current] ?? items[0]

  if (plain) {
    return (
      <ul className="reel-plain">
        {items.map((it) => (
          <li key={it.caption}>
            {it.src ? <img src={it.src} alt={it.alt} /> : <p className="reel-plain__card">{it.card?.title}</p>}
            <p>{it.caption}</p>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="reel">
      <div ref={band} className="reel-band">
        <div className="reel-glow" aria-hidden="true" />
        <canvas ref={canvas} aria-hidden="true" className={`reel-canvas${ready ? ' is-ready' : ''}`} />
        <ul className="reel-sr">
          {items.map((it, i) => (
            <li key={it.caption}>
              <button type="button" onFocus={() => go.current(i)}>
                {it.caption}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={`reel-caption${ready ? ' is-ready' : ''}`} aria-live="polite">
        <Roll k={current} className="reel-count">
          {current + 1} из {items.length}
        </Roll>
        <Roll k={current} delay={60} className="reel-text">
          {now.caption}
        </Roll>
      </div>
    </div>
  )
}

/** Строка подписи, которая выкатывается снизу при смене кадра. */
function Roll({ k, delay = 0, className, children }: { k: number; delay?: number; className: string; children: ReactNode }) {
  return (
    <p className={`reel-line ${className}`}>
      <span key={k} style={{ animationDelay: `${delay}ms` }}>
        {children}
      </span>
    </p>
  )
}
