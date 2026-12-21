/* Кольцо в «Современном формате». Бриллиант стартует высоко над кольцом, на нижней части блока с шампанским,
   и летит вниз к оправе по витку спирали, крутясь на месте. Размер у него всё время один и тот же:
   никакого объёма и перспективы, только поворот в плоскости. К моменту, когда кольцо целиком на экране,
   бриллиант садится на место. Назад он не отлетает: как и бутылка, анимация проигрывается один раз.
   Расстояния считаем в ширинах кольца, поэтому от размера экрана ничего не зависит.
   Стили ставим через CSSOM: CSP запрещает style="…" в разметке. */
(function () {
  "use strict";

  var ring = document.querySelector("[data-ring]");
  if (!ring) return;
  var gem = ring.querySelector(".ring__gem");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TILT = 28;                  /* наклон кольца влево, градусов (как в landing.css) */
  var COS = Math.cos(TILT * Math.PI / 180), SIN = Math.sin(TILT * Math.PI / 180);

  /* Откуда стартует бриллиант: относительно места посадки, в ширинах кольца, по экрану (y вниз) */
  var FROM_X = -1.02;             /* левее */
  var FROM_Y = -2.47;             /* выше, то есть уже над блоком с шампанским */
  var ORBIT = 0.28;               /* радиус витка спирали */
  var ORBIT_TURNS = 1.5;          /* сколько витков он делает по пути */
  var SPIN = 1080;                /* три оборота вокруг своего центра, градусов */

  /* Когда играть. Верх кольца на этой высоте экрана (в долях высоты): конец.
     Начало: сразу после того, как блок с шампанским доиграл и держит последний кадр.
     Эта задержка (в долях высоты экрана) связана с END и --travel в champagne.js и landing.css:
     (1 - 0.85) * 110svh. */
  var END = 0.34;
  var CHAMPAGNE_HOLD = 0.165;

  var done = false, ticking = false, maxP = 0, unit = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function render(p) {
    if (p >= 1) {
      gem.style.transform = "none";
      gem.style.opacity = "";
      return;
    }
    var rest = Math.pow(1 - p, 1.8);                       /* сколько пути осталось: к концу замедляется */
    var phi = ORBIT_TURNS * 2 * Math.PI * (1 - p);
    var sx = (FROM_X + ORBIT * Math.cos(phi)) * rest * unit;
    var sy = (FROM_Y + ORBIT * Math.sin(phi)) * rest * unit;
    var lx = sx * COS - sy * SIN;                          /* то же смещение в осях наклонённого кольца */
    var ly = sx * SIN + sy * COS;
    var spin = SPIN * Math.pow(1 - p, 1.4);
    gem.style.opacity = clamp(p / 0.06, 0, 1).toFixed(2);  /* появляется сразу после конца анимации шампанского */
    gem.style.transform = "translate(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px) rotate(" + spin.toFixed(1) + "deg)";
  }

  function measure() { unit = ring.offsetWidth; }

  function progress() {
    var vh = window.innerHeight;
    var top = ring.getBoundingClientRect().top;
    var from = vh * (1 + CHAMPAGNE_HOLD) + ring.offsetTop;   /* верх кольца в тот момент, когда шампанское доиграло */
    var to = vh * END;
    return clamp((from - top) / (from - to), 0, 1);
  }

  function dock() {
    done = true;
    render(1);
    ring.classList.add("is-docked");
    window.removeEventListener("scroll", onScroll);
  }

  function step() {
    var p = progress();
    if (p > maxP) {
      maxP = p;
      render(p);
      if (p >= 1) dock();
    }
  }

  function onScroll() {
    if (ticking || done) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      step();
    });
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
  if (reduce) {
    done = true;
    render(1);
    ring.classList.add("is-ready");
    return;
  }

  maxP = progress();
  render(maxP);
  ring.classList.add("is-ready");
  window.addEventListener("resize", onResize);
  window.addEventListener("load", onResize);
  if (maxP >= 1) { dock(); return; }
  window.addEventListener("scroll", onScroll, { passive: true });
})();
