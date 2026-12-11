/**
 * Aile Bütçesi — Mobil Kokpit (Cüzdan, Defter, Hedef Kağıdı)
 * Google Sheets Web App ile senkron çalışan sıfır-bağımlılıklı istemci.
 */

const STORAGE_KEYS = {
  URL: 'ab_api_url_v2',
  SECRET: 'ab_api_secret_v2',
  CACHE: 'ab_snapshot_cache_v3',
  PERIOD: 'ab_selected_period_v3'
};

const PERIOD_SEQUENCE = [
  'Kas 2026',
  'Ara 2026',
  'Oca 2027',
  'Şub 2027',
  'Mar 2027',
  'Nis 2027',
  'May 2027'
];

const PERIOD_META = {
  'Kas 2026': { label: 'Kas 2026', title: '5 Kas – 4 Ara 2026', daysTotal: 30, startDay: 5, startMonth: 11, startYear: 2026 },
  'Ara 2026': { label: 'Ara 2026', title: '5 Ara – 4 Oca 2027', daysTotal: 31, startDay: 5, startMonth: 12, startYear: 2026 },
  'Oca 2027': { label: 'Oca 2027', title: '5 Oca – 4 Şub 2027', daysTotal: 31, startDay: 5, startMonth: 1, startYear: 2027 },
  'Şub 2027': { label: 'Şub 2027', title: '5 Şub – 4 Mar 2027', daysTotal: 28, startDay: 5, startMonth: 2, startYear: 2027 },
  'Mar 2027': { label: 'Mar 2027', title: '5 Mar – 4 Nis 2027', daysTotal: 31, startDay: 5, startMonth: 3, startYear: 2027 },
  'Nis 2027': { label: 'Nis 2027', title: '5 Nis – 4 May 2027', daysTotal: 30, startDay: 5, startMonth: 4, startYear: 2027 },
  'May 2027': { label: 'May 2027', title: '5 May – 4 Haz 2027', daysTotal: 31, startDay: 5, startMonth: 5, startYear: 2027 }
};

const WEEKS = [
  { id: 'ALL', label: 'Tüm Ay', rangeText: '5 – 4' },
  { id: 'W1', label: '1. Hafta', rangeText: '5–11' },
  { id: 'W2', label: '2. Hafta', rangeText: '12–18' },
  { id: 'W3', label: '3. Hafta', rangeText: '19–25' },
  { id: 'W4', label: '4. Hafta', rangeText: '26–4' }
];

const CATEGORY_VISUALS = [
  { icon: '🛒', color: '#10B981' },
  { icon: '🎓', color: '#0EA5E9' },
  { icon: '📦', color: '#8B5CF6' },
  { icon: '✨', color: '#EC4899' },
  { icon: '🥐', color: '#F59E0B' },
  { icon: '⚡', color: '#06B6D4' }
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-0', name: 'Market ve yemek', ceiling: 21000, weeklyLimit: 5250 },
  { id: 'cat-1', name: 'Meryem harçlık', ceiling: 4000, weeklyLimit: 1000 },
  { id: 'cat-2', name: 'Online alışveriş', ceiling: 4500, weeklyLimit: 1125 },
  { id: 'cat-3', name: 'Kozmetik ve kişisel bakım', ceiling: 2500, weeklyLimit: 625 },
  { id: 'cat-4', name: 'Fırın, ulaşım, sağlık, ufak giderler', ceiling: 6000, weeklyLimit: 1500 },
  { id: 'cat-5', name: 'Volkan harçlık', ceiling: 5000, weeklyLimit: 1250 }
];

const DEFAULT_PERIOD_PLANS = {
  'Ara 2026': {
    income: 103750,
    fixedExpenses: 51446.23,
    flexCeiling: 43000,
    netDiff: 9303.77,
    closingDebt: 102345.12,
    fullRangeText: '5 Ara – 4 Oca 2027',
    stageNote: 'Aktif Dönem · Finansal Özgürlük Planı 1. Aşama',
    incomeItems: [
      { name: 'İş yeri maaşı', detail: 'Ayın 5 ve 20si', amount: 69500, share: '67,0%' },
      { name: 'Garanti emekli maaşı', detail: 'Ayın 18i', amount: 34250, share: '33,0%' }
    ],
    expenseItems: [
      { name: 'Site aidatı', detail: 'Aylık sabit', amount: 5210, share: '5,0%' },
      { name: 'Fatura ve abonelik', detail: 'Aylık sabit', amount: 5000, share: '4,8%' },
      { name: 'Bağış', detail: 'Aylık düzenli', amount: 500, share: '0,5%' },
      { name: 'Eğitim ödemesi', detail: 'Şubat 2027 son', amount: 10000, share: '9,6%' },
      { name: 'Kart taksitleri', detail: 'Kredi kartı taksitleri', amount: 21401.36, share: '20,6%' },
      { name: 'Epilasyon borcu', detail: 'Aralık 2026 - Nisan 2027', amount: 4400, share: '4,2%' },
      { name: 'Tahmini avans faizi', detail: 'Garanti KMH', amount: 4934.87, share: '4,8%' },
      { name: 'Esnek harcamalar (tavan)', detail: '6 kategori tavanı', amount: 43000, share: '41,4%' }
    ]
  }
};

function computeCalendarPeriodTr(nowDate) {
  const d = nowDate instanceof Date && !isNaN(nowDate.getTime()) ? nowDate : new Date();
  let y = d.getFullYear();
  let m = d.getMonth();
  if (d.getDate() < 5) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const label = months[m] + ' ' + y;
  return PERIOD_META[label] ? label : 'Ara 2026';
}

const INITIAL_CALENDAR_PERIOD = computeCalendarPeriodTr(new Date());

const state = {
  activeTab: 'cuzdan',
  selectedPeriod: INITIAL_CALENDAR_PERIOD,
  selectedWeek: 'ALL',
  searchQuery: '',
  isSyncing: false,
  lastSyncStatus: 'idle',
  lastErrorMessage: '',
  apiUrl: '',
  apiSecret: '',
  manualCash: 0,
  categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
  periodPlans: JSON.parse(JSON.stringify(DEFAULT_PERIOD_PLANS)),
  transactions: [],
  addModal: {
    open: false,
    amount: '',
    category: DEFAULT_CATEGORIES[0].name,
    merchant: '',
    week: 'W1'
  },
  editModal: {
    open: false,
    txId: null,
    selectedCategory: '',
    learnRule: false,
    confirmDelete: false
  },
  toast: {
    message: '',
    undoTx: null,
    timerId: null
  }
};

function formatCurrencyTr(amount) {
  const num = Number(amount);
  const safe = isNaN(num) ? 0 : num;
  return safe.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' TL';
}

function formatWholeTr(amount) {
  const num = Math.round(Number(amount) || 0);
  return num.toLocaleString('tr-TR') + ' TL';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getPeriodMeta(periodKey) {
  return PERIOD_META[periodKey] || PERIOD_META[INITIAL_CALENDAR_PERIOD] || PERIOD_META['Ara 2026'];
}

function getPeriodPlan(periodKey) {
  const base = state.periodPlans[periodKey] || state.periodPlans[INITIAL_CALENDAR_PERIOD] || DEFAULT_PERIOD_PLANS['Ara 2026'];
  const meta = getPeriodMeta(periodKey);
  const flexCeiling = Number(base.flexCeiling) || 43000;
  const fixedExpenses = Number(base.fixedExpenses) || 51446.23;
  const income = Number(base.income) || 103750;
  const totalExpense = Number(base.totalExpense) || (fixedExpenses + flexCeiling);
  const netDiff = typeof base.netDiff === 'number' && !isNaN(base.netDiff)
    ? base.netDiff
    : (income - totalExpense);
  const closingDebt = typeof base.closingDebt === 'number' && !isNaN(base.closingDebt)
    ? base.closingDebt
    : Math.max(0, 111648.89 - netDiff);

  return {
    ...base,
    fullRangeText: base.fullRangeText || meta.title,
    stageNote: base.stageNote || 'Finansal Özgürlük Planı',
    income,
    fixedExpenses,
    flexCeiling,
    totalExpense,
    netDiff,
    closingDebt,
    incomeItems: Array.isArray(base.incomeItems) && base.incomeItems.length > 0
      ? base.incomeItems
      : DEFAULT_PERIOD_PLANS['Ara 2026'].incomeItems,
    expenseItems: Array.isArray(base.expenseItems) && base.expenseItems.length > 0
      ? base.expenseItems
      : DEFAULT_PERIOD_PLANS['Ara 2026'].expenseItems
  };
}

function getPeriodTransactions() {
  return state.transactions.filter((tx) => tx.period === state.selectedPeriod);
}

function getFilteredTransactions() {
  const periodTxs = getPeriodTransactions();
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) return periodTxs;
  return periodTxs.filter(
    (tx) =>
      String(tx.merchant || '').toLowerCase().includes(q) ||
      String(tx.category || '').toLowerCase().includes(q) ||
      String(tx.dateText || '').toLowerCase().includes(q)
  );
}

function getBudgetSummary() {
  const plan = getPeriodPlan(state.selectedPeriod);
  const periodTxs = getPeriodTransactions();
  const isAll = state.selectedWeek === 'ALL';

  const weekTxs = isAll
    ? periodTxs
    : periodTxs.filter((tx) => tx.week === state.selectedWeek);

  const totalSpent = periodTxs.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const activeSpent = weekTxs.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const periodCeiling = plan.flexCeiling;
  const activeLimit = isAll ? periodCeiling : Math.round(periodCeiling / 4);
  const activeRemaining = activeLimit - activeSpent;
  const totalRemaining = periodCeiling - totalSpent;

  const meta = getPeriodMeta(state.selectedPeriod);
  const now = new Date();
  const isCurrentPeriod = state.selectedPeriod === INITIAL_CALENDAR_PERIOD;
  let elapsedDays = isAll ? meta.daysTotal : 7;
  let totalDays = isAll ? meta.daysTotal : 7;

  if (!isAll) {
    const weekMap = { W1: [5, 11], W2: [12, 18], W3: [19, 25], W4: [26, 4] };
    const bounds = weekMap[state.selectedWeek] || [5, 11];
    const startD = bounds[0];
    const endD = bounds[1];
    totalDays = startD <= endD ? (endD - startD + 1) : 10;
    const day = now.getDate();
    if (isCurrentPeriod) {
      if (state.selectedWeek === 'W1' && day >= 5 && day <= 11) elapsedDays = day - 4;
      else if (state.selectedWeek === 'W2' && day >= 12 && day <= 18) elapsedDays = day - 11;
      else if (state.selectedWeek === 'W3' && day >= 19 && day <= 25) elapsedDays = day - 18;
      else if (state.selectedWeek === 'W4') elapsedDays = day >= 26 ? (day - 25) : (day + 5);
      else elapsedDays = totalDays;
    } else {
      elapsedDays = totalDays;
    }
    elapsedDays = Math.max(1, Math.min(totalDays, elapsedDays));
  } else if (isCurrentPeriod) {
    const day = now.getDate();
    elapsedDays = day >= 5 ? (day - 4) : (day + 26);
    elapsedDays = Math.max(1, Math.min(totalDays, elapsedDays));
  }

  const paceRatio = totalDays > 0 ? elapsedDays / totalDays : 1;
  const spendRatio = activeLimit > 0 ? activeSpent / activeLimit : 0;
  const expectedSpent = activeLimit * paceRatio;
  const paceDelta = activeSpent - expectedSpent;
  const dailyAllowance = Math.max(0, activeRemaining / Math.max(1, totalDays - elapsedDays + 1));

  const categoryBreakdowns = state.categories.map((cat, idx) => {
    const visual = CATEGORY_VISUALS[idx % CATEGORY_VISUALS.length];
    const catCeiling = Number(cat.ceiling) || 0;
    const catLimit = isAll ? catCeiling : Math.round(catCeiling / 4);
    const catTxs = weekTxs.filter((tx) => tx.category === cat.name);
    const spent = catTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const remaining = catLimit - spent;
    const pct = catLimit > 0 ? Math.min(100, Math.round((spent / catLimit) * 100)) : 0;
    const lastTx = catTxs.length > 0 ? catTxs[0] : null;

    return {
      ...cat,
      ...visual,
      limit: catLimit,
      spent,
      remaining,
      pct,
      txCount: catTxs.length,
      lastTx
    };
  });

  const activeWeekObj = WEEKS.find((w) => w.id === state.selectedWeek) || WEEKS[0];

  return {
    plan,
    meta,
    activeWeekObj,
    totalSpent,
    activeSpent,
    periodCeiling,
    activeLimit,
    activeRemaining,
    totalRemaining,
    elapsedDays,
    totalDays,
    paceRatio,
    spendRatio,
    paceDelta,
    dailyAllowance,
    categoryBreakdowns
  };
}

function loadPersistedState() {
  try {
    const url = localStorage.getItem(STORAGE_KEYS.URL) || '';
    const secret = localStorage.getItem(STORAGE_KEYS.SECRET) || '';
    const savedPeriod = localStorage.getItem(STORAGE_KEYS.PERIOD) || '';
    const rawCache = localStorage.getItem(STORAGE_KEYS.CACHE);

    state.apiUrl = url.trim();
    state.apiSecret = secret.trim();

    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.manualCash === 'number') state.manualCash = parsed.manualCash;
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) state.categories = parsed.categories;
        if (parsed.periodPlans && typeof parsed.periodPlans === 'object') {
          state.periodPlans = { ...DEFAULT_PERIOD_PLANS, ...parsed.periodPlans };
        }
        if (Array.isArray(parsed.transactions)) state.transactions = parsed.transactions;
      }
    }

    if (savedPeriod && PERIOD_META[savedPeriod]) {
      state.selectedPeriod = savedPeriod;
    } else {
      state.selectedPeriod = INITIAL_CALENDAR_PERIOD;
    }
  } catch (_) {
    state.selectedPeriod = INITIAL_CALENDAR_PERIOD;
  }
}

function persistCurrentStateToCache() {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CACHE,
      JSON.stringify({
        manualCash: state.manualCash,
        categories: state.categories,
        periodPlans: state.periodPlans,
        transactions: state.transactions
      })
    );
    localStorage.setItem(STORAGE_KEYS.PERIOD, state.selectedPeriod);
  } catch (_) {}
}

function saveConnectionCredentials(url, secret) {
  const cleanUrl = String(url || '').trim();
  const cleanSecret = String(secret || '').trim();
  state.apiUrl = cleanUrl;
  state.apiSecret = cleanSecret;
  try {
    if (cleanUrl) localStorage.setItem(STORAGE_KEYS.URL, cleanUrl);
    else localStorage.removeItem(STORAGE_KEYS.URL);

    if (cleanSecret) localStorage.setItem(STORAGE_KEYS.SECRET, cleanSecret);
    else localStorage.removeItem(STORAGE_KEYS.SECRET);
  } catch (_) {}
}

function clearConnectionCredentials() {
  state.apiUrl = '';
  state.apiSecret = '';
  try {
    localStorage.removeItem(STORAGE_KEYS.URL);
    localStorage.removeItem(STORAGE_KEYS.SECRET);
    localStorage.removeItem(STORAGE_KEYS.CACHE);
  } catch (_) {}
}

async function callBackendApi(action, extraPayload = {}) {
  if (!state.apiUrl) {
    throw new Error('Önce ayarlar (⚙️) menüsünden Google Apps Script Web App URL girin.');
  }
  if (!state.apiSecret) {
    throw new Error('Güvenlik anahtarı (WEBHOOK_SECRET) zorunludur.');
  }

  const response = await fetch(state.apiUrl, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      sifre: state.apiSecret,
      action,
      ...extraPayload
    })
  });

  const rawText = await response.text();
  let json;
  try {
    json = JSON.parse(rawText);
  } catch (_) {
    throw new Error('Sunucudan geçersiz JSON yanıtı alındı.');
  }

  if (!json || json.ok !== true) {
    throw new Error((json && json.error) || 'Sunucu işlemi başarısız oldu.');
  }

  return json.data;
}

async function syncSnapshot(options = {}) {
  const silent = Boolean(options.silent);
  const resetToCalendar = Boolean(options.resetToCalendar);

  if (!state.apiUrl || !state.apiSecret) {
    state.lastSyncStatus = 'error';
    state.lastErrorMessage = 'Bağlantı veya güvenlik anahtarı eksik';
    renderApp();
    return false;
  }

  state.isSyncing = true;
  state.lastErrorMessage = '';
  renderHeaderOnly();

  try {
    const data = await callBackendApi('snapshot', {
      period: resetToCalendar ? INITIAL_CALENDAR_PERIOD : state.selectedPeriod
    });

    if (typeof data.manualCash === 'number') {
      state.manualCash = data.manualCash;
    }
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      state.categories = data.categories;
    }
    if (data.periodPlans && typeof data.periodPlans === 'object') {
      state.periodPlans = { ...DEFAULT_PERIOD_PLANS, ...data.periodPlans };
    }
    if (Array.isArray(data.transactions)) {
      state.transactions = data.transactions;
    }

    const serverActive = data.calendarPeriod || data.activePeriod || INITIAL_CALENDAR_PERIOD;
    if (resetToCalendar || !PERIOD_META[state.selectedPeriod]) {
      state.selectedPeriod = PERIOD_META[serverActive] ? serverActive : INITIAL_CALENDAR_PERIOD;
    }

    state.lastSyncStatus = 'live';
    state.lastErrorMessage = '';
    persistCurrentStateToCache();
    renderApp();

    if (!silent) {
      showToast(`Güncel veri alındı (${state.transactions.length} işlem · ${state.selectedPeriod})`);
    }
    return true;
  } catch (err) {
    state.lastSyncStatus = 'error';
    state.lastErrorMessage = err.message || 'Bağlantı hatası';
    renderApp();
    if (!silent) {
      showToast(state.lastErrorMessage);
    }
    return false;
  } finally {
    state.isSyncing = false;
    renderHeaderOnly();
  }
}

function showToast(message, undoTx = null) {
  if (state.toast.timerId) {
    clearTimeout(state.toast.timerId);
    state.toast.timerId = null;
  }
  state.toast.message = message;
  state.toast.undoTx = undoTx;
  renderToast();

  state.toast.timerId = setTimeout(() => {
    state.toast.message = '';
    state.toast.undoTx = null;
    state.toast.timerId = null;
    renderToast();
  }, undoTx ? 6000 : 3200);
}

function renderToast() {
  const box = document.getElementById('toast-box');
  const textEl = document.getElementById('toast-text');
  const undoBtn = document.getElementById('toast-undo-btn');
  if (!box || !textEl || !undoBtn) return;

  if (!state.toast.message) {
    box.classList.add('hidden');
    return;
  }

  textEl.textContent = state.toast.message;
  if (state.toast.undoTx) undoBtn.classList.remove('hidden');
  else undoBtn.classList.add('hidden');
  box.classList.remove('hidden');
}

function renderHeaderHtml() {
  const dotClass = state.lastSyncStatus === 'live' ? 'status-dot live' : 'status-dot';
  const statusLabel = state.isSyncing
    ? 'Senkron...'
    : state.lastSyncStatus === 'live'
      ? 'Canlı'
      : 'Önbellek';

  const periodOptions = PERIOD_SEQUENCE.map((pKey) => {
    const selected = pKey === state.selectedPeriod ? 'selected' : '';
    return `<option value="${escapeHtml(pKey)}" ${selected}>${escapeHtml(pKey)}</option>`;
  }).join('');

  return `
    <header class="top-header">
      <div class="header-left">
        <h1 class="app-title">Aile Bütçesi</h1>
        <button type="button" data-action="sync-now" class="status-pill" title="Sunucudan canlı veriyi yenile">
          <span class="${dotClass}"></span>
          <span>${statusLabel}</span>
        </button>
      </div>
      <div class="header-right">
        <div class="period-select-wrap">
          <select id="period-select" data-action="change-period" aria-label="Bütçe Dönemi" class="period-select">
            ${periodOptions}
          </select>
          <span class="period-caret">▼</span>
        </div>
        <button type="button" data-action="open-settings" class="gear-btn" aria-label="Bağlantı Ayarları">⚙️</button>
      </div>
    </header>
  `;
}

function renderHeaderOnly() {
  const existing = document.querySelector('.top-header');
  if (!existing) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = renderHeaderHtml();
  if (wrapper.firstElementChild) {
    existing.replaceWith(wrapper.firstElementChild);
  }
}

function renderCuzdanTab(summary) {
  const {
    plan,
    activeWeekObj,
    activeSpent,
    activeLimit,
    activeRemaining,
    elapsedDays,
    totalDays,
    paceRatio,
    spendRatio,
    paceDelta,
    dailyAllowance,
    categoryBreakdowns
  } = summary;

  const pacePct = Math.min(100, Math.round(spendRatio * 100));
  const markerLeft = Math.min(98, Math.max(2, Math.round(paceRatio * 100)));
  const isOverPace = paceDelta > 0;
  const paceTagText = isOverPace
    ? `+${formatWholeTr(paceDelta)} Hızlı`
    : paceDelta < -50
      ? `${formatWholeTr(Math.abs(paceDelta))} Geride`
      : 'Dengede';

  const paceFillClass = spendRatio > paceRatio + 0.12
    ? 'pace-fill over'
    : spendRatio > paceRatio
      ? 'pace-fill warn'
      : 'pace-fill';

  const weekPillsHtml = WEEKS.map((w) => {
    const cls = w.id === state.selectedWeek ? 'week-pill active' : 'week-pill';
    return `<button type="button" data-action="select-week" data-week="${w.id}" class="${cls}">${w.label}</button>`;
  }).join('');

  const totalCatSpentForBar = categoryBreakdowns.reduce((s, c) => s + Math.max(0, c.spent), 0);
  const stackedSegmentsHtml = totalCatSpentForBar > 0
    ? categoryBreakdowns
        .filter((c) => c.spent > 0)
        .map((c) => {
          const widthPct = Math.max(2, (c.spent / totalCatSpentForBar) * 100);
          return `<div class="stacked-seg" style="width:${widthPct.toFixed(1)}%;background:${c.color};"></div>`;
        })
        .join('')
    : '';

  const catCardsHtml = categoryBreakdowns.map((cat) => {
    const isOver = cat.remaining < 0;
    const remClass = isOver ? 'cat-mid-val num text-rose' : 'cat-mid-val num';
    const lastLine = cat.lastTx
      ? `Son: ${escapeHtml(cat.lastTx.merchant)} (-${formatWholeTr(cat.lastTx.amount)})`
      : `${activeWeekObj.label} işlem yok`;

    return `
      <article class="spendee-card">
        <div class="cat-card-top">
          <div class="cat-card-left">
            <div class="cat-badge" style="background:${cat.color};">${cat.icon}</div>
            <div class="min-w-0">
              <h3 class="cat-name truncate">${escapeHtml(cat.name)}</h3>
              <p class="cat-sub truncate">${lastLine}</p>
            </div>
          </div>
          <span class="cat-limit num">${formatWholeTr(cat.limit)}</span>
        </div>

        <div class="cat-card-mid">
          <div>
            <span class="cat-mid-label">${activeWeekObj.label} Kalan</span>
            <p class="${remClass}">${formatWholeTr(cat.remaining)}</p>
          </div>
          <div class="metric-right">
            <span class="cat-mid-label">Harcanan (%${cat.pct})</span>
            <p class="cat-mid-val num text-rose">${formatWholeTr(cat.spent)}</p>
          </div>
        </div>

        <div class="progress-track">
          <div class="progress-fill" style="width:${cat.pct}%;background:${isOver ? '#E11D48' : cat.color};"></div>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section class="animate-tab">
      ${renderHeaderHtml()}

      <div class="hero-card">
        <div class="hero-top-row">
          <span class="hero-kicker">${escapeHtml(plan.fullRangeText)}</span>
          <span class="hero-badge">${activeWeekObj.label} (${activeWeekObj.rangeText})</span>
        </div>

        <div class="hero-main-row">
          <div>
            <span class="hero-sublabel">${activeWeekObj.label} Kalan Esnek Bütçe</span>
            <div class="hero-amount num ${activeRemaining < 0 ? 'text-rose-light' : ''}">${formatCurrencyTr(activeRemaining)}</div>
          </div>
          <div class="today-pill-box">
            <span class="today-pill-label">Günlük İzin</span>
            <span class="today-pill-val num ${activeRemaining < 0 ? 'warn' : ''}">${formatWholeTr(dailyAllowance)}</span>
          </div>
        </div>

        <div class="pace-strip">
          <div class="pace-strip-top">
            <span class="pace-strip-title">Harcama Hızı (${elapsedDays}/${totalDays}. gün)</span>
            <span class="pace-strip-tag ${isOverPace ? 'over' : ''}">${paceTagText} (%${pacePct})</span>
          </div>
          <div class="pace-track">
            <div class="${paceFillClass}" style="width:${pacePct}%;"></div>
            <div class="pace-marker" style="left:${markerLeft}%;"></div>
          </div>
        </div>

        <div class="week-pills">
          ${weekPillsHtml}
        </div>

        <div class="stacked-bar">
          ${stackedSegmentsHtml}
        </div>

        <div class="hero-metrics">
          <div>
            <span class="metric-label">${activeWeekObj.label} Tavan</span>
            <span class="metric-value num">${formatCurrencyTr(activeLimit)}</span>
          </div>
          <div class="metric-right">
            <span class="metric-label metric-label-rose">${activeWeekObj.label} Harcanan</span>
            <span class="metric-value num text-rose-light">${formatCurrencyTr(activeSpent)}</span>
          </div>
        </div>
      </div>

      <div class="section-header">
        <h2 class="section-kicker">KATEGORİ DAĞILIMI (${escapeHtml(activeWeekObj.label.toUpperCase())})</h2>
        <span class="section-meta num">Tavan: ${formatWholeTr(activeLimit)}</span>
      </div>

      <div class="card-stack">
        ${catCardsHtml}
      </div>
    </section>
  `;
}

function renderDefterTab(summary) {
  const { periodCeiling, totalSpent, totalRemaining } = summary;
  const filtered = getFilteredTransactions();

  const rowsHtml = filtered.length > 0
    ? filtered.map((tx) => `
        <button type="button" data-action="open-edit-modal" data-tx-id="${escapeHtml(tx.id)}" class="tx-row">
          <div class="min-w-0">
            <p class="tx-merchant truncate">${escapeHtml(tx.merchant)}</p>
            <p class="tx-cat truncate">${escapeHtml(tx.category)}</p>
            <p class="tx-meta">${escapeHtml(tx.dateText || '')} · ${escapeHtml(tx.week || '')} · ${escapeHtml(tx.source || 'Kayıt')}</p>
          </div>
          <div class="tx-right">
            <p class="tx-amount num">-${formatCurrencyTr(tx.amount)}</p>
            <span class="tx-edit-hint">Düzenle</span>
          </div>
        </button>
      `).join('')
    : `<div style="padding:24px 8px;text-align:center;color:#64748B;font-size:12px;">Bu dönemde eşleşen harcama kaydı bulunamadı.</div>`;

  return `
    <section class="animate-tab">
      ${renderHeaderHtml()}

      <div class="defter-header">
        <div>
          <h2 class="page-title">Günlük Defter</h2>
          <p class="page-sub">${escapeHtml(state.selectedPeriod)} dönemi canlı harcama hareketleri</p>
        </div>
        <span class="count-pill num">${filtered.length} kayıt</span>
      </div>

      <div class="summary-box">
        <div class="summary-head">
          <h3 class="summary-head-title">DÖNEM ÖZETİ</h3>
          <span class="summary-period-badge">${escapeHtml(state.selectedPeriod)}</span>
        </div>

        <div class="summary-row">
          <span class="cat-mid-label">Dönem Esnek Tavanı</span>
          <span class="cat-name num">${formatCurrencyTr(periodCeiling)}</span>
        </div>

        <div class="summary-row">
          <span class="cat-mid-label">Dönem Toplam Harcanan</span>
          <span class="cat-name num text-rose">-${formatCurrencyTr(totalSpent)}</span>
        </div>

        <div class="summary-row">
          <span class="cat-name">Anlık Kalan Esnek Bakiye</span>
          <span class="instant-rem-val num ${totalRemaining < 0 ? 'text-rose' : ''}">${formatCurrencyTr(totalRemaining)}</span>
        </div>
      </div>

      <input
        id="defter-search-input"
        type="search"
        value="${escapeHtml(state.searchQuery)}"
        placeholder="İş yeri, kategori veya tarih ara..."
        class="search-input"
      />

      <div class="tx-list-card">
        ${rowsHtml}
      </div>
    </section>
  `;
}

function renderPlanTab(summary) {
  const { plan, totalSpent } = summary;
  const remainingFlex = plan.flexCeiling - totalSpent;
  const flexPct = plan.flexCeiling > 0
    ? Math.min(100, Math.round((totalSpent / plan.flexCeiling) * 100))
    : 0;

  const incHtml = plan.incomeItems.map((item) => `
    <div class="plan-item-row">
      <div class="min-w-0">
        <p class="tx-merchant truncate">${escapeHtml(item.name)}</p>
        <p class="tx-meta truncate">${escapeHtml(item.detail || '')}${item.share ? ` · %${escapeHtml(item.share.replace('%', ''))}` : ''}</p>
      </div>
      <span class="cat-limit num">${formatCurrencyTr(item.amount)}</span>
    </div>
  `).join('');

  const expHtml = plan.expenseItems.map((item) => `
    <div class="plan-item-row">
      <div class="min-w-0">
        <p class="tx-merchant truncate">${escapeHtml(item.name)}</p>
        <p class="tx-meta truncate">${escapeHtml(item.detail || '')}${item.share ? ` · %${escapeHtml(item.share.replace('%', ''))}` : ''}</p>
      </div>
      <span class="tx-amount num">${formatCurrencyTr(item.amount)}</span>
    </div>
  `).join('');

  return `
    <section class="animate-tab">
      ${renderHeaderHtml()}

      <div class="defter-header">
        <div>
          <h2 class="page-title">Aylık Hedef Kağıdı</h2>
          <p class="page-sub">${escapeHtml(state.selectedPeriod)} · ${escapeHtml(plan.fullRangeText)}</p>
        </div>
        <span class="count-pill">${escapeHtml(state.selectedPeriod)}</span>
      </div>

      <div class="emerald-tint-card">
        <span class="hero-kicker" style="color:#047857;">DÖNEM PLAN ÖZETİ</span>
        <p class="tx-meta" style="margin-top:4px;">${escapeHtml(plan.stageNote)}</p>

        <div class="goal-banner">
          <div class="goal-banner-top">
            <span class="cat-name">Esnek Harcama Kullanımı</span>
            <span class="cat-limit num">%${flexPct}</span>
          </div>
          <div class="progress-track" style="margin-top:6px;">
            <div class="progress-fill" style="width:${flexPct}%;background:${remainingFlex < 0 ? '#E11D48' : '#059669'};"></div>
          </div>
          <div class="goal-banner-foot num">
            <span>Harcanan: ${formatWholeTr(totalSpent)}</span>
            <span>Kalan: ${formatWholeTr(remainingFlex)}</span>
          </div>
        </div>

        <div class="grid-2">
          <div class="spendee-card" style="padding:10px;border-radius:16px;">
            <span class="cat-mid-label">Aylık Toplam Gelir</span>
            <p class="cat-mid-val num text-emerald">${formatWholeTr(plan.income)}</p>
          </div>
          <div class="spendee-card" style="padding:10px;border-radius:16px;">
            <span class="cat-mid-label">Sabit &amp; Kredi/Taksit</span>
            <p class="cat-mid-val num">${formatWholeTr(plan.fixedExpenses)}</p>
          </div>
          <div class="spendee-card" style="padding:10px;border-radius:16px;">
            <span class="cat-mid-label">Esnek Tavan</span>
            <p class="cat-mid-val num">${formatWholeTr(plan.flexCeiling)}</p>
          </div>
          <div class="spendee-card" style="padding:10px;border-radius:16px;">
            <span class="cat-mid-label">Tahmini Kapanış Borcu</span>
            <p class="cat-mid-val num">${formatWholeTr(plan.closingDebt)}</p>
          </div>
        </div>
      </div>

      <div class="plan-sheet-card">
        <div class="plan-sheet-head">
          <h3 class="section-kicker">GELİR KALEMLERİ</h3>
        </div>
        <div class="plan-rows-pad">
          ${incHtml}
        </div>
        <div class="plan-total-income">
          <span class="cat-name">Toplam Gelir</span>
          <span class="cat-limit num">${formatCurrencyTr(plan.income)}</span>
        </div>

        <div class="plan-sheet-head">
          <h3 class="section-kicker">GİDER &amp; BÜTÇE KALEMLERİ</h3>
        </div>
        <div class="plan-rows-pad">
          ${expHtml}
        </div>
        <div class="plan-total-expense">
          <span class="cat-name">Toplam Gider</span>
          <span class="tx-amount num">${formatCurrencyTr(plan.totalExpense)}</span>
        </div>
        <div class="plan-net-diff">
          <span class="cat-name" style="color:#FFFFFF;">Net Fark (Gelir - Gider)</span>
          <span class="cat-name num" style="color:#6EE7B7;">${formatCurrencyTr(plan.netDiff)}</span>
        </div>
      </div>
    </section>
  `;
}

function renderNavActiveState() {
  ['cuzdan', 'defter', 'plan'].forEach((tab) => {
    const btn = document.getElementById(`nav-${tab}`);
    if (!btn) return;
    if (state.activeTab === tab) btn.classList.add('active');
    else btn.classList.remove('active');
  });
}

function renderApp() {
  const mainEl = document.getElementById('main-content');
  if (!mainEl) return;

  const summary = getBudgetSummary();
  if (state.activeTab === 'defter') {
    mainEl.innerHTML = renderDefterTab(summary);
  } else if (state.activeTab === 'plan') {
    mainEl.innerHTML = renderPlanTab(summary);
  } else {
    mainEl.innerHTML = renderCuzdanTab(summary);
  }

  renderNavActiveState();
  renderToast();
}

function openSettingsModal() {
  const urlInput = document.getElementById('settings-url');
  const secretInput = document.getElementById('settings-secret');
  if (urlInput) urlInput.value = state.apiUrl;
  if (secretInput) secretInput.value = state.apiSecret;
  document.getElementById('settings-modal')?.classList.remove('hidden');
}

function openAddModal() {
  const now = new Date();
  const day = now.getDate();
  const autoWeek = day >= 5 && day <= 11
    ? 'W1'
    : day >= 12 && day <= 18
      ? 'W2'
      : day >= 19 && day <= 25
        ? 'W3'
        : 'W4';

  state.addModal = {
    open: true,
    amount: '',
    category: state.categories[0]?.name || DEFAULT_CATEGORIES[0].name,
    merchant: '',
    week: state.selectedWeek !== 'ALL' ? state.selectedWeek : autoWeek
  };

  const amountEl = document.getElementById('add-amount');
  const weekEl = document.getElementById('add-week');
  const merchantEl = document.getElementById('add-merchant');
  if (amountEl) amountEl.value = '';
  if (weekEl) weekEl.value = state.addModal.week;
  if (merchantEl) merchantEl.value = '';

  renderAddCategoryGrid();
  document.getElementById('add-modal')?.classList.remove('hidden');
  setTimeout(() => amountEl?.focus(), 60);
}

function renderAddCategoryGrid() {
  const grid = document.getElementById('add-category-grid');
  if (!grid) return;

  grid.innerHTML = state.categories.map((cat, idx) => {
    const visual = CATEGORY_VISUALS[idx % CATEGORY_VISUALS.length];
    const selected = cat.name === state.addModal.category ? 'cat-option-btn selected' : 'cat-option-btn';
    return `
      <button type="button" data-action="pick-add-category" data-category="${escapeHtml(cat.name)}" class="${selected}">
        <span class="mini-badge" style="background:${visual.color};">${visual.icon}</span>
        <span class="truncate">${escapeHtml(cat.name)}</span>
      </button>
    `;
  }).join('');
}

function openEditModal(txId) {
  const tx = state.transactions.find((t) => t.id === txId);
  if (!tx) return;

  state.editModal = {
    open: true,
    txId: tx.id,
    selectedCategory: tx.category || state.categories[0]?.name || '',
    learnRule: false,
    confirmDelete: false
  };

  const titleEl = document.getElementById('edit-modal-merchant');
  const subEl = document.getElementById('edit-modal-sub');
  const learnEl = document.getElementById('edit-modal-learn');
  const delBtn = document.getElementById('edit-modal-delete-btn');

  if (titleEl) titleEl.textContent = tx.merchant;
  if (subEl) subEl.textContent = `${formatCurrencyTr(tx.amount)} · ${tx.dateText || tx.period}`;
  if (learnEl) learnEl.checked = false;
  if (delBtn) {
    delBtn.classList.remove('btn-danger-solid');
    delBtn.classList.add('btn-danger-soft');
    delBtn.textContent = '🗑️ Bu Harcamayı Sil';
  }

  renderEditCategoryOptions();
  document.getElementById('edit-modal')?.classList.remove('hidden');
}

function renderEditCategoryOptions() {
  const container = document.getElementById('edit-category-options');
  if (!container) return;

  container.innerHTML = state.categories.map((cat, idx) => {
    const visual = CATEGORY_VISUALS[idx % CATEGORY_VISUALS.length];
    const selected = cat.name === state.editModal.selectedCategory ? 'edit-cat-row selected' : 'edit-cat-row';
    return `
      <button type="button" data-action="pick-edit-category" data-category="${escapeHtml(cat.name)}" class="${selected}">
        <span style="display:flex;align-items:center;gap:8px;min-width:0;">
          <span class="mini-badge" style="background:${visual.color};">${visual.icon}</span>
          <span class="truncate">${escapeHtml(cat.name)}</span>
        </span>
        <span>${cat.name === state.editModal.selectedCategory ? '✓' : ''}</span>
      </button>
    `;
  }).join('');
}

function closeModal(modalId) {
  document.getElementById(modalId)?.classList.add('hidden');
  if (modalId === 'add-modal') state.addModal.open = false;
  if (modalId === 'edit-modal') state.editModal.open = false;
}

async function handleSaveSettings() {
  const url = document.getElementById('settings-url')?.value || '';
  const secret = document.getElementById('settings-secret')?.value || '';
  saveConnectionCredentials(url, secret);
  closeModal('settings-modal');
  await syncSnapshot({ resetToCalendar: true });
}

function handleForgetSettings() {
  clearConnectionCredentials();
  state.lastSyncStatus = 'idle';
  closeModal('settings-modal');
  renderApp();
  showToast('Bağlantı bilgileri temizlendi.');
}

async function handleSubmitExpense() {
  const amountVal = parseFloat(document.getElementById('add-amount')?.value || '0');
  const weekVal = document.getElementById('add-week')?.value || 'W1';
  const merchantVal = (document.getElementById('add-merchant')?.value || '').trim().toUpperCase();
  const categoryVal = state.addModal.category || state.categories[0]?.name || DEFAULT_CATEGORIES[0].name;

  if (isNaN(amountVal) || amountVal <= 0 || amountVal > 100000) {
    showToast('Geçerli bir tutar girin (0 – 100.000 TL).');
    return;
  }
  if (!merchantVal) {
    showToast('İş yeri / not alanı boş bırakılamaz.');
    return;
  }

  const tempId = 'local-' + Date.now();
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const dateText = `${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]} · ${hh}:${mm}`;

  const optimisticTx = {
    id: tempId,
    period: state.selectedPeriod,
    week: weekVal,
    dateText,
    merchant: merchantVal,
    category: categoryVal,
    amount: Math.round(amountVal * 100) / 100,
    source: 'Mobil Kokpit'
  };

  state.transactions.unshift(optimisticTx);
  persistCurrentStateToCache();
  closeModal('add-modal');
  renderApp();
  showToast(`${merchantVal} (-${formatWholeTr(amountVal)}) eklendi`);

  try {
    const res = await callBackendApi('add_expense', {
      amount: optimisticTx.amount,
      merchant: optimisticTx.merchant,
      category: optimisticTx.category,
      period: optimisticTx.period,
      week: optimisticTx.week,
      source: 'Mobil Kokpit'
    });
    if (res && res.id) {
      const idx = state.transactions.findIndex((t) => t.id === tempId);
      if (idx !== -1) state.transactions[idx].id = res.id;
    }
    if (res && typeof res.manualCash === 'number') {
      state.manualCash = res.manualCash;
    }
    persistCurrentStateToCache();
    renderApp();
  } catch (err) {
    showToast('E-Tablo kaydı beklemede: ' + err.message);
  }
}

async function handleSaveEditedCategory() {
  const txId = state.editModal.txId;
  const newCat = state.editModal.selectedCategory;
  const learnRule = Boolean(document.getElementById('edit-modal-learn')?.checked);
  if (!txId || !newCat) return;

  const tx = state.transactions.find((t) => t.id === txId);
  if (!tx) return;

  const oldCat = tx.category;
  tx.category = newCat;
  if (learnRule && tx.merchant) {
    state.transactions.forEach((other) => {
      if (other.merchant === tx.merchant) other.category = newCat;
    });
  }

  persistCurrentStateToCache();
  closeModal('edit-modal');
  renderApp();
  showToast(`Kategori güncellendi: ${newCat}`);

  try {
    await callBackendApi('update_category', {
      id: txId,
      category: newCat,
      learnRule
    });
  } catch (err) {
    tx.category = oldCat;
    persistCurrentStateToCache();
    renderApp();
    showToast('Güncellenemedi: ' + err.message);
  }
}

async function handleDeleteExpenseFlow() {
  const txId = state.editModal.txId;
  if (!txId) return;

  if (!state.editModal.confirmDelete) {
    state.editModal.confirmDelete = true;
    const btn = document.getElementById('edit-modal-delete-btn');
    if (btn) {
      btn.classList.remove('btn-danger-soft');
      btn.classList.add('btn-danger-solid');
      btn.textContent = '⚠️ Silmeyi Onayla';
    }
    return;
  }

  const idx = state.transactions.findIndex((t) => t.id === txId);
  if (idx === -1) return;

  const removedTx = state.transactions[idx];
  state.transactions.splice(idx, 1);
  persistCurrentStateToCache();
  closeModal('edit-modal');
  renderApp();
  showToast(`${removedTx.merchant} silindi`, removedTx);

  try {
    const res = await callBackendApi('delete_expense', { id: removedTx.id });
    if (res && typeof res.manualCash === 'number') {
      state.manualCash = res.manualCash;
      persistCurrentStateToCache();
    }
  } catch (err) {
    showToast('E-Tablo silme hatası: ' + err.message);
  }
}

async function handleUndoDeletedTx() {
  const tx = state.toast.undoTx;
  if (!tx) return;
  state.toast.undoTx = null;
  state.toast.message = '';
  renderToast();

  state.transactions.unshift(tx);
  persistCurrentStateToCache();
  renderApp();

  try {
    await callBackendApi('add_expense', {
      amount: tx.amount,
      merchant: tx.merchant,
      category: tx.category,
      period: tx.period,
      week: tx.week,
      source: tx.source || 'Geri Al'
    });
    showToast('Harcama geri yüklendi.');
  } catch (_) {}
}

function bindGlobalEvents() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const action = target.getAttribute('data-action');
    if (action === 'switch-tab') {
      const tab = target.getAttribute('data-tab');
      if (tab) {
        state.activeTab = tab;
        renderApp();
      }
    } else if (action === 'open-add-modal') {
      openAddModal();
    } else if (action === 'open-settings') {
      openSettingsModal();
    } else if (action === 'close-modal') {
      const mId = target.getAttribute('data-modal');
      if (mId) closeModal(mId);
    } else if (action === 'close-modal-backdrop') {
      if (event.target === target) {
        const mId = target.getAttribute('data-modal');
        if (mId) closeModal(mId);
      }
    } else if (action === 'save-settings') {
      handleSaveSettings();
    } else if (action === 'forget-settings') {
      handleForgetSettings();
    } else if (action === 'sync-now') {
      syncSnapshot({ resetToCalendar: true });
    } else if (action === 'select-week') {
      const week = target.getAttribute('data-week');
      if (week) {
        state.selectedWeek = week;
        renderApp();
      }
    } else if (action === 'quick-amount') {
      const delta = parseFloat(target.getAttribute('data-delta') || '0');
      const input = document.getElementById('add-amount');
      if (input && !isNaN(delta)) {
        const current = parseFloat(input.value || '0') || 0;
        input.value = String(current + delta);
      }
    } else if (action === 'pick-add-category') {
      const cat = target.getAttribute('data-category');
      if (cat) {
        state.addModal.category = cat;
        renderAddCategoryGrid();
      }
    } else if (action === 'submit-expense') {
      handleSubmitExpense();
    } else if (action === 'open-edit-modal') {
      const txId = target.getAttribute('data-tx-id');
      if (txId) openEditModal(txId);
    } else if (action === 'pick-edit-category') {
      const cat = target.getAttribute('data-category');
      if (cat) {
        state.editModal.selectedCategory = cat;
        renderEditCategoryOptions();
      }
    } else if (action === 'save-edited-category') {
      handleSaveEditedCategory();
    } else if (action === 'request-delete-expense') {
      handleDeleteExpenseFlow();
    } else if (action === 'undo-last') {
      handleUndoDeletedTx();
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'period-select') {
      state.selectedPeriod = event.target.value;
      persistCurrentStateToCache();
      renderApp();
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target && event.target.id === 'defter-search-input') {
      state.searchQuery = event.target.value || '';
      const mainEl = document.getElementById('main-content');
      const listCard = mainEl?.querySelector('.tx-list-card');
      const countPill = mainEl?.querySelector('.count-pill');
      if (listCard && countPill) {
        const filtered = getFilteredTransactions();
        countPill.textContent = `${filtered.length} kayıt`;
        listCard.innerHTML = filtered.length > 0
          ? filtered.map((tx) => `
              <button type="button" data-action="open-edit-modal" data-tx-id="${escapeHtml(tx.id)}" class="tx-row">
                <div class="min-w-0">
                  <p class="tx-merchant truncate">${escapeHtml(tx.merchant)}</p>
                  <p class="tx-cat truncate">${escapeHtml(tx.category)}</p>
                  <p class="tx-meta">${escapeHtml(tx.dateText || '')} · ${escapeHtml(tx.week || '')} · ${escapeHtml(tx.source || 'Kayıt')}</p>
                </div>
                <div class="tx-right">
                  <p class="tx-amount num">-${formatCurrencyTr(tx.amount)}</p>
                  <span class="tx-edit-hint">Düzenle</span>
                </div>
              </button>
            `).join('')
          : `<div style="padding:24px 8px;text-align:center;color:#64748B;font-size:12px;">Bu dönemde eşleşen harcama kaydı bulunamadı.</div>`;
      }
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadPersistedState();
  bindGlobalEvents();
  registerServiceWorker();
  renderApp();

  if (state.apiUrl && state.apiSecret) {
    syncSnapshot({ silent: true });
  }
});
