// Grain-it — меню на телефоне, проверка формы с подсказками и отправка заявки на почту

// ===== НАСТРОЙКА ПОЧТЫ =====
// Заявки отправляет бесплатный сервис FormSubmit (https://formsubmit.co).
// После первой заявки на адрес LEAD_EMAIL придёт письмо «Activate Form» —
// нажмите в нём кнопку активации, и дальше заявки будут приходить сразу.
//
// ТЕСТОВЫЙ РЕЖИМ (TEST_MODE = true):
//  • все заявки из формы уходят только на TEST_EMAIL, на COMPANY_EMAIL — ничего;
//  • тема письма начинается с [ТЕСТ];
//  • посетитель этого не видит: на страницах показана обычная почта компании.
// Когда сайт будет готов, поставьте TEST_MODE = false — тогда заявки
// пойдут на COMPANY_EMAIL (его тоже нужно будет один раз активировать).
var TEST_MODE = true;
var TEST_EMAIL = 'denis-makarov-2003@inbox.ru';
var COMPANY_EMAIL = 'a1@grain-it.ru';
var LEAD_EMAIL = TEST_MODE ? TEST_EMAIL : COMPANY_EMAIL;

(function () {
  // ---------- меню на телефоне ----------
  var top = document.getElementById('top');
  var burger = document.getElementById('burger');
  var burgerPath = burger.querySelector('path');
  var nav = document.getElementById('nav');
  var ICON_MENU = 'M4 7h16M4 12h16M4 17h16';
  var ICON_CLOSE = 'M6 6l12 12M18 6L6 18';

  function setMenu(open) {
    top.classList.toggle('open', open);
    document.documentElement.classList.toggle('menu-open', open); // страница под меню не прокручивается
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    burgerPath.setAttribute('d', open ? ICON_CLOSE : ICON_MENU);
  }
  burger.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
  document.querySelectorAll('.nav a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  // нажатие мимо меню, клавиша Esc или поворот экрана в широкий режим закрывают меню
  document.addEventListener('click', function (e) {
    // нажатие по затемнению, шапке или странице — всё, кроме самого меню и кнопки ☰
    if (top.classList.contains('open') && !nav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });
  // старые iPhone (iOS 15) не запрещают прокрутку через overflow:hidden —
  // поэтому, пока меню открыто, гасим «протягивание» пальцем по странице вне меню
  document.addEventListener('touchmove', function (e) {
    if (top.classList.contains('open') && !nav.contains(e.target)) e.preventDefault();
  }, { passive: false });

  // ---------- форма заявки: элементы ----------
  var form = document.getElementById('lead');
  var msg = document.getElementById('form-msg');
  var button = form.querySelector('button[type="submit"]');
  var buttonText = button.innerHTML;
  var fName = document.getElementById('f-name');
  var fContact = document.getElementById('f-phone');
  var fTopic = document.getElementById('f-topic');
  var fMsg = document.getElementById('f-msg');
  var fAgree = document.getElementById('f-agree');
  var counter = document.getElementById('c-msg');

  // «Далее» на клавиатуре телефона переходит к следующему полю, а не отправляет форму
  fName.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fContact.focus(); } });
  fContact.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fTopic.focus(); } });
  var MAX_MSG = 1000;

  // ---------- типовые сообщения об ошибках ----------
  var TEXT = {
    nameEmpty:     'Укажите имя, чтобы мы знали, как к вам обращаться.',
    nameShort:     'Имя слишком короткое. Напишите хотя бы 2 буквы.',
    nameDigits:    'В имени не должно быть цифр. Например: Иван или Анна Петрова.',
    nameSymbols:   'Используйте только буквы, пробел и дефис. Например: Анна-Мария.',
    nameIsEmail:   'Похоже, в поле «Имя» указан e-mail.',
    nameIsPhone:   'Похоже, в поле «Имя» указан телефон.',
    nameJunk:      'Похоже, это не имя. Напишите, как к вам обращаться: например, Иван.',
    nameMixed:     'В имени смешаны русские и латинские буквы — проверьте раскладку.',
    contactEmpty:  'Укажите телефон или e-mail, чтобы мы могли ответить.',
    contactMixed:  'Введите телефон (+7 900 000-00-00) или e-mail (name@mail.ru).',
    phoneShort:    function (n) { return 'В номере не хватает цифр: введено ' + n + ' из 11. Пример: +7 900 123-45-67.'; },
    phoneLong:     function (n) { return 'В номере лишние цифры: введено ' + n + ', а нужно 11. Пример: +7 900 123-45-67.'; },
    phoneCountry:  'Номер должен начинаться с +7 или 8. Пример: +7 900 123-45-67.',
    phoneCity:     'Похоже, это городской номер без кода. Добавьте код города, например: +7 343 227-16-27.',
    phoneCode:     'После +7 код не может начинаться с 0 или 1. Проверьте номер.',
    phoneFake:     'Похоже, номер набран для проверки. Укажите настоящий номер, чтобы мы смогли перезвонить.',
    emailNoAt:     'В адресе почты не хватает символа @. Пример: name@mail.ru.',
    emailSpaces:   'В адресе почты не должно быть пробелов.',
    emailCyr:      'Адрес почты пишется латиницей. Проверьте раскладку клавиатуры.',
    emailNoDomain: 'После @ укажите почтовый сервис. Пример: name@mail.ru.',
    emailNoZone:   'Похоже, адрес не дописан: не хватает окончания вроде .ru или .com.',
    emailBad:      'Проверьте адрес почты. Пример: name@mail.ru.',
    emailTwoAt:    'В адресе два символа @ — оставьте один. Пример: name@mail.ru.',
    emailNoUser:   'Перед @ укажите имя ящика. Пример: name@mail.ru.',
    emailDots:     'Точка не может стоять в начале, в конце имени ящика или две подряд.',
    emailComma:    function (s) { return 'Вместо запятой нужна точка: ' + s; },
    emailTypo:     function (s) { return 'Возможно, вы имели в виду ' + s + '?'; },
    msgLong:       'Комментарий слишком длинный: сократите до ' + MAX_MSG + ' символов.',
    msgNeeded:     'Опишите задачу хотя бы парой слов, чтобы мы передали её нужному отделу.',
    offline:       'Нет интернета. Проверьте подключение и отправьте заявку ещё раз.',
    duplicate:     'Эта заявка уже отправлена. Если хотите что-то добавить — измените комментарий.',
    agree:         'Без согласия на обработку данных мы не можем принять заявку. Отметьте галочку.',
    summary:       function (n) { return n === 1 ? 'Исправьте поле, отмеченное красным.' : 'Исправьте поля, отмеченные красным (' + n + ').'; }
  };

  // частые опечатки в почтовых доменах
  var DOMAIN_FIX = {
    'mail.r': 'mail.ru', 'mail.ri': 'mail.ru', 'mail.ry': 'mail.ru', 'mail.u': 'mail.ru', 'mal.ru': 'mail.ru', 'mial.ru': 'mail.ru', 'maill.ru': 'mail.ru', 'mail.com': 'mail.ru',
    'inbox.r': 'inbox.ru', 'inbx.ru': 'inbox.ru', 'inboks.ru': 'inbox.ru', 'imbox.ru': 'inbox.ru',
    'yandex.r': 'yandex.ru', 'yandex.com.ru': 'yandex.ru', 'yandx.ru': 'yandex.ru', 'yndex.ru': 'yandex.ru', 'yadex.ru': 'yandex.ru', 'ya.r': 'ya.ru',
    'gmail.ru': 'gmail.com', 'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmeil.com': 'gmail.com', 'gamil.com': 'gmail.com',
    'bk.r': 'bk.ru', 'list.r': 'list.ru', 'rambler.r': 'rambler.ru', 'rambel.ru': 'rambler.ru', 'ramler.ru': 'rambler.ru'
  };
  // «name@mail» без окончания
  var DOMAIN_ZONE = { mail: 'mail.ru', inbox: 'inbox.ru', yandex: 'yandex.ru', ya: 'ya.ru', gmail: 'gmail.com', bk: 'bk.ru', list: 'list.ru', rambler: 'rambler.ru' };

  // примеры комментариев под каждую тему
  var EXAMPLES = {
    'Разработка или доработка 1С': ['Нужен отчёт по продажам в 1С:УТ', 'Доработать печатную форму счёта'],
    'Интеграция систем и обмены': ['Настроить обмен 1С с сайтом', 'Не выгружаются заказы в 1С'],
    'Автоматизация склада и маркировка': ['Склад 2000 м², работаем с «Честным знаком»', 'Ошибки при приёмке маркированного товара'],
    'Мобильный клиент WMS': ['Хотим внедрить на склад с AXELOT WMS X5', '10 ТСД, нужна приёмка и отгрузка'],
    'Системное администрирование': ['15 компьютеров, нет своего админа', 'Не работает VPN у удалённых сотрудников'],
    'Абонентское обслуживание': ['Интересует тариф «Бизнес», 25 рабочих мест', 'Сравнить тарифы для офиса на 8 человек'],
    'Перенос серверов в облако': ['Перенести сервер 1С и файлы в облако', 'Сервер старый, хотим отказаться от него'],
    'Бесплатный аудит ИТ-инфраструктуры': ['Офис на 20 человек, удобно в будни после 10:00'],
    'Не знаю, к какому отделу': ['Медленно работает 1С', 'Хотим навести порядок в ИТ']
  };

  // то, что часто вводят вместо имени
  var JUNK_NAMES = ['test', 'тест', 'testtest', 'asdf', 'qwerty', 'qwe', 'йцукен', 'фыва', 'фывап', 'abc', 'абв', 'name', 'имя', 'нет', 'no', 'xxx', 'хз', 'аноним', 'anonymous'];

  // латинские буквы, похожие на русские: «Ивaн» -> «Иван»
  var LOOKALIKE = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', h: 'н', b: 'в',
                    A: 'А', E: 'Е', O: 'О', P: 'Р', C: 'С', X: 'Х', Y: 'У', K: 'К', M: 'М', T: 'Т', H: 'Н', B: 'В' };
  function toCyrillic(v) {
    var out = v.replace(/[A-Za-z]/g, function (ch) { return LOOKALIKE[ch] || '?'; });
    return out.indexOf('?') === -1 ? out : null; // если есть буква без пары — исправить нельзя
  }

  // ---------- вспомогательные функции ----------
  function fieldOf(el) { return el.closest('.field'); }

  function setState(el, state, text, fix) {
    var field = fieldOf(el);
    var hint = field.querySelector('.hint');
    field.classList.remove('invalid', 'valid', 'warn');
    if (state) field.classList.add(state);
    el.setAttribute('aria-invalid', state === 'invalid' ? 'true' : 'false');
    hint.textContent = text || '';
    if (fix) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fix';
      b.textContent = fix.label;
      // mousedown без фокуса: иначе поле теряет фокус, подсказка перерисовывается и кнопка не нажимается
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', fix.run);
      hint.appendChild(b);
    }
  }

  function shake(el) {
    var field = fieldOf(el);
    field.classList.remove('shake');
    void field.offsetWidth; // перезапуск анимации
    field.classList.add('shake');
  }

  function digitsOf(s) { return s.replace(/\D/g, ''); }

  // 79001234567 -> +7 (900) 123-45-67
  function formatPhone(d) {
    return '+7 (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9, 11);
  }

  // ---------- проверка имени ----------
  function checkName(live) {
    var v = fName.value.trim().replace(/\s+/g, ' ').replace(/ ?- ?/g, '-'); // «Анна - Мария» -> «Анна-Мария»
    if (!v) { if (!live) setState(fName, 'invalid', TEXT.nameEmpty); else setState(fName, null); return false; }

    if (v.indexOf('@') !== -1) {
      setState(fName, 'invalid', TEXT.nameIsEmail, { label: 'Перенести в «Телефон или e-mail»', run: function () { moveToContact(v); } });
      return false;
    }
    if (digitsOf(v).length >= 6) {
      setState(fName, 'invalid', TEXT.nameIsPhone, { label: 'Перенести в «Телефон или e-mail»', run: function () { moveToContact(v); } });
      return false;
    }
    if (/\d/.test(v)) { setState(fName, 'invalid', TEXT.nameDigits); return false; }
    // слово с русскими и латинскими буквами вперемешку: «Ивaн» (a — латинская)
    var mixed = v.split(/[\s-]+/).some(function (w) { return /[A-Za-z]/.test(w) && /[А-Яа-яЁё]/.test(w); });
    if (mixed) {
      var ru = toCyrillic(v);
      setState(fName, 'invalid', TEXT.nameMixed, ru ? { label: 'Исправить на «' + ru + '»', run: function () { fName.value = ru; checkName(false); fName.focus(); } } : null);
      return false;
    }
    // «test», «asdf», «йцукен», «ааа» — не имя
    var flat = v.toLowerCase().replace(/[\s'-]/g, '');
    if (!live && (JUNK_NAMES.indexOf(flat) !== -1 || /^(.)\1+$/.test(flat))) { setState(fName, 'invalid', TEXT.nameJunk); return false; }
    if (!/^[A-Za-zА-Яа-яЁё\s'’-]+$/.test(v)) { setState(fName, 'invalid', TEXT.nameSymbols); return false; }
    // «-Иван», «Иван-», «Анна--Мария»: дефис и апостроф только между буквами
    if (!live && /^['’-]|['’-]$|['’ -]['’ -]/.test(v)) { setState(fName, 'invalid', TEXT.nameSymbols); return false; }
    if (v.replace(/[\s'-]/g, '').length < 2) { setState(fName, 'invalid', TEXT.nameShort); return false; }

    if (!live) {
      // «иван петров» и «ИВАН ПЕТРОВ» -> «Иван Петров»
      // если слово набрано целиком строчными или целиком заглавными — делаем «Иван»;
      // смешанный регистр («д'Артаньян», «МакКуин») оставляем как ввёл человек
      fName.value = v.split(' ').map(function (w) {
        return w.split('-').map(function (p) {
          var flatCase = p === p.toLowerCase() || p === p.toUpperCase();
          return p.charAt(0).toUpperCase() + (flatCase ? p.slice(1).toLowerCase() : p.slice(1));
        }).join('-');
      }).join(' ');
    }
    setState(fName, 'valid');
    return true;
  }

  function moveToContact(v) {
    fContact.value = v;
    fName.value = '';
    setState(fName, 'invalid', TEXT.nameEmpty);
    checkContact(false);
    fName.focus();
  }

  // ---------- проверка телефона или e-mail ----------
  function checkContact(live) {
    var v = fContact.value.trim();
    if (!v) { if (!live) setState(fContact, 'invalid', TEXT.contactEmpty); else setState(fContact, null); return false; }

    var looksEmail = v.indexOf('@') !== -1 || /[a-z]{3,}/i.test(v.replace(/\s/g, ''));
    return looksEmail ? checkEmail(v, live) : checkPhone(v, live);
  }

  function checkPhone(v, live) {
    if (/[A-Za-zА-Яа-яЁё]/.test(v)) {
      if (live) { setState(fContact, null); return false; } // возможно, человек только начал печатать почту
      setState(fContact, 'invalid', TEXT.contactMixed); return false;
    }
    var d = digitsOf(v);
    if (d.length === 10 && /^[349]/.test(d)) d = '7' + d;             // 9001234567 или 3432271627 (без +7)
    if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);  // 89001234567
    if (live && d.length < 11) { setState(fContact, null); return false; }
    if (d.length >= 5 && d.length <= 7) { setState(fContact, 'invalid', TEXT.phoneCity); return false; }
    if (d.length < 11) { setState(fContact, 'invalid', TEXT.phoneShort(d.length)); return false; }
    if (d.length > 11) { setState(fContact, 'invalid', TEXT.phoneLong(d.length)); return false; }
    if (d.charAt(0) !== '7') { setState(fContact, 'invalid', TEXT.phoneCountry); return false; }
    // 7 000 000-00-00, 7 999 999-99-99, 7 123 456-78-90
    if (/^7(\d)\1{9}$/.test(d) || /^7(\d)\1{2}0{7}$/.test(d) || d === '71234567890') { setState(fContact, 'invalid', TEXT.phoneFake); return false; }
    if (d.charAt(1) === '0' || d.charAt(1) === '1') { setState(fContact, 'invalid', TEXT.phoneCode); return false; }
    if (!live) fContact.value = formatPhone(d);
    setState(fContact, 'valid');
    return true;
  }

  function checkEmail(v, live) {
    if (/\s/.test(v)) { setState(fContact, 'invalid', TEXT.emailSpaces); return false; }
    if (/[А-Яа-яЁё]/.test(v)) { setState(fContact, 'invalid', TEXT.emailCyr); return false; }
    // name@mail,ru -> name@mail.ru
    if (v.indexOf(',') !== -1) {
      var dotted = v.replace(/,/g, '.');
      setState(fContact, live ? 'warn' : 'invalid', TEXT.emailComma(dotted), {
        label: 'Исправить', run: function () { fContact.value = dotted; checkContact(false); fContact.focus(); }
      });
      return false;
    }
    if (v.indexOf('@') === -1) { if (live) { setState(fContact, null); return false; } setState(fContact, 'invalid', TEXT.emailNoAt); return false; }

    var parts = v.toLowerCase().split('@');
    if (parts.length > 2) { setState(fContact, 'invalid', TEXT.emailTwoAt); return false; }
    if (!parts[0]) { setState(fContact, 'invalid', TEXT.emailNoUser); return false; }
    var user = parts[0], domain = parts[1].replace(/\.+$/, '');
    if (/^\.|\.$|\.\./.test(user)) { setState(fContact, 'invalid', TEXT.emailDots); return false; }
    if (!domain || domain.charAt(0) === '.') { if (live) { setState(fContact, null); return false; } setState(fContact, 'invalid', TEXT.emailNoDomain); return false; }

    var fixed = DOMAIN_FIX[domain] || (domain.indexOf('.') === -1 && DOMAIN_ZONE[domain]);
    if (fixed) {
      var suggestion = user + '@' + fixed;
      setState(fContact, live ? 'warn' : 'invalid', TEXT.emailTypo(suggestion), {
        label: 'Исправить', run: function () { fContact.value = suggestion; checkContact(false); fContact.focus(); }
      });
      return false;
    }
    if (domain.indexOf('.') === -1) { if (live) { setState(fContact, null); return false; } setState(fContact, 'invalid', TEXT.emailNoZone); return false; }
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(user + '@' + domain) || /\.\./.test(v)) {
      if (live) { setState(fContact, null); return false; }
      setState(fContact, 'invalid', TEXT.emailBad); return false;
    }
    if (!live) fContact.value = user + '@' + domain;
    setState(fContact, 'valid');
    return true;
  }

  // ---------- комментарий ----------
  function needsComment() { return fTopic.value === 'Не знаю, к какому отделу'; }

  function checkMsg(live) {
    var len = fMsg.value.length;
    counter.textContent = len + ' / ' + MAX_MSG;
    counter.classList.toggle('near', len > MAX_MSG * 0.9);
    if (len > MAX_MSG) { setState(fMsg, 'invalid', TEXT.msgLong); return false; }
    if (!live && needsComment() && fMsg.value.trim().length < 5) { setState(fMsg, 'invalid', TEXT.msgNeeded); return false; }
    setState(fMsg, null);
    return true;
  }

  // примеры комментариев: меняются вместе с темой
  var exList = document.createElement('div');
  exList.className = 'ex-list';
  fMsg.insertAdjacentElement('afterend', exList);
  var pagePlaceholder = fMsg.placeholder !== 'Коротко опишите задачу и сроки' ? fMsg.placeholder : '';
  var defaultTopic = fTopic.value;
  function renderExamples() {
    var list = EXAMPLES[fTopic.value] || [];
    if (pagePlaceholder && fTopic.value === defaultTopic) fMsg.placeholder = pagePlaceholder;
    else fMsg.placeholder = list.length ? 'Например: ' + list[0].charAt(0).toLowerCase() + list[0].slice(1) : 'Коротко опишите задачу и сроки';
    exList.innerHTML = '';
    list.forEach(function (text) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ex';
      b.textContent = '+ ' + text;
      b.title = 'Подставить в комментарий';
      b.addEventListener('click', function () {
        var cur = fMsg.value.trim();
        if (cur.indexOf(text) === -1) fMsg.value = cur ? cur.replace(/[.,;:!?…\s]+$/, '') + '. ' + text : text;
        checkMsg(true);
        fMsg.focus();
      });
      exList.appendChild(b);
    });
  }

  // ---------- согласие ----------
  function checkAgree() {
    if (!fAgree.checked) { setState(fAgree, 'invalid', TEXT.agree); return false; }
    setState(fAgree, null);
    return true;
  }

  // ---------- когда проверять ----------
  // при вводе — мягко (без ругани на недописанное), при уходе с поля — полностью
  fName.addEventListener('input', function () { if (fieldOf(fName).classList.contains('invalid')) checkName(true); });
  fName.addEventListener('blur', function () { if (fName.value.trim()) checkName(false); });
  fContact.addEventListener('input', function () { checkContact(true); });
  fContact.addEventListener('blur', function () { if (fContact.value.trim()) checkContact(false); });
  fMsg.addEventListener('input', function () { checkMsg(true); });
  fAgree.addEventListener('change', checkAgree);
  fTopic.addEventListener('change', function () { renderExamples(); if (fieldOf(fMsg).classList.contains('invalid')) checkMsg(false); });
  renderExamples();

  function show(text, ok) {
    msg.className = 'form-msg ' + (ok ? 'ok' : 'err');
    msg.textContent = text;
  }

  var lastSentKey = '', lastSentAt = 0;

  function resetForm() {
    form.reset();
    [fName, fContact, fMsg, fAgree].forEach(function (el) { setState(el, null); });
    checkMsg(true);
    renderExamples();
  }

  // ---------- отправка ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var checks = [
      [fName, checkName(false)],
      [fContact, checkContact(false)],
      [fMsg, checkMsg(false)],
      [fAgree, checkAgree()]
    ];
    var bad = checks.filter(function (c) { return !c[1]; });
    if (bad.length) {
      show(TEXT.summary(bad.length), false);
      bad.forEach(function (c) { shake(c[0]); });
      // на телефоне сначала плавно показываем поле с ошибкой, потом ставим в него курсор
      bad[0][0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      bad[0][0].focus({ preventScroll: true });
      return;
    }

    if (form.elements['_honey'].value) { return; } // бот заполнил скрытое поле — молча ничего не отправляем
    if (location.protocol === 'file:') {
      show('Откройте сайт через IntelliJ IDEA (кнопка ▶), а не двойным щелчком: с file:// сервис не принимает заявки.', false);
      return;
    }

    var name = fName.value.trim();
    var topic = fTopic.value;
    if (navigator.onLine === false) { show(TEXT.offline, false); return; }
    var key = [name, fContact.value.trim(), topic, fMsg.value.trim()].join('|');
    if (key === lastSentKey && Date.now() - lastSentAt < 10 * 60 * 1000) { show(TEXT.duplicate, false); return; }
    button.disabled = true;
    button.textContent = 'Отправляем…';
    show('', true);

    var payload = {
      'Имя': name,
      'Телефон или e-mail': fContact.value.trim(),
      'Что нужно сделать': topic,
      'Комментарий': fMsg.value.trim() || '—',
      'Страница': document.title,
      '_subject': (TEST_MODE ? '[ТЕСТ] ' : '') + 'Новая заявка с сайта Grain-it: ' + topic,
      '_template': 'table',
      '_captcha': 'false'
    };
    // если клиент оставил почту — кнопка «Ответить» в письме сразу ответит ему
    if (/@/.test(fContact.value)) payload['_replyto'] = fContact.value.trim();

    // если сеть «повисла» (метро, слабый сигнал) — через 20 секунд прекращаем ждать
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    fetch('https://formsubmit.co/ajax/' + encodeURIComponent(LEAD_EMAIL), {
      method: 'POST',
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json().catch(function () { return { success: 'false' }; }); })
      .then(function (data) {
        if (String(data.success) === 'true') {
          lastSentKey = key; lastSentAt = Date.now(); // защита от повторной отправки той же заявки
          resetForm();
          show('Спасибо, ' + name + '! Заявка отправлена, мы свяжемся с вами в течение рабочего дня.', true);
        } else if (data.message && /activat/i.test(data.message)) {
          show('Форма ещё не активирована: откройте письмо «Activate Form» в почте для заявок и нажмите кнопку активации, затем отправьте заявку снова.', false);
        } else {
          show('Не удалось отправить заявку. Позвоните нам: +7 (343) 227-16-27.', false);
        }
      })
      .catch(function (err) {
        show(err && err.name === 'AbortError'
          ? 'Сервер долго не отвечает. Попробуйте ещё раз через минуту или позвоните: +7 (343) 227-16-27.'
          : 'Нет связи с сервером. Проверьте интернет или позвоните: +7 (343) 227-16-27.', false);
      })
      .finally(function () {
        clearTimeout(timer);
        button.disabled = false;
        button.innerHTML = buttonText;
      });
  });
})();
