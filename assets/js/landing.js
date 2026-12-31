/* Главная: шапка, бургер-меню, кнопки «Заказать» у макетов и тарифов. */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var burger = document.querySelector(".burger");
  var nav = document.getElementById("site-nav");

  /* шапка получает фон после прокрутки */
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", Math.max(window.scrollY, document.body.scrollTop) > 8);
  }
  onScroll();
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });

  /* бургер */
  function setMenu(open) {
    if (!burger || !nav) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    nav.classList.toggle("is-open", open);
    if (header && open) header.classList.add("is-scrolled");
    else onScroll();
  }
  if (burger && nav) {
    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
    window.matchMedia("(min-width: 900px)").addEventListener("change", function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* «Заказать» у тарифа открывает окно заявки прямо в блоке (popup.js), страница никуда не уезжает.
     urgentDays приходит от карточек тарифов: 1 или 3, если включён «Срочный заказ» */
  function popup(maket, tariff, urgentDays) {
    document.dispatchEvent(new CustomEvent("popup:order", { detail: { maket: maket, tariff: tariff, urgentDays: urgentDays || 0 } }));
  }
  /* «Заказать» у макета: выбираем его в форме заявки и прокручиваем к ней */
  function order(maket) {
    var mSel = document.getElementById("order-maket");
    if (maket && mSel) mSel.value = maket;
    var target = document.getElementById("order");
    if (target && window.smoothScrollTo) window.smoothScrollTo(target);
    else if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-order-maket], [data-order-tariff]");
    if (!btn) return;
    var tariff = btn.getAttribute("data-order-tariff");
    if (tariff) popup(btn.getAttribute("data-order-maket"), tariff);
    else order(btn.getAttribute("data-order-maket"));
  });
  /* стеклянные карточки тарифов (React) присылают выбор событием */
  document.addEventListener("order:pick", function (e) {
    popup(e.detail.maket, e.detail.tariff, e.detail.urgentDays);
  });

  /* «Вопросы»: открыт только один ответ. Выбранный выезжает, а открытый до него в это же время задвигается.
     <details> сам открывается скачком, поэтому высоту ведём здесь. Без скрипта остаётся <details name="faq">:
     браузер сам держит открытым один */
  var questions = Array.prototype.slice.call(document.querySelectorAll(".faq details"));
  function slide(item, open) {
    var body = item.querySelector(".faq__body");
    var from = item.getBoundingClientRect().height;   /* посреди движения берём ту высоту, что есть сейчас */
    if (item.slideBox) item.slideBox.cancel();
    if (item.slideText) item.slideText.cancel();
    item.classList.toggle("is-open", open);
    if (!item.animate) { item.open = open; return; }
    item.open = true;                                 /* пока едет, ответ должен оставаться в разметке */
    var to = open ? item.offsetHeight
      : item.querySelector("summary").offsetHeight + item.offsetHeight - item.clientHeight;
    var timing = { duration: open ? 320 : 240, easing: "cubic-bezier(.32, .72, 0, 1)", fill: "forwards" };
    item.style.overflow = "hidden";
    item.slideBox = item.animate([{ height: from + "px" }, { height: to + "px" }], timing);
    item.slideText = body.animate(open
      ? [{ opacity: 0, transform: "translateY(-12px)" }, { opacity: 1, transform: "none" }]
      : [{ opacity: 1 }, { opacity: 0 }], timing);
    item.slideBox.onfinish = function () {
      item.open = open;
      item.style.overflow = "";
      item.slideBox.cancel();
      item.slideText.cancel();
      item.slideBox = item.slideText = null;
    };
  }
  questions.forEach(function (item) {
    item.removeAttribute("name");   /* иначе браузер захлопнет соседний ответ мгновенно, без движения */
    item.classList.toggle("is-open", item.open);
    item.querySelector("summary").addEventListener("click", function (e) {
      e.preventDefault();
      var opening = !item.classList.contains("is-open");
      if (opening) {
        questions.forEach(function (other) {
          if (other !== item && other.classList.contains("is-open")) slide(other, false);
        });
      }
      slide(item, opening);
    });
  });

  /* Движение фона там, где браузер не умеет привязывать анимацию к прокрутке (айфоны до iOS 26,
     Firefox на Android): те же ±10% высоты экрана, что и в landing.css */
  var drifting = Array.prototype.slice.call(document.querySelectorAll(".backdrop--drift"));
  var hasTimelines = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
  if (drifting.length && !hasTimelines && !document.documentElement.classList.contains("is-ios")) {
    var waiting = false;
    var drift = function () {
      waiting = false;
      var vh = window.innerHeight;
      drifting.forEach(function (box) {
        var r = box.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= vh) return;
        var p = (vh - r.top) / (vh + r.height);   /* 0: окно показалось снизу, 1: ушло вверх */
        box.querySelector("img").style.transform = "translate3d(0," + ((0.1 - 0.2 * p) * vh).toFixed(1) + "px,0)";
      });
    };
    var later = function () {
      if (!waiting) { waiting = true; window.requestAnimationFrame(drift); }
    };
    document.documentElement.classList.add("drift-js");
    document.addEventListener("scroll", later, { passive: true, capture: true });
    window.addEventListener("resize", later);
    drift();
  }

  /* Картинки фонов стоят на месте относительно экрана, поэтому ленивая загрузка браузера их не опережает:
     запрос уходил, когда блок уже на экране. Просим сами: блоки на два экрана вперёд сразу, остальные
     по одной после загрузки страницы. Без скрипта остаётся обычный loading="lazy" */
  var pictures = Array.prototype.slice.call(document.querySelectorAll(".backdrop img"));
  function isReady(img) { return img.complete && img.naturalWidth > 0; }
  pictures.forEach(function (img) {
    if (isReady(img)) return;
    function show() {
      img.classList.remove("is-waiting");
      if (img.decode) img.decode().catch(function () {});
    }
    img.classList.add("is-waiting"); /* опоздавшая картинка проявится, а не выскочит */
    img.addEventListener("load", show, { once: true });
    img.addEventListener("error", show, { once: true });
  });
  if (window.IntersectionObserver) {
    /* на айфоне прокручивается body (boot.js), и запас вокруг экрана надо считать от него */
    var scroller = document.documentElement.classList.contains("scroll-inner") ? document.body : null;
    var ahead = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        ahead.unobserve(entry.target);
        entry.target.querySelector("img").loading = "eager";
      });
    }, { root: scroller, rootMargin: Math.round(window.innerHeight * 2) + "px 0px" });
    pictures.forEach(function (img) { ahead.observe(img.closest(".backdrop")); });

    /* Каждый фон это картинка во весь экран, прижатая к нему, то есть отдельный слой в несколько мегабайт.
       Десять таких слоёв телефону тяжело держать, айфон начинает дёргаться и дорисовывать страницу кусками.
       На сенсорных экранах оставляем только фоны рядом с экраном: полтора экрана вверх и вниз */
    if (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches) {
      var near = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { entry.target.classList.toggle("is-far", !entry.isIntersecting); });
      }, { root: scroller, rootMargin: Math.round(window.innerHeight * 1.5) + "px 0px" });
      pictures.forEach(function (img) { near.observe(img.closest(".backdrop")); });
    }
  }
  window.addEventListener("load", function () {
    (function queue(i) {
      var img = pictures[i];
      if (!img) return;
      if (isReady(img) || (img.complete && img.loading !== "lazy")) return queue(i + 1);
      function next() { queue(i + 1); }
      img.addEventListener("load", next, { once: true });
      img.addEventListener("error", next, { once: true });
      img.loading = "eager";
    })(0);
  });

  /* вторая картинка блока (data-split на секции) начинается посередине между двумя частями содержимого:
     так граница не режет карточку или шаг ни на какой ширине. offsetTop не зависит от анимации появления */
  if (window.ResizeObserver) {
    Array.prototype.forEach.call(document.querySelectorAll("section[data-split]"), function (section) {
      function topIn(node) {
        var y = 0;
        for (; node && node !== section; node = node.offsetParent) y += node.offsetTop;
        return y;
      }
      new ResizeObserver(function () {
        var el = section.querySelector(section.getAttribute("data-split"));
        var prev = el && el.previousElementSibling;
        if (prev) section.style.setProperty("--split", Math.round((topIn(prev) + prev.offsetHeight + topIn(el)) / 2) + "px");
      }).observe(section);
    });
  }

  /* Ссылки из демо-приглашений: ?maket=3 выбирает макет в заявке и ведёт к форме, ?to=variants ведёт к вариантам.
     Якорь из адреса убирает boot.js, поэтому цель передаётся параметром. После перехода адрес чистим:
     обновление страницы снова начнётся сверху. */
  var params = new URLSearchParams(location.search);
  var carried = params.get("from"); /* пришли плавным переходом: прокрутку ведёт transit.js */
  var picked = params.get("maket");
  if (!/^([1-9]|1[0-7])$/.test(picked || "")) picked = null;
  if (picked || params.get("to") === "variants" || carried) {
    var goal = document.getElementById(picked ? "order" : "variants");
    var select = document.getElementById("order-maket");
    if (picked && select) select.value = picked;
    try { history.replaceState(null, "", location.pathname); } catch (e) { /* адрес не меняем */ }
    var touched = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (type) {
      window.addEventListener(type, function () { touched = true; }, { once: true, passive: true });
    });
    var go = function () {
      if (goal && !touched && !carried) goal.scrollIntoView({ block: "start", behavior: "instant" });
    };
    window.addEventListener("load", function () {
      /* дважды: карусель и тарифы дорисовываются после загрузки и сдвигают страницу */
      setTimeout(go, 200);
      setTimeout(go, 1200);
    });
  }
})();
