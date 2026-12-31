/* Плавный переход по якорям: меню в шапке, кнопки «Выбрать дизайн», стрелка на первом экране, «Заказать»
   у макета. Прокрутку ведём сами: родную плавность браузер выключает, когда в настройках телефона убраны
   анимации, а сайт эту настройку не учитывает. Цель пересчитываем каждый кадр, потому что блоки по пути
   могут менять высоту. Палец, колесо или клавиша сразу отдают прокрутку человеку. */
(function () {
  "use strict";
  var root = document.documentElement;
  var stop = null;
  var TAKEOVER = ["wheel", "touchstart", "keydown", "mousedown"];

  function inner() { return root.classList.contains("scroll-inner"); } /* на айфоне прокручивается body */
  function position() { return inner() ? document.body.scrollTop : window.scrollY; }
  function goal(el) {
    if (!el) return 0;
    var box = inner() ? document.body : root;
    var margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    var padding = parseFloat(getComputedStyle(box).scrollPaddingTop) || 0;
    var y = el.getBoundingClientRect().top + position() - padding - margin;
    var max = box.scrollHeight - (inner() ? box.clientHeight : window.innerHeight);
    return Math.max(0, Math.min(y, max));
  }
  function move(y) { (inner() ? document.body : window).scrollTo({ top: y, left: 0, behavior: "instant" }); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* el: куда ехать; null это самый верх. done вызывается только если доехали */
  function glide(el, done) {
    if (stop) stop();
    var distance = Math.abs(goal(el) - position());
    if (distance < 2) { if (done) done(); return; }
    /* один экран примерно за две трети секунды, вся страница не дольше 1,15 с */
    var duration = Math.min(1150, 420 + Math.sqrt(distance) * 9);
    var raf = 0, start = 0, before = 0;
    function cancel() {
      cancelAnimationFrame(raf);
      TAKEOVER.forEach(function (type) { window.removeEventListener(type, cancel, true); });
      stop = null;
    }
    function frame(now) {
      if (!start) start = now;
      var k = Math.min(1, (now - start) / duration);
      var e = ease(k);
      /* проходим такую долю остатка, какую прошла бы кривая: прямо к цели, даже если она сдвинулась */
      var share = e >= 1 ? 1 : (e - before) / (1 - before);
      before = e;
      var y = position();
      move(y + (goal(el) - y) * share);
      if (k < 1) { raf = requestAnimationFrame(frame); return; }
      cancel();
      if (done) done();
    }
    TAKEOVER.forEach(function (type) { window.addEventListener(type, cancel, { capture: true, passive: true }); });
    stop = cancel;
    raf = requestAnimationFrame(frame);
  }
  window.smoothScrollTo = glide;

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    var el = id && id !== "hero-root" ? document.getElementById(id) : null;
    if (id && id !== "hero-root" && !el) return;
    e.preventDefault();
    glide(el, function () {
      /* для клавиатуры и экранного диктора: фокус уезжает туда же, куда и страница */
      if (!el) return;
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    });
  });
})();
