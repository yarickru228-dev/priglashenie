/* Подключается в <head> без defer: помечает страницу классом js до первой отрисовки,
   чтобы анимации появления не мигали, а без JS весь текст оставался видимым. */
document.documentElement.classList.add("js");

/* Айфон и айпад, любой браузер на них (-webkit-touch-callout есть только там). Для CSS и скриптов */
if (window.CSS && CSS.supports && CSS.supports("-webkit-touch-callout", "none")) {
  document.documentElement.classList.add("is-ios");
  /* На айфоне прокручивается не окно, а body. Встроенный браузер Telegram прячет и показывает свои панели, когда
     прокручивается окно, и вся страница от этого подпрыгивает. Пока окно стоит, панели не двигаются.
     Поэтому всё, что читает или двигает прокрутку, учитывает класс scroll-inner. Стили режима в landing.css */
  if (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches) document.documentElement.classList.add("scroll-inner");
}

/* Пока приложение (React) не собрало карусель и тарифы, на их месте в разметке стоят длинные списки макетов
   и цен. Если успеть пролистать до них, при замене список укорачивается, и человека выбрасывает далеко вниз.
   Поэтому прокрутка ждёт сборки (класс снимает app/src/main.tsx). Не пришёл скрипт: через 8 секунд
   страница открывается как есть. */
document.documentElement.classList.add("is-booting");
setTimeout(function () { document.documentElement.classList.remove("is-booting"); }, 8000);

/* Анимации идут всегда: настройку «уменьшить движение» сайт не учитывает (решение заказчика, декабрь 2026). */

/* Каждый заход и каждое обновление начинаются с самого верха.
   Браузер сам возвращает на прежнее место и прыгает к якорю из адреса (#prices), поэтому
   выключаем восстановление прокрутки и убираем якорь из адреса до того, как страница начнёт строиться. */
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) { /* без истории обойдёмся */ }
try { if (location.hash) history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* адрес не меняем */ }

/* страница вернулась из кэша кнопкой «назад»: прокрутка там сохранилась, сбрасываем её */
window.addEventListener("pageshow", function (e) {
  if (!e.persisted) return;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  if (document.documentElement.classList.contains("scroll-inner")) document.body.scrollTo({ top: 0, left: 0, behavior: "instant" });
});

/* Высота экрана на телефонах. Браузер внутри Telegram на айфоне прячет и показывает свои панели, меняя высоту
   окна, а вместе с ней все svh и lvh: блоки выше вырастали на ходу, и страница отпрыгивала против прокрутки.
   Поэтому на сенсорных экранах высоту меряем один раз и держим, пересчитываем только при повороте.
   --svh: видимая высота с панелями, --lvh: с запасом на спрятанные панели (для фонов, чтобы не было полосы). */
(function () {
  if (!window.matchMedia || !window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
  var root = document.documentElement;
  var width = 0;
  function fix() {
    var w = window.innerWidth, h = window.innerHeight;
    if (!w || !h || w === width) return;
    width = w;
    var side = h >= w ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    root.style.setProperty("--svh", h / 100 + "px");
    root.style.setProperty("--lvh", Math.max(h, Math.min(side, h + 140)) / 100 + "px");
  }
  fix();
  window.addEventListener("resize", fix);
  /* пока страницу не трогали, перемеряем: некоторые браузеры сообщают верную высоту не сразу */
  window.addEventListener("load", function () {
    if (!Math.max(window.scrollY, document.body.scrollTop)) { width = 0; fix(); }
  });
})();
