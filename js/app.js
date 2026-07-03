/**
 * Партнёрская программа «Королевская вода»
 * MVP: localStorage для демо-кабинета (продакшен — серверная БД)
 */

(function () {
  'use strict';

  // --- Утилиты ---
  const rub = (n) => n.toLocaleString('ru-RU') + ' ₽';

  function formatPhone(value) {
    const digits = value.replace(/\D/g, '');
    let n = digits.startsWith('8') ? '7' + digits.slice(1) : digits;
    if (n && !n.startsWith('7')) n = '7' + n;
    n = n.slice(0, 11);
    let r = '+7';
    if (n.length > 1) r += ' (' + n.slice(1, 4);
    if (n.length >= 4) r += ') ' + n.slice(4, 7);
    if (n.length >= 7) r += '-' + n.slice(7, 9);
    if (n.length >= 9) r += '-' + n.slice(9, 11);
    return r;
  }

  // --- Шапка: усиление стекла при скролле ---
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('header--scrolled', window.scrollY > 24);
  }, { passive: true });

  // --- Плавное появление блоков ---
  function initReveal() {
    const sections = document.querySelectorAll('.reveal');
    if (!sections.length) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const reveal = (el) => el.classList.add('is-visible');

    if (reducedMotion) {
      sections.forEach(reveal);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
      if (inView) {
        requestAnimationFrame(() => reveal(section));
      } else {
        observer.observe(section);
      }
    });
  }

  if ('requestIdleCallback' in window) {
    requestIdleCallback(initReveal, { timeout: 400 });
  } else {
    setTimeout(initReveal, 0);
  }

  // --- Плавная прокрутка ---
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t) {
        e.preventDefault();
        t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // --- Чат-виджет ---
  const chatBtn = document.getElementById('chatBtn');
  const chatMenu = document.getElementById('chatMenu');
  chatBtn.addEventListener('click', () => chatMenu.classList.toggle('is-open'));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.chat-widget')) chatMenu.classList.remove('is-open');
  });

  // --- Калькулятор дохода ---
  const calcInputs = ['firstOrder', 'repeatOrder', 'repeatCount', 'clientCount'];
  const calcEls = {
    rowFirstOne: document.getElementById('rowFirstOne'),
    rowFirstAll: document.getElementById('rowFirstAll'),
    rowRepeatOne: document.getElementById('rowRepeatOne'),
    rowRepeatAll: document.getElementById('rowRepeatAll'),
    rowYearOne: document.getElementById('rowYearOne'),
    rowYearAll: document.getElementById('rowYearAll'),
    totalOne: document.getElementById('totalOne'),
    totalAll: document.getElementById('totalAll'),
  };

  function updateCalculator() {
    const first = parseFloat(document.getElementById('firstOrder').value) || 0;
    const repeat = parseFloat(document.getElementById('repeatOrder').value) || 0;
    const count = parseInt(document.getElementById('repeatCount').value, 10) || 0;
    const clients = parseInt(document.getElementById('clientCount').value, 10) || 1;

    const firstComm = first * 0.3;
    const repeatComm = repeat * 0.05;
    const yearComm = repeatComm * count;
    const totalClient = firstComm + yearComm;

    calcEls.rowFirstOne.textContent = rub(firstComm);
    calcEls.rowFirstAll.textContent = rub(firstComm * clients);
    calcEls.rowRepeatOne.textContent = rub(repeatComm);
    calcEls.rowRepeatAll.textContent = rub(repeatComm * clients);
    calcEls.rowYearOne.textContent = rub(yearComm);
    calcEls.rowYearAll.textContent = rub(yearComm * clients);
    calcEls.totalOne.textContent = rub(totalClient);
    calcEls.totalAll.textContent = rub(totalClient * clients);
  }

  calcInputs.forEach((id) => {
    document.getElementById(id).addEventListener('input', updateCalculator);
  });
  updateCalculator();

  // --- Ракета продаж (калькулятор УТП) ---
  const DEALS = {
    deal1: { active: false, need: 3, title: 'Акция 1: от 3 баллонов 19 л', gift: 'Подарок: механическая помпа или вода Мия 0,33 л' },
    deal2: { active: false, need: 4, title: 'Акция 2: от 4 баллонов 19 л', gift: 'Подарок: электрическая помпа AQVIOL EP-01' },
    deal3: { active: false, need: 5, title: 'Акция 3: от 5 баллонов 19 л', gift: 'Подарок: кулер бесплатно + скидка 30% на 2026 год' },
    deal4: { active: false, need: 0, title: 'Акция 4: кулер + 2 баллона', gift: '+2 баллона 19 л в подарок при покупке кулера' },
  };

  let paidBalloons = 5;
  const dealSlider = document.getElementById('dealSlider');
  const dealCount = document.getElementById('dealCount');
  const dealsList = document.getElementById('dealsList');
  const dealsSummary = document.getElementById('dealsSummary');
  const dealsSummaryList = document.getElementById('dealsSummaryList');
  const dealsSummaryTotal = document.getElementById('dealsSummaryTotal');
  const exclusiveBlock = document.getElementById('exclusiveBlock');

  function requiredBalloons() {
    let t = 0;
    if (DEALS.deal1.active) t += 3;
    if (DEALS.deal2.active) t += 4;
    if (DEALS.deal3.active) t += 5;
    return t;
  }

  function canActivate(need) {
    const free = paidBalloons - requiredBalloons();
    if (need === 3) return !DEALS.deal1.active && free >= 3 && paidBalloons >= 3;
    if (need === 4) return !DEALS.deal2.active && free >= 4 && paidBalloons >= 4;
    if (need === 5) return !DEALS.deal3.active && free >= 5 && paidBalloons >= 5;
    return false;
  }

  function renderDeals() {
    const items = [
      { key: 'deal1', need: 3 },
      { key: 'deal2', need: 4 },
      { key: 'deal3', need: 5 },
    ];

    let html = items.map(({ key, need }) => {
      const d = DEALS[key];
      const ok = d.active || canActivate(need);
      return `<div class="deal-item ${ok ? '' : 'is-disabled'}">
        <h4>${d.title}</h4>
        <p>${d.gift}</p>
        <label><input type="checkbox" data-deal="${key}" ${d.active ? 'checked' : ''} ${!d.active && !canActivate(need) ? 'disabled' : ''}> Включить подарок</label>
      </div>`;
    }).join('');

    html += `<div class="deal-item">
      <h4>${DEALS.deal4.title}</h4>
      <p>${DEALS.deal4.gift}</p>
      <label><input type="checkbox" data-deal="deal4" ${DEALS.deal4.active ? 'checked' : ''}> Включить (кулер оплачивается отдельно)</label>
    </div>`;

    dealsList.innerHTML = html;

    dealsList.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const key = cb.dataset.deal;
        if (key === 'deal4') {
          DEALS.deal4.active = cb.checked;
        } else {
          const need = DEALS[key].need;
          if (cb.checked && canActivate(need)) DEALS[key].active = true;
          else if (!cb.checked) DEALS[key].active = false;
          else cb.checked = false;
        }
        renderDeals();
        updateDealsSummary();
      });
    });

    updateDealsSummary();
  }

  function updateDealsSummary() {
    const gifts = [];
    if (DEALS.deal1.active) gifts.push(DEALS.deal1.gift);
    if (DEALS.deal2.active) gifts.push(DEALS.deal2.gift);
    if (DEALS.deal3.active) gifts.push(DEALS.deal3.gift);
    const bonus = DEALS.deal4.active ? 2 : 0;
    if (DEALS.deal4.active) gifts.push(DEALS.deal4.gift);

    if (!gifts.length) {
      dealsSummary.classList.add('hidden');
      return;
    }

    dealsSummary.classList.remove('hidden');
    dealsSummaryList.innerHTML = gifts.map((g) => `<li>${g}</li>`).join('');
    const total = paidBalloons + bonus;
    dealsSummaryTotal.textContent = `Итого баллонов к получению: ${total} (оплачено ${paidBalloons}${bonus ? ' + бонус ' + bonus : ''})`;
  }

  dealSlider.addEventListener('input', () => {
    paidBalloons = parseInt(dealSlider.value, 10);
    dealCount.textContent = paidBalloons + ' баллонов';

    while (requiredBalloons() > paidBalloons) {
      if (DEALS.deal3.active) DEALS.deal3.active = false;
      else if (DEALS.deal2.active) DEALS.deal2.active = false;
      else if (DEALS.deal1.active) DEALS.deal1.active = false;
    }

    exclusiveBlock.classList.toggle('hidden', paidBalloons < 20);
    renderDeals();
  });

  document.getElementById('exclSubmit').addEventListener('click', () => {
    const name = document.getElementById('exclName').value.trim();
    const phone = document.getElementById('exclPhone').value.trim();
    const email = document.getElementById('exclEmail').value.trim();
    const msg = document.getElementById('exclMsg');

    if (!name || !phone || !email) {
      msg.textContent = 'Заполните все поля';
      msg.className = 'form-msg form-msg--err';
      msg.classList.remove('hidden');
      return;
    }

    msg.textContent = 'Заявка принята. Менеджер свяжется с вами для подготовки предложения.';
    msg.className = 'form-msg form-msg--ok';
    msg.classList.remove('hidden');
    document.getElementById('exclName').value = '';
    document.getElementById('exclPhone').value = '';
    document.getElementById('exclEmail').value = '';
  });

  renderDeals();

  // --- Форма регистрации (демо без отправки на сервер) ---
  const phoneField = document.getElementById('phone');
  phoneField.addEventListener('input', () => {
    phoneField.value = formatPhone(phoneField.value);
  });

  document.getElementById('partnerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = document.getElementById('formMessage');
    const demoPromo = 'WATER2026';

    msg.innerHTML = `Заявка принята. Демо-промокод: <strong>${demoPromo}</strong>. Настоящий код придёт на email после верификации.`;
    msg.className = 'form-msg form-msg--ok';
    msg.classList.remove('hidden');
    e.target.reset();
    msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // --- Ленивая загрузка Excel-библиотеки (только для кабинета) ---
  let xlsxPromise = null;

  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxPromise) {
      xlsxPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.sheetjs.com/xlsx-0.20.2/package/dist/xlsx.full.min.js';
        script.async = true;
        script.onload = () => resolve(window.XLSX);
        script.onerror = () => reject(new Error('Не удалось загрузить Excel-модуль'));
        document.head.appendChild(script);
      });
    }
    return xlsxPromise;
  }

  // --- Личный кабинет (localStorage) ---
  let currentUser = null;

  let partners = JSON.parse(localStorage.getItem('kw_partners') || JSON.stringify([
    { login: 'adminkw123', password: 'kw19941145555', role: 'admin', name: 'Админ', promocode: 'ADMIN123' },
  ]));
  let allOrders = JSON.parse(localStorage.getItem('kw_orders') || '[]');
  let partnerCommissions = JSON.parse(localStorage.getItem('kw_commissions') || '{}');
  let partnerRequisites = JSON.parse(localStorage.getItem('kw_requisites') || '{}');

  const save = {
    partners: () => localStorage.setItem('kw_partners', JSON.stringify(partners)),
    orders: () => localStorage.setItem('kw_orders', JSON.stringify(allOrders)),
    commissions: () => localStorage.setItem('kw_commissions', JSON.stringify(partnerCommissions)),
    requisites: () => localStorage.setItem('kw_requisites', JSON.stringify(partnerRequisites)),
  };

  function calcCommission(order, partnerLogin) {
    const clientOrders = allOrders
      .filter((o) => o.partnerLogin === partnerLogin && o.clientId === order.clientId)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (!clientOrders.length) return 0.3 * order.amount;

    const firstDate = new Date(clientOrders[0].date);
    const orderDate = new Date(order.date);
    const diffDays = (orderDate - firstDate) / 86400000;

    if (diffDays <= 1) return 0.3 * order.amount;
    if (diffDays <= 365) return 0.05 * order.amount;
    return 0;
  }

  function recalcCommissions() {
    partnerCommissions = {};
    allOrders.forEach((order) => {
      if (!order.partnerLogin) return;
      if (!partnerCommissions[order.partnerLogin]) partnerCommissions[order.partnerLogin] = [];
      partnerCommissions[order.partnerLogin].push({
        ...order,
        commission: calcCommission(order, order.partnerLogin),
      });
    });
    save.commissions();
  }

  async function uploadExcel(file) {
    const XLSX = await loadXlsx();
    const reader = new FileReader();
    reader.onload = (e) => {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const headers = rows[0].map((h) => String(h).trim().toLowerCase());
      const idx = {
        number: headers.findIndex((h) => h.includes('номер')),
        date: headers.findIndex((h) => h.includes('дата')),
        client: headers.findIndex((h) => h.includes('клиент')),
        partner: headers.findIndex((h) => h.includes('партнёр') || h.includes('промокод')),
        amount: headers.findIndex((h) => h.includes('сумма') || h.includes('стоимость')),
      };

      const added = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row[idx.number]) continue;
        const pv = String(row[idx.partner] || '').trim();
        const p = partners.find((x) => x.promocode === pv || x.login === pv);
        if (!p) continue;
        added.push({
          number: String(row[idx.number]),
          date: row[idx.date] ? new Date(row[idx.date]).toISOString() : new Date().toISOString(),
          clientId: String(row[idx.client] || 'anon_' + i),
          amount: parseFloat(row[idx.amount]) || 0,
          partnerLogin: p.login,
        });
      }

      allOrders.push(...added);
      save.orders();
      recalcCommissions();
      alert('Загружено заказов: ' + added.length);
      renderCabinet();
    };
    reader.readAsArrayBuffer(file);
  }

  async function exportExcel() {
    const XLSX = await loadXlsx();
    const rows = [['Дата', 'Клиент', 'Сумма заказа', 'Комиссия', 'Тип']];
    (partnerCommissions[currentUser.login] || []).forEach((c) => {
      const type = c.commission / c.amount === 0.3 ? 'Первый (30%)' : 'Повторный (5%)';
      rows.push([
        new Date(c.date).toLocaleDateString('ru-RU'),
        c.clientId,
        c.amount + ' ₽',
        c.commission.toFixed(2) + ' ₽',
        type,
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Заказы');
    XLSX.writeFile(wb, 'partner_' + currentUser.login + '.xlsx');
  }

  const modal = document.getElementById('cabinetModal');
  const cabLogin = document.getElementById('cabinetLogin');
  const cabApp = document.getElementById('cabinetApp');

  function openModal() {
    modal.classList.add('is-open');
    cabLogin.classList.remove('hidden');
    cabApp.classList.add('hidden');
    document.getElementById('loginError').textContent = '';
    currentUser = null;
  }

  function closeModal() {
    modal.classList.remove('is-open');
    currentUser = null;
  }

  document.getElementById('openCabinet').addEventListener('click', openModal);
  document.getElementById('closeCabinet').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.getElementById('doLogin').addEventListener('click', () => {
    const login = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;
    const user = partners.find((p) => p.login === login && p.password === pass);

    if (!user) {
      document.getElementById('loginError').textContent = 'Неверный логин или пароль';
      return;
    }

    currentUser = user;
    cabLogin.classList.add('hidden');
    cabApp.classList.remove('hidden');
    renderCabinet();
  });

  function renderCabinet() {
    const tabsEl = document.getElementById('cabTabs');
    const contentEl = document.getElementById('cabContent');

    let tabs = ['Мои заказы', 'Мои реквизиты', 'Видеоуроки', 'Рекламные материалы', 'Налоги', 'Поддержка', 'Скачать Excel'];
    if (currentUser.role === 'admin') {
      tabs = ['Загрузить Excel', 'Все заказы', 'Управление партнёрами', 'Видеоуроки', 'Рекламные материалы'];
    }

    tabsEl.innerHTML = tabs.map((t, i) =>
      `<button type="button" class="${i === 0 ? 'is-active' : ''}" data-tab="${t}">${t}</button>`
    ).join('');

    function showTab(name) {
      tabsEl.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.tab === name);
      });

      let html = '';

      if (name === 'Мои заказы') {
        const rows = (partnerCommissions[currentUser.login] || [])
          .map((c) => `<tr><td>${new Date(c.date).toLocaleDateString('ru-RU')}</td><td>${c.clientId}</td><td>${c.amount} ₽</td><td>${c.commission.toFixed(2)} ₽</td></tr>`)
          .join('');
        html = `<table class="cabinet-table"><thead><tr><th>Дата</th><th>Клиент</th><th>Сумма</th><th>Комиссия</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Нет заказов</td></tr>'}</tbody></table>`;
      }

      else if (name === 'Мои реквизиты') {
        const r = partnerRequisites[currentUser.login] || {};
        html = `<div class="field"><label>ИНН</label><input id="reqInn" value="${r.inn || ''}" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:10px;"></div>
                <div class="field"><label>Расчётный счёт</label><input id="reqAcc" value="${r.account || ''}" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:10px;"></div>
                <div class="field"><label>Банк</label><input id="reqBank" value="${r.bank || ''}" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:14px;"></div>
                <button type="button" class="btn btn-navy btn-sm" id="saveReq">Сохранить</button>`;
      }

      else if (name === 'Видеоуроки') {
        const videos = JSON.parse(localStorage.getItem('kw_videos') || '[]');
        html = videos.length
          ? videos.map((v) => `<div class="ph" style="aspect-ratio:16/9;margin-bottom:12px;border-radius:8px;"><span class="ph-label">Видео</span></div>`).join('')
          : '<p style="color:var(--muted);font-size:.875rem;">Материалы появятся после регистрации</p>';
        if (currentUser.role === 'admin') {
          html += `<input id="newVideo" placeholder="Ссылка YouTube" style="width:100%;padding:10px;margin-top:12px;border:1px solid var(--line);border-radius:8px;"><button type="button" class="btn btn-navy btn-sm" id="addVideo" style="margin-top:8px;">Добавить</button>`;
        }
      }

      else if (name === 'Рекламные материалы') {
        const mats = JSON.parse(localStorage.getItem('kw_materials') || '[]');
        html = mats.length
          ? '<ul style="font-size:.875rem;">' + mats.map((m) => `<li style="margin-bottom:6px;"><a href="${m}" target="_blank">${m}</a></li>`).join('') + '</ul>'
          : '<p style="color:var(--muted);font-size:.875rem;">Материалы появятся после регистрации</p>';
        if (currentUser.role === 'admin') {
          html += `<input id="newMat" placeholder="URL материала" style="width:100%;padding:10px;margin-top:12px;border:1px solid var(--line);border-radius:8px;"><button type="button" class="btn btn-navy btn-sm" id="addMat" style="margin-top:8px;">Добавить</button>`;
        }
      }

      else if (name === 'Налоги') {
        html = '<p style="font-size:.875rem;color:var(--muted);">Самозанятые: налог 4–6% с дохода. ИП на УСН: 6% или 15%. Юрлица — по общей системе. Рекомендуем консультацию с бухгалтером.</p>';
      }

      else if (name === 'Поддержка') {
        html = '<textarea id="supportMsg" rows="4" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:10px;" placeholder="Ваш вопрос"></textarea><button type="button" class="btn btn-navy btn-sm" id="sendSupport">Отправить</button>';
      }

      else if (name === 'Скачать Excel') {
        html = '<p style="font-size:.875rem;margin-bottom:12px;">Выгрузка ваших заказов и начислений</p><button type="button" class="btn btn-gold btn-sm" id="exportBtn">Скачать Excel</button>';
      }

      else if (name === 'Загрузить Excel') {
        html = '<p style="font-size:.875rem;margin-bottom:12px;">Файл .xlsx с колонками: Номер, Дата, Клиент, Партнёр/промокод, Сумма</p><input type="file" id="excelUpload" accept=".xlsx,.xls">';
      }

      else if (name === 'Все заказы') {
        const rows = allOrders.map((o) => {
          const comm = (partnerCommissions[o.partnerLogin] || []).find((c) => c.number === o.number);
          return `<tr><td>${new Date(o.date).toLocaleDateString('ru-RU')}</td><td>${o.clientId}</td><td>${o.amount} ₽</td><td>${o.partnerLogin}</td><td>${comm ? comm.commission.toFixed(2) : 0} ₽</td></tr>`;
        }).join('');
        html = `<table class="cabinet-table"><thead><tr><th>Дата</th><th>Клиент</th><th>Сумма</th><th>Партнёр</th><th>Комиссия</th></tr></thead><tbody>${rows || '<tr><td colspan="5">Нет данных</td></tr>'}</tbody></table>`;
      }

      else if (name === 'Управление партнёрами') {
        const list = partners.filter((p) => p.role !== 'admin')
          .map((p) => `<li style="margin-bottom:8px;font-size:.875rem;">${p.login} (${p.promocode}) <button type="button" class="btn btn-ghost btn-sm" data-del="${p.login}">Удалить</button></li>`)
          .join('');
        html = `<div style="margin-bottom:20px;">
          <input id="npLogin" placeholder="Логин" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid var(--line);border-radius:8px;">
          <input id="npPass" placeholder="Пароль" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid var(--line);border-radius:8px;">
          <input id="npPromo" placeholder="Промокод" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid var(--line);border-radius:8px;">
          <button type="button" class="btn btn-navy btn-sm" id="addPartner">Добавить</button>
        </div><ul>${list || '<li>Нет партнёров</li>'}</ul>`;
      }

      contentEl.innerHTML = html;

      document.getElementById('saveReq')?.addEventListener('click', () => {
        partnerRequisites[currentUser.login] = {
          inn: document.getElementById('reqInn').value,
          account: document.getElementById('reqAcc').value,
          bank: document.getElementById('reqBank').value,
        };
        save.requisites();
        alert('Реквизиты сохранены');
      });

      document.getElementById('exportBtn')?.addEventListener('click', () => {
        exportExcel().catch(() => alert('Не удалось загрузить Excel-модуль'));
      });
      document.getElementById('sendSupport')?.addEventListener('click', () => alert('Сообщение отправлено куратору'));
      document.getElementById('excelUpload')?.addEventListener('change', (e) => {
        if (e.target.files[0]) {
          uploadExcel(e.target.files[0]).catch(() => alert('Не удалось загрузить Excel-модуль'));
        }
      });

      document.getElementById('addPartner')?.addEventListener('click', () => {
        const login = document.getElementById('npLogin').value.trim();
        const password = document.getElementById('npPass').value;
        const promocode = document.getElementById('npPromo').value.trim();
        if (!login || !password || !promocode || partners.find((p) => p.login === login)) {
          alert('Проверьте данные или логин уже занят');
          return;
        }
        partners.push({ login, password, role: 'partner', name: login, promocode });
        save.partners();
        renderCabinet();
      });

      contentEl.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          partners = partners.filter((p) => p.login !== btn.dataset.del);
          save.partners();
          renderCabinet();
        });
      });

      document.getElementById('addVideo')?.addEventListener('click', () => {
        const v = document.getElementById('newVideo').value.trim();
        if (!v) return;
        const arr = JSON.parse(localStorage.getItem('kw_videos') || '[]');
        arr.push(v);
        localStorage.setItem('kw_videos', JSON.stringify(arr));
        showTab('Видеоуроки');
      });

      document.getElementById('addMat')?.addEventListener('click', () => {
        const m = document.getElementById('newMat').value.trim();
        if (!m) return;
        const arr = JSON.parse(localStorage.getItem('kw_materials') || '[]');
        arr.push(m);
        localStorage.setItem('kw_materials', JSON.stringify(arr));
        showTab('Рекламные материалы');
      });
    }

    tabsEl.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => showTab(btn.dataset.tab));
    });

    showTab(tabs[0]);
  }
})();
