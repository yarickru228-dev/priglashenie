/* Каллы в «Современном формате». Букет одной картинкой выезжает слева, из-за края окна, вдоль своих стеблей
   и ложится за текстом блока. Играет один раз, пока блок въезжает на экран: назад букет не уезжает.
   Букет повёрнут в CSS (--bq-angle), здесь мы только двигаем его в собственных осях. Код умеет и несколько
   кусков: тогда они выезжают по очереди (GAP, SPAN).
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
     Начало: бриллиант встаёт в кольцо (ring.js, верх кольца на RING_END высоты окна), а букет начинает выезжать
     на DELAY высоты окна позже. Отрицательное DELAY значит «раньше стыковки»: так букет стартует, как только его
     основание подходит к нижнему краю окна, и анимацию видно с первого кадра, а не с середины.
     Конец: точка вылета дошла до нижнего края окна, последний цветок на месте. Если от начала до этого
     меньше MIN_RUN высоты окна, конец отодвигается: букет должен выезжать неспешно, не за один жест. */
  var RING_END = 0.34;           /* то же число, что END в ring.js: когда бриллиант садится на кольцо */
  var DELAY = -0.25;             /* когда начинать относительно стыковки, в долях высоты окна: минус = раньше (было +0,1 после) */
  var END = 1;                   /* доля высоты окна: 1 = нижний край окна */
  var MIN_RUN = 0.85;            /* наименьшая длина анимации, в долях высоты окна (было 0,4, заказчик попросил дольше) */
  var ring = document.querySelector("[data-ring]");
  var GAP = 0.13;                /* на сколько начало каждого следующего цветка позже предыдущего (доля пути) */
  var SPAN = 0.46;               /* какую долю пути занимает выезд одного цветка */
  var REACH = 1.1;               /* на сколько ширин кадра цветок прячется за левый край перед стартом */
  var DROP = 0.1;                /* и насколько ниже горизонтали он при этом лежит */

  var span = items.length > 1 ? SPAN : 1;   /* один кусок едет всю анимацию, несколько делят её */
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
      var t = clamp((p - i * GAP) / span, 0, 1);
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
    var vh = window.innerHeight;
    var top = root.getBoundingClientRect().top;          /* высота точки вылета в окне */
    var start;
    if (ring) {
      var gap = top - ring.getBoundingClientRect().top;  /* от верха кольца до точки вылета: при прокрутке не меняется */
      start = vh * (RING_END - DELAY) + gap;
    } else {
      start = vh * (END + MIN_RUN);
    }
    var end = Math.min(vh * END, start - vh * MIN_RUN);
    return clamp((start - top) / (start - end), 0, 1);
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
