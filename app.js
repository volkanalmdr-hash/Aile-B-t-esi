(function () {
      'use strict';

      const STORAGE_KEYS = {
        URL: 'ab_api_url_v2',
        SECRET: 'ab_api_secret_v2',
        TAB: 'ab_active_tab_v2',
        PERIOD: 'ab_selected_period_v2',
        SNAPSHOT_CACHE: 'ab_snapshot_cache_v2',
        PAID_FIXED: 'ab_paid_fixed_items_v1',
        BANK_CASH: 'ab_real_bank_cash_v1',
        THEME: 'ab_color_theme_v1'
      };

      let initialLaunchDone = false;

      function getPeriodCacheKey(periodKey) {
        return `${STORAGE_KEYS.SNAPSHOT_CACHE}_${periodKey || 'default'}`;
      }

      function roundCents(val) {
        return Math.round((Number(val) || 0) * 100) / 100;
      }

      function escapeHtml(str) {
        return String(str === undefined || str === null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function canSubmitExpenseForm(amountRaw, merchantRaw) {
        const normalized = String(amountRaw === undefined || amountRaw === null ? '' : amountRaw).replace(/\s+/g, '').replace(',', '.');
        const amount = Number(normalized);
        const merchant = String(merchantRaw || '').trim();
        if (!Number.isFinite(amount) || amount <= 0 || merchant.length < 2 || merchant === '.') {
          return { ok: false, error: 'Geçerli tutar ve iş yeri adı zorunludur.' };
        }
        return { ok: true, amount: roundCents(amount), merchant: merchant.toLocaleUpperCase('tr-TR') };
      }

      function guardExpenseSubmit(amountRaw, merchantRaw) {
        const check = canSubmitExpenseForm(amountRaw, merchantRaw);
        if (!check.ok) {
          showToast(check.error);
          return null;
        }
        return check;
      }

      const PERIOD_FIXED_ITEMS = {
        'Kas 2026': [
          { id: 'f1', name: 'Kredi & Kart Taksitleri', due: 'Dönem İçi', amount: 27990.00 },
          { id: 'f2', name: 'Eğitim Danışmanlığı', due: 'Ayın 5\'i', amount: 10000.00 },
          { id: 'f3', name: 'Site Aidatı', due: 'Ayın 10\'u', amount: 5210.00 },
          { id: 'f4', name: 'Faturalar (Elektrik, Su, Doğalgaz, İnternet)', due: 'Ayın 15\'i', amount: 5000.00 }
        ],
        'Ara 2026': [
          { id: 'f1', name: 'Kredi Kartı Ekstresi (Aralık)', due: 'Hesap Kesim', amount: 21401.36 },
          { id: 'f2', name: 'Eğitim Danışmanlığı', due: 'Şubat 2027\'de Bitecek', amount: 10000.00 },
          { id: 'f3', name: 'Site Aidatı', due: 'Ayın 10\'u', amount: 5210.00 },
          { id: 'f4', name: 'Faturalar (Ev & İletişim)', due: 'Ayın 15\'i', amount: 5000.00 },
          { id: 'f5', name: 'Avans Faiz Tahakkuku (KMH)', due: 'Ay Sonu', amount: 4934.87 },
          { id: 'f6', name: 'Epilasyon Taksiti (1/5)', due: 'Nisan 2027\'de Bitecek', amount: 4400.00 },
          { id: 'f7', name: 'Düzenli Aylık Bağış', due: 'Her Ay Sabit', amount: 500.00 }
        ],
        'Oca 2027': [
          { id: 'f1', name: 'Kredi Kartı & QNB 1. Taksit', due: 'Ayın 15\'i', amount: 15202.00 },
          { id: 'f2', name: 'Eğitim Danışmanlığı', due: 'Son 2 Ay', amount: 10000.00 },
          { id: 'f3', name: 'Site Aidatı', due: 'Ayın 10\'u', amount: 5210.00 },
          { id: 'f4', name: 'Faturalar (Ev & İletişim)', due: 'Ayın 15\'i', amount: 5000.00 },
          { id: 'f5', name: 'Avans Faiz Tahakkuku (KMH)', due: 'Ay Sonu', amount: 4935.00 },
          { id: 'f6', name: 'Epilasyon Taksiti (2/5)', due: 'Taksit', amount: 4400.00 },
          { id: 'f7', name: 'Düzenli Aylık Bağış', due: 'Her Ay Sabit', amount: 500.00 }
        ]
      };

      const PERIOD_PLANS = {
        'Kas 2026': { label: 'Kas 2026', title: 'Kasım 2026', range: '5 Kas – 4 Ara', income: 103750, fixedExpenses: 48200.00, flexCeiling: 43000, netDiff: 4871.13, closingDebt: 120952.66, totalExpense: 98378.87 },
        'Ara 2026': { label: 'Ara 2026', title: 'Aralık 2026', range: '5 Ara – 4 Oca', income: 103750, fixedExpenses: 51446.23, flexCeiling: 43000, netDiff: 9303.77, closingDebt: 111648.89, totalExpense: 94446.23 },
        'Oca 2027': { label: 'Oca 2027', title: 'Ocak 2027', range: '5 Oca – 4 Şub', income: 103750, fixedExpenses: 45247.00, flexCeiling: 43000, netDiff: 15003.00, closingDebt: 97145.89, totalExpense: 88247.00 },
        'Şub 2027': { label: 'Şub 2027', title: 'Şubat 2027', range: '5 Şub – 4 Mar', income: 134875, fixedExpenses: 47504.00, flexCeiling: 43000, netDiff: 50071.00, closingDebt: 47074.89, totalExpense: 90504.00 },
        'Mar 2027': { label: 'Mar 2027', title: 'Mart 2027', range: '5 Mar – 4 Nis', income: 134875, fixedExpenses: 37504.00, flexCeiling: 43000, netDiff: 51721.00, closingDebt: 0.00, totalExpense: 82504.00 },
        'Nis 2027': { label: 'Nis 2027', title: 'Nisan 2027', range: '5 Nis – 4 May', income: 134875, fixedExpenses: 33104.00, flexCeiling: 43000, netDiff: 58121.00, closingDebt: 0.00, totalExpense: 76104.00 },
        'May 2027': { label: 'May 2027', title: 'Mayıs 2027', range: '5 May – 4 Haz', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Haz 2027': { label: 'Haz 2027', title: 'Haziran 2027', range: '5 Haz – 4 Tem', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Tem 2027': { label: 'Tem 2027', title: 'Temmuz 2027', range: '5 Tem – 4 Ağu', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Ağu 2027': { label: 'Ağu 2027', title: 'Ağustos 2027', range: '5 Ağu – 4 Eyl', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Eyl 2027': { label: 'Eyl 2027', title: 'Eylül 2027', range: '5 Eyl – 4 Eki', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Eki 2027': { label: 'Eki 2027', title: 'Ekim 2027', range: '5 Eki – 4 Kas', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 63666.44, closingDebt: 0.00, totalExpense: 71208.56 },
        'Kas 2027': { label: 'Kas 2027', title: 'Kasım 2027', range: '5 Kas – 4 Ara', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 81165.00, closingDebt: 0.00, totalExpense: 53710.00 },
        'Ara 2027': { label: 'Ara 2027', title: 'Aralık 2027', range: '5 Ara – 4 Oca', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 81165.00, closingDebt: 0.00, totalExpense: 53710.00 },
        'Oca 2028': { label: 'Oca 2028', title: 'Ocak 2028', range: '5 Oca – 4 Şub', income: 134875, fixedExpenses: 28208.56, flexCeiling: 43000, netDiff: 81165.00, closingDebt: 0.00, totalExpense: 53710.00 }
      };

      function getFixedChecklistForPeriod(periodKey) {
        if (PERIOD_FIXED_ITEMS[periodKey]) return PERIOD_FIXED_ITEMS[periodKey];
        const pObj = PERIOD_PLANS[periodKey] || PERIOD_PLANS['Ara 2026'];
        if (periodKey === 'Şub 2027') {
          return [
            { id: 'f1', name: 'QNB Kredi Taksiti', due: 'Taksit', amount: 5423.00 },
            { id: 'f2', name: 'ING Kredi Taksiti', due: 'Taksit', amount: 7192.00 },
            { id: 'f3', name: 'Kredi Kartı Ekstresi', due: 'Ekstre', amount: 9779.00 },
            { id: 'f4', name: 'Eğitim Danışmanlığı (Son Ödeme)', due: 'Bitiyor', amount: 10000.00 },
            { id: 'f5', name: 'Site Aidatı + Faturalar + Bağış', due: 'Sabit', amount: 10710.00 },
            { id: 'f6', name: 'Epilasyon Taksiti (3/5)', due: 'Taksit', amount: 4400.00 }
          ];
        }
        if (periodKey === 'Mar 2027' || periodKey === 'Nis 2027') {
          return [
            { id: 'f1', name: 'QNB & ING Kredi Taksitleri', due: 'Taksit', amount: 12615.00 },
            { id: 'f2', name: 'Kredi Kartı & Dönem Ödemeleri', due: 'Ekstre', amount: Math.max(0, pObj.fixedExpenses - 23325) },
            { id: 'f3', name: 'Site Aidatı', due: 'Sabit', amount: 5210.00 },
            { id: 'f4', name: 'Faturalar', due: 'Sabit', amount: 5000.00 },
            { id: 'f5', name: 'Düzenli Aylık Bağış', due: 'Sabit', amount: 500.00 }
          ];
        }
        return [
          { id: 'f1', name: 'ING Kredi Taksiti', due: 'Sabit', amount: 17498.56 },
          { id: 'f2', name: 'Site Aidatı', due: 'Sabit', amount: 5210.00 },
          { id: 'f3', name: 'Faturalar (Ev & İletişim)', due: 'Sabit', amount: 5000.00 },
          { id: 'f4', name: 'Düzenli Aylık Bağış', due: 'Sabit', amount: 500.00 }
        ];
      }

      const WEEK_META = {
        W1: { label: '1. Hafta', dates: '5–11', short: '1. Hafta (5-11)' },
        W2: { label: '2. Hafta', dates: '12–18', short: '2. Hafta (12-18)' },
        W3: { label: '3. Hafta', dates: '19–25', short: '3. Hafta (19-25)' },
        W4: { label: '4. Hafta', dates: '26–4', short: '4. Hafta (26-4)' }
      };

      const DEFAULT_CATEGORIES = [
        { id: 'c1', name: 'Market ve yemek', shortName: 'Market & Yemek', iconKey: 'market', weeklyLimit: 5250, ceiling: 21000, colorHex: '#0066B3' },
        { id: 'c2', name: 'Online alışveriş', shortName: 'Online Alışveriş', iconKey: 'online', weeklyLimit: 1125, ceiling: 4500, colorHex: '#0066B3' },
        { id: 'c3', name: 'Kozmetik ve kişisel bakım', shortName: 'Kozmetik & Bakım', iconKey: 'cosmetic', weeklyLimit: 625, ceiling: 2500, colorHex: '#0066B3' },
        { id: 'c4', name: 'Fırın, ulaşım, sağlık, ufak giderler', shortName: 'Fırın, Ulaşım & Sağlık', iconKey: 'transit', weeklyLimit: 1500, ceiling: 6000, colorHex: '#0066B3' },
        { id: 'c5', name: 'Diğer harcamalar', shortName: 'Diğer Harcamalar', iconKey: 'other', weeklyLimit: 2250, ceiling: 9000, colorHex: '#0066B3' }
      ];

      function normalizeTrLower(val) {
        return String(val || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/\s+/g, ' ').trim();
      }

      function normalizePeriodKey(rawPeriod) {
        const raw = String(rawPeriod || '').trim();
        if (!raw) return '';
        if (PERIOD_PLANS[raw]) return raw;

        const clean = normalizeTrLower(raw).replace(/[./_-]+/g, ' ');
        const monthsShort = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
        const monthsDisplay = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
        const monthAliases = [
          ['oca', 'ocak', 'jan', '01', '1'],
          ['şub', 'sub', 'şubat', 'subat', 'feb', '02', '2'],
          ['mar', 'mart', '03', '3'],
          ['nis', 'nisan', 'apr', '04', '4'],
          ['may', 'mayıs', 'mayis', '05', '5'],
          ['haz', 'haziran', 'jun', '06', '6'],
          ['tem', 'temmuz', 'jul', '07', '7'],
          ['ağu', 'agu', 'ağustos', 'agustos', 'aug', '08', '8'],
          ['eyl', 'eylül', 'eylul', 'sep', '09', '9'],
          ['eki', 'ekim', 'oct', '10'],
          ['kas', 'kasım', 'kasim', 'nov', '11'],
          ['ara', 'aralık', 'aralik', 'dec', '12']
        ];

        const ymMatch = clean.match(/^(\d{4})\s+(\d{1,2})$/);
        if (ymMatch) {
          const y = ymMatch[1];
          const mNum = parseInt(ymMatch[2], 10);
          if (mNum >= 1 && mNum <= 12) {
            const candidate = `${monthsDisplay[mNum - 1]} ${y}`;
            if (PERIOD_PLANS[candidate]) return candidate;
          }
        }

        const yearMatch = clean.match(/(20\d{2}|\b\d{2}\b)/);
        let yearStr = '';
        if (yearMatch) {
          yearStr = yearMatch[1].length === 2 ? ('20' + yearMatch[1]) : yearMatch[1];
        }

        let monIdx = -1;
        for (let i = 0; i < monthAliases.length; i++) {
          const aliases = monthAliases[i];
          if (aliases.some((al) => !/^\d+$/.test(al) && clean.includes(al))) {
            monIdx = i;
            break;
          }
        }

        if (monIdx !== -1 && yearStr) {
          const candidate = `${monthsDisplay[monIdx]} ${yearStr}`;
          if (PERIOD_PLANS[candidate]) return candidate;
        }

        const directPrefix = clean.slice(0, 3);
        const directIdx = monthsShort.indexOf(directPrefix);
        if (directIdx !== -1 && yearStr) {
          const candidate = `${monthsDisplay[directIdx]} ${yearStr}`;
          if (PERIOD_PLANS[candidate]) return candidate;
        }

        return raw;
      }

      function getMonoCategorySvg(iconKey) {
        if (iconKey === 'market') return `<svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3.5h2.7l2.4 11.2a1.5 1.5 0 0 0 1.5 1.3h8.8a1.5 1.5 0 0 0 1.4-1.1l1.7-6.9H6.2"/></svg>`;
        if (iconKey === 'online') return `<svg viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`;
        if (iconKey === 'cosmetic') return `<svg viewBox="0 0 24 24"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z"/><path d="M19 16l.8 1.8L21.5 18.5l-1.7.7L19 21l-.8-1.8-1.7-.7 1.7-.7L19 16Z"/></svg>`;
        if (iconKey === 'transit') return `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M6 18v2M18 18v2"/></svg>`;
        if (iconKey === 'fixed') return `<svg viewBox="0 0 24 24"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8"/><path d="M3 18h18"/></svg>`;
        return `<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M7 15h4"/></svg>`;
      }

      function getCurrentWeekCode() {
        const d = new Date().getDate();
        if (d >= 5 && d <= 11) return 'W1';
        if (d >= 12 && d <= 18) return 'W2';
        if (d >= 19 && d <= 25) return 'W3';
        return 'W4';
      }

      function getDefaultPeriodKey() {
        const now = new Date();
        const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
        let y = now.getFullYear();
        let m = now.getMonth();
        if (now.getDate() < 5) {
          m -= 1;
          if (m < 0) { m = 11; y -= 1; }
        }
        const key = months[m] + ' ' + y;
        return PERIOD_PLANS[key] ? key : 'Ara 2026';
      }

      function isTodayTransaction(tx) {
        const dt = normalizeTrLower(tx.dateText);
        if (!dt) return false;
        if (dt.includes('bugün') || dt.includes('bugun')) return true;

        const months = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
        const now = new Date();
        const dd = String(now.getDate()).padStart(2, '0');
        const dNoPad = String(now.getDate());
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const mNoPad = String(now.getMonth() + 1);
        const yyyy = String(now.getFullYear());
        const monShort = months[now.getMonth()];

        if (dt.startsWith(`${dd} ${monShort}`) || dt.startsWith(`${dNoPad} ${monShort}`)) return true;
        if (dt.includes(`${dd}.${mm}.${yyyy}`) || dt.includes(`${dNoPad}.${mNoPad}.${yyyy}`)) return true;
        if (dt.includes(`${dd}/${mm}/${yyyy}`) || dt.includes(`${dNoPad}/${mNoPad}/${yyyy}`)) return true;
        if (dt.includes(`${yyyy}-${mm}-${dd}`)) return true;
        return false;
      }

      function formatDefterDateGroupTitle(tx) {
        const monthsShort = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
        const monthsFull = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        const daysFull = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

        const raw = String(tx.dateText || '').trim();
        const low = normalizeTrLower(raw);

        if (low.startsWith('bugün') || low.startsWith('bugun')) return 'Bugün';
        if (low.startsWith('dün') || low.startsWith('dun')) return 'Dün';

        const m = low.match(/^(\d{1,2})\s+([a-zçğıöşü]{3})/);
        if (m) {
          const dayNum = parseInt(m[1], 10);
          const monIdx = monthsShort.indexOf(m[2]);
          if (monIdx !== -1 && dayNum >= 1 && dayNum <= 31) {
            const pParts = String(tx.period || state.period || '').split(/\s+/);
            let year = parseInt(pParts[1], 10) || now.getFullYear();
            if (pParts[0] === 'Ara' && monIdx === 0) year += 1;

            const txDate = new Date(year, monIdx, dayNum);
            if (txDate.getTime() === todayStart.getTime()) return 'Bugün';
            if (txDate.getTime() === yesterdayStart.getTime()) return 'Dün';

            const dayName = daysFull[txDate.getDay()] || '';
            return `${dayNum} ${monthsFull[monIdx]} ${dayName}`.trim();
          }
        }

        const fallbackPart = raw.split('·')[0].trim();
        return fallbackPart || 'Diğer İşlemler';
      }

      function parseTxDateBlock(tx) {
        const monthsShort = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
        const now = new Date();
        const raw = String(tx.dateText || '').trim();
        const low = normalizeTrLower(raw);
        const timeMatch = raw.match(/(\d{1,2}:\d{2})/);
        const timeStr = timeMatch ? timeMatch[1] : '';

        if (low.startsWith('bugün') || low.startsWith('bugun')) {
          return { day: String(now.getDate()).padStart(2, '0'), sub: timeStr ? `${monthsShort[now.getMonth()]} · ${timeStr}` : monthsShort[now.getMonth()] };
        }
        if (low.startsWith('dün') || low.startsWith('dun')) {
          const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
          return { day: String(yest.getDate()).padStart(2, '0'), sub: timeStr ? `${monthsShort[yest.getMonth()]} · ${timeStr}` : monthsShort[yest.getMonth()] };
        }

        const m = raw.match(/^(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3})/);
        if (m) return { day: m[1].padStart(2, '0'), sub: timeStr ? `${m[2]} · ${timeStr}` : m[2] };

        return { day: '--', sub: timeStr || raw || 'Tarih' };
      }

      const currentWeekCode = getCurrentWeekCode();
      const savedPeriod = localStorage.getItem(STORAGE_KEYS.PERIOD);
      const savedBankCash = parseFloat(localStorage.getItem(STORAGE_KEYS.BANK_CASH));
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      let initialPaidFixed = {};
      try { initialPaidFixed = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAID_FIXED) || '{}') || {}; } catch (_) {}

      const state = {
        apiUrl: localStorage.getItem(STORAGE_KEYS.URL) || '',
        apiSecret: localStorage.getItem(STORAGE_KEYS.SECRET) || '',
        tab: 'cuzdan',
        period: (savedPeriod && PERIOD_PLANS[normalizePeriodKey(savedPeriod)]) ? normalizePeriodKey(savedPeriod) : getDefaultPeriodKey(),
        theme: (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'light',
        week: currentWeekCode,
        defterFilter: currentWeekCode,
        defterCategoryFilter: null,
        search: '',
        expandedCat: null,
        heroDetailsOpen: false,
        fixedListOpen: false,
        fixedFilter: 'ALL',
        paidFixedMap: initialPaidFixed,
        bankCash: !isNaN(savedBankCash) ? savedBankCash : 37926.00,
        selectedDebtId: null,
        editingFixedTxId: null,
        confirmDeleteFixedTxId: null,
        selectedAddCat: 'Market ve yemek',
        editingTxId: null,
        selectedEditCat: null,
        confirmDeleteTxId: null,
        lastAddedTx: null,
        lastDeletedTx: null,
        isLive: false,
        isSyncingBg: false,
        syncRequestSeq: 0,
        lastSyncedAt: 'Örnek Mod',
        liveFixedPaymentsByPeriod: {},
        animateGauges: true,
        categories: DEFAULT_CATEGORIES.slice(),
        transactions: [
          { id: 't0', period: 'Ara 2026', week: 'W3', dateText: 'Bugün · 00:15', merchant: 'OZYURT MARKET', category: 'Market ve yemek', amount: 640.00, source: 'Örnek' },
          { id: 't0b', period: 'Ara 2026', week: 'W3', dateText: '19 Ara · 19:40', merchant: 'TRENDYOL.COM', category: 'Online alışveriş', amount: 485.00, source: 'Örnek' },
          { id: 't1', period: 'Ara 2026', week: 'W2', dateText: '13 Ara · 11:20', merchant: 'OZYURT MARKET', category: 'Market ve yemek', amount: 305.00, source: 'Otomatik' },
          { id: 't2', period: 'Ara 2026', week: 'W2', dateText: '12 Ara · 18:10', merchant: 'EKMEKCI GURME PASTAC', category: 'Fırın, ulaşım, sağlık, ufak giderler', amount: 112.00, source: 'Otomatik' },
          { id: 't3', period: 'Ara 2026', week: 'W2', dateText: '12 Ara · 15:40', merchant: 'TRENDYOL.COM', category: 'Online alışveriş', amount: 1290.00, source: 'Otomatik' },
          { id: 't4', period: 'Ara 2026', week: 'W2', dateText: '12 Ara · 12:15', merchant: 'OZYURT MARKET', category: 'Market ve yemek', amount: 824.00, source: 'Otomatik' },
          { id: 't5', period: 'Ara 2026', week: 'W2', dateText: '12 Ara · 10:30', merchant: 'DİĞER HARCAMA', category: 'Diğer harcamalar', amount: 1000.00, source: 'Mobil Kokpit' },
          { id: 't6', period: 'Ara 2026', week: 'W2', dateText: '12 Ara · 09:05', merchant: 'VOLKAN KAHVE & KART', category: 'Volkan harçlık', amount: 1542.97, source: 'Otomatik' }
        ]
      };

      function resetAllScrollPositions() {
        try {
          window.scrollTo(0, 0);
          if (document.documentElement) document.documentElement.scrollTop = 0;
          if (document.body) document.body.scrollTop = 0;
          const appEl = document.getElementById('app');
          if (appEl) appEl.scrollTop = 0;
          const mainEl = document.getElementById('main-content');
          if (mainEl) mainEl.scrollTop = 0;
          document.querySelectorAll('.app-shell, .plan-view-wrap, .defter-list-wrap').forEach((el) => { el.scrollTop = 0; });
        } catch (_) {}
      }

      function enforceDefaultCuzdanOnLaunch() {
        if (initialLaunchDone) return;
        initialLaunchDone = true;
        state.tab = 'cuzdan';
        state.animateGauges = true;
        try {
          localStorage.setItem(STORAGE_KEYS.TAB, 'cuzdan');
          if (window.location.hash) {
            history.replaceState(history.state, '', window.location.pathname + window.location.search);
          }
        } catch (_) {}
        render({ animateTab: true, animateGauges: true });
        resetAllScrollPositions();
      }

      function applyTheme() {
        const isDark = state.theme === 'dark';
        const mode = isDark ? 'dark' : 'light';
        const bgColor = isDark ? '#0B0D10' : '#F2F4F7';
        document.documentElement.setAttribute('data-theme', mode);
        document.body.setAttribute('data-theme', mode);
        document.body.classList.toggle('dark-theme', isDark);
        document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => { meta.setAttribute('content', bgColor); });
        const subEl = document.getElementById('menu-theme-sub');
        const btnEl = document.getElementById('menu-theme-toggle-btn');
        if (subEl) subEl.textContent = isDark ? 'Saf Siyah & Antrasit (Karanlık) aktif' : 'Açık Gri & Beyaz (Aydınlık) aktif';
        if (btnEl) btnEl.textContent = isDark ? '☀️ Aydınlık' : '🌙 Karanlık';
      }

      function normalizeCategoryDisplayName(rawName) {
        const low = normalizeTrLower(rawName);
        if (low.includes('market') || low.includes('yemek')) return 'Market & Yemek';
        if (low.includes('online')) return 'Online Alışveriş';
        if (low.includes('kozmetik')) return 'Kozmetik & Bakım';
        if (low.includes('fırın') || low.includes('ulaşım') || low.includes('sağlık')) return 'Fırın, Ulaşım & Sağlık';
        if (low.includes('diğer') || low.includes('diger')) return 'Diğer Harcamalar';
        if (low.includes('volkan') || low.includes('kişisel')) return 'Volkan Harçlık';
        return toTitleCaseTr(rawName);
      }

      function resolveCatStyle(catName) {
        const low = normalizeTrLower(catName);
        if (low.includes('market') || low.includes('yemek')) return { iconKey: 'market', colorHex: '#0066B3', shortName: 'Market & Yemek' };
        if (low.includes('diğer') || low.includes('diger')) return { iconKey: 'other', colorHex: '#0066B3', shortName: 'Diğer Harcamalar' };
        if (low.includes('online')) return { iconKey: 'online', colorHex: '#0066B3', shortName: 'Online Alışveriş' };
        if (low.includes('kozmetik')) return { iconKey: 'cosmetic', colorHex: '#0066B3', shortName: 'Kozmetik & Bakım' };
        if (low.includes('fırın') || low.includes('ulaşım')) return { iconKey: 'transit', colorHex: '#0066B3', shortName: 'Fırın, Ulaşım & Sağlık' };
        if (low.includes('volkan') || low.includes('kişisel')) return { iconKey: 'other', colorHex: '#0066B3', shortName: 'Volkan Harçlık' };
        return { iconKey: 'other', colorHex: '#0066B3', shortName: normalizeCategoryDisplayName(catName) };
      }

      function formatMoney(val, options) {
        const opts = Object.assign({ decimals: true, prefix: '', showUnit: true }, options || {});
        const num = Number(val) || 0;
        const isNeg = num < 0;
        const absVal = Math.abs(num);
        const sign = isNeg ? '-' : (opts.prefix || '');
        const formatted = absVal.toLocaleString('tr-TR', {
          minimumFractionDigits: opts.decimals ? 2 : 0,
          maximumFractionDigits: opts.decimals ? 2 : 0
        });
        const unitHtml = opts.showUnit ? `<span class="tl-unit">TL</span>` : '';
        if (opts.decimals) {
          const idx = formatted.lastIndexOf(',');
          const intPart = idx !== -1 ? formatted.slice(0, idx) : formatted;
          const decPart = idx !== -1 ? formatted.slice(idx) : ',00';
          return `<span class="money-wrap">${sign}${intPart}<span class="tl-dec">${decPart}</span>${unitHtml}</span>`;
        }
        return `<span class="money-wrap">${sign}${formatted}${unitHtml}</span>`;
      }

      function toTitleCaseTr(str) {
        return String(str || '').split(/\s+/).map((w) => {
          if (!w) return '';
          if (/^[A-ZÇĞİÖŞÜ0-9]{2,4}$/.test(w) && ['TL', 'KMH', 'ING', 'QNB', 'BIM', 'A101'].includes(w)) return w;
          const lower = w.toLocaleLowerCase('tr-TR');
          return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
        }).join(' ');
      }

      function showToast(msg, allowUndo) {
        const box = document.getElementById('toast-box');
        const txt = document.getElementById('toast-text');
        const undoBtn = document.getElementById('toast-undo-btn');
        txt.textContent = msg;
        const canUndoAdd = Boolean(state.lastAddedTx && state.lastAddedTx.id);
        const canUndoDelete = Boolean(state.lastDeletedTx && state.lastDeletedTx.id);
        undoBtn.classList.toggle('hidden', !(allowUndo && (canUndoAdd || canUndoDelete)));
        box.classList.remove('hidden');
        clearTimeout(window.__tTimer);
        window.__tTimer = setTimeout(() => box.classList.add('hidden'), allowUndo ? 4500 : 2600);
      }

      async function apiCall(action, data) {
        if (!state.apiUrl || !state.apiSecret) throw new Error('Bağlantı URL ve güvenlik anahtarı ayarlanmamış.');
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;
        try {
          const res = await fetch(state.apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(Object.assign({}, data || {}, { sifre: state.apiSecret, action: action })),
            redirect: 'follow',
            signal: controller ? controller.signal : undefined
          });
          const json = await res.json();
          if (!json || !json.ok) throw new Error((json && json.error) || 'Sunucu isteği reddetti.');
          return json.data;
        } catch (err) {
          if (err && err.name === 'AbortError') throw new Error('Sunucu yanıt süresi doldu (15 sn). Bağlantınızı kontrol edin.');
          throw err;
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
        }
      }

      function applySnapshotData(data, targetPeriod) {
        if (!data || typeof data !== 'object') return;
        const scopedPeriod = normalizePeriodKey(targetPeriod || state.period) || state.period;

        if (Array.isArray(data.categories) && data.categories.length > 0) {
          state.categories = data.categories.map((c, idx) => {
            const st = resolveCatStyle(c.name);
            return {
              id: c.id || ('cat-' + idx),
              name: c.name,
              shortName: st.shortName,
              iconKey: st.iconKey,
              colorHex: st.colorHex,
              ceiling: roundCents(c.ceiling),
              weeklyLimit: roundCents(c.weeklyLimit) || Math.round(roundCents(c.ceiling) / 4)
            };
          });
        }
        if (Array.isArray(data.transactions)) {
          const incomingTxs = data.transactions.map((tx) => {
            const normTxPeriod = normalizePeriodKey(tx.period || scopedPeriod) || scopedPeriod;
            return {
              id: String(tx.id || ''),
              period: normTxPeriod,
              week: ['W1', 'W2', 'W3', 'W4'].includes(tx.week) ? tx.week : 'W1',
              dateText: String(tx.dateText || ''),
              merchant: String(tx.merchant || ''),
              category: String(tx.category || ''),
              amount: roundCents(tx.amount),
              source: String(tx.source || '')
            };
          });

          const incomingPeriods = new Set(incomingTxs.map((t) => t.period));
          incomingPeriods.add(scopedPeriod);
          const preservedOtherPeriods = state.transactions.filter((t) => !incomingPeriods.has(t.period));
          state.transactions = incomingTxs.concat(preservedOtherPeriods);
        }
        if (data.periodPlans && typeof data.periodPlans === 'object') {
          Object.keys(data.periodPlans).forEach((rawKey) => {
            const normKey = normalizePeriodKey(rawKey);
            if (PERIOD_PLANS[normKey] && data.periodPlans[rawKey]) {
              PERIOD_PLANS[normKey] = Object.assign({}, PERIOD_PLANS[normKey], data.periodPlans[rawKey]);
            }
          });
        }
        if (data.manualCash !== undefined && !isNaN(Number(data.manualCash)) && Number(data.manualCash) > 0) {
          state.bankCash = roundCents(data.manualCash);
          localStorage.setItem(STORAGE_KEYS.BANK_CASH, String(state.bankCash));
        }
        if (data.fixedPayments && Array.isArray(data.fixedPayments.items) && data.fixedPayments.items.length > 0) {
          const fpPeriod = normalizePeriodKey(data.fixedPayments.period || scopedPeriod) || scopedPeriod;
          state.liveFixedPaymentsByPeriod[fpPeriod] = data.fixedPayments;
        }
      }

      function computePace(weekCode, spentAmount, totalLimit) {
        const now = new Date();
        const today = now.getDate();
        const currentMonthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        const w4StartMonthDays = today <= 4 ? prevMonthDays : currentMonthDays;

        const periodOrder = Object.keys(PERIOD_PLANS);
        const selectedPeriodIdx = periodOrder.indexOf(state.period);
        const currentPeriodIdx = periodOrder.indexOf(getDefaultPeriodKey());
        const weekOrder = ['W1', 'W2', 'W3', 'W4'];
        const selectedWeekIdx = weekOrder.indexOf(weekCode);
        const currentWeekIdx = weekOrder.indexOf(currentWeekCode);

        let totalDays = weekCode === 'W4' ? ((w4StartMonthDays - 25) + 4) : 7;

        let weekStatus = 'active';
        if (selectedPeriodIdx !== -1 && currentPeriodIdx !== -1) {
          if (selectedPeriodIdx < currentPeriodIdx) weekStatus = 'past';
          else if (selectedPeriodIdx > currentPeriodIdx) weekStatus = 'future';
          else if (selectedWeekIdx < currentWeekIdx) weekStatus = 'past';
          else if (selectedWeekIdx > currentWeekIdx) weekStatus = 'future';
        }

        let elapsedDays = 0;
        let remainingDays = totalDays;
        if (weekStatus === 'past') {
          elapsedDays = totalDays;
          remainingDays = 0;
        } else if (weekStatus === 'future') {
          elapsedDays = 0;
          remainingDays = totalDays;
        } else {
          if (weekCode === 'W1') elapsedDays = (today >= 5 && today <= 11) ? (today - 4) : 1;
          else if (weekCode === 'W2') elapsedDays = (today >= 12 && today <= 18) ? (today - 11) : 1;
          else if (weekCode === 'W3') elapsedDays = (today >= 19 && today <= 25) ? (today - 18) : 1;
          else {
            if (today >= 26) elapsedDays = today - 25;
            else if (today <= 4) elapsedDays = (prevMonthDays - 25) + today;
            else elapsedDays = 1;
          }
          elapsedDays = Math.max(1, Math.min(totalDays, elapsedDays));
          remainingDays = Math.max(1, totalDays - elapsedDays + 1);
        }

        const remaining = roundCents(totalLimit - spentAmount);
        const todayAllowance = weekStatus === 'past' ? 0 : roundCents(Math.max(0, remaining / remainingDays));
        const actualPct = totalLimit > 0 ? Math.round((spentAmount / totalLimit) * 100) : 0;
        const expectedPct = Math.round((elapsedDays / totalDays) * 100);
        const diffPct = actualPct - expectedPct;
        const daysLeftAfterToday = weekStatus === 'past' ? 0 : (weekStatus === 'future' ? totalDays : Math.max(0, totalDays - elapsedDays));

        return { totalDays, elapsedDays, remaining, todayAllowance, actualPct, expectedPct, diffPct, daysLeftAfterToday, weekStatus };
      }

      function moreSvg() { return `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>`; }
      function walletBadgeSvg() { return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`; }
      function chevronDownSvg() { return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`; }
      function bankBuildingOutlineSvg() { return `<svg viewBox="0 0 24 24"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8"/><path d="M3 18h18"/></svg>`; }
      function milestoneFlagOutlineSvg() { return `<svg viewBox="0 0 24 24"><path d="M5 3v18"/><path d="M5 4h11l-2 4 2 4H5"/></svg>`; }

      function renderCuzdan() {
        const pObj = PERIOD_PLANS[state.period] || PERIOD_PLANS['Ara 2026'];
        const periodShortUpper = (pObj.label || state.period).toLocaleUpperCase('tr-TR');
        const flexTxs = state.transactions.filter(t => t.period === state.period && t.source !== 'Sabit Ödeme' && normalizeTrLower(t.category) !== 'sabit giderler');
        const weekTxs = flexTxs.filter(t => t.week === state.week);
        const totalLimit = roundCents(state.categories.reduce((s, c) => s + (Number(c.weeklyLimit) || 0), 0)) || 10750;
        const totalSpent = roundCents(weekTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
        const todaySpent = roundCents(weekTxs.filter(t => isTodayTransaction(t)).reduce((s, t) => s + (Number(t.amount) || 0), 0));
        const monthlyCeiling = roundCents(pObj.flexCeiling) || 43000;
        const monthlySpent = roundCents(flexTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
        const monthlyRemaining = roundCents(monthlyCeiling - monthlySpent);
        const monthlyPct = monthlyCeiling > 0 ? Math.min(100, Math.round((monthlySpent / monthlyCeiling) * 100)) : 0;
        const pace = computePace(state.week, totalSpent, totalLimit);

        const overCategories = state.categories.map(cat => {
          const catNorm = normalizeTrLower(cat.name);
          const spent = roundCents(weekTxs.filter(t => normalizeTrLower(t.category) === catNorm).reduce((s, t) => s + (Number(t.amount) || 0), 0));
          return { name: normalizeCategoryDisplayName(cat.shortName || cat.name), overAmount: roundCents(spent - cat.weeklyLimit) };
        }).filter(item => item.overAmount > 0.009).sort((a, b) => b.overAmount - a.overAmount);

        const weekNumText = `${state.week.replace('W', '')}. Hafta bitimine ${pace.daysLeftAfterToday} gün kaldı`;
        let statusTone = 'normal';
        let statusSvg = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`;
        let statusText = `${weekNumText} · Tüm kategoriler limit dahilinde`;

        if (overCategories.length > 0) {
          const topOver = overCategories[0];
          statusTone = 'danger';
          statusSvg = `<svg viewBox="0 0 24 24"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;
          statusText = `${topOver.name} limiti ${Math.round(topOver.overAmount).toLocaleString('tr-TR')} TL aşıldı · ${weekNumText}`;
        } else if (pace.actualPct > 100) {
          statusTone = 'danger';
          statusSvg = `<svg viewBox="0 0 24 24"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;
          statusText = `${state.week.replace('W','')}. Hafta tavanı ${Math.abs(Math.round(pace.remaining)).toLocaleString('tr-TR')} TL aşıldı · ${weekNumText}`;
        } else if (pace.diffPct > 8) {
          statusTone = 'warn';
          statusSvg = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
          statusText = `${weekNumText} · Harcama hızı planın %${pace.diffPct} üzerinde`;
        }

        const barBlue = state.theme === 'dark' ? '#38BDF8' : '#0066B3';
        const barRed = state.theme === 'dark' ? '#FF5A5F' : '#DC2626';
        const deferBars = Boolean(state.animateGauges);

        const catCardsHtml = state.categories.map(cat => {
          const catNorm = normalizeTrLower(cat.name);
          const catTxs = weekTxs.filter(t => normalizeTrLower(t.category) === catNorm);
          const spent = roundCents(catTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0));
          const rem = roundCents(cat.weeklyLimit - spent);
          const isOver = rem < -0.009;
          const pct = cat.weeklyLimit > 0 ? Math.min(100, Math.round((spent / cat.weeklyLimit) * 100)) : 0;
          const isExpanded = state.expandedCat === cat.name;
          const fillCol = isOver ? barRed : barBlue;
          const st = resolveCatStyle(cat.name);
          const displayTitle = normalizeCategoryDisplayName(cat.shortName || cat.name);

          return `
            <div class="spendee-card cat-card-shell">
              <button type="button" class="cat-card-trigger ${isExpanded ? 'is-expanded' : ''}" data-action="toggle-cat" data-cat="${escapeHtml(cat.name)}" aria-expanded="${isExpanded ? 'true' : 'false'}">
                <span class="cat-mono-badge ${isOver ? 'is-over' : ''}">${getMonoCategorySvg(cat.iconKey || st.iconKey)}</span>
                <div class="cat-mid-col">
                  <p class="cat-name">${escapeHtml(displayTitle)}</p>
                  <div class="progress-track">
                    <div class="progress-fill" data-target-width="${pct}%" style="width:${deferBars ? 0 : pct}%;background:${fillCol}"></div>
                  </div>
                </div>
                <div class="cat-compact-right">
                  <span class="cat-rem-big num ${isOver ? 'text-rose' : ''}">${formatMoney(rem, { decimals: true })}</span>
                  <span class="cat-ratio-sub num">${Math.round(spent).toLocaleString('tr-TR')} / ${Math.round(cat.weeklyLimit).toLocaleString('tr-TR')} TL ${isExpanded ? '▴' : '›'}</span>
                </div>
              </button>
              <div class="cat-drawer-wrap ${isExpanded ? 'is-open' : ''}">
                <div class="cat-drawer">
                  ${catTxs.length > 0 ? `<div class="cat-drawer-list">${catTxs.map((tx, idx) => `
                    <button type="button" class="tx-row ${idx === 0 ? 'is-latest-tx' : 'is-older-tx'}" data-action="open-edit-tx" data-tx-id="${escapeHtml(tx.id)}">
                      <div class="min-w-0" style="flex:1;">
                        <p class="tx-merchant">${escapeHtml(toTitleCaseTr(tx.merchant))}</p>
                        <p class="tx-meta">${escapeHtml(tx.dateText)} · ${escapeHtml(tx.source)}</p>
                      </div>
                      <div class="tx-right">
                        <p class="tx-amount num">${formatMoney(tx.amount, { decimals: true, prefix: '-' })}</p>
                        <span class="tx-chevron">›</span>
                      </div>
                    </button>
                  `).join('')}</div>` : `<p class="cat-drawer-empty">Bu kategoride henüz haftalık harcama bulunmuyor.</p>`}
                  <div class="cat-quick-add-wrap">
                    <button type="button" class="cat-quick-add-btn" data-action="open-add-for-cat" data-cat="${escapeHtml(cat.name)}">
                      <span>+ ${escapeHtml(displayTitle)} kategorisine harcama ekle</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('');

        return `
          <section class="hero-card">
            <div class="hero-sync-bar ${state.isSyncingBg ? 'is-syncing' : ''}" aria-hidden="true"></div>
            <div class="hero-card-header-row">
              <div class="hero-title-stack">
                <span class="hero-kicker">ESNEK HESAP · ${periodShortUpper}</span>
              </div>
              <div class="hero-top-actions">
                <button type="button" class="hero-wallet-badge" data-action="open-bank-cash" title="Bankadaki Gerçek Para (Cüzdan!E6)" aria-label="Bankadaki Gerçek Para">
                  ${walletBadgeSvg()}
                  <span class="num">${formatMoney(state.bankCash, { decimals: true })}</span>
                </button>
                <button type="button" class="hero-more-btn" data-action="open-menu" aria-label="Dönem ve Sistem Menüsü">
                  ${moreSvg()}
                </button>
              </div>
            </div>

            <div class="hero-main-row">
              <div class="hero-balance-block">
                <span class="hero-rem-label">Kalan Haftalık</span>
                <div class="hero-amount num ${pace.remaining < 0 ? 'text-rose' : ''}">${formatMoney(pace.remaining, { decimals: true })}</div>
              </div>
              <button type="button" class="hero-chevron-circle ${state.heroDetailsOpen ? 'is-open' : ''}" data-action="toggle-hero-details" aria-expanded="${state.heroDetailsOpen ? 'true' : 'false'}" aria-label="Haftalık limit detaylarını aç veya kapat">
                ${chevronDownSvg()}
              </button>
            </div>

            <div id="hero-details-drawer" class="hero-drawer-wrap ${state.heroDetailsOpen ? 'is-open' : ''}">
              <div class="hero-dual-strip">
                <div class="dual-pill-card">
                  <span class="dual-pill-label">Günlük Limit</span>
                  <span class="dual-pill-val num ${pace.remaining < 0 ? 'is-warn' : ''}">${formatMoney(pace.todayAllowance, { decimals: true })}</span>
                  <span class="dual-pill-sub num">Haftalık Tavan: ${Math.round(totalLimit).toLocaleString('tr-TR')} TL</span>
                </div>
                <div class="dual-pill-card is-right">
                  <span class="dual-pill-label">Bugün Harcanan</span>
                  <span class="dual-pill-val ${todaySpent > 0 ? 'is-spent' : 'is-zero'} num">${formatMoney(todaySpent, { decimals: true })}</span>
                  <span class="dual-pill-sub num">Haftalık Harcanan: ${totalSpent.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL</span>
                </div>
              </div>
            </div>

            <div class="pace-strip">
              <div class="pace-strip-top">
                <span>Harcama Hızı (${pace.elapsedDays}/${pace.totalDays}. gün)</span>
                <span class="pace-strip-tag ${pace.diffPct > 5 ? 'over' : ''}">${pace.diffPct > 5 ? 'Hızlı (+%' + pace.diffPct + ')' : 'Dengede (%' + pace.actualPct + ')'}</span>
              </div>
              <div class="pace-track">
                <div class="pace-fill ${pace.actualPct > 100 ? 'over' : (pace.diffPct > 5 ? 'warn' : '')}" data-target-width="${Math.min(100, pace.actualPct)}%" style="width:${deferBars ? 0 : Math.min(100, pace.actualPct)}%"></div>
                <div class="pace-marker" style="left:${Math.min(98, Math.max(2, pace.expectedPct))}%"></div>
              </div>
              <div class="monthly-limit-row">
                <div class="monthly-limit-meta">
                  <span>Aylık Esnek Limit (${Math.round(monthlyCeiling).toLocaleString('tr-TR')} TL)</span>
                  <span class="num">Kalan: ${monthlyRemaining.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL</span>
                </div>
                <div class="monthly-limit-track">
                  <div class="monthly-limit-fill" data-target-width="${monthlyPct}%" style="width:${deferBars ? 0 : monthlyPct}%;background:${monthlyRemaining < 0 ? barRed : barBlue}"></div>
                </div>
              </div>
            </div>

            <div class="week-pills">
              ${['W1', 'W2', 'W3', 'W4'].map((w) => `
                <button type="button" class="week-pill ${state.week === w ? 'active' : ''}" data-action="select-week" data-week="${w}">
                  <span class="wp-title">${WEEK_META[w].label}</span>
                  <span class="wp-dates">${WEEK_META[w].dates}</span>
                </button>
              `).join('')}
            </div>
          </section>

          <div class="smart-status-strip tone-${statusTone}">
            ${statusSvg}
            <span>${statusText}</span>
          </div>

          <div class="card-stack">${catCardsHtml}</div>
        `;
      }

      function renderDefter() {
        const pObj = PERIOD_PLANS[state.period] || PERIOD_PLANS['Ara 2026'];
        const periodShortUpper = (pObj.label || state.period).toLocaleUpperCase('tr-TR');
        const periodTxs = state.transactions.filter(t => t.period === state.period);
        const weekScoped = state.defterFilter === 'ALL' ? periodTxs : periodTxs.filter(t => t.week === state.defterFilter);
        const activeCat = state.defterCategoryFilter;
        const catScoped = activeCat ? weekScoped.filter(t => normalizeTrLower(t.category) === normalizeTrLower(activeCat)) : weekScoped;
        const q = normalizeTrLower(state.search);
        const list = q ? catScoped.filter(t => normalizeTrLower(t.merchant).includes(q) || normalizeTrLower(t.category).includes(q)) : catScoped;
        const filteredTotal = roundCents(list.reduce((s, t) => s + (Number(t.amount) || 0), 0));
        const hasSearchText = state.search.trim().length > 0;
        const activeCatDisplay = activeCat ? normalizeCategoryDisplayName(activeCat) : '';
        const summaryTitle = activeCatDisplay ? `${activeCatDisplay} Harcaması` : 'Seçili Dönem Harcaması';

        const groupedDays = [];
        const dayGroupMap = Object.create(null);
        list.forEach(tx => {
          const dayTitle = formatDefterDateGroupTitle(tx);
          if (!dayGroupMap[dayTitle]) {
            dayGroupMap[dayTitle] = { title: dayTitle, items: [] };
            groupedDays.push(dayGroupMap[dayTitle]);
          }
          dayGroupMap[dayTitle].items.push(tx);
        });

        const groupedCardsHtml = groupedDays.map(group => `
          <div class="tx-day-group">
            <div class="tx-day-header">${group.title}</div>
            <section class="tx-list-card">
              ${group.items.map(tx => {
                const isFixed = tx.source === 'Sabit Ödeme' || normalizeTrLower(tx.category) === 'sabit giderler';
                const catLabel = isFixed ? 'Sabit Giderler' : normalizeCategoryDisplayName(tx.category);
                const dateBlk = parseTxDateBlock(tx);
                const isToday = isTodayTransaction(tx);
                const editAction = isFixed ? 'open-edit-fixed' : 'open-edit-tx';
                return `
                  <button type="button" class="tx-row ${isToday ? 'is-today-tx' : 'is-past-day-tx'}" data-action="${editAction}" data-tx-id="${escapeHtml(tx.id)}">
                    <div class="statement-left">
                      <div class="tx-date-col">
                        <span class="tx-date-day">${escapeHtml(dateBlk.day)}</span>
                        <span class="tx-date-sub">${escapeHtml(dateBlk.sub)}</span>
                      </div>
                      <div class="min-w-0">
                        <p class="tx-merchant">${escapeHtml(toTitleCaseTr(tx.merchant))}</p>
                        <p class="tx-meta">${escapeHtml(catLabel)} · ${escapeHtml(tx.source)}</p>
                      </div>
                    </div>
                    <div class="tx-right">
                      <p class="tx-amount num">${formatMoney(tx.amount, { decimals: true, prefix: '-' })}</p>
                      <span class="tx-chevron">›</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </section>
          </div>
        `).join('');

        return `
          <section class="defter-hero-card">
            <div class="hero-sync-bar ${state.isSyncingBg ? 'is-syncing' : ''}" aria-hidden="true"></div>
            <div class="hero-card-header-row">
              <div class="hero-title-stack">
                <span class="hero-kicker">HAREKETLER · ${periodShortUpper}</span>
              </div>
              <div class="hero-top-actions">
                <span class="defter-hero-count-pill num">${list.length} İşlem</span>
                <button type="button" class="hero-more-btn" data-action="open-menu" aria-label="Dönem ve Sistem Menüsü">
                  ${moreSvg()}
                </button>
              </div>
            </div>

            <div class="defter-hero-summary">
              <div class="defter-hero-label-row">
                ${activeCat ? `
                  <button type="button" class="defter-hero-cat-reset" data-action="clear-defter-cat" aria-label="Kategori filtresini kaldır">
                    <span>${summaryTitle}</span>
                    <span>✕</span>
                  </button>
                ` : `<span class="defter-hero-label">${summaryTitle}</span>`}
              </div>
              <div class="defter-hero-amount num ${filteredTotal > 0 ? 'is-spent' : ''}">${formatMoney(filteredTotal, { decimals: true, prefix: filteredTotal > 0 ? '-' : '' })}</div>
            </div>

            <div class="defter-search-box">
              <span class="defter-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              </span>
              <input id="defter-search-input" type="text" class="defter-search-input" placeholder="İş yeri veya kategori ara..." value="${escapeHtml(state.search)}" data-action="search-input" />
              <button type="button" class="search-clear-btn" style="display:${hasSearchText ? 'inline-flex' : 'none'};" data-action="clear-defter-search" aria-label="Aramayı temizle">✕</button>
            </div>

            <div class="week-filter-bar">
              ${[
                { code: 'ALL', title: 'Tümü', sub: 'Ay' },
                { code: 'W1', title: WEEK_META.W1.label, sub: WEEK_META.W1.dates },
                { code: 'W2', title: WEEK_META.W2.label, sub: WEEK_META.W2.dates },
                { code: 'W3', title: WEEK_META.W3.label, sub: WEEK_META.W3.dates },
                { code: 'W4', title: WEEK_META.W4.label, sub: WEEK_META.W4.dates }
              ].map(f => `
                <button type="button" class="week-filter-chip ${state.defterFilter === f.code ? 'is-active' : ''}" data-action="filter-defter" data-code="${f.code}">
                  <span class="wf-title">${f.title}</span>
                  <span class="wf-sub">${f.sub}</span>
                </button>
              `).join('')}
            </div>
          </section>

          <div class="defter-list-wrap">
            ${list.length > 0 ? groupedCardsHtml : `
              <section class="defter-empty-card">
                <span class="defter-empty-icon">
                  <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                </span>
                <p class="defter-empty-title">Aramanızla eşleşen harcama bulunamadı</p>
                <p class="defter-empty-sub">Seçili hafta, kategori veya arama kelimesini değiştirerek tekrar deneyebilirsiniz.</p>
                <button type="button" class="defter-empty-reset-btn" data-action="reset-all-defter-filters">Filtreleri Temizle</button>
              </section>
            `}
          </div>
        `;
      }

      function formatMilestoneGainBadge(gainText) {
        const raw = String(gainText || '').trim();
        const m = raw.match(/^([+-]?\d[\d.,]*)\s*(TL\/ay|TL\s*KMH|TL)$/i);
        return m ? `${m[1]}<span class="mg-unit">${m[2]}</span>` : raw;
      }

      function renderPlan() {
        const pObj = PERIOD_PLANS[state.period] || PERIOD_PLANS['Ara 2026'];
        const initialDebt = 120952.66;
        const currentDebt = Math.max(0, roundCents(pObj.closingDebt));
        const debtFreePct = currentDebt === 0 ? 100 : Math.min(99, Math.max(2, Math.round(((initialDebt - currentDebt) / initialDebt) * 100)));

        const incomeAmt = Math.max(0, roundCents(pObj.income));
        const totalExpAmt = Math.max(0, roundCents(pObj.totalExpense || (pObj.fixedExpenses + (pObj.flexCeiling || 43000))));
        const netDiffAmt = roundCents(pObj.netDiff);
        const expRatio = incomeAmt > 0 ? Math.min(1, Math.max(0.04, totalExpAmt / incomeAmt)) : 0;
        const ringR = 54;
        const ringCirc = 2 * Math.PI * ringR;
        const ringCircStr = ringCirc.toFixed(2);
        const expDashOffset = (ringCirc * (1 - expRatio)).toFixed(2);
        const greenRingColor = state.theme === 'dark' ? '#00A859' : '#008744';
        const coralRingColor = state.theme === 'dark' ? '#FB7185' : '#EA580C';
        const deferGauges = Boolean(state.animateGauges);

        const periodFixedLive = state.liveFixedPaymentsByPeriod[state.period];
        const useLiveSheetFixed = periodFixedLive && Array.isArray(periodFixedLive.items) && periodFixedLive.items.length > 0;

        const fixedItems = useLiveSheetFixed
          ? periodFixedLive.items.map((it, i) => ({
              id: it.id || ('sf-' + i),
              name: it.name,
              due: it.status || '',
              amount: roundCents(it.planned),
              sheetPaid: roundCents(it.paid)
            }))
          : getFixedChecklistForPeriod(state.period);

        const periodTxs = state.transactions.filter(t => t.period === state.period);
        const fixedTxs = periodTxs.filter(t => t.source === 'Sabit Ödeme' || normalizeTrLower(t.category) === 'sabit giderler');

        function getPaidAmountForItem(it) {
          if (typeof it.sheetPaid === 'number' && it.sheetPaid > 0) return roundCents(it.sheetPaid);
          const prefix = it.name.toLocaleUpperCase('tr-TR').slice(0, 12);
          const matchedSum = roundCents(fixedTxs.filter(t => t.merchant.includes(prefix)).reduce((s, t) => s + (Number(t.amount) || 0), 0));
          if (matchedSum > 0) return matchedSum;
          const periodPaidObj = state.paidFixedMap[state.period] || {};
          return periodPaidObj[it.id] ? roundCents(it.amount) : 0;
        }

        const paidFixedTotal = roundCents(fixedItems.reduce((s, it) => s + Math.min(it.amount, getPaidAmountForItem(it)), 0));
        const extraDebtPaid = useLiveSheetFixed ? 0 : roundCents(fixedTxs.filter(t => !fixedItems.some(it => t.merchant.includes(it.name.toLocaleUpperCase('tr-TR').slice(0, 12)))).reduce((s, t) => s + (Number(t.amount) || 0), 0));
        const totalPaidAll = roundCents(paidFixedTotal + extraDebtPaid);
        const totalChecklistSum = roundCents(fixedItems.reduce((s, it) => s + it.amount, 0));
        const remainingFixedTotal = roundCents(Math.max(0, totalChecklistSum - paidFixedTotal));
        const activeCountItems = fixedItems.filter(it => it.amount > 0);
        const paidCount = activeCountItems.filter((it) => getPaidAmountForItem(it) >= it.amount - 0.01).length;
        const pendingCount = activeCountItems.filter((it) => getPaidAmountForItem(it) < it.amount - 0.01).length;

        const filteredFixedItems = fixedItems.filter((it) => {
          const alreadyPaid = getPaidAmountForItem(it);
          const remItem = Math.max(0, roundCents(it.amount - alreadyPaid));
          const isZeroPlan = it.amount <= 0 && alreadyPaid <= 0;
          const isPaid = !isZeroPlan && remItem <= 0.01;
          if (state.fixedFilter === 'PENDING') return !isZeroPlan && !isPaid;
          if (state.fixedFilter === 'PAID') return isPaid;
          return true;
        });

        const periodOrder = Object.keys(PERIOD_PLANS);
        const curIdx = periodOrder.indexOf(state.period);
        const milestones = [
          { targetPeriod: 'Şub 2027', dateLabel: 'Şubat 2027', gain: '+10.000 TL/ay', title: 'Eğitim Danışmanlığı Bitiyor', desc: 'Son ödeme tamamlanıyor; bütçeye kalıcı +10.000 TL nefes alanı açılıyor.' },
          { targetPeriod: 'Mar 2027', dateLabel: 'Mart 2027', gain: '0 TL KMH', title: 'Avans Borcu (KMH) Sıfırlanıyor', desc: '120.952,66 TL açılış borcu kapanıyor ve aylık ~4.935 TL faiz yükü bitiyor.' },
          { targetPeriod: 'Nis 2027', dateLabel: 'Nisan 2027', gain: '+4.400 TL/ay', title: 'Epilasyon Taksiti (5/5) Tamamlanıyor', desc: '5 taksitlik ödeme planı sona eriyor, nakit akışına +4.400 TL daha ekleniyor.' },
          { targetPeriod: 'May 2027', dateLabel: 'Mayıs 2027+', gain: '+63.016 TL/ay', title: 'Tam Borçsuz & Birikim Fonu Dönemi', desc: 'Artık tüm aylık net fazla doğrudan birikim fonunu büyütmeye başlıyor.' }
        ];

        let nextAssigned = false;
        const milestoneItemsHtml = milestones.map((m) => {
          const mIdx = periodOrder.indexOf(m.targetPeriod);
          const isDone = curIdx >= mIdx;
          const isNext = !isDone && !nextAssigned;
          if (isNext) nextAssigned = true;
          return `
            <div class="milestone-item ${isDone ? 'is-done' : (isNext ? 'is-next' : '')}">
              <span class="milestone-dot">${isDone ? '✓' : (isNext ? '★' : '•')}</span>
              <div class="min-w-0" style="flex:1;">
                <div class="milestone-head">
                  <span class="milestone-date">${m.dateLabel}${isDone ? ' · Tamamlandı' : (isNext ? ' · Sıradaki Hedef' : '')}</span>
                  <span class="milestone-gain num">${formatMilestoneGainBadge(m.gain)}</span>
                </div>
                <p class="milestone-title">${m.title}</p>
                <p class="milestone-desc">${m.desc}</p>
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="plan-view-wrap">
            <div class="goal-banner">
              <div class="hero-sync-bar ${state.isSyncingBg ? 'is-syncing' : ''}" aria-hidden="true"></div>
              <div class="hero-card-header-row">
                <div class="hero-title-stack">
                  <span class="hero-kicker">HEDEF KAĞIDI · MAY 2027</span>
                </div>
                <div class="hero-top-actions">
                  <span class="goal-pct-badge">%${debtFreePct} Hedef</span>
                  <button type="button" class="hero-more-btn" data-action="open-menu" aria-label="Dönem ve Sistem Menüsü">
                    ${moreSvg()}
                  </button>
                </div>
              </div>
              <h1 class="goal-main-title">Mayıs 2027 Borçsuz Hedefi</h1>
              <div class="progress-track">
                <div class="progress-fill" data-target-width="${debtFreePct}%" style="width:${deferGauges ? 0 : debtFreePct}%;background:var(--brand-blue)"></div>
              </div>
              <div class="goal-banner-foot">
                <span>KMH Açılış: 120.953 TL</span>
                <span>Hedef Kapanış: ${Math.round(currentDebt).toLocaleString('tr-TR')} TL</span>
              </div>

              <div class="donut-duo-grid">
                <div class="donut-unit">
                  <div class="donut-svg-box">
                    <svg viewBox="0 0 136 136" aria-hidden="true">
                      <circle class="donut-track-ring" cx="68" cy="68" r="${ringR}"></circle>
                      <circle class="donut-progress-ring" cx="68" cy="68" r="${ringR}" stroke="${greenRingColor}" stroke-dasharray="${ringCircStr}" data-target-offset="0" style="stroke-dashoffset:${deferGauges ? ringCircStr : '0'}"></circle>
                    </svg>
                    <div class="donut-center-copy">
                      <span class="donut-center-val num">${formatMoney(incomeAmt, { decimals: true })}</span>
                      <span class="donut-center-lbl">Toplam Gelir</span>
                    </div>
                  </div>
                </div>
                <div class="donut-unit">
                  <div class="donut-svg-box">
                    <svg viewBox="0 0 136 136" aria-hidden="true">
                      <circle class="donut-track-ring" cx="68" cy="68" r="${ringR}"></circle>
                      <circle class="donut-progress-ring" cx="68" cy="68" r="${ringR}" stroke="${coralRingColor}" stroke-dasharray="${ringCircStr}" data-target-offset="${expDashOffset}" style="stroke-dashoffset:${deferGauges ? ringCircStr : expDashOffset}"></circle>
                    </svg>
                    <div class="donut-center-copy">
                      <span class="donut-center-val num">${formatMoney(totalExpAmt, { decimals: true })}</span>
                      <span class="donut-center-lbl">Toplam Gider</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="donut-net-strip">
                <span class="donut-net-label">${currentDebt === 0 ? 'Birikim Fonuna Aktarılan Net Fazla:' : 'Borca Giden Net Fazla:'}</span>
                <span class="donut-net-val num">${formatMoney(netDiffAmt, { decimals: true, prefix: netDiffAmt > 0 ? '+' : '' })}</span>
              </div>
            </div>

            <section class="fixed-tracker-card">
              <div style="padding:13px 14px 10px;">
                <button type="button" class="fixed-tracker-head" style="padding:0;" data-action="toggle-fixed-list">
                  <div class="min-w-0" style="flex:1;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                      <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                        <span class="section-title-icon">${bankBuildingOutlineSvg()}</span>
                        <h2 class="section-kicker" style="color:var(--text-primary)">Sabit Ödemeler (${paidCount}/${fixedItems.length})</h2>
                      </div>
                      <span class="num" style="font-size:15px;font-weight:800;color:var(--text-primary);">${formatMoney(pObj.fixedExpenses, { decimals: true })}</span>
                    </div>
                    <div class="fixed-tracker-pills">
                      <span class="ft-pill paid num">Ödenen: ${Math.round(totalPaidAll).toLocaleString('tr-TR')} TL</span>
                      <span class="ft-pill pending num">Kalan: ${Math.round(remainingFixedTotal).toLocaleString('tr-TR')} TL</span>
                    </div>
                  </div>
                  <span class="fixed-chevron-circle ${state.fixedListOpen ? 'is-open' : ''}">${chevronDownSvg()}</span>
                </button>

                <div class="fixed-seg-bar" role="tablist" aria-label="Sabit ödemeler filtresi">
                  <button type="button" class="fixed-seg-btn ${state.fixedFilter === 'ALL' ? 'is-active' : ''}" data-action="filter-fixed" data-filter="ALL">Tümü (${fixedItems.length})</button>
                  <button type="button" class="fixed-seg-btn ${state.fixedFilter === 'PENDING' ? 'is-active' : ''}" data-action="filter-fixed" data-filter="PENDING">Bekleyen (${pendingCount})</button>
                  <button type="button" class="fixed-seg-btn ${state.fixedFilter === 'PAID' ? 'is-active' : ''}" data-action="filter-fixed" data-filter="PAID">Ödenen (${paidCount})</button>
                </div>
              </div>

              <div id="fixed-checklist-drawer" class="fixed-checklist-wrap ${state.fixedListOpen ? 'is-open' : ''}">
                <div class="fixed-checklist-body">
                  ${filteredFixedItems.length > 0 ? filteredFixedItems.map((it) => {
                    const alreadyPaid = getPaidAmountForItem(it);
                    const remItem = Math.max(0, roundCents(it.amount - alreadyPaid));
                    const isZeroPlan = it.amount <= 0 && alreadyPaid <= 0;
                    const isPaid = !isZeroPlan && remItem <= 0.01;
                    const isPartial = !isZeroPlan && !isPaid && alreadyPaid > 0;
                    const subInfoLine = isPartial ? `Kısmi Ödeme · Ödenen: ${alreadyPaid.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL` : '';
                    return `
                      <div class="fixed-pay-row ${isPaid ? 'is-paid' : ''}" data-action="open-debt-pay-for" data-fixed-id="${escapeHtml(it.id)}" style="cursor:pointer;">
                        <div class="min-w-0" style="flex:1;">
                          <p class="tx-merchant">${escapeHtml(it.name)}</p>
                          ${subInfoLine ? `<p class="tx-meta">${escapeHtml(subInfoLine)}</p>` : ''}
                        </div>
                        <div style="text-align:right;flex-shrink:0;">
                          ${isZeroPlan
                            ? `<span class="tx-meta" style="font-weight:700;">Ödeme Yok</span>`
                            : (isPaid
                              ? `<span class="paid-done-pill">✓ Ödendi</span>`
                              : `<p class="fixed-pay-amt num">${formatMoney(remItem, { decimals: true })}</p>${isPartial ? `<p class="tx-meta num">/ ${Math.round(it.amount).toLocaleString('tr-TR')} TL</p>` : ''}`)
                          }
                        </div>
                      </div>
                    `;
                  }).join('') : `<p class="cat-drawer-empty">Bu filtrede gösterilecek ödeme kalemi bulunmuyor.</p>`}
                </div>
              </div>
            </section>

            <section class="milestone-card">
              <div class="section-header" style="margin-bottom:2px;">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                  <span class="section-title-icon">${milestoneFlagOutlineSvg()}</span>
                  <h2 class="section-kicker" style="color:var(--text-primary)">Özgürlük Kilometre Taşları</h2>
                </div>
                <span class="page-sub" style="margin:0;">Mart – Nisan 2027</span>
              </div>
              <div class="milestone-list">${milestoneItemsHtml}</div>
            </section>

            ${fixedTxs.length > 0 ? `
              <section class="fixed-history-box">
                <div class="section-header" style="margin-bottom:4px;">
                  <h2 class="section-kicker" style="color:var(--text-primary)">Yapılan Sabit & Borç Ödemeleri (${fixedTxs.length})</h2>
                  <span class="page-sub" style="margin:0;">Düzenle / Sil</span>
                </div>
                ${fixedTxs.map(tx => `
                  <button type="button" class="tx-row" data-action="open-edit-fixed" data-tx-id="${escapeHtml(tx.id)}">
                    <div class="min-w-0" style="flex:1;">
                      <p class="tx-merchant">${escapeHtml(toTitleCaseTr(tx.merchant))}</p>
                      <p class="tx-meta">${escapeHtml(tx.dateText)} · Sabit / Borç Ödemesi</p>
                    </div>
                    <div class="tx-right">
                      <p class="tx-amount num text-brand">${formatMoney(tx.amount, { decimals: true })}</p>
                      <span class="tx-chevron">✎</span>
                    </div>
                  </button>
                `).join('')}
              </section>
            ` : ''}
          </div>
        `;
      }

      function renderAddCatGrid() {
        const grid = document.getElementById('add-category-grid');
        if (!grid) return;
        grid.innerHTML = state.categories.map(cat => {
          const st = resolveCatStyle(cat.name);
          const displayTitle = normalizeCategoryDisplayName(cat.shortName || cat.name);
          const isSelected = normalizeTrLower(state.selectedAddCat) === normalizeTrLower(cat.name);
          return `
            <button type="button" class="receipt-cat-card ${isSelected ? 'selected' : ''}" data-action="pick-add-cat" data-cat="${escapeHtml(cat.name)}">
              ${getMonoCategorySvg(cat.iconKey || st.iconKey)}
              <span>${escapeHtml(displayTitle)}</span>
            </button>
          `;
        }).join('');
      }

      function renderEditCatGrid() {
        const container = document.getElementById('edit-category-options');
        if (!container) return;
        container.innerHTML = state.categories.map(cat => {
          const st = resolveCatStyle(cat.name);
          const displayTitle = normalizeCategoryDisplayName(cat.shortName || cat.name);
          const isSelected = normalizeTrLower(state.selectedEditCat) === normalizeTrLower(cat.name);
          return `
            <button type="button" class="receipt-cat-card ${isSelected ? 'selected' : ''}" data-action="pick-edit-cat" data-cat="${escapeHtml(cat.name)}">
              ${getMonoCategorySvg(cat.iconKey || st.iconKey)}
              <span>${escapeHtml(displayTitle)}</span>
            </button>
          `;
        }).join('');
        updateReceiptCategoryBadge(state.selectedEditCat);
      }

      function updateReceiptCategoryBadge(catName) {
        const badgeEl = document.getElementById('edit-modal-cat-badge');
        if (!badgeEl) return;
        const st = resolveCatStyle(catName);
        badgeEl.innerHTML = `${getMonoCategorySvg(st.iconKey)}<span>${escapeHtml(normalizeCategoryDisplayName(catName))}</span>`;
      }

      function renderAddCatGrid() {
        const grid = document.getElementById('add-category-grid');
        if (!grid) return;
        grid.innerHTML = state.categories.map(cat => {
          const st = resolveCatStyle(cat.name);
          const displayTitle = normalizeCategoryDisplayName(cat.shortName || cat.name);
          const isSelected = normalizeTrLower(state.selectedAddCat) === normalizeTrLower(cat.name);
          return `
            <button type="button" class="receipt-cat-card ${isSelected ? 'selected' : ''}" data-action="pick-add-cat" data-cat="${cat.name}">
              ${getMonoCategorySvg(cat.iconKey || st.iconKey)}
              <span>${displayTitle}</span>
            </button>
          `;
        }).join('');
      }

      function renderEditCatGrid() {
        const container = document.getElementById('edit-category-options');
        if (!container) return;
        container.innerHTML = state.categories.map(cat => {
          const st = resolveCatStyle(cat.name);
          const displayTitle = normalizeCategoryDisplayName(cat.shortName || cat.name);
          const isSelected = normalizeTrLower(state.selectedEditCat) === normalizeTrLower(cat.name);
          return `
            <button type="button" class="receipt-cat-card ${isSelected ? 'selected' : ''}" data-action="pick-edit-cat" data-cat="${cat.name}">
              ${getMonoCategorySvg(cat.iconKey || st.iconKey)}
              <span>${displayTitle}</span>
            </button>
          `;
        }).join('');
        updateReceiptCategoryBadge(state.selectedEditCat);
      }

      function updateReceiptCategoryBadge(catName) {
        const badgeEl = document.getElementById('edit-modal-cat-badge');
        if (!badgeEl) return;
        const st = resolveCatStyle(catName);
        badgeEl.innerHTML = `${getMonoCategorySvg(st.iconKey)}<span>${normalizeCategoryDisplayName(catName)}</span>`;
      }

      function isAnyOverlayOpen() {
        const txPage = document.getElementById('tx-detail-page');
        if (txPage && txPage.classList.contains('is-open')) return true;
        return ['menu-modal', 'period-picker-modal', 'add-modal', 'debt-pay-modal', 'edit-fixed-modal', 'settings-modal'].some((id) => {
          const el = document.getElementById(id);
          return Boolean(el && el.classList.contains('is-open'));
        });
      }

      function syncBodyScrollLock() {
        document.body.classList.toggle('modal-scroll-locked', isAnyOverlayOpen());
      }

      function openTxDetailPage() {
        const page = document.getElementById('tx-detail-page');
        if (!page) return;
        page.setAttribute('aria-hidden', 'false');
        const scrollBox = page.querySelector('.tx-detail-scroll');
        if (scrollBox) scrollBox.scrollTop = 0;
        if (!page.classList.contains('is-open')) {
          requestAnimationFrame(() => {
            page.classList.add('is-open');
            syncBodyScrollLock();
          });
          try {
            if (!history.state || history.state.activeModal !== 'tx-detail-page') {
              history.pushState({ activeModal: 'tx-detail-page' }, '');
            }
          } catch (_) {}
        }
      }

      function closeTxDetailPage(fromPopState) {
        const page = document.getElementById('tx-detail-page');
        if (!page || !page.classList.contains('is-open')) return;
        page.classList.remove('is-open');
        page.setAttribute('aria-hidden', 'true');
        syncBodyScrollLock();
        if (!fromPopState) {
          try {
            if (history.state && history.state.activeModal === 'tx-detail-page') history.back();
          } catch (_) {}
        }
      }

      function formatReceiptDateBadge(tx) {
        const weekLabel = WEEK_META[tx.week] ? WEEK_META[tx.week].label : '';
        return [tx.dateText, weekLabel, tx.source].filter(Boolean).join(' · ');
      }

      function renderPeriodPickerList() {
        const listEl = document.getElementById('period-picker-list');
        if (!listEl) return;
        listEl.innerHTML = Object.keys(PERIOD_PLANS).map((k) => {
          const plan = PERIOD_PLANS[k];
          const isSelected = state.period === k;
          return `
            <button type="button" class="period-option-row ${isSelected ? 'is-selected' : ''}" data-action="select-period-option" data-period="${k}">
              <span class="period-option-left">
                <span class="period-option-title">${plan.title}</span>
                <span class="period-option-range">(${plan.range})</span>
              </span>
              ${isSelected ? '<span class="period-option-check">✓</span>' : ''}
            </button>
          `;
        }).join('');
      }

      function loadCachedPeriodSnapshot(periodKey) {
        try {
          const periodCacheRaw = localStorage.getItem(getPeriodCacheKey(periodKey));
          if (periodCacheRaw) {
            applySnapshotData(JSON.parse(periodCacheRaw), periodKey);
            return true;
          }
          const legacyCacheRaw = localStorage.getItem(STORAGE_KEYS.SNAPSHOT_CACHE);
          if (legacyCacheRaw) {
            const parsedLegacy = JSON.parse(legacyCacheRaw);
            const legacyPeriod = normalizePeriodKey(parsedLegacy && parsedLegacy.period);
            if (!legacyPeriod || legacyPeriod === periodKey) {
              applySnapshotData(parsedLegacy, periodKey);
              return true;
            }
          }
        } catch (_) {}
        return false;
      }

      function applyPeriodSelection(pickedPeriod) {
        const normPeriod = normalizePeriodKey(pickedPeriod);
        if (!normPeriod || !PERIOD_PLANS[normPeriod]) return;

        state.period = normPeriod;
        localStorage.setItem(STORAGE_KEYS.PERIOD, state.period);
        state.week = (state.period === getDefaultPeriodKey()) ? currentWeekCode : 'W1';
        state.defterFilter = state.week;
        state.expandedCat = null;

        const hasLocalCache = loadCachedPeriodSnapshot(state.period);
        if (hasLocalCache && state.apiUrl && state.apiSecret) {
          state.isLive = true;
          state.lastSyncedAt = 'Önbellek';
        }

        render({ animateGauges: true });
        const pObj = PERIOD_PLANS[state.period];
        showToast(`${pObj ? pObj.title : state.period} dönemine geçildi`);

        if (state.apiUrl && state.apiSecret) syncLiveData(true);
      }

      function openMenuSheet() {
        applyTheme();
        const pObj = PERIOD_PLANS[state.period] || PERIOD_PLANS['Ara 2026'];
        const labelEl = document.getElementById('menu-period-label');
        if (labelEl) labelEl.innerHTML = `<span>${pObj.title}</span><span class="period-trigger-range">(${pObj.range})</span>`;
        const dot = document.getElementById('menu-status-dot');
        const sub = document.getElementById('menu-sync-sub');
        if (dot && sub) {
          if (state.apiUrl && state.apiSecret) {
            dot.classList.toggle('live', state.isLive);
            sub.textContent = state.isLive ? `Canlı Bağlı · ${state.lastSyncedAt}` : 'Bağlantı ayarlandı · Yenile bekleniyor';
          } else {
            dot.classList.remove('live');
            sub.textContent = 'Bağlantı tanımlı değil (Örnek Mod)';
          }
        }
        openModalById('menu-modal');
      }

      function animateDeferredGauges() {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            document.querySelectorAll('[data-target-width]').forEach((el) => { el.style.width = el.getAttribute('data-target-width'); });
            document.querySelectorAll('[data-target-offset]').forEach((el) => { el.style.strokeDashoffset = el.getAttribute('data-target-offset'); });
          });
        });
      }

      function render(options) {
        const opts = options || {};
        if (typeof opts.animateGauges === 'boolean') state.animateGauges = opts.animateGauges;
        const main = document.getElementById('main-content');
        if (!main) return;

        let viewHtml = '';
        if (state.tab === 'defter') viewHtml = renderDefter();
        else if (state.tab === 'plan') viewHtml = renderPlan();
        else viewHtml = renderCuzdan();

        main.innerHTML = viewHtml;

        if (opts.animateTab) {
          main.classList.remove('tab-view-enter');
          void main.offsetWidth;
          main.classList.add('tab-view-enter');
        }

        ['cuzdan', 'defter', 'plan'].forEach((t) => {
          const navBtn = document.getElementById('nav-' + t);
          if (navBtn) navBtn.classList.toggle('active', state.tab === t);
        });

        const smartBtn = document.getElementById('nav-smart-action');
        const smartCircle = document.getElementById('nav-plus-circle');
        if (smartBtn && smartCircle) {
          const labelSpan = smartBtn.querySelector('span:last-child');
          if (state.tab === 'plan') {
            smartBtn.setAttribute('aria-label', 'Ödeme Yap');
            if (labelSpan) labelSpan.textContent = 'Ödeme Yap';
            smartCircle.innerHTML = `<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`;
          } else {
            smartBtn.setAttribute('aria-label', 'İşlemler');
            if (labelSpan) labelSpan.textContent = 'İşlemler';
            smartCircle.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>`;
          }
        }

        if (state.animateGauges) {
          animateDeferredGauges();
          state.animateGauges = false;
        }
      }

      function setHeroSyncBarVisible(isVisible) {
        state.isSyncingBg = Boolean(isVisible);
        document.querySelectorAll('.hero-sync-bar').forEach((bar) => { bar.classList.toggle('is-syncing', state.isSyncingBg); });
      }

      async function syncLiveData(silent) {
        if (!state.apiUrl || !state.apiSecret) return;
        const targetPeriod = state.period;
        const reqId = ++state.syncRequestSeq;
        setHeroSyncBarVisible(true);

        try {
          if (!silent) showToast('Google E-Tablo senkronize ediliyor...');
          const snap = await apiCall('snapshot', { period: targetPeriod });
          if (reqId !== state.syncRequestSeq) return;

          applySnapshotData(snap, targetPeriod);
          state.isLive = true;
          const now = new Date();
          state.lastSyncedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          try {
            localStorage.setItem(getPeriodCacheKey(targetPeriod), JSON.stringify(snap));
            localStorage.setItem(STORAGE_KEYS.SNAPSHOT_CACHE, JSON.stringify(snap));
          } catch (_) {}

          if (state.period === targetPeriod) render();
          if (!silent) showToast('✓ Veriler Google E-Tablo ile güncellendi');
        } catch (err) {
          if (reqId !== state.syncRequestSeq) return;
          state.isLive = false;
          render();
          if (!silent) showToast(err.message);
        } finally {
          if (reqId === state.syncRequestSeq) setHeroSyncBarVisible(false);
        }
      }

      function setupPullToRefresh() {
        const app = document.getElementById('app');
        const indicator = document.getElementById('ptr-indicator');
        const text = document.getElementById('ptr-text');
        if (!app || !indicator) return;
        let startY = 0, pulling = false, isRefreshing = false;

        function getTopScrollOffset() {
          return Math.max(window.scrollY || 0, document.documentElement ? document.documentElement.scrollTop : 0, document.body ? document.body.scrollTop : 0, app.scrollTop || 0);
        }

        function resetIndicator() {
          indicator.style.height = '0px';
          indicator.classList.remove('is-visible', 'is-spinning');
        }

        app.addEventListener('touchstart', (e) => {
          if (isRefreshing || isAnyOverlayOpen() || e.touches.length !== 1 || getTopScrollOffset() > 2) { pulling = false; return; }
          startY = e.touches[0].clientY;
          pulling = true;
        }, { passive: true });

        app.addEventListener('touchmove', (e) => {
          if (!pulling || isRefreshing || isAnyOverlayOpen() || getTopScrollOffset() > 2) { pulling = false; resetIndicator(); return; }
          const deltaY = e.touches[0].clientY - startY;
          if (deltaY > 18) {
            indicator.style.height = Math.min(48, Math.round(deltaY * 0.42)) + 'px';
            indicator.classList.add('is-visible');
            text.textContent = deltaY >= 95 ? 'Yenilemek için bırakın' : 'Yenilemek için aşağı çekin';
          } else {
            resetIndicator();
          }
        }, { passive: true });

        app.addEventListener('touchend', async (e) => {
          if (!pulling) return;
          pulling = false;
          if (isAnyOverlayOpen()) { resetIndicator(); return; }
          const endY = e.changedTouches[0] ? e.changedTouches[0].clientY : startY;
          if (!isRefreshing && (endY - startY) >= 95 && getTopScrollOffset() <= 2) {
            isRefreshing = true;
            indicator.style.height = '42px';
            indicator.classList.add('is-visible', 'is-spinning');
            text.textContent = 'Güncelleniyor...';
            try { await syncLiveData(false); } finally { isRefreshing = false; resetIndicator(); }
          } else {
            resetIndicator();
          }
        }, { passive: true });

        app.addEventListener('touchcancel', () => { pulling = false; if (!isRefreshing) resetIndicator(); }, { passive: true });
      }

      function renderDebtChoiceList() {
        const periodFixedLive = state.liveFixedPaymentsByPeriod[state.period];
        const useLiveSheetFixed = periodFixedLive && Array.isArray(periodFixedLive.items) && periodFixedLive.items.length > 0;
        const fixedItems = useLiveSheetFixed
          ? periodFixedLive.items.map((it, i) => ({ id: it.id || ('sf-' + i), name: it.name, amount: roundCents(it.planned), sheetPaid: roundCents(it.paid) }))
          : getFixedChecklistForPeriod(state.period);

        const periodTxs = state.transactions.filter(t => t.period === state.period && (t.source === 'Sabit Ödeme' || normalizeTrLower(t.category) === 'sabit giderler'));
        const allChoices = fixedItems.filter(it => it.amount > 0).map(it => {
          const prefix = it.name.toLocaleUpperCase('tr-TR').slice(0, 12);
          const paid = (typeof it.sheetPaid === 'number' && it.sheetPaid > 0) ? it.sheetPaid : roundCents(periodTxs.filter(t => t.merchant.includes(prefix)).reduce((s, t) => s + (Number(t.amount) || 0), 0));
          return { id: it.id, name: it.name, rem: Math.max(0, roundCents(it.amount - paid)), total: it.amount };
        }).concat([{ id: 'custom-kmh', name: 'Ek Hesap (KMH) Borç Ödemesi', rem: 0, total: 0 }]);

        const container = document.getElementById('debt-choice-list');
        if (!container) return;
        container.innerHTML = allChoices.map(ch => `
          <button type="button" class="debt-choice-btn ${state.selectedDebtId === ch.id ? 'selected' : ''}" data-action="pick-debt-choice" data-debt-id="${escapeHtml(ch.id)}">
            <span class="tx-merchant" style="font-size:12.5px;">${escapeHtml(ch.name)}</span>
            <span class="num" style="font-size:12px;font-weight:800;color:${ch.rem > 0 ? '#DC2626' : '#008744'};flex-shrink:0;">
              ${ch.total > 0 ? (ch.rem > 0 ? ('Kalan: ' + ch.rem.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL') : '✓ Tamam') : 'Serbest Tutar'}
            </span>
          </button>
        `).join('');

        const activeChoice = state.selectedDebtId ? allChoices.find(c => c.id === state.selectedDebtId) : null;
        const nameInput = document.getElementById('debt-custom-name');
        const hint = document.getElementById('debt-remaining-hint');
        const amtInput = document.getElementById('debt-pay-amount');
        if (activeChoice) {
          if (nameInput) nameInput.value = activeChoice.name;
          if (hint) hint.textContent = activeChoice.rem > 0 ? `Kalan Borç: ${activeChoice.rem.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL` : '';
          if (amtInput) amtInput.value = activeChoice.rem > 0 ? String(activeChoice.rem) : '';
        } else {
          if (nameInput) nameInput.value = '';
          if (hint) hint.textContent = '';
          if (amtInput) amtInput.value = '';
        }
      }

      const modalCloseTimers = Object.create(null);

      function openModalById(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        if (modalCloseTimers[modalId]) { clearTimeout(modalCloseTimers[modalId]); delete modalCloseTimers[modalId]; }
        modal.setAttribute('aria-hidden', 'false');
        const scrollBox = modal.querySelector('.tx-detail-scroll');
        if (scrollBox) scrollBox.scrollTop = 0;

        if (!modal.classList.contains('is-open')) {
          requestAnimationFrame(() => { modal.classList.add('is-open'); syncBodyScrollLock(); });
          try { if (!history.state || history.state.activeModal !== modalId) history.pushState({ activeModal: modalId }, ''); } catch (_) {}
        }
      }

      function closeModalById(modalId, fromPopState, immediate) {
        const modal = document.getElementById(modalId);
        if (!modal || !modal.classList.contains('is-open')) return;
        if (modalCloseTimers[modalId]) { clearTimeout(modalCloseTimers[modalId]); delete modalCloseTimers[modalId]; }
        if (!fromPopState) {
          try { if (history.state && history.state.activeModal === modalId) history.back(); } catch (_) {}
        }
        if (immediate) {
          const prevTransition = modal.style.transition;
          modal.style.transition = 'none';
          modal.classList.remove('is-open');
          modal.setAttribute('aria-hidden', 'true');
          syncBodyScrollLock();
          void modal.offsetWidth;
          modal.style.transition = prevTransition;
          return;
        }
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        syncBodyScrollLock();
      }

      function setSubmitButtonLoading(btn, isLoading, defaultLabel) {
        if (!btn) return;
        if (isLoading) {
          btn.disabled = true;
          btn.style.opacity = '0.65';
          btn.style.pointerEvents = 'none';
          btn.textContent = 'Kaydediliyor...';
        } else {
          btn.disabled = false;
          btn.style.opacity = '';
          btn.style.pointerEvents = '';
          btn.textContent = defaultLabel;
        }
      }

      function openDebtPayModal() { openModalById('debt-pay-modal'); }
      function closeDebtPayModal(fromPopState) { closeModalById('debt-pay-modal', fromPopState); }
      function openAddExpenseModal() { openModalById('add-modal'); }
      function closeAddExpenseModal(fromPopState) { closeModalById('add-modal', fromPopState); }

      window.addEventListener('popstate', () => {
        const activeModal = history.state && history.state.activeModal;
        const overlayOrder = ['period-picker-modal', 'settings-modal', 'tx-detail-page', 'edit-fixed-modal', 'debt-pay-modal', 'add-modal', 'menu-modal'];

        if (activeModal) {
          overlayOrder.forEach((id) => {
            if (id === activeModal) return;
            const el = document.getElementById(id);
            if (!el || !el.classList.contains('is-open')) return;
            if (id === 'tx-detail-page') closeTxDetailPage(true);
            else closeModalById(id, true);
          });
          return;
        }

        const txPage = document.getElementById('tx-detail-page');
        if (txPage && txPage.classList.contains('is-open')) closeTxDetailPage(true);
        ['menu-modal', 'period-picker-modal', 'add-modal', 'debt-pay-modal', 'edit-fixed-modal', 'settings-modal'].forEach((id) => {
          const el = document.getElementById(id);
          if (el && el.classList.contains('is-open')) closeModalById(id, true);
        });
      });

      document.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const act = btn.dataset.action;

        if (act === 'switch-tab') {
          const nextTab = btn.dataset.tab || 'cuzdan';
          const tabChanged = nextTab !== state.tab;
          resetAllScrollPositions();
          state.tab = nextTab;
          localStorage.setItem(STORAGE_KEYS.TAB, state.tab);
          if (state.tab === 'defter') state.defterFilter = currentWeekCode;
          if (state.tab === 'plan') state.fixedListOpen = false;
          render({ animateTab: tabChanged, animateGauges: tabChanged });
          resetAllScrollPositions();
          requestAnimationFrame(resetAllScrollPositions);
        } else if (act === 'toggle-theme') {
          state.theme = state.theme === 'dark' ? 'light' : 'dark';
          localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
          applyTheme();
          render();
          showToast(state.theme === 'dark' ? '🌙 Karanlık tema aktif' : '☀️ Aydınlık tema aktif');
        } else if (act === 'select-week') {
          state.week = btn.dataset.week;
          state.expandedCat = null;
          render({ animateGauges: true });
        } else if (act === 'toggle-hero-details') {
          state.heroDetailsOpen = !state.heroDetailsOpen;
          const drawer = document.getElementById('hero-details-drawer');
          if (drawer) drawer.classList.toggle('is-open', state.heroDetailsOpen);
          btn.classList.toggle('is-open', state.heroDetailsOpen);
          btn.setAttribute('aria-expanded', state.heroDetailsOpen ? 'true' : 'false');
        } else if (act === 'toggle-cat') {
          const targetCat = btn.dataset.cat;
          state.expandedCat = state.expandedCat === targetCat ? null : targetCat;
          const allTriggers = document.querySelectorAll('.cat-card-trigger');
          if (allTriggers.length > 0) {
            allTriggers.forEach((tr) => {
              const isMatch = tr.dataset.cat === state.expandedCat;
              tr.classList.toggle('is-expanded', isMatch);
              tr.setAttribute('aria-expanded', isMatch ? 'true' : 'false');
              const subEl = tr.querySelector('.cat-ratio-sub');
              if (subEl) subEl.textContent = subEl.textContent.replace(/[▴›]$/, isMatch ? '▴' : '›');
              const shell = tr.closest('.cat-card-shell');
              const drawerWrap = shell ? shell.querySelector('.cat-drawer-wrap') : null;
              if (drawerWrap) drawerWrap.classList.toggle('is-open', isMatch);
            });
          } else {
            render();
          }
        } else if (act === 'toggle-fixed-list') {
          state.fixedListOpen = !state.fixedListOpen;
          const drawer = document.getElementById('fixed-checklist-drawer');
          const chev = btn.querySelector('.fixed-chevron-circle');
          if (drawer && chev) {
            drawer.classList.toggle('is-open', state.fixedListOpen);
            chev.classList.toggle('is-open', state.fixedListOpen);
          } else {
            render();
          }
        } else if (act === 'filter-fixed') {
          state.fixedFilter = btn.dataset.filter || 'ALL';
          state.fixedListOpen = true;
          render();
        } else if (act === 'smart-primary-action') {
          if (state.tab === 'plan') {
            state.selectedDebtId = null;
            renderDebtChoiceList();
            openDebtPayModal();
          } else {
            document.getElementById('add-amount').value = '';
            document.getElementById('add-merchant').value = '';
            document.getElementById('add-week').value = state.week;
            renderAddCatGrid();
            openAddExpenseModal();
            requestAnimationFrame(() => document.getElementById('add-amount').focus());
          }
        } else if (act === 'open-debt-pay-for') {
          state.selectedDebtId = btn.dataset.fixedId || 'f1';
          renderDebtChoiceList();
          openDebtPayModal();
          requestAnimationFrame(() => document.getElementById('debt-pay-amount').focus());
        } else if (act === 'pick-debt-choice') {
          state.selectedDebtId = btn.dataset.debtId;
          renderDebtChoiceList();
        } else if (act === 'submit-debt-payment') {
          if (btn.disabled) return;
          const amt = parseFloat(document.getElementById('debt-pay-amount').value);
          const customName = document.getElementById('debt-custom-name').value.trim();
          if (!customName) { showToast('Lütfen listeden bir borç veya sabit kalem seçin.'); return; }
          if (!amt || amt <= 0) { showToast('Lütfen geçerli bir ödeme tutarı girin.'); return; }

          if (!state.apiUrl || !state.apiSecret) {
            closeDebtPayModal(false);
            state.transactions.unshift({
              id: 'fixed-demo-' + Date.now(),
              period: state.period,
              week: currentWeekCode,
              dateText: 'Bugün · Şimdi',
              merchant: customName.toLocaleUpperCase('tr-TR'),
              category: 'Sabit Giderler',
              amount: roundCents(amt),
              source: 'Sabit Ödeme'
            });
            render();
            showToast(`✓ ${amt.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL ödeme kaydedildi (Örnek Mod)`);
            return;
          }

          const originalBtnText = btn.textContent;
          setSubmitButtonLoading(btn, true, originalBtnText);
          try {
            const res = await apiCall('record_fixed_payment', {
              amount: roundCents(amt),
              name: customName,
              mode: 'add',
              period: state.period,
              week: currentWeekCode
            });
            closeDebtPayModal(false);
            if (res.fixedPayments && Array.isArray(res.fixedPayments.items)) state.liveFixedPaymentsByPeriod[state.period] = res.fixedPayments;
            if (res.transaction) {
              state.transactions.unshift({
                id: res.transaction.id || ('fixed-' + Date.now()),
                period: normalizePeriodKey(res.transaction.period || state.period) || state.period,
                week: res.transaction.week || currentWeekCode,
                dateText: 'Bugün · Şimdi',
                merchant: res.transaction.merchant || customName.toLocaleUpperCase('tr-TR'),
                category: 'Sabit Giderler',
                amount: roundCents(res.transaction.amount) || roundCents(amt),
                source: 'Sabit Ödeme'
              });
            }
            if (res.manualCash !== undefined && Number(res.manualCash) > 0) {
              state.bankCash = roundCents(res.manualCash);
              localStorage.setItem(STORAGE_KEYS.BANK_CASH, String(state.bankCash));
            }
            render();
            showToast(`✓ ${amt.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL sabit ödeme E-Tablo'ya işlendi!`);
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(btn, false, originalBtnText);
          }
        } else if (act === 'open-edit-fixed') {
          const tx = state.transactions.find(t => t.id === btn.dataset.txId);
          if (!tx) return;
          state.editingFixedTxId = tx.id;
          state.confirmDeleteFixedTxId = null;
          document.getElementById('edit-fixed-sub').textContent = `${tx.dateText} · Sabit / Borç Ödemesi`;
          const fixedHeroEl = document.getElementById('edit-fixed-amount-hero');
          if (fixedHeroEl) fixedHeroEl.innerHTML = formatMoney(tx.amount, { decimals: true });
          document.getElementById('edit-fixed-merchant').value = tx.merchant;
          document.getElementById('edit-fixed-amount').value = String(tx.amount);
          const delBtn = document.getElementById('edit-fixed-delete-btn');
          delBtn.textContent = 'Bu Ödemeyi Sil';
          delBtn.classList.remove('btn-danger-solid');
          openModalById('edit-fixed-modal');
        } else if (act === 'save-edited-fixed-payment') {
          if (btn.disabled) return;
          const tx = state.transactions.find(t => t.id === state.editingFixedTxId);
          if (!tx) return;
          const valid = guardExpenseSubmit(
            document.getElementById('edit-fixed-amount').value,
            document.getElementById('edit-fixed-merchant').value
          );
          if (!valid) return;

          if (!state.apiUrl || !state.apiSecret) {
            tx.merchant = valid.merchant;
            tx.amount = valid.amount;
            closeModalById('edit-fixed-modal', false);
            render();
            showToast('Ödeme güncellendi');
            return;
          }

          const originalBtnText = btn.textContent;
          setSubmitButtonLoading(btn, true, originalBtnText);
          try {
            await apiCall('update_expense', { id: tx.id, merchant: valid.merchant, amount: valid.amount, week: tx.week, category: 'Sabit Giderler' });
            tx.merchant = valid.merchant;
            tx.amount = valid.amount;
            closeModalById('edit-fixed-modal', false);
            render();
            showToast('✓ Ödeme E-Tablo\'da güncellendi');
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(btn, false, originalBtnText);
          }
        } else if (act === 'delete-fixed-payment') {
          if (btn.disabled) return;
          const tx = state.transactions.find(t => t.id === state.editingFixedTxId);
          if (!tx) return;
          const delBtn = document.getElementById('edit-fixed-delete-btn');
          if (state.confirmDeleteFixedTxId !== tx.id) {
            state.confirmDeleteFixedTxId = tx.id;
            delBtn.textContent = '⚠️ Emin misiniz? Silmek için tekrar dokunun';
            delBtn.classList.add('btn-danger-solid');
            return;
          }
          if (!state.apiUrl || !state.apiSecret) {
            closeModalById('edit-fixed-modal', false);
            state.transactions = state.transactions.filter(t => t.id !== tx.id);
            render();
            showToast(`"${tx.merchant}" ödemesi silindi`);
            return;
          }
          const originalBtnText = delBtn.textContent;
          setSubmitButtonLoading(delBtn, true, originalBtnText);
          try {
            await apiCall('delete_expense', { id: tx.id });
            closeModalById('edit-fixed-modal', false);
            state.transactions = state.transactions.filter(t => t.id !== tx.id);
            render();
            showToast(`"${tx.merchant}" ödemesi silindi`);
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(delBtn, false, originalBtnText);
          }
        } else if (act === 'filter-defter') {
          state.defterFilter = btn.dataset.code;
          render();
        } else if (act === 'clear-defter-search' || act === 'clear-defter-filter') {
          state.search = '';
          render();
          const nextInput = document.getElementById('defter-search-input');
          if (nextInput) nextInput.focus();
        } else if (act === 'clear-defter-cat') {
          state.defterCategoryFilter = null;
          render();
        } else if (act === 'reset-all-defter-filters') {
          state.search = '';
          state.defterCategoryFilter = null;
          state.defterFilter = 'ALL';
          render();
        } else if (act === 'open-menu') {
          openMenuSheet();
        } else if (act === 'open-period-picker') {
          renderPeriodPickerList();
          openModalById('period-picker-modal');
        } else if (act === 'select-period-option') {
          const pickedPeriod = btn.dataset.period;
          closeModalById('period-picker-modal', false);
          applyPeriodSelection(pickedPeriod);
        } else if (act === 'open-bank-cash') {
          const currentVal = Number(state.bankCash) || 0;
          showToast(`Bankadaki Gerçek Para: ${currentVal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`);
        } else if (act === 'open-connection-settings') {
          document.getElementById('settings-url').value = state.apiUrl;
          document.getElementById('settings-secret').value = state.apiSecret;
          openModalById('settings-modal');
        } else if (act === 'sync-now') {
          closeModalById('menu-modal', false);
          await syncLiveData(false);
        } else if (act === 'open-add-modal' || act === 'open-add-for-cat') {
          if (act === 'open-add-for-cat') state.selectedAddCat = btn.dataset.cat;
          document.getElementById('add-amount').value = '';
          document.getElementById('add-merchant').value = '';
          document.getElementById('add-week').value = state.week;
          renderAddCatGrid();
          openAddExpenseModal();
          setTimeout(() => document.getElementById('add-amount').focus(), 250);
        } else if (act === 'pick-add-cat') {
          state.selectedAddCat = btn.dataset.cat;
          renderAddCatGrid();
        } else if (act === 'submit-expense') {
          if (btn.disabled) return;
          const valid = guardExpenseSubmit(
            document.getElementById('add-amount').value,
            document.getElementById('add-merchant').value
          );
          if (!valid) return;
          const wk = document.getElementById('add-week').value || state.week;

          if (!state.apiUrl || !state.apiSecret) {
            closeAddExpenseModal(false);
            const demoTx = {
              id: 'demo-' + Date.now(),
              period: state.period,
              week: wk,
              dateText: 'Bugün · Şimdi',
              merchant: valid.merchant,
              category: state.selectedAddCat,
              amount: valid.amount,
              source: 'Örnek'
            };
            state.transactions.unshift(demoTx);
            state.lastAddedTx = demoTx;
            state.lastDeletedTx = null;
            render();
            showToast(`${valid.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL eklendi (Örnek Mod)`, true);
            return;
          }

          const originalBtnText = btn.textContent;
          setSubmitButtonLoading(btn, true, originalBtnText);
          try {
            const res = await apiCall('add_expense', {
              amount: valid.amount,
              merchant: valid.merchant,
              category: state.selectedAddCat,
              period: state.period,
              week: wk,
              source: 'Mobil Kokpit'
            });
            closeAddExpenseModal(false);
            const createdTx = {
              id: res.id,
              period: normalizePeriodKey(res.period || state.period) || state.period,
              week: res.week || wk,
              dateText: 'Bugün · Şimdi',
              merchant: res.merchant || valid.merchant,
              category: res.category || state.selectedAddCat,
              amount: roundCents(res.amount) || valid.amount,
              source: 'Mobil Kokpit'
            };
            state.transactions.unshift(createdTx);
            state.lastAddedTx = createdTx;
            state.lastDeletedTx = null;
            render();
            showToast(`${valid.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL E-Tablo'ya kaydedildi`, true);
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(btn, false, originalBtnText);
          }
        } else if (act === 'open-edit-tx') {
          const tx = state.transactions.find(t => t.id === btn.dataset.txId);
          if (!tx) return;
          state.editingTxId = tx.id;
          state.selectedEditCat = tx.category;
          state.confirmDeleteTxId = null;
          document.getElementById('edit-modal-sub').textContent = formatReceiptDateBadge(tx);
          document.getElementById('edit-modal-amount-hero').innerHTML = formatMoney(tx.amount, { decimals: true, prefix: '-' });
          document.getElementById('edit-tx-amount').value = String(tx.amount);
          document.getElementById('edit-tx-week').value = ['W1', 'W2', 'W3', 'W4'].includes(tx.week) ? tx.week : 'W1';
          document.getElementById('edit-tx-merchant').value = tx.merchant;
          document.getElementById('edit-modal-learn').checked = false;
          const delBtn = document.getElementById('edit-modal-delete-btn');
          delBtn.textContent = 'İşlemi Sil';
          delBtn.classList.remove('btn-danger-solid');
          renderEditCatGrid();
          openTxDetailPage();
        } else if (act === 'close-tx-detail') {
          state.confirmDeleteTxId = null;
          closeTxDetailPage(false);
        } else if (act === 'pick-edit-cat') {
          state.selectedEditCat = btn.dataset.cat;
          renderEditCatGrid();
        } else if (act === 'save-edited-category') {
          if (btn.disabled) return;
          const tx = state.transactions.find(t => t.id === state.editingTxId);
          if (!tx || !state.selectedEditCat) return;
          const valid = guardExpenseSubmit(
            document.getElementById('edit-tx-amount').value,
            document.getElementById('edit-tx-merchant').value
          );
          if (!valid) return;

          const nextWeek = document.getElementById('edit-tx-week').value || tx.week;
          const learnRule = document.getElementById('edit-modal-learn').checked;
          const prevMerchant = tx.merchant;
          const amountOrMerchantChanged = Math.abs(valid.amount - Number(tx.amount)) > 0.001 || valid.merchant !== prevMerchant || nextWeek !== tx.week;
          const categoryChanged = normalizeTrLower(state.selectedEditCat) !== normalizeTrLower(tx.category) || learnRule;

          const applyLocalEdit = () => {
            tx.amount = valid.amount;
            tx.merchant = valid.merchant;
            tx.week = nextWeek;
            tx.category = state.selectedEditCat;
            if (learnRule) {
              const targetOld = normalizeTrLower(prevMerchant);
              const targetNew = normalizeTrLower(valid.merchant);
              state.transactions.forEach(item => {
                const mNorm = normalizeTrLower(item.merchant);
                if (mNorm === targetOld || mNorm === targetNew) item.category = state.selectedEditCat;
              });
            }
          };

          if (!state.apiUrl || !state.apiSecret) {
            applyLocalEdit();
            closeTxDetailPage(false);
            render();
            showToast('Değişiklikler güncellendi (Örnek Mod)');
            return;
          }

          const originalBtnText = btn.textContent;
          setSubmitButtonLoading(btn, true, originalBtnText);
          try {
            if (amountOrMerchantChanged) {
              await apiCall('update_expense', { id: tx.id, merchant: valid.merchant, amount: valid.amount, week: nextWeek, category: state.selectedEditCat });
            }
            if (categoryChanged) {
              await apiCall('update_category', { id: tx.id, merchant: valid.merchant, category: state.selectedEditCat, learnRule: learnRule });
            }
            applyLocalEdit();
            closeTxDetailPage(false);
            render();
            showToast(learnRule ? `✓ Tüm "${valid.merchant}" işlemleri güncellendi!` : '✓ İşlem E-Tablo\'da güncellendi');
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(btn, false, originalBtnText);
          }
        } else if (act === 'request-delete-expense') {
          if (btn.disabled) return;
          const tx = state.transactions.find(t => t.id === state.editingTxId);
          if (!tx) return;
          const delBtn = document.getElementById('edit-modal-delete-btn');
          if (state.confirmDeleteTxId !== tx.id) {
            state.confirmDeleteTxId = tx.id;
            delBtn.textContent = '⚠️ Emin misiniz? Silmek için tekrar dokunun';
            delBtn.classList.add('btn-danger-solid');
            return;
          }
          const deletedSnapshot = Object.assign({}, tx);
          if (!state.apiUrl || !state.apiSecret) {
            closeTxDetailPage(false);
            state.transactions = state.transactions.filter(t => t.id !== tx.id);
            state.lastDeletedTx = deletedSnapshot;
            state.lastAddedTx = null;
            render();
            showToast(`"${deletedSnapshot.merchant}" silindi`, true);
            return;
          }
          const originalBtnText = delBtn.textContent;
          setSubmitButtonLoading(delBtn, true, originalBtnText);
          try {
            await apiCall('delete_expense', { id: tx.id });
            closeTxDetailPage(false);
            state.transactions = state.transactions.filter(t => t.id !== tx.id);
            state.lastDeletedTx = deletedSnapshot;
            state.lastAddedTx = null;
            render();
            showToast(`"${deletedSnapshot.merchant}" E-Tablo'dan silindi`, true);
          } catch (err) {
            showToast(err.message);
          } finally {
            setSubmitButtonLoading(delBtn, false, originalBtnText);
          }
        } else if (act === 'undo-last') {
          document.getElementById('toast-box').classList.add('hidden');
          if (state.lastAddedTx) {
            const target = state.lastAddedTx;
            state.lastAddedTx = null;
            if (state.apiUrl && state.apiSecret && !String(target.id).startsWith('demo-')) {
              try { await apiCall('delete_expense', { id: target.id }); } catch (err) { showToast(err.message); return; }
            }
            state.transactions = state.transactions.filter(t => t.id !== target.id);
            render();
            showToast('Son eklenen işlem geri alındı');
          } else if (state.lastDeletedTx) {
            const restored = state.lastDeletedTx;
            state.lastDeletedTx = null;
            if (state.apiUrl && state.apiSecret && !String(restored.id).startsWith('demo-')) {
              try {
                const res = await apiCall('add_expense', {
                  amount: restored.amount,
                  merchant: restored.merchant,
                  category: restored.category,
                  period: restored.period,
                  week: restored.week,
                  source: restored.source || 'Geri Alındı'
                });
                restored.id = res.id || restored.id;
              } catch (err) {
                showToast(err.message);
                return;
              }
            }
            state.transactions.unshift(restored);
            render();
            showToast('Silinen işlem geri yüklendi');
          }
        } else if (act === 'save-settings') {
          const url = document.getElementById('settings-url').value.trim();
          const sec = document.getElementById('settings-secret').value.trim();
          if (!url || !sec) { showToast('URL ve güvenlik anahtarı boş bırakılamaz.'); return; }
          state.apiUrl = url;
          state.apiSecret = sec;
          localStorage.setItem(STORAGE_KEYS.URL, url);
          localStorage.setItem(STORAGE_KEYS.SECRET, sec);
          closeModalById('settings-modal', false);
          await syncLiveData(false);
        } else if (act === 'forget-settings') {
          state.apiUrl = '';
          state.apiSecret = '';
          state.isLive = false;
          state.lastSyncedAt = 'Örnek Mod';
          localStorage.removeItem(STORAGE_KEYS.URL);
          localStorage.removeItem(STORAGE_KEYS.SECRET);
          localStorage.removeItem(STORAGE_KEYS.SNAPSHOT_CACHE);
          Object.keys(PERIOD_PLANS).forEach((pKey) => { localStorage.removeItem(getPeriodCacheKey(pKey)); });
          closeModalById('settings-modal', false);
          render();
          showToast('Bağlantı bilgileri temizlendi');
        } else if (act === 'close-modal') {
          closeModalById(btn.dataset.modal, false);
        }
      });

      document.addEventListener('input', (e) => {
        if (e.target && e.target.id === 'edit-tx-amount') {
          const val = parseFloat(e.target.value);
          const heroEl = document.getElementById('edit-modal-amount-hero');
          if (heroEl && !isNaN(val) && val > 0) heroEl.innerHTML = formatMoney(val, { decimals: true, prefix: '-' });
          return;
        }
        if (e.target && e.target.id === 'edit-fixed-amount') {
          const val = parseFloat(e.target.value);
          const heroEl = document.getElementById('edit-fixed-amount-hero');
          if (heroEl && !isNaN(val) && val > 0) heroEl.innerHTML = formatMoney(val, { decimals: true });
          return;
        }
        if (e.target && e.target.dataset.action === 'search-input') {
          state.search = e.target.value;
          const pos = e.target.selectionStart;
          render();
          const nextInput = document.getElementById('defter-search-input');
          if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const txPage = document.getElementById('tx-detail-page');
          if (txPage && txPage.classList.contains('is-open')) { state.confirmDeleteTxId = null; closeTxDetailPage(false); return; }
          ['period-picker-modal', 'settings-modal', 'menu-modal', 'add-modal', 'debt-pay-modal', 'edit-fixed-modal'].forEach((id) => {
            const el = document.getElementById(id);
            if (el && el.classList.contains('is-open')) closeModalById(id, false);
          });
        }
      });

      if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
      }

      if (state.apiUrl && state.apiSecret) {
        if (loadCachedPeriodSnapshot(state.period)) {
          state.isLive = true;
          state.lastSyncedAt = 'Önbellek';
        }
      }

      applyTheme();
      enforceDefaultCuzdanOnLaunch();
      setupPullToRefresh();

      window.addEventListener('pageshow', (e) => {
        if (e.persisted) return;
        enforceDefaultCuzdanOnLaunch();
      });

      if (state.apiUrl && state.apiSecret) {
        syncLiveData(true);
      }
    })();