/* Подключается в <head> без defer: помечает страницу классом js до первой отрисовки,
   чтобы анимации появления не мигали, а без JS весь текст оставался видимым. */
document.documentElement.classList.add("js");

/* Анимации идут всегда: настройку «уменьшить движение» сайт не учитывает (решение заказчика, декабрь 2026). */

/* Каждый заход и каждое обновление начинаются с самого верха.
   Браузер сам возвращает на прежнее место и прыгает к якорю из адреса (#prices), поэтому
   выключаем восстановление прокрутки и убираем якорь из адреса до того, как страница начнёт строиться. */
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) { /* без истории обойдёмся */ }
try { if (location.hash) history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* адрес не меняем */ }

/* страница вернулась из кэша кнопкой «назад»: прокрутка там сохранилась, сбрасываем её */
window.addEventListener("pageshow", function (e) {
  if (e.persisted) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
});
