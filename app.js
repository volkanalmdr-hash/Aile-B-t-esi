(function () {
  'use strict';

  const STORAGE_KEYS = {
    URL: 'ab_api_url_v2',
    SECRET: 'ab_api_secret_v2',
    TAB: 'ab_active_tab_v2',
    PERIOD: 'ab_selected_period_v2'
  };

  // Yalnızca bağlantı yokken gösterilen anonim örnek kategoriler ve işlemler (gerçek veri içermez)
  const DEMO_CATEGORIES = [
    { id: 'cat-1', name: 'Market ve yemek', shortName: 'Market & Yemek', emoji: '🛒', ceiling: 20000, weeklyLimit: 5000, colorHex: '#10B981' },
    { id: 'cat-2', name: 'Çocuk harçlık', shortName: 'Çocuk Harçlık', emoji: '🎒', ceiling: 4000, weeklyLimit: 1000, colorHex: '#0EA5E9' },
    { id: 'cat-3', name: 'Online alışveriş', shortName: 'Online', emoji: '🛍️', ceiling: 4500, weeklyLimit: 1125, colorHex: '#8B5CF6' },
    { id: 'cat-4', name: 'Kişisel harçlık', shortName: 'Kişisel', emoji: '🎯', ceiling: 5000, weeklyLimit: 1250, colorHex: '#6366F1' },
    { id: 'cat-5', name: 'Kozmetik ve bakım', shortName: 'Kozmetik', emoji: '✨', ceiling: 3500, weeklyLimit: 875, colorHex: '#EC4899' },
    { id: 'cat-6', name: 'Ulaşım ve ufak giderler', shortName: 'Ulaşım & Ufak', emoji: '🚌', ceiling: 6000, weeklyLimit: 1500, colorHex: '#F59E0B' }
  ];

  const DEMO_TRANSACTIONS = [
    { id: 'demo-1', period: 'Örnek Dönem', week: 'W1', dateText: '06 Gün · 12:30', merchant: 'ÖRNEK MARKET', category: 'Market ve yemek', amount: 1250.00, source: 'Örnek' },
    { id: 'demo-2', period: 'Örnek Dönem', week: 'W1', dateText: '08 Gün · 09:15', merchant: 'ÖRNEK FIRIN', category: 'Ulaşım ve ufak giderler', amount: 185.00, source: 'Örnek' },
    { id: 'demo-3', period: 'Örnek Dönem', week: 'W2', dateText: '14 Gün · 17:40', merchant: 'ÖRNEK MAĞAZA', category: 'Online alışveriş', amount: 640.00, source: 'Örnek' }
  ];

  const VISUAL_PRESETS = [
    { keywords: ['market', 'yemek', 'gıda'], emoji: '🛒', colorHex: '#10B981' },
    { keywords: ['harçlık', 'çocuk', 'okul'], emoji: '🎒', colorHex: '#0EA5E9' },
    { keywords: ['online', 'alışveriş'], emoji: '🛍️', colorHex: '#8B5CF6' },
    { keywords: ['kişisel', 'spor'], emoji: '🎯', colorHex: '#6366F1' },
    { keywords: ['kozmetik', 'bakım', 'sağlık'], emoji: '✨', colorHex: '#EC4899' },
    { keywords: ['fırın', 'ulaşım', 'ufak'], emoji: '🚌', colorHex: '#F59E0B' }
  ];

  const WEEK_LABELS = {
    W1: '1. Hafta (5–11)',
    W2: '2. Hafta (12–18)',
    W3: '3. Hafta (19–25)',
    W4: '4. Hafta (26–4)'
  };

  function getActiveWeekCode() {
    const day = new Date().getDate();
    if (day >= 5 && day <= 11) return 'W1';
    if (day >= 12 && day <= 18) return 'W2';
    if (day >= 19 && day <= 25) return 'W3';
    return 'W4';
  }

  function loadStorage(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveStorage(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (_) {}
  }

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  const state = {
    apiUrl: loadStorage(STORAGE_KEYS.URL, ''),
    apiSecret: loadStorage(STORAGE_KEYS.SECRET, ''),
    activeTab: loadStorage(STORAGE_KEYS.TAB, 'cuzdan'),
    selectedPeriod: loadStorage(STORAGE_KEYS.PERIOD, 'Örnek Dönem'),
    periods: ['Örnek Dönem'],
    periodSummaries: {},
    activeWeekCode: getActiveWeekCode(),
    categories: DEMO_CATEGORIES.slice(),
    transactions: DEMO_TRANSACTIONS.slice(),
    manualCash: 1000.00,
    editingCashInline: false,
    searchQuery: '',
    isLive: false,
    syncStatus: 'Örnek Mod',
    selectedAddCategory: DEMO_CATEGORIES[0].name,
    editingTxId: null,
    selectedEditCategory: null,
    confirmDeleteTxId: null,
    lastAddedTx: null
  };

  function formatTL(val, withDecimals) {
    const num = Number(val) || 0;
    return num.toLocaleString('tr-TR', {
      minimumFractionDigits: withDecimals ? 2 : 0,
      maximumFractionDigits: withDecimals ? 2 : 0
    }) + ' TL';
  }

  function resolveStyle(catName, idx) {
    const lower = String(catName || '').toLowerCase();
    for (let i = 0; i < VISUAL_PRESETS.length; i++) {
      if (VISUAL_PRESETS[i].keywords.some((kw) => lower.includes(kw))) {
        return VISUAL_PRESETS[i];
      }
    }
    return VISUAL_PRESETS[idx % VISUAL_PRESETS.length];
  }

  function hydrateCategories(rawList) {
    if (!Array.isArray(rawList) || rawList.length === 0) return DEMO_CATEGORIES.slice();
    return rawList.map((item, idx) => {
      const name = String(item.name || '').trim();
      const style = resolveStyle(name, idx);
      const ceiling = Number(item.ceiling) || 0;
      const weeklyLimit = Number(item.weeklyLimit) || Math.round(ceiling / 4);
      return {
        id: item.id || ('cat-' + idx),
        name: name,
        shortName: name.length > 22 ? name.split(',')[0].slice(0, 22) : name,
        emoji: style.emoji,
        colorHex: style.colorHex,
        ceiling: ceiling,
        weeklyLimit: weeklyLimit
      };
    });
  }

  function getCategoryMeta(name) {
    const lower = String(name || '').trim().toLowerCase();
    const found = state.categories.find((c) => c.name.toLowerCase() === lower);
    if (found) return found;
    return {
      id: 'fallback',
      name: name || 'Diğer',
      shortName: name || 'Diğer',
      emoji: '💳',
      colorHex: '#64748B',
      ceiling: 0,
      weeklyLimit: 0
    };
  }

  function showToast(message, allowUndo) {
    const box = document.getElementById('toast-box');
    const txt = document.getElementById('toast-text');
    const undoBtn = document.getElementById('toast-undo-btn');
    if (!box || !txt) return;

    txt.textContent = message;
    if (undoBtn) {
      if (allowUndo && state.lastAddedTx && state.lastAddedTx.id) {
        undoBtn.classList.remove('hidden');
      } else {
        undoBtn.classList.add('hidden');
      }
    }
    box.classList.remove('hidden');
    clearTimeout(window.__abToastTimer);
    window.__abToastTimer = setTimeout(() => {
      box.classList.add('hidden');
    }, allowUndo ? 4500 : 2800);
  }

  // Tek merkezi POST API istemcisi (GET yok, URL parametresi yok, anahtar gövdede)
  async function api(action, veri) {
    if (!state.apiUrl || !state.apiSecret) {
      throw new Error('Bağlantı URL ve güvenlik anahtarı zorunludur.');
    }

    const payload = Object.assign({}, veri || {}, {
      sifre: state.apiSecret,
      action: action
    });

    const response = await fetch(state.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    const json = await response.json();
    if (!json || !json.ok) {
      throw new Error((json && json.error) || 'İşlem sunucu tarafından reddedildi.');
    }
    return json.data;
  }

  function applySnapshot(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      state.categories = hydrateCategories(data.categories);
      if (!state.categories.some((c) => c.name === state.selectedAddCategory)) {
        state.selectedAddCategory = state.categories[0].name;
      }
    }
    if (data.manualCash !== undefined && !isNaN(Number(data.manualCash))) {
      state.manualCash = Number(data.manualCash);
    }
    if (Array.isArray(data.periods) && data.periods.length > 0) {
      state.periods = data.periods.map((p) => String(p));
      if (!state.periods.includes(state.selectedPeriod)) {
        state.selectedPeriod = state.periods[0];
        saveStorage(STORAGE_KEYS.PERIOD, state.selectedPeriod);
      }
    }
    if (data.periodSummaries && typeof data.periodSummaries === 'object') {
      state.periodSummaries = data.periodSummaries;
    }
    if (Array.isArray(data.transactions)) {
      state.transactions = data.transactions.map((tx) => ({
        id: String(tx.id || ''),
        period: String(tx.period || state.selectedPeriod),
        week: ['W1', 'W2', 'W3', 'W4'].includes(tx.week) ? tx.week : 'W1',
        dateText: String(tx.dateText || ''),
        merchant: String(tx.merchant || ''),
        category: String(tx.category || ''),
        amount: Number(tx.amount) || 0,
        source: String(tx.source || '')
      }));
    }
  }

  async function syncSnapshot(silent) {
    if (!state.apiUrl || !state.apiSecret) {
      state.isLive = false;
      state.syncStatus = 'Örnek Mod';
      renderApp();
      if (!silent) openModal('settings-modal');
      return;
    }

    state.syncStatus = 'Bağlanıyor...';
    renderApp();

    try {
      const data = await api('snapshot', {});
      applySnapshot(data);
      const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      state.isLive = true;
      state.syncStatus = 'Canlı · ' + t;
      renderApp();
      if (!silent) showToast('Veriler güncellendi', false);
    } catch (err) {
      state.isLive = false;
      state.syncStatus = 'Bağlantı Hatası';
      renderApp();
      if (!silent) showToast(err.message, false);
    }
  }

  // Haftalık ve Dönemlik Hız (Pace) Hesaplayıcı
  function computePaceMetrics(weekCode, spentAmount, totalLimit) {
    const now = new Date();
    const today = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    let totalDays = 7;
    let elapsedDays = 4;

    if (weekCode === 'W1') {
      totalDays = 7;
      elapsedDays = (today >= 5 && today <= 11) ? (today - 4) : 7;
    } else if (weekCode === 'W2') {
      totalDays = 7;
      elapsedDays = (today >= 12 && today <= 18) ? (today - 11) : 7;
    } else if (weekCode === 'W3') {
      totalDays = 7;
      elapsedDays = (today >= 19 && today <= 25) ? (today - 18) : 7;
    } else {
      totalDays = (daysInMonth - 25) + 4;
      if (today >= 26) elapsedDays = today - 25;
      else if (today <= 4) elapsedDays = (daysInMonth - 25) + today;
      else elapsedDays = totalDays;
    }

    elapsedDays = Math.max(1, Math.min(totalDays, elapsedDays));
    const remainingDays = Math.max(1, totalDays - elapsedDays + 1);
    const remainingBudget = totalLimit - spentAmount;
    const todayAllowance = Math.max(0, remainingBudget / remainingDays);

    const expectedPct = Math.round((elapsedDays / totalDays) * 100);
    const actualPct = totalLimit > 0 ? Math.round((spentAmount / totalLimit) * 100) : 0;
    const diffPct = actualPct - expectedPct;

    return {
      elapsedDays,
      totalDays,
      remainingDays,
      remainingBudget,
      todayAllowance,
      expectedPct,
      actualPct,
      diffPct
    };
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function buildTopHeader(titleText) {
    const header = createEl('header', 'top-header');
    const left = createEl('div', 'header-left');
    left.appendChild(createEl('h1', 'app-title', titleText));

    const statusBtn = createEl('button', 'status-pill');
    statusBtn.type = 'button';
    statusBtn.dataset.action = 'sync-now';
    const dot = createEl('span', 'status-dot' + (state.isLive ? ' live' : ''));
    statusBtn.appendChild(dot);
    statusBtn.appendChild(createEl('span', '', state.syncStatus));
    left.appendChild(statusBtn);

    const right = createEl('div', 'header-right');
    const select = createEl('select', 'period-select');
    select.setAttribute('aria-label', 'Bütçe Dönemi');
    select.dataset.action = 'change-period';
    state.periods.forEach((p) => {
      const opt = createEl('option', '', p);
      opt.value = p;
      if (p === state.selectedPeriod) opt.selected = true;
      select.appendChild(opt);
    });
    right.appendChild(select);

    const gear = createEl('button', 'gear-btn', '⚙');
    gear.type = 'button';
    gear.dataset.action = 'open-settings';
    gear.setAttribute('aria-label', 'Sunucu Bağlantısı');
    right.appendChild(gear);

    header.appendChild(left);
    header.appendChild(right);
    return header;
  }

  function buildDemoBannerIfNeeded() {
    if (state.apiUrl && state.apiSecret) return null;
    const banner = createEl('div', 'demo-banner');
    banner.appendChild(createEl('span', '', 'Örnek veriler gösteriliyor. Canlı veri için bağlanın.'));
    const btn = createEl('button', 'demo-banner-btn', 'Bağlan');
    btn.type = 'button';
    btn.dataset.action = 'open-settings';
    banner.appendChild(btn);
    return banner;
  }

  function renderCuzdanView() {
    const frag = document.createDocumentFragment();
    frag.appendChild(buildTopHeader('Aile Bütçesi'));

    const banner = buildDemoBannerIfNeeded();
    if (banner) frag.appendChild(banner);

    const periodTx = state.transactions.filter((t) => t.period === state.selectedPeriod);
    const activeWeek = state.activeWeekCode;
    let totalWeeklyLimit = 0;
    let totalWeekSpent = 0;

    state.categories.forEach((cat) => {
      totalWeeklyLimit += (Number(cat.weeklyLimit) || 0);
    });
    if (totalWeeklyLimit <= 0) totalWeeklyLimit = 10750;

    periodTx.forEach((tx) => {
      if (tx.week === activeWeek) {
        totalWeekSpent += (Number(tx.amount) || 0);
      }
    });

    const pace = computePaceMetrics(activeWeek, totalWeekSpent, totalWeeklyLimit);
    const isHalf1 = activeWeek === 'W1' || activeWeek === 'W2';

    // Hero Kart
    const hero = createEl('section', 'hero-card');
    const topRow = createEl('div', 'hero-top-row');
    topRow.appendChild(createEl('span', 'hero-kicker', state.selectedPeriod + ' · ' + WEEK_LABELS[activeWeek]));
    topRow.appendChild(createEl('span', 'hero-badge', isHalf1 ? '1. Dönem (5–19)' : '2. Dönem (20–4)'));
    hero.appendChild(topRow);

    const mainRow = createEl('div', 'hero-main-row');
    const leftBlock = createEl('div', 'min-w-0');
    leftBlock.appendChild(createEl('span', 'hero-sublabel', 'Haftalık Kalan Bütçe'));
    leftBlock.appendChild(createEl('div', 'hero-amount num', formatTL(pace.remainingBudget, true)));
    mainRow.appendChild(leftBlock);

    const todayBox = createEl('div', 'today-allowance-box');
    todayBox.appendChild(createEl('span', 'today-allowance-label', 'Bugün harcayabileceğin'));
    const allowVal = createEl(
      'span',
      'today-allowance-val num' + (pace.remainingBudget < 0 ? ' warn' : ''),
      formatTL(pace.todayAllowance, false)
    );
    todayBox.appendChild(allowVal);
    mainRow.appendChild(todayBox);
    hero.appendChild(mainRow);

    // Hız Çubuğu (Pace Bar)
    const paceBox = createEl('div', 'pace-box');
    const paceHead = createEl('div', 'pace-header');
    paceHead.appendChild(createEl('span', 'pace-title', 'Harcama Hızı (' + pace.elapsedDays + '/' + pace.totalDays + '. gün)'));

    const isOverPace = pace.diffPct > 5;
    const paceStatusText = isOverPace
      ? ('Hızlı (+%' + pace.diffPct + ')')
      : ('Dengede (%' + pace.actualPct + ')');
    paceHead.appendChild(createEl('span', 'pace-status ' + (isOverPace ? 'over' : 'good'), paceStatusText));
    paceBox.appendChild(paceHead);

    const track = createEl('div', 'pace-track');
    const fillClass = pace.actualPct > 100 ? 'over' : (isOverPace ? 'warn' : '');
    const fill = createEl('div', 'pace-fill ' + fillClass);
    fill.style.width = Math.min(100, pace.actualPct) + '%';
    track.appendChild(fill);

    const marker = createEl('div', 'pace-marker');
    marker.style.left = Math.min(98, Math.max(2, pace.expectedPct)) + '%';
    track.appendChild(marker);
    paceBox.appendChild(track);

    const paceFoot = createEl('div', 'pace-footer');
    paceFoot.appendChild(createEl('span', '', 'Gerçekleşen: %' + pace.actualPct));
    paceFoot.appendChild(createEl('span', '', 'İdeal Hız Çizgisi: %' + pace.expectedPct));
    paceBox.appendChild(paceFoot);
    hero.appendChild(paceBox);

    // Hafta Seçici Haplar
    const pills = createEl('div', 'week-pills');
    ['W1', 'W2', 'W3', 'W4'].forEach((wKey, idx) => {
      const btn = createEl('button', 'week-pill' + (wKey === activeWeek ? ' active' : ''), (idx + 1) + '. Hafta');
      btn.type = 'button';
      btn.dataset.action = 'select-week';
      btn.dataset.week = wKey;
      pills.appendChild(btn);
    });
    hero.appendChild(pills);

    // Alt 2'li Metrik
    const metrics = createEl('div', 'hero-metrics');
    const m1 = createEl('div', '');
    m1.appendChild(createEl('span', 'metric-label', 'Haftalık Tavan'));
    m1.appendChild(createEl('span', 'metric-value num', formatTL(totalWeeklyLimit, true)));

    const m2 = createEl('div', 'metric-right');
    m2.appendChild(createEl('span', 'metric-label', 'Bu Hafta Harcanan'));
    m2.appendChild(createEl('span', 'metric-value num text-rose-light', formatTL(totalWeekSpent, true)));

    metrics.appendChild(m1);
    metrics.appendChild(m2);
    hero.appendChild(metrics);
    frag.appendChild(hero);

    // Kategori Kartları
    const secHead = createEl('div', 'section-header');
    secHead.appendChild(createEl('h2', 'section-kicker', WEEK_LABELS[activeWeek] + ' Kategori Dağılımı'));
    secHead.appendChild(createEl('span', 'section-meta num', 'Tavan: ' + formatTL(totalWeeklyLimit, false)));
    frag.appendChild(secHead);

    const stack = createEl('div', 'card-stack');
    state.categories.forEach((cat) => {
      let spent = 0;
      let lastTx = null;
      periodTx.forEach((tx) => {
        if (tx.week === activeWeek && tx.category.toLowerCase() === cat.name.toLowerCase()) {
          spent += (Number(tx.amount) || 0);
          if (!lastTx) lastTx = tx;
        }
      });

      const limit = Number(cat.weeklyLimit) || 0;
      const rem = limit - spent;
      const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

      const card = createEl('div', 'card');
      const cTop = createEl('div', 'cat-card-top');
      const cLeft = createEl('div', 'cat-card-left');

      const badge = createEl('span', 'cat-badge', cat.emoji);
      badge.style.backgroundColor = cat.colorHex;
      cLeft.appendChild(badge);

      const titles = createEl('div', 'min-w-0');
      titles.appendChild(createEl('p', 'cat-name truncate', cat.shortName));
      titles.appendChild(
        createEl(
          'p',
          'cat-sub truncate',
          lastTx ? ('Son: ' + lastTx.merchant + ' (-' + formatTL(lastTx.amount, false) + ')') : 'Bu hafta işlem yok'
        )
      );
      cLeft.appendChild(titles);
      cTop.appendChild(cLeft);
      cTop.appendChild(createEl('span', 'cat-limit num', formatTL(limit, false)));
      card.appendChild(cTop);

      const cMid = createEl('div', 'cat-card-mid');
      const remBox = createEl('div', '');
      remBox.appendChild(createEl('span', 'cat-mid-label', 'Kalan'));
      remBox.appendChild(createEl('p', 'cat-mid-val num' + (rem < 0 ? ' text-rose' : ''), formatTL(rem, false)));

      const spBox = createEl('div', 'metric-right');
      spBox.appendChild(createEl('span', 'cat-mid-label', 'Harcanan (%' + pct + ')'));
      spBox.appendChild(createEl('p', 'cat-mid-val num text-rose', formatTL(spent, false)));

      cMid.appendChild(remBox);
      cMid.appendChild(spBox);
      card.appendChild(cMid);

      const pTrack = createEl('div', 'progress-track');
      const pFill = createEl('div', 'progress-fill');
      pFill.style.width = pct + '%';
      pFill.style.backgroundColor = spent > limit ? '#E11D48' : cat.colorHex;
      pTrack.appendChild(pFill);
      card.appendChild(pTrack);

      stack.appendChild(card);
    });

    frag.appendChild(stack);
    return frag;
  }

  function renderDefterView() {
    const frag = document.createDocumentFragment();
    frag.appendChild(buildTopHeader('Günlük Defter'));

    const periodTx = state.transactions.filter((t) => t.period === state.selectedPeriod);
    const totalSpent = periodTx.reduce((s, t) => s + (Number(t.amount) || 0), 0);

    // Özet Kutusu
    const sumBox = createEl('section', 'summary-box');
    const sumHead = createEl('div', 'summary-head');
    sumHead.appendChild(createEl('span', 'section-kicker', 'Genel Hesap Özeti'));
    sumHead.appendChild(createEl('span', 'pill-tag', state.selectedPeriod));
    sumBox.appendChild(sumHead);

    if (state.editingCashInline) {
      const row = createEl('div', 'summary-row');
      row.appendChild(createEl('span', 'form-label', 'Hesaptaki Para'));
      const form = createEl('div', 'inline-cash-form');
      const inp = createEl('input', 'inline-cash-input num');
      inp.id = 'inline-cash-input';
      inp.type = 'number';
      inp.step = '0.01';
      inp.value = String(state.manualCash);
      const saveBtn = createEl('button', 'inline-cash-save', 'Kaydet');
      saveBtn.type = 'button';
      saveBtn.dataset.action = 'save-inline-cash';
      form.appendChild(inp);
      form.appendChild(saveBtn);
      row.appendChild(form);
      sumBox.appendChild(row);
    } else {
      const cashBtn = createEl('button', 'summary-row summary-row-btn');
      cashBtn.type = 'button';
      cashBtn.dataset.action = 'edit-inline-cash';
      const leftSpan = createEl('span', 'form-label', 'Hesaptaki Para (Manuel)');
      leftSpan.appendChild(createEl('span', 'pill-tag', 'Düzenle'));
      cashBtn.appendChild(leftSpan);
      cashBtn.appendChild(createEl('span', 'cat-mid-val num', formatTL(state.manualCash, true)));
      sumBox.appendChild(cashBtn);
    }

    const spentRow = createEl('div', 'summary-row');
    spentRow.appendChild(createEl('span', 'form-label', 'Dönem Harcaması'));
    spentRow.appendChild(createEl('span', 'cat-mid-val num text-rose', formatTL(totalSpent, true)));
    sumBox.appendChild(spentRow);

    const remRow = createEl('div', 'summary-row');
    remRow.appendChild(createEl('span', 'modal-title', 'Anlık Kalan Para'));
    remRow.appendChild(
      createEl(
        'span',
        'cat-mid-val num' + (state.manualCash < 0 ? ' text-rose' : ' text-emerald'),
        formatTL(state.manualCash, true)
      )
    );
    sumBox.appendChild(remRow);
    frag.appendChild(sumBox);

    // Arama Kutusu
    const search = createEl('input', 'search-input');
    search.type = 'search';
    search.placeholder = 'İş yeri veya kategori ara...';
    search.value = state.searchQuery;
    search.dataset.action = 'search-defter';
    frag.appendChild(search);

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = periodTx.filter((tx) => {
      if (!q) return true;
      return tx.merchant.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q);
    });

    const listCard = createEl('section', 'tx-list-card');
    if (filtered.length === 0) {
      listCard.appendChild(createEl('p', 'cat-sub', 'Kayıt bulunamadı.'));
    } else {
      filtered.forEach((tx) => {
        const meta = getCategoryMeta(tx.category);
        const rowBtn = createEl('button', 'tx-row');
        rowBtn.type = 'button';
        rowBtn.dataset.action = 'open-edit-tx';
        rowBtn.dataset.txId = tx.id;

        const left = createEl('div', 'cat-card-left');
        const badge = createEl('span', 'cat-badge', meta.emoji);
        badge.style.backgroundColor = meta.colorHex;
        left.appendChild(badge);

        const info = createEl('div', 'min-w-0');
        info.appendChild(createEl('p', 'tx-merchant truncate', tx.merchant));
        info.appendChild(createEl('p', 'tx-cat truncate', tx.category));
        info.appendChild(createEl('p', 'tx-meta truncate', tx.period + ' · ' + tx.dateText + ' · ' + tx.source));
        left.appendChild(info);

        const right = createEl('div', 'tx-right');
        right.appendChild(createEl('p', 'tx-amount num', '-' + formatTL(tx.amount, true)));
        right.appendChild(createEl('span', 'tx-edit-hint', 'Düzenle'));

        rowBtn.appendChild(left);
        rowBtn.appendChild(right);
        listCard.appendChild(rowBtn);
      });
    }
    frag.appendChild(listCard);
    return frag;
  }

  function renderPlanView() {
    const frag = document.createDocumentFragment();
    frag.appendChild(buildTopHeader('Dönem Özeti'));

    const summary = state.periodSummaries[state.selectedPeriod] || {
      flexCeiling: state.categories.reduce((s, c) => s + (Number(c.ceiling) || 0), 0) || 43000,
      spentTotal: state.transactions
        .filter((t) => t.period === state.selectedPeriod)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0),
      txCount: state.transactions.filter((t) => t.period === state.selectedPeriod).length
    };

    const ceiling = Number(summary.flexCeiling) || 43000;
    const spent = Number(summary.spentTotal) || 0;
    const remaining = ceiling - spent;
    const usedPct = ceiling > 0 ? Math.min(100, Math.round((spent / ceiling) * 100)) : 0;

    const topCard = createEl('div', 'card');
    topCard.appendChild(createEl('span', 'section-kicker', state.selectedPeriod + ' Esnek Bütçe Durumu'));
    topCard.appendChild(createEl('p', 'hero-amount num', formatTL(remaining, true)));
    topCard.appendChild(createEl('p', 'cat-sub', 'Aylık Esnek Tavan: ' + formatTL(ceiling, true) + ' · Kullanım: %' + usedPct));

    const pTrack = createEl('div', 'progress-track');
    const pFill = createEl('div', 'progress-fill');
    pFill.style.width = usedPct + '%';
    pFill.style.backgroundColor = remaining < 0 ? '#E11D48' : '#059669';
    pTrack.appendChild(pFill);
    topCard.appendChild(pTrack);
    frag.appendChild(topCard);

    const grid = createEl('div', 'grid-2');
    grid.style.marginTop = '12px';

    const c1 = createEl('div', 'card');
    c1.appendChild(createEl('span', 'cat-mid-label', 'Dönem Harcaması'));
    c1.appendChild(createEl('p', 'cat-mid-val num text-rose', formatTL(spent, true)));

    const c2 = createEl('div', 'card');
    c2.appendChild(createEl('span', 'cat-mid-label', 'Güncel Kasa'));
    c2.appendChild(createEl('p', 'cat-mid-val num text-emerald', formatTL(state.manualCash, true)));

    grid.appendChild(c1);
    grid.appendChild(c2);
    frag.appendChild(grid);

    const catBreakdown = createEl('div', 'card');
    catBreakdown.appendChild(createEl('h3', 'section-kicker', 'Kategori Bazlı Aylık Durum'));
    const periodTx = state.transactions.filter((t) => t.period === state.selectedPeriod);

    state.categories.forEach((cat) => {
      const catSpent = periodTx
        .filter((t) => t.category.toLowerCase() === cat.name.toLowerCase())
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const catCeil = Number(cat.ceiling) || 0;
      const row = createEl('div', 'summary-row');
      row.style.paddingLeft = '0';
      row.style.paddingRight = '0';
      row.appendChild(createEl('span', 'tx-merchant', cat.emoji + ' ' + cat.shortName));
      row.appendChild(createEl('span', 'tx-amount num', formatTL(catSpent, false) + ' / ' + formatTL(catCeil, false)));
      catBreakdown.appendChild(row);
    });

    frag.appendChild(catBreakdown);
    return frag;
  }

  function renderApp() {
    const main = document.getElementById('main-content');
    if (!main) return;

    main.textContent = '';
    if (state.activeTab === 'defter') {
      main.appendChild(renderDefterView());
    } else if (state.activeTab === 'plan') {
      main.appendChild(renderPlanView());
    } else {
      main.appendChild(renderCuzdanView());
    }

    ['cuzdan', 'defter', 'plan'].forEach((tabId) => {
      const btn = document.getElementById('nav-' + tabId);
      if (btn) {
        btn.classList.toggle('active', state.activeTab === tabId);
      }
    });
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
    if (id === 'edit-modal') {
      state.editingTxId = null;
      state.confirmDeleteTxId = null;
    }
  }

  function renderAddCategoryButtons() {
    const grid = document.getElementById('add-category-grid');
    if (!grid) return;
    grid.textContent = '';

    state.categories.forEach((cat) => {
      const isSelected = cat.name === state.selectedAddCategory;
      const btn = createEl('button', 'cat-option-btn' + (isSelected ? ' selected' : ''));
      btn.type = 'button';
      btn.dataset.action = 'pick-add-category';
      btn.dataset.category = cat.name;
      btn.appendChild(createEl('span', '', cat.emoji));
      btn.appendChild(createEl('span', 'truncate', cat.shortName));
      grid.appendChild(btn);
    });
  }

  function renderEditCategoryButtons() {
    const list = document.getElementById('edit-category-options');
    if (!list) return;
    list.textContent = '';

    state.categories.forEach((cat) => {
      const isSelected = cat.name === state.selectedEditCategory;
      const btn = createEl('button', 'edit-cat-row' + (isSelected ? ' selected' : ''));
      btn.type = 'button';
      btn.dataset.action = 'pick-edit-category';
      btn.dataset.category = cat.name;
      btn.appendChild(createEl('span', '', cat.emoji + ' ' + cat.name));
      if (isSelected) btn.appendChild(createEl('span', 'text-emerald', '✓'));
      list.appendChild(btn);
    });
  }

  async function handleSaveSettings() {
    const urlInp = document.getElementById('settings-url');
    const secInp = document.getElementById('settings-secret');
    const urlVal = urlInp ? urlInp.value.trim() : '';
    const secVal = secInp ? secInp.value.trim() : '';

    if (!urlVal || !urlVal.startsWith('https://script.google.com/')) {
      showToast('Geçerli bir Apps Script URL girin.', false);
      return;
    }
    if (!secVal) {
      showToast('Güvenlik anahtarı boş bırakılamaz.', false);
      return;
    }

    state.apiUrl = urlVal;
    state.apiSecret = secVal;
    saveStorage(STORAGE_KEYS.URL, urlVal);
    saveStorage(STORAGE_KEYS.SECRET, secVal);
    closeModal('settings-modal');
    await syncSnapshot(false);
  }

  function handleForgetSettings() {
    state.apiUrl = '';
    state.apiSecret = '';
    state.isLive = false;
    state.syncStatus = 'Örnek Mod';
    state.categories = DEMO_CATEGORIES.slice();
    state.transactions = DEMO_TRANSACTIONS.slice();
    state.periods = ['Örnek Dönem'];
    state.selectedPeriod = 'Örnek Dönem';
    state.manualCash = 1000.00;
    removeStorage(STORAGE_KEYS.URL);
    removeStorage(STORAGE_KEYS.SECRET);
    removeStorage(STORAGE_KEYS.PERIOD);

    const urlInp = document.getElementById('settings-url');
    const secInp = document.getElementById('settings-secret');
    if (urlInp) urlInp.value = '';
    if (secInp) secInp.value = '';

    closeModal('settings-modal');
    renderApp();
    showToast('Bağlantı bilgileri silindi.', false);
  }

  async function handleSubmitExpense() {
    const amtInp = document.getElementById('add-amount');
    const weekSel = document.getElementById('add-week');
    const merchInp = document.getElementById('add-merchant');

    const amount = amtInp ? parseFloat(amtInp.value) : 0;
    const week = weekSel ? weekSel.value : state.activeWeekCode;
    const merchant = merchInp ? merchInp.value.trim().toUpperCase() : '';
    const category = state.selectedAddCategory;

    if (!amount || amount <= 0 || amount > 100000) {
      showToast('Tutar 0 ile 100.000 TL arasında olmalıdır.', false);
      return;
    }
    if (!merchant) {
      showToast('Lütfen iş yeri veya açıklama girin.', false);
      return;
    }

    closeModal('add-modal');

    if (!state.apiUrl || !state.apiSecret) {
      const tempTx = {
        id: 'demo-' + Date.now(),
        period: state.selectedPeriod,
        week: week,
        dateText: 'Az önce',
        merchant: merchant,
        category: category,
        amount: amount,
        source: 'Örnek'
      };
      state.transactions.unshift(tempTx);
      state.manualCash = Math.round((state.manualCash - amount) * 100) / 100;
      state.lastAddedTx = tempTx;
      renderApp();
      showToast('Örnek harcama eklendi', true);
      return;
    }

    try {
      const res = await api('add_expense', {
        amount: amount,
        merchant: merchant,
        category: category,
        period: state.selectedPeriod,
        week: week,
        source: 'Mobil Kokpit'
      });

      const createdTx = {
        id: res.id,
        period: res.period || state.selectedPeriod,
        week: res.week || week,
        dateText: 'Az önce',
        merchant: res.merchant || merchant,
        category: res.category || category,
        amount: Number(res.amount) || amount,
        source: 'Mobil Kokpit'
      };
      state.transactions.unshift(createdTx);
      if (res.manualCash !== undefined) state.manualCash = Number(res.manualCash);
      state.lastAddedTx = createdTx;
      renderApp();
      showToast(formatTL(amount, true) + ' kaydedildi', true);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleSaveEditedCategory() {
    const tx = state.transactions.find((t) => t.id === state.editingTxId);
    if (!tx || !state.selectedEditCategory) return;

    const learnCheckbox = document.getElementById('edit-modal-learn');
    const learnRule = Boolean(learnCheckbox && learnCheckbox.checked);
    const newCategory = state.selectedEditCategory;

    closeModal('edit-modal');

    if (!state.apiUrl || !state.apiSecret) {
      tx.category = newCategory;
      renderApp();
      showToast('Kategori güncellendi (Örnek)', false);
      return;
    }

    try {
      await api('update_category', {
        id: tx.id,
        category: newCategory,
        learnRule: learnRule
      });
      tx.category = newCategory;
      renderApp();
      showToast('Kategori güncellendi', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleDeleteExpense() {
    const tx = state.transactions.find((t) => t.id === state.editingTxId);
    if (!tx) return;

    const delBtn = document.getElementById('edit-modal-delete-btn');
    if (state.confirmDeleteTxId !== tx.id) {
      state.confirmDeleteTxId = tx.id;
      if (delBtn) {
        delBtn.textContent = 'Emin misiniz? Silmek için tekrar dokunun';
        delBtn.classList.add('btn-danger-solid');
      }
      return;
    }

    closeModal('edit-modal');

    if (!state.apiUrl || !state.apiSecret) {
      state.transactions = state.transactions.filter((t) => t.id !== tx.id);
      state.manualCash = Math.round((state.manualCash + tx.amount) * 100) / 100;
      renderApp();
      showToast('Kayıt silindi (Örnek)', false);
      return;
    }

    try {
      const res = await api('delete_expense', { id: tx.id });
      state.transactions = state.transactions.filter((t) => t.id !== tx.id);
      if (res && res.manualCash !== undefined) {
        state.manualCash = Number(res.manualCash);
      }
      renderApp();
      showToast('Kayıt Silinenler arşivine taşındı', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleUndoLast() {
    if (!state.lastAddedTx || !state.lastAddedTx.id) return;
    const target = state.lastAddedTx;
    state.lastAddedTx = null;
    document.getElementById('toast-box').classList.add('hidden');

    if (!state.apiUrl || !state.apiSecret) {
      state.transactions = state.transactions.filter((t) => t.id !== target.id);
      state.manualCash = Math.round((state.manualCash + target.amount) * 100) / 100;
      renderApp();
      showToast('Son işlem geri alındı', false);
      return;
    }

    try {
      const res = await api('delete_expense', { id: target.id });
      state.transactions = state.transactions.filter((t) => t.id !== target.id);
      if (res && res.manualCash !== undefined) {
        state.manualCash = Number(res.manualCash);
      }
      renderApp();
      showToast('Son işlem geri alındı', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleSaveInlineCash() {
    const inp = document.getElementById('inline-cash-input');
    const val = inp ? parseFloat(inp.value) : NaN;
    state.editingCashInline = false;

    if (isNaN(val) || val < 0 || val > 10000000) {
      renderApp();
      return;
    }

    if (!state.apiUrl || !state.apiSecret) {
      state.manualCash = val;
      renderApp();
      showToast('Bakiye güncellendi (Örnek)', false);
      return;
    }

    try {
      const res = await api('update_cash', { amount: val });
      state.manualCash = res && res.manualCash !== undefined ? Number(res.manualCash) : val;
      renderApp();
      showToast('Bakiye güncellendi', false);
    } catch (err) {
      renderApp();
      showToast(err.message, false);
    }
  }

  // Merkezi Olay Dinleyicisi (Inline onclick yok)
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    if (action === 'switch-tab') {
      state.activeTab = target.dataset.tab || 'cuzdan';
      state.editingCashInline = false;
      saveStorage(STORAGE_KEYS.TAB, state.activeTab);
      renderApp();
    } else if (action === 'select-week') {
      state.activeWeekCode = target.dataset.week || 'W1';
      renderApp();
    } else if (action === 'sync-now') {
      syncSnapshot(false);
    } else if (action === 'open-settings') {
      const urlInp = document.getElementById('settings-url');
      const secInp = document.getElementById('settings-secret');
      if (urlInp) urlInp.value = state.apiUrl;
      if (secInp) secInp.value = state.apiSecret;
      openModal('settings-modal');
    } else if (action === 'save-settings') {
      handleSaveSettings();
    } else if (action === 'forget-settings') {
      handleForgetSettings();
    } else if (action === 'open-add-modal') {
      const amtInp = document.getElementById('add-amount');
      const merchInp = document.getElementById('add-merchant');
      const weekSel = document.getElementById('add-week');
      if (amtInp) amtInp.value = '';
      if (merchInp) merchInp.value = '';
      if (weekSel) weekSel.value = state.activeWeekCode;
      renderAddCategoryButtons();
      openModal('add-modal');
    } else if (action === 'quick-amount') {
      const delta = Number(target.dataset.delta) || 0;
      const amtInp = document.getElementById('add-amount');
      if (amtInp) {
        const cur = parseFloat(amtInp.value) || 0;
        amtInp.value = String(cur + delta);
      }
    } else if (action === 'pick-add-category') {
      state.selectedAddCategory = target.dataset.category;
      renderAddCategoryButtons();
    } else if (action === 'submit-expense') {
      handleSubmitExpense();
    } else if (action === 'open-edit-tx') {
      const tx = state.transactions.find((t) => t.id === target.dataset.txId);
      if (!tx) return;
      state.editingTxId = tx.id;
      state.selectedEditCategory = tx.category;
      state.confirmDeleteTxId = null;
      document.getElementById('edit-modal-merchant').textContent = tx.merchant;
      document.getElementById('edit-modal-sub').textContent = formatTL(tx.amount, true) + ' · ' + tx.dateText;
      const learnCb = document.getElementById('edit-modal-learn');
      if (learnCb) learnCb.checked = false;
      const delBtn = document.getElementById('edit-modal-delete-btn');
      if (delBtn) {
        delBtn.textContent = 'Bu Harcamayı Sil';
        delBtn.classList.remove('btn-danger-solid');
      }
      renderEditCategoryButtons();
      openModal('edit-modal');
    } else if (action === 'pick-edit-category') {
      state.selectedEditCategory = target.dataset.category;
      renderEditCategoryButtons();
    } else if (action === 'save-edited-category') {
      handleSaveEditedCategory();
    } else if (action === 'request-delete-expense') {
      handleDeleteExpense();
    } else if (action === 'undo-last') {
      handleUndoLast();
    } else if (action === 'edit-inline-cash') {
      state.editingCashInline = true;
      renderApp();
    } else if (action === 'save-inline-cash') {
      handleSaveInlineCash();
    } else if (action === 'close-modal') {
      closeModal(target.dataset.modal);
    } else if (action === 'close-modal-backdrop') {
      if (event.target === target) {
        closeModal(target.dataset.modal);
      }
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target && target.dataset && target.dataset.action === 'change-period') {
      state.selectedPeriod = target.value;
      saveStorage(STORAGE_KEYS.PERIOD, state.selectedPeriod);
      renderApp();
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (target && target.dataset && target.dataset.action === 'search-defter') {
      state.searchQuery = target.value;
      renderApp();
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    renderApp();
    if (state.apiUrl && state.apiSecret) {
      syncSnapshot(true);
    }
  });
})();