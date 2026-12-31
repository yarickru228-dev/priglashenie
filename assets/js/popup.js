/* Попапы на <dialog>. Кнопка с data-open-modal="id" открывает окно, data-close-modal закрывает.
   Клик по затемнению и Esc тоже закрывают (Esc встроен в <dialog>).
   Блокировку прокрутки страницы делает CSS (html:has(dialog[open]) в base.css).
   «Заказать» в тарифах открывает то же окно заявки событием popup:order: в нём появляются тариф и срочность. */
(function () {
  "use strict";

  function open(dialog, pick) {
    if (dialog.open) return;
    prepare(dialog, pick);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  /* окно уходит так же мягко, как появилось (стили .is-closing в base.css) */
  function close(dialog) {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    var shut = function () {
      dialog.classList.remove("is-closing");
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    };
    var running = dialog.getAnimations ? dialog.getAnimations() : [];
    if (!running.length) return shut();
    Promise.all(running.map(function (a) { return a.finished; })).then(shut, shut);
  }

  /* ---------- выбранный тариф в окне заявки ---------- */

  /* название выбранного, как оно записано в списке формы заявки: цены лежат в одном месте */
  function label(list, value) {
    var found = value && Array.prototype.filter.call(document.querySelectorAll("#" + list + " option"), function (o) {
      return o.value === String(value);
    })[0];
    return found ? found.textContent.trim() : "";
  }

  /* pick = { tariff, maket, urgentDays } из тарифов; без него (кнопки шапки) окно остаётся обычным */
  function prepare(dialog, pick) {
    var form = dialog.querySelector("form");
    var block = form && form.querySelector("[data-pick]");
    if (!block) return;
    var tariff = pick ? pick.tariff : "";
    block.hidden = !pick;
    form.elements.tariff.value = label("order-tariff", tariff);
    form.elements.maket.value = label("order-maket", pick && pick.maket);
    block.querySelector("[data-pick-name]").textContent = form.elements.tariff.value;
    /* срочность зависит от тарифа: у «Базового» и «Продвинутого» за 1 день, у «Индивидуального» за 3 */
    Array.prototype.forEach.call(block.querySelectorAll("[data-for]"), function (row) {
      var fits = row.getAttribute("data-for").split(" ").indexOf(tariff) !== -1;
      row.hidden = !fits;
      row.querySelector("input").checked = fits && !!pick.urgentDays;
    });
    var status = form.querySelector(".form__status");
    status.textContent = "";
    status.removeAttribute("data-state");
  }

  document.addEventListener("popup:order", function (e) {
    var dialog = document.getElementById("modal-request");
    if (dialog) open(dialog, e.detail);
  });

  /* Esc: вместо мгновенного закрытия тот же уход */
  document.addEventListener("cancel", function (e) {
    if (e.target.tagName === "DIALOG" && e.target.classList.contains("modal")) {
      e.preventDefault();
      close(e.target);
    }
  }, true);

  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open-modal]");
    if (opener) {
      var dlg = document.getElementById(opener.getAttribute("data-open-modal"));
      if (dlg) { e.preventDefault(); open(dlg); }
      return;
    }
    var closer = e.target.closest("[data-close-modal]");
    if (closer) {
      var parent = closer.closest("dialog");
      if (parent) close(parent);
      return;
    }
    /* клик по затемнению: у <dialog> целью клика становится сам элемент */
    if (e.target.tagName === "DIALOG" && e.target.classList.contains("modal")) close(e.target);
  });
})();
