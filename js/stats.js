// ============================================================
// СТАТИСТИКА: счётчик Яндекс.Метрики и отправка событий сайта.
//
// Просмотры страниц Метрика считает сама. Действия посетителей
// (разделы меню, поиск, корзина, заказ, клики по контактам)
// отправляют main.js, menu.js и home.js через window.MMStats —
// словарь событий в конце файла. В кабинете Метрики они видны
// в отчёте «Отчёты → Содержание → Параметры событий».
//
// Как отключить статистику: удалите строку <script src="js/stats.js…">
// из index.html и menu.html — остальной код сайта этого не заметит.
// ============================================================
(function () {
  'use strict';

  var COUNTER_ID = 114805942;

  // локальный предпросмотр (start-server.bat, файл с диска, телефон в локальной сети)
  // в статистику не отправляем — иначе тестовые визиты смешаются с реальными
  var host = location.hostname;
  var local = !host || host === 'localhost' ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);

  if (!local) {
    // код счётчика Яндекс.Метрики.
    // ВАЖНО: без параметра ssr (он приходит в коде из кабинета Метрики, но на
    // статическом сайте без серверного рендера тег с ним молча не создаёт
    // счётчик — проверено локальным стендом с настоящим tag.js).
    // ecommerce/referrer/url тоже опущены: не используются, набор проверен.
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) { if (document.scripts[j].src === r) { return; } }
      k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a);
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
    ym(COUNTER_ID, 'init', {
      webvisor: true, clickmap: true,
      accurateTrackBounce: true, trackLinks: true
    });
  }

  var on = typeof ym === 'function';

  function send(obj) { try { if (on) ym(COUNTER_ID, 'params', obj); } catch (e) {} }
  // цель, созданная в кабинете Метрики (Настройки → Цели). Сейчас одна — ORDER: нажали «Заказать»
  function goal(name) { try { if (on) ym(COUNTER_ID, 'reachGoal', name); } catch (e) {} }

  function page() { return /menu\.html$/i.test(location.pathname) ? 'Меню' : 'Главная'; }

  // где на странице кликнули — для отчёта по кликам на контакты
  function placeOf(el) {
    var places = [
      ['.ny-contacts', 'новогодний попап'],
      ['header', 'шапка'],
      ['footer', 'подвал'],
      ['.contacts-grid', 'блок контактов'],
      ['.menu-hero', 'верх страницы меню'],
      ['.hero', 'первый экран']
    ];
    for (var i = 0; i < places.length; i++) {
      if (el.closest(places[i][0])) return places[i][1];
    }
    return 'другое место';
  }

  window.MMStats = { on: on, send: send, goal: goal, page: page, placeOf: placeOf };

  /* ---------- словарь событий (ключи — как они выглядят в отчёте) ----------
     раздел     → открыли: название раздела
     категория  → открыли: «раздел / категория»
     поиск      → нашлось | не нашлось: запрос
     состав     → открыли: название блюда
     корзина    → добавили | убрали: блюдо;  открыли | очистили: страница
     заказ      → нажали «Заказать»: страница; сумма и количество — числа;
                  состав корзины: «Блюдо x2, …»  (плюс цель ORDER)
     связь      → телефон | telegram | instagram: «страница / место»
     новый год  → кнопка в шапке, открыли контакты, «Смотреть меню и цены»
     вопрос     → открыли: текст вопроса (FAQ на главной)
     отзывы     → листнули: вперёд | назад
     --------------------------------------------------------------------------- */
})();
