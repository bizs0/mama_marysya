// Страница меню: разделы, категории, поиск, карточки блюд
(function () {
  'use strict';
  var D = window.SITE_DATA;
  // статистика (js/stats.js); если файла нет — события просто никуда не уходят
  var MM = window.MMStats || { send: function () {} };

  // «Новый год» — сезонный раздел (1 ноября — 31 января): флаг ставит main.js.
  // Вне сезона вкладка не показывается, а из поиска блюда раздела убираются.
  function nyOn() { return window.NY_MENU_ACTIVE !== false; }
  function visibleGroups() {
    return nyOn() ? D.groups : D.groups.filter(function (g) { return g.id !== 'ny'; });
  }
  function groupOk(id) {
    return visibleGroups().some(function (g) { return g.id === id; });
  }

  var _hash = location.hash.replace(/^#/, '');
  var state = {
    group: groupOk(_hash) ? _hash : 'furshet',
    cat: 'all',
    q: ''
  };

  var tabsBox = document.getElementById('groupTabs');
  var chipsBox = document.getElementById('catChips');
  var root = document.getElementById('menuRoot');
  var searchInput = document.getElementById('menuSearch');
  var searchClear = document.getElementById('searchClear');
  var nyHeroBox = document.getElementById('nyHero');
  var nySubBox = document.getElementById('nySub');
  var heroTitle = document.querySelector('.menu-hero h1');

  function icon(name, cls) {
    return '<svg class="' + (cls || 'ic') + '" aria-hidden="true"><use href="assets/icons.svg#i-' + name + '"/></svg>';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtPrice(p) { return (p % 1 === 0) ? String(p) : p.toFixed(2); }

  // доступ к корзине из main.js (существует после загрузки data+main)
  var qtyOf = function (id) {
    try { return window.CartAPI ? window.CartAPI.qty(id) : 0; } catch (e) { return 0; }
  };

  // ---------- вкладки разделов ----------
  var GROUP_ICONS = { 'furshet': 'chef-hat', 'pf': 'cooking-pot', 'ny': 'snowflake' };

  function renderTabs() {
    tabsBox.innerHTML = visibleGroups().map(function (g) {
      var ic = GROUP_ICONS[g.id] || 'chef-hat';
      var count = D.dishes.filter(function (d) { return catById(d.categoryId).group === g.id; }).length;
      return '<button class="tab' + (state.group === g.id && !state.q ? ' on' : '') + '" data-group="' + g.id + '">' +
        icon(ic) + esc(g.name) + ' · ' + count + '</button>';
    }).join('');
  }

  function catById(id) {
    return D.categories.find(function (c) { return c.id === id; }) || { group: 'furshet', name: '' };
  }
  function groupName(id) {
    var g = D.groups.filter(function (x) { return x.id === id; })[0];
    return g ? g.name : id;
  }

  // ---------- чипсы категорий ----------
  function renderChips() {
    var cats = D.categories.filter(function (c) { return c.group === state.group; });
    var html = '<button class="chip' + (state.cat === 'all' ? ' on' : '') + '" data-cat="all">Все</button>';
    html += cats.map(function (c) {
      return '<button class="chip' + (state.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '">' + esc(c.name) + '</button>';
    }).join('');
    chipsBox.innerHTML = html;
  }

  // ---------- карточка блюда ----------
  function dishCard(d) {
    var qty = qtyOf(d.id);
    var actions;
    if (qty > 0) {
      actions = '<div class="stepper on">' +
        '<button data-dec="' + d.id + '" aria-label="Уменьшить">' + icon('minus') + '</button>' +
        '<span class="stepper-val">' + qty + '</span>' +
        '<button data-inc="' + d.id + '" aria-label="Увеличить">' + icon('plus') + '</button>' +
      '</div>';
    } else {
      actions = '<button class="add-btn" data-add="' + d.id + '">' + icon('plus') + 'В корзину</button>';
    }
    return '<article class="dish" data-dish="' + d.id + '">' +
      '<div class="dish-media">' +
        (d.image
          ? '<img src="' + esc(d.image) + '" alt="' + esc(d.name) + '" loading="lazy" decoding="async" onerror="this.remove()">'
          : '') +
        '<div class="dish-ph">' + icon('utensils-crossed') + '</div>' +
      '</div>' +
      '<div class="dish-body">' +
        '<h3 class="dish-name">' + esc(d.name) + '</h3>' +
        '<div class="dish-bottom">' +
          (d.ingredients
            ? '<button class="dish-more">Состав ' + icon('chevron-down') + '</button>' +
              '<div class="dish-ingr">' + esc(d.ingredients) + '</div>'
            : '') +
          '<div class="dish-meta">' +
            '<span class="dish-weight">' + esc(d.weight || '') + '</span>' +
            '<span class="dish-price">' + fmtPrice(d.price) + ' руб.</span>' +
          '</div>' +
          '<div class="dish-actions" data-actions="' + d.id + '">' + actions + '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  // ---------- визитка раздела «Новый год» ----------
  function nyDishes() {
    return D.dishes.filter(function (d) { return catById(d.categoryId).group === 'ny'; });
  }
  function pluralPos(n) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return 'позиция';
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'позиции';
    return 'позиций';
  }
  function renderNyHero() {
    var all = nyDishes();
    if (!all.length) { nyHeroBox.hidden = true; return; }
    var min = Math.min.apply(null, all.map(function (d) { return d.price; }));
    nySubBox.textContent = 'Соберём новогодний стол: ' + all.length + ' ' +
      pluralPos(all.length) + ' — готовые блюда, наборы и полуфабрикаты. От ' +
      fmtPrice(min) + ' руб.';
    startNyCover(all);
  }

  // обложка визитки: кроссфейд блюд каждые 3 секунды.
  // Фото и названия — только из DATA; при prefers-reduced-motion не вращаем.
  function startNyCover(all) {
    var wrap = nyHeroBox.querySelector('.ny-cover');
    if (!wrap || wrap.dataset.rotator) return;
    var dishes = all.filter(function (d) { return d.image; });
    if (dishes.length < 2) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    wrap.dataset.rotator = '1';

    var layers = [wrap.querySelector('img')];
    var active = 0;
    var initial = layers[0] ? layers[0].getAttribute('src') : '';
    var cur = 0;
    for (var i = 0; i < dishes.length; i++) {
      if (dishes[i].image === initial) { cur = i; break; }
    }
    var show = document.createElement('img');
    show.className = 'ny-cover-img';
    show.decoding = 'async';
    wrap.appendChild(show);
    layers.push(show);

    var tick = function () {
      // не тратим трафик, когда блок не виден или вкладка в фоне
      if (nyHeroBox.hidden || document.hidden) return;
      cur = (cur + 1) % dishes.length;
      var d = dishes[cur];
      var img = layers[1 - active];
      img.onload = function () {
        img.alt = d.name + ' — новогоднее меню';
        img.classList.add('on');
        layers[active].classList.remove('on');
        active = 1 - active;
      };
      img.onerror = function () { tick(); };
      img.src = d.image;
    };
    setInterval(tick, 3000);
  }

  // «Смотреть меню и цены» — плавный скролл к списку (с учётом шапки и панели)
  document.getElementById('nyCta').addEventListener('click', function (e) {
    e.preventDefault();
    MM.send({ 'новый год': { '«Смотреть меню и цены»': 'нажали' } });
    var list = document.getElementById('menuRoot');
    window.scrollTo({
      top: list.getBoundingClientRect().top + window.scrollY - 130,
      behavior: 'smooth'
    });
  });

  // мини-бридж: попап «позвонить или написать» (кнопка и опция под пунктами)
  var nyContacts = document.getElementById('nyContacts');
  if (nyContacts) {
    document.getElementById('nyBridge').addEventListener('click', function () {
      MM.send({ 'новый год': { 'открыли контакты': 'кнопка «Позвонить или написать»' } });
      nyContacts.showModal();
    });
    document.getElementById('nyAltContact').addEventListener('click', function () {
      MM.send({ 'новый год': { 'открыли контакты': '«Или просто напишите»' } });
      nyContacts.showModal();
    });
    document.getElementById('nyContactsClose').addEventListener('click', function () {
      nyContacts.close();
    });
    // клик по подложке тоже закрывает
    nyContacts.addEventListener('click', function (e) {
      if (e.target === nyContacts) nyContacts.close();
    });
  }

  // ---------- секции и рендер ----------
  function render() {
    // фоновая картинка и визитка — только когда открыт раздел «Новый год»
    var nyVisible = nyOn() && state.group === 'ny';
    document.body.classList.toggle('ny-bg', nyVisible);
    nyHeroBox.hidden = !nyVisible;
    heroTitle.textContent = nyVisible ? 'Новогоднее меню' : 'Меню';
    if (nyVisible && !nySubBox.textContent) renderNyHero();

    renderTabs();
    renderChips();

    var dishes = D.dishes.slice();
    var note = '';
    var cats;

    if (state.q) {
      dishes = dishes.filter(function (d) {
        return (d.name + ' ' + (d.ingredients || '')).toLowerCase().indexOf(state.q) !== -1;
      });
      if (!nyOn()) {
        dishes = dishes.filter(function (d) { return catById(d.categoryId).group !== 'ny'; });
      }
      cats = D.categories.filter(function (c) {
        return dishes.some(function (d) { return d.categoryId === c.id; });
      });
      note = dishes.length
        ? 'Нашлось позиций: ' + dishes.length + ' — по всему меню'
        : '';
    } else {
      cats = D.categories.filter(function (c) {
        return c.group === state.group && (state.cat === 'all' || state.cat === c.id);
      });
    }

    var html = note ? '<div class="menu-results-note">' + esc(note) + '</div>' : '';

    if (!dishes.length || !cats.length) {
      html = '<div class="menu-empty">' + icon('search') +
        '<p>По запросу ничего не нашлось.<br>Попробуйте короче — например, «сырники» или «канапе».</p></div>';
    } else {
      html += cats.map(function (c) {
        var items = dishes.filter(function (d) { return d.categoryId === c.id; });
        if (!items.length) return '';
        return '<section class="cat-section" id="' + c.id + '">' +
          '<div class="cat-head"><h2>' + esc(c.name) + '</h2><span class="cat-count">' + items.length + ' поз.</span></div>' +
          '<div class="dishes-grid">' + items.map(dishCard).join('') + '</div>' +
        '</section>';
      }).join('');
    }
    root.innerHTML = html;
  }

  // обновление кнопок на карточках при изменении корзины (без перерисовки всего)
  window.CartUIRefresh = function () {
    root.querySelectorAll('[data-actions]').forEach(function (box) {
      var id = +box.dataset.actions;
      var qty = qtyOf(id);
      if (qty > 0) {
        box.innerHTML = '<div class="stepper on">' +
          '<button data-dec="' + id + '" aria-label="Уменьшить">' + icon('minus') + '</button>' +
          '<span class="stepper-val">' + qty + '</span>' +
          '<button data-inc="' + id + '" aria-label="Увеличить">' + icon('plus') + '</button>' +
        '</div>';
      } else {
        box.innerHTML = '<button class="add-btn" data-add="' + id + '">' + icon('plus') + 'В корзину</button>';
      }
    });
  };

  // прокрутка строки категорий так, чтобы активный чипс оказался по центру
  function centerActiveChip() {
    var active = chipsBox.querySelector('.chip.on');
    if (!active) return;
    var br = active.getBoundingClientRect();
    var cbr = chipsBox.getBoundingClientRect();
    var target = chipsBox.scrollLeft + (br.left + br.width / 2) - (cbr.left + chipsBox.clientWidth / 2);
    chipsBox.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }

  // ---------- события ----------
  tabsBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-group]');
    if (!b) return;
    state.group = b.dataset.group;
    MM.send({ 'раздел': { 'открыли': groupName(state.group) } });
    state.cat = 'all';
    state.q = '';
    searchInput.value = '';
    searchClear.classList.remove('on');
    history.replaceState(null, '', '#' + state.group);
    render();
    chipsBox.scrollTo({ left: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  });

  chipsBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.dataset.cat;
    if (state.cat !== 'all') {
      MM.send({ 'категория': { 'открыли': groupName(state.group) + ' / ' + catById(state.cat).name } });
    }
    render();
    centerActiveChip();
    var target = document.getElementById(state.cat);
    if (target) {
      var top = target.getBoundingClientRect().top + window.scrollY - 130;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  });

  // запрос в статистику отправляем один раз — когда посетитель перестал печатать
  var searchTimer = null;
  function trackSearch() {
    if (!state.q) return;
    var q = state.q;
    var found = D.dishes.some(function (d) {
      return (d.name + ' ' + (d.ingredients || '')).toLowerCase().indexOf(q) !== -1;
    });
    var ev = {};
    ev[found ? 'нашлось' : 'не нашлось'] = q.slice(0, 100);
    MM.send({ 'поиск': ev });
  }

  searchInput.addEventListener('input', function () {
    state.q = searchInput.value.trim().toLowerCase();
    searchClear.classList.toggle('on', !!searchInput.value);
    render();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(trackSearch, 800);
  });
  searchClear.addEventListener('click', function () {
    clearTimeout(searchTimer);
    searchInput.value = '';
    state.q = '';
    searchClear.classList.remove('on');
    render();
    searchInput.focus();
  });

  // кнопка «Новогоднее меню» в шапке меняет хэш без перезагрузки страницы —
  // поэтому переключаем раздел и сами по hashchange
  window.addEventListener('hashchange', function () {
    var g = location.hash.replace(/^#/, '');
    if (!g || g === state.group || !groupOk(g)) return;
    state.group = g;
    MM.send({ 'раздел': { 'открыли': groupName(g) } });
    state.cat = 'all';
    state.q = '';
    searchInput.value = '';
    searchClear.classList.remove('on');
    render();
    chipsBox.scrollTo({ left: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  });

  // разворачивание состава
  root.addEventListener('click', function (e) {
    var more = e.target.closest('.dish-more');
    if (!more) return;
    var ingr = more.parentElement.querySelector('.dish-ingr');
    var open = ingr.classList.toggle('open');
    more.classList.toggle('open', open);
    if (open) {
      var dish = more.closest('[data-dish]');
      MM.send({ 'состав': { 'открыли': dish ? dish.querySelector('.dish-name').textContent : '' } });
    }
    more.firstChild.textContent = open ? 'Скрыть ' : 'Состав ';
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  render();
  // в несезон по прямой ссылке #ny показываем обычное меню и чистим хэш
  if (location.hash === '#ny' && !nyOn()) history.replaceState(null, '', '#furshet');
})();
