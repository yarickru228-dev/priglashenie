// Выполняется до отрисовки: без скриптов обложка не показывается и виден весь текст.
(function () {
  var root = document.documentElement
  var query = location.search
  root.classList.add('js')
  if (/[?&]preview=/.test(query)) root.classList.add('preview')
  if (/[?&]open=/.test(query)) root.classList.add('skip-cover')
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  // Если модуль так и не запустился (старый браузер, обрыв сети), показываем текст без обложки.
  setTimeout(function () {
    if (!window.__inviteReady) root.classList.remove('js')
  }, 9000)
})()
