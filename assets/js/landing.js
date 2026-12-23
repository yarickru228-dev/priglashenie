/* Главная: шапка, бургер-меню, выбор макета и тарифа кнопками «Заказать». */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var burger = document.querySelector(".burger");
  var nav = document.getElementById("site-nav");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* шапка получает фон после прокрутки */
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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

  /* «Заказать» в карточке макета и тарифа: выбираем значение в форме заявки и прокручиваем к ней */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-order-maket], [data-order-tariff]");
    if (!btn) return;
    var maket = btn.getAttribute("data-order-maket");
    var tariff = btn.getAttribute("data-order-tariff");
    var mSel = document.getElementById("order-maket");
    var tSel = document.getElementById("order-tariff");
    if (maket && mSel) mSel.value = maket;
    if (tariff && tSel) tSel.value = tariff;
    var target = document.getElementById("order");
    if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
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
})();
