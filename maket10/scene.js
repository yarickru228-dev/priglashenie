// Макет 10: волна накрывает обложку и уходит, письмо разворачивается свитком, расписание заливает «прилив».
import { $, $$, start, gate, onOpen, onceVisible, clamp, lerp, preview, fonts } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { arcGallery } from '../assets/invite/arc.js'
import { has3d } from '../assets/invite/three/kit.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

// альбом листается по дуге, как веер открыток
arcGallery($('.shore'), { label: 'Фото с наших берегов' })

/* ---------- волна ---------- */
const wave = $('.wave')
const hero = $('.hero')
if (!preview) {
  gsap.set('.hero__photo', { scale: 1.14 })
  gsap.set(['.hero__names span', '.hero__names i', '.hero__sub'], { autoAlpha: 0, y: 26 })
}

gate({
  cover: $('.cover'),
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    gsap.timeline({ onComplete: done })
      .to('.cover__text', { autoAlpha: 0, y: 16, duration: 0.4, ease: 'power2.in' }, 0)
      .set(wave, { autoAlpha: 1 }, 0.1)
      .fromTo(wave, { yPercent: 112 }, { yPercent: 0, duration: 1.35, ease: 'power2.inOut' }, 0.1)
      .set('.cover', { autoAlpha: 0 }, 1.45)
  }),
})

onOpen(() => {
  if (preview) return
  gsap.timeline()
    .to(wave, { yPercent: 112, duration: 1.5, ease: 'power2.inOut', onComplete: () => wave.remove() }, 0.1)
    .to('.hero__photo', { scale: 1, duration: 2.4, ease: 'power3.out' }, 0.2)
    .to(['.hero__names span', '.hero__names i', '.hero__sub'], { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 }, 0.9)
})

/* ---------- письмо разворачивается ---------- */
const paper = $('.scroll__paper')
const roll = $('.scroll__rod--roll')
const hint = $('.letter__hint')
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

scrolly($('.letter'), {
  stage: $('.letter__stage'),
  end: 0.88,
  lead: 0.35,
  render(p) {
    const h = paper.offsetHeight
    const y = lerp(30, h, ease(p))
    const done = p >= 1
    paper.style.clipPath = done ? '' : `inset(-2px -20px ${Math.max(0, h - y)}px -20px)`
    roll.style.transform = `translate3d(0, ${y}px, 0)`
    hint.classList.toggle('is-off', p > 0.45)
  },
})

/* ---------- прилив по расписанию ---------- */
const body = $('.tide__body')
const items = $$('.tide__list li')
const water = $('.tide__water')
const track = $('.tide__track')

function drawWave() {
  const height = body.offsetHeight - 12
  let d = 'M18 0 q 12 17 0 34'
  for (let y = 34; y < height; y += 34) d += ' t 0 34'
  water.setAttribute('d', d)
  track.setAttribute('d', d)
}
const fill = (progress) => {
  water.style.strokeDashoffset = String(1 - progress)
  const reach = progress * (body.offsetHeight - 12)
  for (const li of items) li.classList.toggle('is-on', progress > 0 && li.offsetTop <= reach + 4)
}
drawWave()
if (preview) fill(1)
else {
  ScrollTrigger.create({
    trigger: body,
    start: 'top 72%',
    end: 'bottom 62%',
    onUpdate: (st) => fill(clamp(st.progress, 0, 1)),
    onRefresh: (st) => { drawWave(); fill(st.progress) },
  })
}

/* ---------- открытки и ответное письмо ---------- */
for (const card of $$('.card')) onceVisible(card, () => card.classList.add('is-in'), '0px 0px -16% 0px')

// ответ уходит письмом: конверт в 3D, потом по морю. Без WebGL лист складывается и его забирает волна.
document.addEventListener('rsvp:done', (event) => {
  if (preview) return
  if (has3d) {
    post(event.detail.going)
    return
  }
  const sheet = $('.sheet')
  const reply = $('.reply')
  const surf = $('.reply__surf')
  const letter = document.createElement('div')
  letter.className = 'letter-fly'
  sheet.append(letter)
  const drop = reply.offsetHeight - sheet.offsetTop - sheet.offsetHeight * 0.55
  const rise = Math.min(reply.offsetHeight * 0.55, 340)
  gsap.set(sheet.querySelectorAll('.rsvp__done > *'), { autoAlpha: 0, y: 14 })
  gsap.timeline({ onComplete: () => letter.remove() })
    .to(letter, { scaleY: 0.46, duration: 0.5, ease: 'power2.inOut' }, 0.1)
    .to(letter, { scaleX: 0.6, scaleY: 0.3, rotation: -5, duration: 0.4, ease: 'power2.out' }, 0.6)
    .to(letter, { y: drop, rotation: 11, duration: 0.9, ease: 'power2.in' }, 1)
    .fromTo(surf, { autoAlpha: 1, y: 0 }, { y: -rise, duration: 1, ease: 'power2.out' }, 1.05)
    .to(letter, { autoAlpha: 0, duration: 0.25 }, 1.75)
    .to(surf, { y: 0, duration: 1.3, ease: 'power2.inOut' }, 2.15)
    .set(surf, { autoAlpha: 0 }, 3.45)
    .to(sheet.querySelectorAll('.rsvp__done > *'), { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out' }, 1.9)
})

async function post(going) {
  const done = $('.reply .rsvp__done')
  const stage = document.createElement('div')
  stage.className = 'post3d'
  stage.setAttribute('aria-hidden', 'true')
  stage.innerHTML = '<i class="post3d__sky"></i>'
  done.prepend(stage)
  const words = $$(':scope > p', done)
  gsap.set(words, { autoAlpha: 0, y: 14 })
  const name = $('#name').value.trim()
  const way = $('input[name="way"]:checked')?.value
  const ride = way === 'bus' ? 'Нужен трансфер из города.' : 'Доберусь своим ходом.'
  const lines = going === 'no'
    ? ['Не смогу приехать,', 'но очень вас обнимаю.']
    : [going === 'plus' ? 'Приедем вдвоём!' : 'Я приеду!', ride]
  // письмо должно быть на экране целиком, пока собирается конверт
  stage.scrollIntoView({ block: 'center', behavior: 'smooth' })
  try {
    const { sendByWater } = await import('./post.js')
    const tl = await sendByWater(stage, { name, lines }, gsap)
    tl.to(words, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.16, ease: 'power3.out' }, 7.2)
  } catch {
    stage.remove()
    gsap.set(words, { autoAlpha: 1, y: 0 })
  }
}

fonts([['400 40px Kurale', 'Марина Тимур'], ['700 24px Caveat', 'берег'], ['400 16px "Golos Text"', 'берег']]).then(() => ScrollTrigger.refresh())
