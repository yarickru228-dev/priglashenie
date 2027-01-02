/* Блок с шампанским. Пока блок «прилипает» к экрану, прокрутка ведёт бутылку, пробку и брызги.
   Анимация проигрывается один раз и назад не идёт. Она доигрывается до конца (на 85% хода прокрутки,
   остаток блок держит последний кадр), а если зритель повернул назад раньше, доигрывается сама.
   Потом блок становится обычной картинкой: экран на нём не останавливается и анимация не оживает.
   Последний кадр совпадает с исходным фото: слои возвращаются на свои места без сдвигов.
   Стили ставим через CSSOM: CSP запрещает style="…" в разметке. */
(function () {
  "use strict";

  var section = document.querySelector("[data-champagne]");
  if (!section) return;

  var stage = section.querySelector(".champagne__stage");
  var pop = section.querySelector(".pop");
  var rig = section.querySelector(".pop__rig");
  var cork = section.querySelector(".pop__cork");
  var splash = section.querySelector(".pop__splash");

  /* Координаты на исходном кадре 768 px в ширину */
  var IMG_W = 768;
  var MOUTH = [489.5, 600];       /* центр среза горлышка */
  var CORK_C = [691.9, 450.4];    /* где пробка на финальном кадре */
  var NECK_DEG = -38.7;           /* наклон горлышка */
  var CORK_DEG = -35.2;           /* наклон пробки на финальном кадре */
  var FAR = 420;                  /* дальняя капля от горлышка */
  var FEATHER = 90;               /* мягкий край открывающегося круга */
  var TILT_DEG = 16;              /* на сколько бутылка сначала приподнята */

  var P_TILT = 0.28;              /* бутылка наклоняется */
  var P_LAUNCH = 0.34;            /* пробка вылетает */

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  /* ---------- заголовок позади бутылки: буквы проявляются слева направо, пока летит пробка ---------- */
  var title = section.querySelector(".champagne__title");
  var lines = [].slice.call(section.querySelectorAll(".champagne__line"));
  var letters = [];               /* { el, line, x, o } */
  var LINE_START = [0.03, 0.3];   /* когда (в долях полёта) начинает проявляться каждая строка */
  var LINE_LEN = 0.5;             /* за какую долю полёта строка проявляется целиком */

  lines.forEach(function (line, li) {
    var words = line.textContent.trim().split(/\s+/);
    line.setAttribute("aria-hidden", "true");   /* читалка берёт текст из aria-label заголовка */
    line.textContent = "";
    words.forEach(function (word, wi) {
      var w = document.createElement("span");
      w.className = "champagne__word";
      word.split("").forEach(function (ch) {
        var s = document.createElement("span");
        s.className = "champagne__ch";
        s.textContent = ch;
        w.appendChild(s);
        letters.push({ el: s, line: li, x: 0, o: -1 });
      });
      line.appendChild(w);
      if (wi < words.length - 1) line.appendChild(document.createTextNode(" "));
    });
  });

  /* положение каждой буквы внутри своей строки, от 0 (слева) до 1 (справа) */
  function measureLetters() {
    var span = lines.map(function () { return [1e9, -1e9]; });
    letters.forEach(function (l) {
      var r = l.el.getBoundingClientRect();
      l.c = r.left + r.width / 2;
      if (l.c < span[l.line][0]) span[l.line][0] = l.c;
      if (l.c > span[l.line][1]) span[l.line][1] = l.c;
    });
    letters.forEach(function (l) {
      var a = span[l.line][0], b = span[l.line][1];
      l.x = b > a ? (l.c - a) / (b - a) : 0;
    });
  }

  function renderTitle(tau) {
    for (var n = 0; n < letters.length; n++) {
      var l = letters[n];
      var lp = clamp((tau - LINE_START[l.line]) / LINE_LEN, 0, 1);
      var o = Math.round(clamp((lp * 1.3 - l.x) / 0.3, 0, 1) * 100) / 100;
      if (o === l.o) continue;
      l.o = o;
      l.el.style.opacity = o;
      l.el.style.transform = o >= 1 ? "none" : "translateY(" + ((1 - o) * 0.22).toFixed(3) + "em)";
    }
  }

  var k = 1;                      /* пикселей экрана в одном пикселе кадра */
  function measure() {
    k = pop.getBoundingClientRect().width / IMG_W;
    measureLetters();
  }

  /* ---------- один кадр: p от 0 до 1 ---------- */
  function render(p) {
    /* 1. бутылка с пробкой в горлышке наклоняется, перед вылетом дрожит */
    var tilt = 1 - ease(clamp(p / P_TILT, 0, 1));
    var q = clamp((p - (P_LAUNCH - 0.07)) / 0.07, 0, 1);
    var shake = Math.sin(Math.PI * q) * 0.7 * Math.sin(p * 1400);
    rig.style.transform = "rotate(" + (-TILT_DEG * tilt + shake).toFixed(2) + "deg)";

    /* 2. пробка вылетает вдоль горлышка и останавливается там, где она на фото */
    var tau = clamp((p - P_LAUNCH) / (1 - P_LAUNCH), 0, 1);
    var e = 1 - Math.pow(1 - tau, 2.4);          /* резкий старт, к концу замедляется */
    var left = 1 - e;
    var bump = 14 * k * 4 * e * (1 - e);         /* лёгкая дуга траектории */
    var dx = (MOUTH[0] - CORK_C[0]) * left * k - 0.625 * bump;
    var dy = (MOUTH[1] - CORK_C[1]) * left * k - 0.78 * bump;
    var rot = (NECK_DEG - CORK_DEG - 360) * left; /* один оборот, в конце ровно 0 */
    cork.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) rotate(" + rot.toFixed(1) + "deg)";

    /* 3. брызги раскрываются кругом от горлышка */
    var rho = (FAR + FEATHER) * (1 - Math.pow(1 - tau, 2));
    splash.style.setProperty("--r", (tau <= 0 ? 0 : rho * k).toFixed(1) + "px");
    splash.style.setProperty("--f", (FEATHER * k).toFixed(1) + "px");
    splash.style.transform = tau >= 1 ? "none" : "scale(" + (0.72 + 0.28 * e).toFixed(3) + ")";

    /* 4. надпись позади проявляется следом за пробкой */
    renderTitle(tau);
  }

  /* ---------- прокрутка ---------- */
  var END = 0.85;                 /* к этой доле хода прокрутки анимация доиграна, остаток блок держит последний кадр */
  var BACK_PX = 24;               /* прокрутили назад дальше этого: анимация доигрывается сама */

  var done = false;               /* последний кадр показан */
  var auto = false;               /* анимацию доигрываем сами, без прокрутки */
  var maxA = 0;                   /* самый дальний кадр, до которого дошли (назад анимация не идёт) */
  var curA = 0;                   /* кадр, который сейчас на экране */
  /* на айфоне прокручивается body, а не окно (boot.js) */
  function pageY() { return Math.max(window.scrollY, document.body.scrollTop); }
  function scrollerEl() { return document.documentElement.classList.contains("scroll-inner") ? document.body : window; }
  var ticking = false, idleTimer = 0, autoId = 0;

  /* Айфон. Поправку прокрутки Safari может не принять, пока страница ещё катится по инерции, и тогда экран
     уезжает вниз на всю убранную высоту: так из макетов выбрасывало к ценам. Поэтому на айфоне прокрутку
     не трогаем вовсе: убранная высота переезжает в пустую вставку в самом начале страницы, и всё, что ниже
     блока, остаётся на своих местах. Вставка уходит, когда человек возвращается к самому верху. */
  var isIOS = document.documentElement.classList.contains("is-ios");
  var parked = 0, spacer = null;
  function park(height) {
    if (height <= 0) return;
    spacer = document.createElement("div");
    spacer.className = "parked-height";
    spacer.setAttribute("aria-hidden", "true");
    parked = height;
    spacer.style.height = parked + "px";
    document.body.insertBefore(spacer, document.body.firstChild);
    document.addEventListener("scroll", unpark, { passive: true, capture: true });
  }
  function unpark() {
    var y = pageY();
    if (!spacer || y > parked + 8) return;
    var height = parked;
    document.removeEventListener("scroll", unpark, true);
    spacer.remove();
    spacer = null;
    parked = 0;
    scrollerEl().scrollTo({ top: Math.max(0, y - height), left: 0, behavior: "instant" });
  }

  function travelPx() { return section.offsetHeight - stage.offsetHeight; }

  /* доля пройденного «липкого» хода, 0…1 */
  function progress() {
    var travel = travelPx();
    if (travel <= 0) return 1;
    return clamp(-section.getBoundingClientRect().top / travel, 0, 1);
  }

  function show(a) { curA = a; render(a); }

  /* Блок проигран: убираем «липкую» высоту, и он становится обычной картинкой, на которой экран не стоит.
     Прокрутку поправляем ровно на столько, чтобы картинка осталась на том же месте экрана. */
  function collapse() {
    if (section.classList.contains("is-static")) return;
    clearTimeout(idleTimer);
    document.removeEventListener("scroll", onScroll, true);
    var y = pageY();
    var rect = section.getBoundingClientRect();
    var top = rect.top + y;
    var above = rect.bottom <= 0;
    var before = section.offsetHeight;
    section.classList.add("is-static");
    var removed = before - section.offsetHeight;
    if (isIOS) {
      /* блок ниже экрана укорачивается незаметно сам, а блок выше экрана оставляет вставку */
      if (above) park(removed);
    } else {
      var shift = clamp(y - top, 0, removed);
      /* от старой позиции, а не «вверх на столько-то»: у конца страницы браузер уже сам поджал прокрутку */
      if (shift > 0) scrollerEl().scrollTo({ top: y - shift, left: 0, behavior: "instant" });
    }
    measure();
    show(1);
  }

  /* Сворачиваем, только когда палец убран, прокрутка стоит и блока на экране нет. Тогда поправка не видна
     и не обрывает инерцию. Пока блок на экране, он остаётся как есть, иначе страница на глазах прыгает */
  var finger = false;
  function offScreen() {
    var r = section.getBoundingClientRect();
    return r.bottom <= 0 || r.top >= window.innerHeight;
  }
  function collapseWhenIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (!finger && offScreen()) collapse();
    }, 220);
  }
  document.addEventListener("touchstart", function () { finger = true; }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      finger = e.touches.length > 0;
      if (done && !section.classList.contains("is-static")) collapseWhenIdle();
    }, { passive: true });
  });

  function finish() {
    cancelAnimationFrame(autoId);
    auto = false;
    done = true;
    show(1);
    collapseWhenIdle();
  }

  /* зритель вернулся наверх, не досмотрев: доигрываем сами и оставляем картинкой */
  function playOut() {
    auto = true;
    var from = maxA, t0 = 0;
    var dur = clamp((1 - from) * 1600, 450, 1600);
    function tick(t) {
      if (!t0) t0 = t;
      var f = clamp((t - t0) / dur, 0, 1);
      maxA = from + (1 - from) * f;
      show(maxA);
      if (f < 1) autoId = window.requestAnimationFrame(tick);
      else finish();
    }
    autoId = window.requestAnimationFrame(tick);
  }

  function step() {
    if (done) {
      collapseWhenIdle();
      return;
    }
    if (auto) return;
    var a = Math.min(progress() / END, 1);
    if (a > maxA) {
      maxA = a;
      show(a);
      if (a >= 1) finish();
    } else if ((maxA - a) * END * travelPx() > BACK_PX) {
      playOut();
    }
  }

  function onScroll() {
    if (ticking) return;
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
      show(done ? 1 : curA);
    }, 120);
  }
  window.addEventListener("resize", onResize);
  window.addEventListener("load", onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);

  /* ---------- старт ---------- */
  measure();
  maxA = Math.min(progress() / END, 1);
  show(maxA);
  section.classList.add("is-ready");
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  if (maxA >= 1) finish();
})();
