/* Формы заявки. Одни и те же правила для всех форм с классом .js-form:
   проверка полей, маска телефона, ловушка для ботов, отправка на адрес из config.js.
   Пока formEndpoint пустой, форма ничего не отправляет и сообщает, что это черновик. */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var forms = document.querySelectorAll(".js-form");
  if (!forms.length) return;

  /* ---------- телефон ---------- */

  function formatPhone(raw, isDelete) {
    var digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    /* иностранный номер: после «+» идёт не 7 и не 8, маску не применяем */
    if (raw.trim().charAt(0) === "+" && digits.charAt(0) !== "7" && digits.charAt(0) !== "8") {
      return "+" + digits.slice(0, 15);
    }
    if (digits.charAt(0) === "8") digits = "7" + digits.slice(1);
    if (digits.charAt(0) !== "7") digits = "7" + digits;
    var r = digits.slice(1, 11);
    var out = "+7";
    if (r.length) out += " (" + r.slice(0, 3);
    if (r.length >= 3) out += ")";
    if (r.length > 3) out += " " + r.slice(3, 6);
    if (r.length > 6) out += "-" + r.slice(6, 8);
    if (r.length > 8) out += "-" + r.slice(8, 10);
    if (isDelete) out = out.replace(/[\s\-()]+$/, "");
    return out;
  }

  function phoneIsValid(value) {
    var digits = value.replace(/\D/g, "");
    if (value.trim().charAt(0) === "+" && digits.charAt(0) !== "7") return digits.length >= 8 && digits.length <= 15;
    return digits.length === 11;
  }

  /* ---------- Telegram ---------- */

  function normalizeTelegram(value) {
    var v = value.trim()
      .replace(/^https?:\/\/(www\.)?(t\.me|telegram\.me)\//i, "")
      .replace(/^@/, "")
      .replace(/\/.*$/, "");
    return v ? "@" + v : "";
  }

  function telegramIsValid(value) {
    return /^@[A-Za-z][A-Za-z0-9_]{4,31}$/.test(value);
  }

  /* ---------- ошибки полей ---------- */

  function setError(field, message) {
    if (!field) return;
    var box = field.closest(".field");
    if (!box) return;
    box.classList.toggle("field--error", !!message);
    var err = box.querySelector(".field__error");
    if (err) err.textContent = message || "";
    field.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function status(form, state, text) {
    var el = form.querySelector(".form__status");
    if (!el) return;
    el.setAttribute("data-state", state);
    el.textContent = text;
  }

  /* ---------- сбор данных ---------- */

  function selectedText(select) {
    if (!select || !select.value) return "";
    if (!select.options) return select.value.trim();   /* в окне заявки тариф и макет лежат скрытыми полями */
    return select.options[select.selectedIndex].text.trim();
  }

  function collect(form) {
    var f = form.elements;
    var extras = Array.prototype.map.call(
      form.querySelectorAll('input[name="extras"]:checked'),
      function (el) { return el.value; }
    );
    return {
      form: form.getAttribute("data-form") || "form",
      name: (f.name.value || "").trim(),
      phone: f.phone ? f.phone.value.trim() : "",
      telegram: f.telegram ? normalizeTelegram(f.telegram.value) : "",
      date: f.date ? f.date.value : "",
      maket: f.maket ? selectedText(f.maket) : "",
      tariff: f.tariff ? selectedText(f.tariff) : "",
      extras: extras,
      comment: f.comment ? f.comment.value.trim() : "",
      consent: true,
      consentAt: new Date().toISOString(),
      page: location.pathname
    };
  }

  /* ---------- проверка ---------- */

  function validate(form) {
    var f = form.elements;
    var firstBad = null;
    function bad(el, msg) { setError(el, msg); if (!firstBad) firstBad = el; }

    var name = f.name.value.trim();
    if (name.length < 2) bad(f.name, "Напишите, как к вам обращаться"); else setError(f.name, "");

    var phone = f.phone ? f.phone.value.trim() : "";
    var tg = f.telegram ? normalizeTelegram(f.telegram.value) : "";
    var hasPhone = phone !== "";
    var hasTg = tg !== "";

    if (!hasPhone && !hasTg) {
      bad(f.phone, "Оставьте телефон или Telegram, чтобы мы могли связаться");
      if (f.telegram) setError(f.telegram, "");
    } else {
      if (hasPhone && !phoneIsValid(phone)) bad(f.phone, "Проверьте номер: не хватает цифр"); else setError(f.phone, "");
      if (f.telegram) {
        if (hasTg && !telegramIsValid(tg)) bad(f.telegram, "Ник вида @username, от 5 символов"); else setError(f.telegram, "");
      }
    }

    var consent = f.consent;
    if (!consent.checked) {
      bad(consent, "Нужно согласие на обработку данных");
    } else setError(consent, "");

    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  /* ---------- отправка ---------- */

  function send(form) {
    var data = collect(form);
    var btn = form.querySelector('button[type="submit"]');

    if (!cfg.formEndpoint) {
      status(form, "draft", "Это черновик сайта: заявка пока никуда не отправляется. Поля проверены, ошибок нет.");
      return;
    }

    if (btn) btn.disabled = true;
    status(form, "draft", "Отправляем…");
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;

    fetch(cfg.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "omit",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      form.reset();
      status(form, "ok", "Заявка отправлена. Мы свяжемся с вами.");
    }).catch(function () {
      status(form, "error", "Не получилось отправить. Попробуйте ещё раз или напишите нам в Telegram.");
    }).then(function () {
      if (timer) clearTimeout(timer);
      if (btn) btn.disabled = false;
    });
  }

  /* ---------- подключение к формам ---------- */

  forms.forEach(function (form) {
    form.setAttribute("novalidate", "");

    var phone = form.elements.phone;
    if (phone) {
      phone.addEventListener("input", function (e) {
        var del = e.inputType && e.inputType.indexOf("delete") === 0;
        phone.value = formatPhone(phone.value, del);
      });
    }

    var date = form.elements.date;
    if (date) {
      var d = new Date();
      date.min = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }

    form.addEventListener("input", function (e) {
      if (e.target.closest(".field--error")) setError(e.target, "");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      /* ловушка для ботов: люди это поле не видят и не заполняют */
      if (form.elements.website && form.elements.website.value) {
        status(form, "ok", "Заявка отправлена. Мы свяжемся с вами.");
        return;
      }
      if (validate(form)) send(form);
    });
  });
})();
