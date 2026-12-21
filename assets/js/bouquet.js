/* Каллы в «Современном формате». Пять цветков по очереди выезжают слева, из-за края окна, вдоль своих стеблей
   и собираются в букет за текстом блока. Играет один раз, пока блок въезжает на экран: назад цветы не уезжают.
   Букет повёрнут в CSS (--bq-angle), здесь мы только двигаем каждый цветок в его собственных осях.
   Стили ставим через CSSOM: CSP запрещает style="…" в разметке. */
(function () {
  "use strict";

  var root = document.querySelector("[data-bouquet]");
  if (!root) return;
  var frame = root.querySelector(".bouquet__frame");
  var items = Array.prototype.slice.call(root.querySelectorAll(".bq")).sort(function (a, b) {
    return Number(a.getAttribute("data-i")) - Number(b.getAttribute("data-i"));
  });
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Когда играть. Точка вылета (низ букета у левого края) ползёт вверх по экрану.
     Конец: она дошла до нижнего края окна, последний цветок уже на месте.
     Начало: выше точки вылета на START_AHEAD ширин кадра, то есть в окно только заглядывает верх букета. */
  var END = 1;                   /* доля высоты окна: 1 = нижний край окна */
  var START_AHEAD = 1;           /* за сколько ширин кадра до конца трогается первый цветок */
  var GAP = 0.13;                /* на сколько начало каждого следующего цветка позже предыдущего (доля пути) */
  var SPAN = 0.46;               /* какую долю пути занимает выезд одного цветка */
  var REACH = 1.5;               /* на сколько ширин кадра цветок прячется за левый край перед стартом */
  var DROP = 0.1;                /* и насколько ниже горизонтали он при этом лежит */

  var done = false, ticking = false, maxP = 0, wFrame = 0, cos = 1, sin = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* угол поворота кадра из CSS, в радианах */
  function readAngle() {
    var m = window.getComputedStyle(frame).transform;
    if (!m || m === "none") return 0;
    var v = m.match(/matrix\(([^)]+)\)/);
    if (!v) return 0;
    var p = v[1].split(",");
    return Math.atan2(parseFloat(p[1]), parseFloat(p[0]));
  }

  function measure() {
    wFrame = frame.offsetWidth;
    var a = readAngle();
    cos = Math.cos(a); sin = Math.sin(a);
  }

  function render(p) {
    for (var i = 0; i < items.length; i++) {
      var t = clamp((p - i * GAP) / SPAN, 0, 1);
      var rest = 1 - easeOut(t);                         /* сколько пути ещё осталось */
      var sx = -REACH * wFrame * rest;                   /* смещение по экрану: влево и чуть вниз */
      var sy = REACH * DROP * wFrame * rest;
      var lx = sx * cos + sy * sin;                      /* то же смещение в осях повёрнутого кадра */
      var ly = -sx * sin + sy * cos;
      items[i].style.setProperty("--tx", lx.toFixed(1) + "px");
      items[i].style.setProperty("--ty", ly.toFixed(1) + "px");
    }
  }

  function progress() {
    if (!wFrame) return 0;                               /* букет скрыт (узкий экран): ждём, пока покажут */
    var top = root.getBoundingClientRect().top;          /* высота точки вылета в окне */
    var end = window.innerHeight * END;
    return clamp((end + START_AHEAD * wFrame - top) / (START_AHEAD * wFrame), 0, 1);
  }

  function finish() {
    done = true;
    for (var i = 0; i < items.length; i++) {
      items[i].style.removeProperty("--tx");
      items[i].style.removeProperty("--ty");
    }
    root.classList.add("is-done");
    window.removeEventListener("scroll", onScroll);
  }

  function step() {
    var p = progress();
    if (p > maxP) {
      maxP = p;
      if (p >= 1) finish(); else render(p);
    }
  }

  function onScroll() {
    if (ticking || done) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; step(); });
  }

  var resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measure();
      if (!done) { render(maxP); step(); }
    }, 120);
  }

  measure();
  if (reduce) { finish(); root.classList.add("is-ready"); return; }

  maxP = progress();
  if (maxP >= 1) finish(); else render(maxP);
  root.classList.add("is-ready");
  window.addEventListener("resize", onResize);
  window.addEventListener("load", onResize);
  if (!done) window.addEventListener("scroll", onScroll, { passive: true });
})();
