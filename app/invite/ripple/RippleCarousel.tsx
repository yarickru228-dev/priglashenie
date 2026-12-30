/*!
 * Карусель «круг на воде»: переделка Water Ripple Carousel (kedhareswer), лицензия MIT по странице
 * компонента https://21st.dev/@kedhareswer/components/water-ripple-carousel
 * Полный текст: app/invite/THIRD-PARTY.md. Что изменено: русские подписи, наши снимки, стили в файле,
 * контекст WebGL освобождается после каждого перехода, убраны нарисованные пейзажи.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'

export type Slide = { image: string; year: string; caption: string; alt: string }

const wrap = (i: number, n: number) => ((i % n) + n) % n

/** Откуда идёт круг, если переключают кнопкой: справа вперёд, слева назад. */
const defaultOrigin = (dir: number, w: number, h: number, r: number): [number, number] => [
  w * (dir >= 0 ? 0.62 + r * 0.25 : 0.13 + r * 0.25),
  h * (0.3 + r * 0.4),
]

/** Масштаб координат, чтобы снимок закрывал блок целиком (обрезка по центру). */
function coverScale(w: number, h: number, iw: number, ih: number): [number, number] {
  const box = w / h
  const img = iw / ih
  return box > img ? [1, img / box] : [box / img, 1]
}

/** Радиус круга в высотах блока: в конце уходит за самый дальний угол. */
function ringRadius(t: number, x: number, y: number, w: number, h: number) {
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / h
  return Math.min(1, Math.max(0, t)) * (far + 0.18)
}

const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
const FRAG = [
  '#ifdef GL_FRAGMENT_PRECISION_HIGH',
  'precision highp float;',
  '#else',
  'precision mediump float;',
  '#endif',
  'varying vec2 uv;',
  'uniform sampler2D A,B;',
  'uniform vec2 c,ca,cb;',
  'uniform float r,asp;',
  'vec2 cov(vec2 u,vec2 s){return (u-.5)*s+.5;}',
  'void main(){',
  '  vec2 q=(uv-c)*vec2(asp,1.);',
  '  float d=length(q);',
  '  float w=exp(-pow((d-r)*7.,2.));',
  '  vec2 off=normalize(q+1e-5)*sin((d-r)*70.)*.016*w/vec2(asp,1.);',
  '  vec2 u2=clamp(uv+off,0.,1.);',
  '  vec3 a=texture2D(A,cov(u2,ca)).rgb;',
  '  vec3 b=texture2D(B,cov(u2,cb)).rgb;',
  '  float m=smoothstep(r+.03,r-.03,d);',
  '  gl_FragColor=vec4(mix(a,b,m)+w*.08,1.);',
  '}',
].join('\n')

type Move = { to: number; x: number; y: number; w: number; h: number; id: number }

// Один переход: оба снимка как текстуры, круг идёт от точки касания. Без WebGL снимок просто меняется.
function Ripple({ from, to, move, duration, onDone }: { from: string; to: string; move: Move; duration: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { premultipliedAlpha: false })
    if (!canvas || !gl) {
      done.current()
      return
    }
    let dead = false
    let raf = 0
    const shader = (type: number, code: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, code)
      gl.compileShader(s)
      return s
    }
    const program = gl.createProgram()!
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      done.current()
      return
    }
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const u = (name: string) => gl.getUniformLocation(program, name)
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image()
        image.onload = () => image.decode().catch(() => undefined).then(() => resolve(image))
        image.onerror = reject
        image.src = src
      })
    Promise.all([load(from), load(to)])
      .then(([a, b]) => {
        if (dead) return
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        ;[a, b].forEach((image, i) => {
          gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        })
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const { x, y, w, h } = move
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform1i(u('A'), 0)
        gl.uniform1i(u('B'), 1)
        gl.uniform2f(u('c'), x / w, 1 - y / h)
        gl.uniform2fv(u('ca'), coverScale(w, h, a.naturalWidth, a.naturalHeight))
        gl.uniform2fv(u('cb'), coverScale(w, h, b.naturalWidth, b.naturalHeight))
        gl.uniform1f(u('asp'), w / h)
        const start = performance.now()
        const frame = (now: number) => {
          if (dead) return
          const t = Math.min(1, (now - start) / duration)
          gl.uniform1f(u('r'), ringRadius(Math.pow(t, 0.85), x, y, w, h))
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          if (t < 1) raf = requestAnimationFrame(frame)
          else done.current()
        }
        raf = requestAnimationFrame(frame)
      })
      .catch(() => !dead && done.current())
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      // браузер держит не больше 16 контекстов: отдаём свой сразу
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])
  return <canvas ref={ref} className="wr-in" aria-hidden="true" />
}

export function RippleCarousel({ slides, autoplay = 6500, duration = 1900, onChange }: { slides: Slide[]; autoplay?: number; duration?: number; onChange?: (index: number) => void }) {
  const n = slides.length
  const [index, setIndex] = useState(0)
  const [move, setMove] = useState<Move | null>(null)
  const [paused, setPaused] = useState(true)
  const [touched, setTouched] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const down = useRef<{ x: number; y: number } | null>(null)
  const count = useRef(0)

  const go = (dir: number, px?: number, py?: number) => {
    const root = rootRef.current
    if (!root || move || n < 2) return
    const w = root.clientWidth
    const h = root.clientHeight
    count.current += 1
    const [dx, dy] = defaultOrigin(dir, w, h, (count.current * 0.618) % 1)
    const to = wrap(index + dir, n)
    setMove({ to, x: px ?? dx, y: py ?? dy, w, h, id: count.current })
    onChange?.(to)
  }
  const commit = () => {
    if (!move) return
    setIndex(move.to)
    setMove(null)
  }

  // снимки грузятся заранее, чтобы круг шёл сразу
  useEffect(() => {
    for (const slide of slides) new Image().src = slide.image
  }, [slides])

  // сама листает, только пока блок на экране и вкладка открыта
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let seen = false
    const sync = () => setPaused(!seen || document.hidden)
    const io = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting
        sync()
      },
      { threshold: 0.55 },
    )
    io.observe(root)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else return
    e.preventDefault()
  }
  const onDown = (e: ReactPointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY }
  }
  const onUp = (e: ReactPointerEvent) => {
    const from = down.current
    down.current = null
    if (!from || !rootRef.current) return
    setTouched(true)
    const dx = e.clientX - from.x
    const box = rootRef.current.getBoundingClientRect()
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - from.y)) go(dx < 0 ? 1 : -1)
    else if (Math.abs(dx) < 8 && Math.abs(e.clientY - from.y) < 8) go(1, e.clientX - box.left, e.clientY - box.top)
  }
  const stop = (e: ReactPointerEvent) => e.stopPropagation()

  const shown = move ? move.to : index
  const slide = slides[shown]

  return (
    <div
      ref={rootRef}
      className="wr-root"
      data-paused={paused ? '1' : '0'}
      role="region"
      aria-roledescription="карусель"
      aria-label="Как всё было: три снимка"
      tabIndex={0}
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => (down.current = null)}
    >
      <img className="wr-img" src={slides[index].image} alt={slides[index].alt} draggable={false} />
      {move ? <Ripple key={move.id} from={slides[index].image} to={slides[move.to].image} move={move} duration={duration} onDone={commit} /> : null}
      <div className="wr-shade" aria-hidden="true" />
      <p className={`wr-hint${touched ? ' is-gone' : ''}`} aria-hidden="true">
        Коснитесь фотографии
      </p>
      <div className="wr-text" key={shown}>
        <p className="wr-line wr-year">
          <span>{slide.year}</span>
        </p>
        <p className="wr-line wr-cap">
          <span>{slide.caption}</span>
        </p>
      </div>
      <div className="wr-nav" onPointerDown={stop} onPointerUp={stop}>
        <span className="wr-count" aria-hidden="true">
          {shown + 1} из {n}
        </span>
        <button type="button" className="wr-btn" aria-label="Предыдущий снимок" onClick={() => go(-1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        <button type="button" className="wr-btn" aria-label="Следующий снимок" onClick={() => go(1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
      </div>
      <div className="wr-track" aria-hidden="true">
        <div key={index} className="wr-fill" data-run={autoplay > 0 && !move ? '1' : '0'} style={{ animationDuration: `${autoplay}ms` }} onAnimationEnd={() => go(1)} />
      </div>
    </div>
  )
}
