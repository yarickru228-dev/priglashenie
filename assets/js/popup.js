/* Попапы на <dialog>. Кнопка с data-open-modal="id" открывает окно, data-close-modal закрывает.
   Клик по затемнению и Esc тоже закрывают (Esc встроен в <dialog>).
   Блокировку прокрутки страницы делает CSS (html:has(dialog[open]) в base.css). */
(function () {
  "use strict";

  function open(dialog) {
    if (dialog.open) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function close(dialog) {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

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
