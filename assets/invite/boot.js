// Выполняется до отрисовки: без скриптов обложка не показывается и виден весь текст.
(function () {
  var root = document.documentElement
  var query = location.search
  root.classList.add('js')
  if (/[?&]preview=/.test(query)) root.classList.add('preview')
  if (/[?&]open=/.test(query)) root.classList.add('skip-cover')
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  // Браузер внутри Telegram на айфоне прячет свои панели и меняет высоту окна, а с ней все svh: блоки росли
  // на ходу, и страница прыгала при прокрутке. На сенсорных экранах высоту меряем один раз (и при повороте).
  if (window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches) {
    var width = 0
    var fix = function () {
      if (!innerWidth || !innerHeight || innerWidth === width) return
      width = innerWidth
      root.style.setProperty('--svh', innerHeight / 100 + 'px')
    }
    fix()
    addEventListener('resize', fix)
    addEventListener('load', function () {
      if (!Math.max(scrollY, document.body.scrollTop)) { // на айфоне прокручивается body
        width = 0
        fix()
      }
    })
  }
  // Если модуль так и не запустился (старый браузер, обрыв сети), показываем текст без обложки.
  setTimeout(function () {
    if (!window.__inviteReady) root.classList.remove('js')
  }, 9000)
})()
