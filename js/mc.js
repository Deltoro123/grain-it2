// Grain-it — живой макет ТСД на странице mc.html.
// По кругу показывает три примера сканирования:
// обычный товар, групповая упаковка и код чужой организации (ошибка).

(function () {
  var tsd = document.getElementById('tsd');
  if (!tsd) return;

  // Если человек отключил анимацию в системе — оставляем первый экран как есть.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var kind = document.getElementById('scr-kind');
  var code = document.getElementById('scr-code');
  var list = document.getElementById('scr-checks');
  var note = document.getElementById('scr-note');
  var btn = document.getElementById('scr-btn');

  // Примеры сканирования. Коды выдуманные, только для показа.
  var SCENARIOS = [
    {
      kind: 'Единица товара · КИ',
      code: '0104607012345678215Ab!kQ9',
      checks: [['Статус в ЧЗ', 'В обороте', 'ok'], ['Владелец', 'Совпадает', 'ok'], ['Дата производства', '14.11.2026', 'ok']],
      note: 'Серия подставлена автоматически',
      result: 'ok'
    },
    {
      kind: 'Групповая упаковка · КИГУ',
      code: '0104607012345685215Gz7&pL2',
      checks: [['Статус в ЧЗ', 'В обороте', 'ok'], ['Владелец', 'Совпадает', 'ok'], ['Вложено', '12 кодов', 'ok']],
      note: 'Агрегат раскрыт: 12 кодов подставлены',
      result: 'ok'
    },
    {
      kind: 'Единица товара · КИ',
      code: '0104607012345692215Rt4#mV8',
      checks: [['Статус в ЧЗ', 'В обороте', 'ok'], ['Владелец', 'Другая организация', 'bad'], ['Дата производства', '—', 'skip']],
      note: 'Товар не принят: отложите его и сообщите старшему',
      result: 'err'
    }
  ];

  var STEP = 450;      // пауза между проверками, мс
  var HOLD = 3200;     // сколько держать готовый результат, мс
  var index = 0;
  var timers = [];

  function later(fn, ms) {
    var id = setTimeout(function () {
      timers.splice(timers.indexOf(id), 1); // убираем выполненный таймер из списка
      fn();
    }, ms);
    timers.push(id);
  }
  function stopAll() { timers.forEach(clearTimeout); timers = []; }

  function show(s) {
    // 1. начинаем «сканирование»: всё серое, луч бежит по экрану
    tsd.classList.remove('scanning');
    void tsd.offsetWidth; // перезапуск CSS-анимации луча
    tsd.classList.add('scanning');
    kind.textContent = s.kind;
    code.textContent = '';
    note.className = 'scr-note';
    btn.className = 'scr-btn';
    btn.textContent = 'Проверка…';
    list.innerHTML = '';
    s.checks.forEach(function (c) {
      var li = document.createElement('li');
      li.className = 'wait';
      li.innerHTML = '<i></i>' + c[0] + '<b>…</b>';
      list.appendChild(li);
    });

    // 2. код «считался»
    later(function () { code.textContent = s.code; }, 500);

    // 3. проверки по очереди становятся зелёными или красными
    s.checks.forEach(function (c, i) {
      later(function () {
        var li = list.children[i];
        var state = c[2];
        li.className = state === 'skip' ? '' : state;
        li.querySelector('i').textContent = state === 'ok' ? '✓' : state === 'bad' ? '✕' : '';
        li.querySelector('b').textContent = c[1];
      }, 900 + STEP * i);
    });

    // 4. итог: подсказка и кнопка
    var done = 900 + STEP * s.checks.length;
    later(function () {
      note.textContent = s.note;
      note.className = 'scr-note show' + (s.result === 'err' ? ' err' : '');
      btn.className = 'scr-btn ' + s.result;
      btn.textContent = s.result === 'ok' ? 'Принято ✓' : 'Не принято';
    }, done);

    // 5. следующий пример
    later(function () {
      index = (index + 1) % SCENARIOS.length;
      show(SCENARIOS[index]);
    }, done + HOLD);
  }

  // Анимация идёт, только когда макет виден на экране и вкладка открыта, —
  // так телефон не тратит заряд батареи впустую.
  var started = false, visible = false, running = false;
  function update() {
    var should = visible && !document.hidden;
    if (should === running) return;
    running = should;
    if (!should) { stopAll(); return; }
    if (!started) { started = true; later(function () { index = 1; show(SCENARIOS[1]); }, 2500); }
    else show(SCENARIOS[index]); // продолжаем с того же примера
  }
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      update();
    }).observe(tsd);
  } else {
    visible = true;
    update();
  }
})();
