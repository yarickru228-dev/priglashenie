/* Плавные переходы между главной и демо-приглашениями.
   «Посмотреть другие макеты»: страница макета сужается в телефон с его обложкой, на главной этот телефон
   садится на своё место в карусели. «Посмотреть» в карусели: телефон вырастает на весь экран, и открывается
   приглашение. «Хочу такое приглашение»: мягкое затемнение в белое до формы заявки.
   Подключается в <head> после boot.js без defer: телефон, «приехавший» с прошлой страницы, должен стоять
   на месте с первого кадра. Без скрипта всё это обычные ссылки. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (root.classList.contains("preview")) return; /* мини-экран в телефоне на главной */

  var page = /\/maket(\d+)\/(?:index\.html)?$/.exec(location.pathname);
  var here = page ? Number(page[1]) : 0;
  var base = here ? "../" : "";
  var params = new URLSearchParams(location.search); /* читаем сразу: landing.js потом чистит адрес */
  var from = params.get("from");
  var toForm = params.has("maket");
  /* пришли к конкретному разделу: заставка первого экрана только мешала бы (hero.tsx, landing.css) */
  if (!here && (from || toForm || params.get("to") === "variants")) root.classList.add("no-splash");
  var RATIO = 146.6 / 71.6; /* высота айфона к ширине */
  var RIM = 0.044;          /* рамка с чёрным кантом в долях ширины, как в IPhoneFrame */

  function shot(n) { return base + "assets/img/makets/m" + n + ".webp"; }
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function ended(animation) { return animation.finished.catch(function () {}); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* место телефона посередине экрана: одно и то же на обеих страницах, поэтому переход не виден */
  function box() {
    var vw = root.clientWidth, vh = window.innerHeight;
    var width = Math.round(Math.min(vh * 0.74, vw * 0.64 * RATIO) / RATIO);
    var height = Math.round(width * RATIO);
    return { left: Math.round((vw - width) / 2), top: Math.round((vh - height) / 2), width: width, height: height };
  }
  /* во сколько раз увеличить телефон, чтобы экран закрыл всё окно вместе со скруглениями */
  function fill(b) {
    var sw = b.width * (1 - 2 * RIM), sh = b.height - 2 * RIM * b.width;
    return Math.max(root.clientWidth / sw, window.innerHeight / sh) * 1.12;
  }
  /* смещение и размер, при которых телефон из box() встаёт на прямоугольник r */
  function onto(r, b, part) {
    var dx = (r.left + r.width / 2 - b.left - b.width / 2) * part;
    var dy = (r.top + r.height / 2 - b.top - b.height / 2) * part;
    var s = 1 + (r.width / b.width - 1) * part;
    return "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px) scale(" + s.toFixed(4) + ")";
  }

  function make(cls, parent) {
    var el = document.createElement("div");
    el.className = cls;
    if (parent) parent.appendChild(el);
    return el;
  }
  function picture(n, cls, parent) {
    var img = document.createElement("img");
    if (cls) img.className = cls;
    img.alt = "";
    img.decoding = "sync"; /* иначе в первом кадре после перехода экран телефона пуст */
    img.fetchPriority = "high";
    img.src = shot(n);
    parent.appendChild(img);
    return img;
  }
  function phone(n, layer, b) {
    var el = make("tphone", layer);
    picture(n, "", el);
    make("tphone__island", el);
    el.style.left = b.left + "px";
    el.style.top = b.top + "px";
    el.style.width = b.width + "px";
    el.style.height = b.height + "px";
    el.style.setProperty("--w", b.width + "px");
    return el;
  }
  function layer() { return make("transit", root); }
  function clear() {
    Array.prototype.forEach.call(document.querySelectorAll(".transit"), function (el) { el.remove(); });
    root.classList.remove("is-arriving", "is-leaving");
  }
  /* картинку макета просим заранее, чтобы увеличение и сужение не показали пустой экран */
  function ready(n) {
    var img = new Image();
    img.src = shot(n);
    return Promise.race([img.decode ? img.decode() : wait(200), wait(500)]).catch(function () {});
  }

  /* ---------- уход со страницы ---------- */

  /* макет сужается в телефон */
  function narrow(n, url) {
    var b = box(), top = layer(), el = phone(n, top, b);
    el.classList.add("tphone--hole");
    /* белое вокруг телефона только до краёв экрана: тень во весь 100vmax браузеру телефона слишком тяжела */
    var round = b.width * 0.17;
    el.style.setProperty("--hole", Math.ceil(Math.hypot((root.clientWidth - b.width) / 2 + round,
      (window.innerHeight - b.height) / 2 + round)) + 80 + "px");
    var inside = [el.querySelector("img"), el.querySelector(".tphone__island")];
    var shrink = el.animate([{ transform: "scale(" + fill(b) + ")" }, { transform: "scale(1)" }],
      { duration: 700, easing: "cubic-bezier(.7, 0, .18, 1)", fill: "both" });
    inside.forEach(function (part) {
      part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 430, fill: "both" });
    });
    ended(shrink).then(function () { location.assign(url); });
  }

  /* окно вытянуто, как телефон: обложка макета совпадает с картинкой на экране телефона */
  function upright() { return window.innerHeight > root.clientWidth * 1.6; }

  /* телефон из карусели раскрывается в приглашение */
  function grow(n, source, url) {
    var b = box(), top = layer(), veil = make("transit__veil", top), el = phone(n, top, b);
    var full = upright();
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease", fill: "both" });
    /* телефон карусели чаще всего уже уехал вверх (кнопка под ним): сначала он выезжает в середину */
    var away = source.top + source.height / 2 < window.innerHeight * 0.15 || source.top > window.innerHeight * 0.85;
    var last = "scale(" + (full ? fill(b) : 1.22) + ")";
    var path = [{ transform: onto(source, b, 1) }, { transform: last }];
    path[0].easing = "cubic-bezier(.65, 0, .25, 1)";
    if (away) {
      path[0].easing = "cubic-bezier(.3, .7, .2, 1)";
      path.splice(1, 0, { transform: "scale(1)", offset: 0.46, easing: "cubic-bezier(.65, 0, .25, 1)" });
    }
    var time = (full ? 720 : 560) + (away ? 220 : 0);
    var rise = el.animate(path, { duration: time, fill: "both" });
    if (full) {
      el.querySelector(".tphone__island").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: time - 340, fill: "both" });
    } else {
      /* на широком экране обложка свёрстана иначе: телефон не растягиваем на весь монитор, а уводим в белое */
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: time - 260, fill: "forwards" });
    }
    ended(rise).then(function () { location.assign(url); });
  }

  /* просто в белое */
  function fade(url) {
    var veil = make("transit__veil", layer());
    ended(veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease", fill: "both" }))
      .then(function () { location.assign(url); });
  }

  /* откуда растёт телефон: средний в карусели, иначе картинка в карточке */
  function source(link, n) {
    var frame = document.querySelector('#variants-root [data-slide="' + (n - 1) + '"] [data-slot="iphone-frame"]');
    var card = link.closest("article");
    var el = frame || (card && card.querySelector("img")) || link;
    return el.getBoundingClientRect();
  }

  function preload(e) {
    var link = e.target.closest && e.target.closest('a[href^="maket"], a[href^="../?to="]');
    if (!link) return;
    var m = /^maket(\d+)\//.exec(link.getAttribute("href"));
    ready(m ? Number(m[1]) : here);
  }
  document.addEventListener("pointerdown", preload, { passive: true });
  /* обложка этого макета понадобится для ухода: берём заранее, когда остальное уже загрузилось */
  if (here) window.addEventListener("load", function () { setTimeout(function () { ready(here); }, 1200); });

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest("a[href]");
    if (!link || link.target === "_blank" || !link.animate) return;
    var href = link.getAttribute("href"), go = null;
    if (here && href.indexOf("../?to=variants") === 0) {
      go = function () { ready(here).then(function () { narrow(here, "../?to=variants&from=" + here + "#variants"); }); };
    } else if (here && href.indexOf("../?maket=") === 0) {
      go = function () { fade(href.replace("#", "&from=fade#")); };
    } else if (!here) {
      var m = /^maket(\d+)\/$/.exec(href);
      if (m) {
        go = function () {
          var n = Number(m[1]), rect = source(link, n);
          ready(n).then(function () { grow(n, rect, href + "?from=home"); });
        };
      }
    }
    if (!go) return;
    e.preventDefault();
    if (root.classList.contains("is-leaving")) return; /* повторное нажатие во время перехода */
    root.classList.add("is-leaving");
    go();
  });

  /* вернулись кнопкой «назад» из кэша браузера: страница не должна остаться под переходом */
  window.addEventListener("pageshow", function (e) { if (e.persisted) clear(); });

  /* ---------- приход на страницу ---------- */

  function scrollDown(by) {
    var inner = root.classList.contains("scroll-inner");
    var scroller = inner ? document.body : window;
    var at = inner ? document.body.scrollTop : window.scrollY;
    scroller.scrollTo({ top: at + by, left: 0, behavior: "instant" });
  }
  function reveal(top, veil) {
    ended(veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 440, easing: "ease", fill: "both" }))
      .then(function () { top.remove(); root.classList.remove("is-arriving"); });
  }

  /* вступительные движения обложки проматываем до конца: под кадром из карусели она должна стоять такой же */
  function hurry(keep) {
    var timeline = window.gsap && window.gsap.globalTimeline;
    if (timeline) {
      timeline.timeScale(40);
      setTimeout(function () { timeline.timeScale(1); }, 200);
    }
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      var timing = a.effect && a.effect.getComputedTiming();
      if (timing && timing.iterations !== Infinity && !keep.contains(a.effect.target)) {
        try { a.finish(); } catch (err) { /* бесконечную или приостановленную оставляем */ }
      }
    });
  }

  /* в макет из карусели */
  if (here && from === "home") {
    var cover = layer(), full = upright();
    cover.classList.add("transit--pass"); /* кнопка «Открыть» под переходом сразу нажимается */
    var photo = full ? picture(here, "transit__photo", cover) : make("transit__veil", cover);
    try { history.replaceState(null, "", location.pathname); } catch (err) { /* адрес не меняем */ }
    /* кадр отъезжает, пока приглашение грузится под ним: экран не замирает */
    if (full) photo.animate([{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 900, easing: "cubic-bezier(.32, .72, 0, 1)", fill: "both" });
    var shown = false;
    var open = function () {
      if (shown) return;
      shown = true;
      ended(cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, easing: "ease", fill: "both" }))
        .then(function () { cover.remove(); });
    };
    window.addEventListener("load", function () {
      if (full) hurry(cover);
      setTimeout(open, full ? 240 : 40);
    });
    setTimeout(open, 1800);
    return;
  }

  /* на главную из макета: телефон садится в карусель */
  if (!here && /^([1-9]|1[0-7])$/.test(from || "")) {
    var n = Number(from);
    root.classList.add("is-arriving");
    root.dataset.startMaket = from; /* карусель сразу встаёт на этот макет (phone-carousel.tsx) */
    var top = layer(), veil = make("transit__veil", top), el = phone(n, top, box());
    /* соседние телефоны тоже должны быть с картинками, когда белое растворится (всего макетов 17) */
    [-2, -1, 1, 2].forEach(function (d) { ready((n - 1 + d + 17) % 17 + 1); });
    var since = 0;
    var seat = function () {
      var slide = document.querySelector('#variants-root [data-slide="' + (n - 1) + '"]');
      var frame = slide && slide.querySelector('[data-slot="iphone-frame"]');
      if (frame && slide.style.visibility === "visible") return land(top, veil, el, frame);
      if (performance.now() - since < 4000) return requestAnimationFrame(seat);
      /* карусель так и не собралась: показываем раздел как есть */
      var section = document.getElementById("variants");
      if (section) section.scrollIntoView({ block: "start", behavior: "instant" });
      el.remove();
      reveal(top, veil);
    };
    document.addEventListener("DOMContentLoaded", function () { since = performance.now(); seat(); });
    return;
  }

  /* на главную к форме или вариантам: белый экран растворяется уже на нужном месте */
  if (!here && from === "fade") {
    root.classList.add("is-arriving");
    var sheet = layer(), white = make("transit__veil", sheet);
    var go = function () {
      var goal = document.getElementById(toForm ? "order" : "variants");
      if (goal) goal.scrollIntoView({ block: "start", behavior: "instant" });
    };
    window.addEventListener("load", function () {
      /* дважды: карусель и тарифы дорисовываются после загрузки и сдвигают страницу */
      go();
      setTimeout(function () { go(); reveal(sheet, white); }, 260);
    });
  }

  function land(top, veil, el, frame) {
    var b = box();
    var header = document.querySelector(".site-header");
    /* телефон сразу под шапкой: ниже видны счётчик и название макета, а текст над каруселью не режется пополам */
    var settle = function () {
      var off = frame.getBoundingClientRect().top - (header ? header.getBoundingClientRect().bottom : 60) - 28;
      if (Math.abs(off) > 1) scrollDown(off);
    };
    settle();
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, delay: 90, easing: "ease", fill: "both" });
    var t0 = 0, touched = false;
    ["wheel", "touchstart"].forEach(function (type) {
      window.addEventListener(type, function () { touched = true; }, { once: true, passive: true });
    });
    var step = function (now) {
      if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / 780);
      /* блоки выше ещё могут менять высоту: держим карусель на месте и каждый кадр целимся заново */
      if (!touched) settle();
      el.style.transform = onto(frame.getBoundingClientRect(), b, ease(k));
      if (k < 1) return requestAnimationFrame(step);
      top.remove();
      root.classList.remove("is-arriving");
      /* и ещё секунду после посадки, пока дорисовываются блоки выше */
      var until = now + 1200;
      var hold = function (t) {
        if (touched || t > until) return;
        settle();
        requestAnimationFrame(hold);
      };
      requestAnimationFrame(hold);
    };
    requestAnimationFrame(step);
  }
})();
