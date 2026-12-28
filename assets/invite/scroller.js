// Айфон: прокручивается не окно, а body, как на главной. Встроенный браузер Telegram прячет и показывает свои
// панели, когда прокручивается окно, и страница от этого подпрыгивает; пока окно стоит, панели не двигаются.
// Подключается после ScrollTrigger и раньше scene.js, чтобы GSAP с самого начала брал прокрутку из body.
// Стили режима в base.css (класс scroll-inner).
(function () {
  var root = document.documentElement
  if (root.classList.contains('preview')) return // мини-экран в телефоне на главной
  if (!(window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none'))) return // только айфон и айпад
  if (!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches)) return
  root.classList.add('scroll-inner')

  var body = document.body

  // Ленивые картинки в прокручиваемом body браузер берёт только на самом экране, поэтому просим их заранее,
  // за два экрана и целым блоком: в лентах и стопках часть картинок спрятана сбоку или друг за другом
  if (window.IntersectionObserver) {
    var ahead = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return
        Array.prototype.forEach.call(entry.target.querySelectorAll('img[loading="lazy"]'), function (img) { img.loading = 'eager' })
        ahead.unobserve(entry.target)
      })
    }, { root: body, rootMargin: Math.round(window.innerHeight * 2) + 'px 0px' })
    Array.prototype.forEach.call(document.querySelectorAll('img[loading="lazy"]'), function (img) {
      ahead.observe(img.closest('section') || img.parentNode)
    })
  }

  if (!window.ScrollTrigger) return
  window.ScrollTrigger.scrollerProxy(body, {
    scrollTop: function (value) {
      if (arguments.length) body.scrollTo({ top: value, behavior: 'instant' })
      return body.scrollTop
    },
    scrollHeight: function () { return body.scrollHeight },
  })
  // события прокрутки body не доходят до документа, а GSAP слушает именно там
  body.addEventListener('scroll', function () { document.dispatchEvent(new Event('scroll')) }, { passive: true })
})()
