(function () {
  'use strict';

  const STORAGE_KEYS = {
    URL: 'ab_api_url_v2',
    SECRET: 'ab_api_secret_v2',
    TAB: 'ab_active_tab_v2',
    PERIOD: 'ab_selected_period_v2'
  };

  // Repoda sıfır kişisel veri: yalnızca bağlantı yokken görünen anonim örnekler
  const DEMO_CATEGORIES = [
    { id: 'cat-1', name: 'Market ve yemek', shortName: 'Market & Yemek', emoji: '🛒', ceiling: 20000, weeklyLimit: 5000, colorHex: '#10B981' },
    { id: 'cat-2', name: 'Çocuk harçlık', shortName: 'Çocuk Harçlık', emoji: '🎒', ceiling: 4000, weeklyLimit: 1000, colorHex: '#0EA5E9' },
    { id: 'cat-3', name: 'Online alışveriş', shortName: 'Online', emoji: '🛍️', ceiling: 4500, weeklyLimit: 1125, colorHex: '#8B5CF6' },
    { id: 'cat-4', name: 'Kişisel harçlık', shortName: 'Kişisel', emoji: '🎯', ceiling: 5000, weeklyLimit: 1250, colorHex: '#6366F1' },
    { id: 'cat-5', name: 'Kozmetik ve kişisel bakım', shortName: 'Kozmetik & Bakım', emoji: '✨', ceiling: 3500, weeklyLimit: 875, colorHex: '#EC4899' },
    { id: 'cat-6', name: 'Fırın, ulaşım, sağlık, ufak giderler', shortName: 'Ulaşım & Ufak Giderler', emoji: '🚌', ceiling: 6000, weeklyLimit: 1500, colorHex: '#F59E0B' }
  ];

  const DEMO_TRANSACTIONS = [
    { id: 'demo-1', period: 'Ara 2026', week: 'W1', dateText: '06 Ara · 13:20', merchant: 'ÖRNEK MARKET', category: 'Market ve yemek', amount: 1450.00, source: 'Örnek' },
    { id: 'demo-2', period: 'Ara 2026', week: 'W1', dateText: '08 Ara · 09:15', merchant: 'ÖRNEK FIRIN', category: 'Fırın, ulaşım, sağlık, ufak giderler', amount: 210.00, source: 'Örnek' },
    { id: 'demo-3', period: 'Ara 2026', week: 'W2', dateText: '14 Ara · 16:40', merchant: 'ÖRNEK MAĞAZA', category: 'Online alışveriş', amount: 680.00, source: 'Örnek' }
  ];

  const VISUAL_PRESETS = [
    { keywords: ['market', 'yemek', 'gıda', 'mutfak'], emoji: '🛒', colorHex: '#10B981' },
    { keywords: ['harçlık', 'çocuk', 'okul'], emoji: '🎒', colorHex: '#0EA5E9' },
    { keywords: ['online', 'alışveriş', 'eticaret'], emoji: '🛍️', colorHex: '#8B5CF6' },
    { keywords: ['kişisel', 'spor'], emoji: '🎯', colorHex: '#6366F1' },
    { keywords: ['kozmetik', 'bakım', 'eczane', 'sağlık'], emoji: '✨', colorHex: '#EC4899' },
    { keywords: ['fırın', 'ulaşım', 'ufak', 'yakıt', 'fatura'], emoji: '🚌', colorHex: '#F59E0B' }
  ];

  const FALLBACK_COLORS = ['#10B981', '#0EA5E9', '#8B5CF6', '#6366F1', '#EC4899', '#F59E0B', '#14B8A6', '#F97316'];

  // Finansal Özgürlük Planı Dönem Projeksiyonları (Yeni %4,08 Brüt / %5,304 Vergili KMH Oranıyla)
  const PERIOD_PLANS = {
    'Kas 2026': {
      label: 'Kas 2026',
      fullMonthTitle: 'Kasım 2026',
      rangeText: '5 Kas – 4 Ara 2026',
      fullRangeText: '5 Kasım – 4 Aralık 2026',
      stageNote: '5 Kas – 4 Ara · Tamamlanan Dönem · Finansal Özgürlük Planı Başlangıç',
      flexCeiling: 43000,
      income: 103250,
      incomeDetail: 'Ana Maaş + Emekli Maaşı',
      fixedExpenses: 48200.00,
      fixedDetail: 'Kart, Eğitim, Aidat, Fatura',
      netDiff: 4871.13,
      netDiffDetail: 'Avans Borcunu Düşüren Nakit (Kasım Kapanış)',
      closingDebt: 120952.66,
      openingDebtDetail: '30/11 Ekstre Toplam Borç (Limit: 120.000 TL)',
      totalExpense: 98378.87,
      totalExpenseShare: '95,3%',
      netDiffShare: '4,7%',
      incomeItems: [
        { name: 'Ana Maaş Geliri', detail: 'Ayın 5\'i & 20\'si', amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı Geliri', detail: 'Ayın 18\'i', amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Kasım)', detail: 'Kart ve Dönem Ödemeleri', amount: 27990.00, share: '27,1%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Eğitim Danışmanlığı', detail: 'Mart 2027\'de Bitecek', amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: '5\'i-19\'u ve 20\'si-4\'ü', amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz, KKDF & BSMV', detail: '30/11 Kesinleşen Ekstre Faizi', amount: 7178.87, share: '7,0%' }
      ]
    },
    'Ara 2026': {
      label: 'Ara 2026',
      fullMonthTitle: 'Aralık 2026',
      rangeText: '5 Ara – 4 Oca 2027',
      fullRangeText: '5 Aralık – 4 Ocak 2027',
      stageNote: '5 Ara – 4 Oca · Aktif Dönem · Yeni %4,08 KMH Faiziyle 1. Aşama',
      flexCeiling: 43000,
      income: 103250,
      incomeDetail: 'Ana Maaş (69.000) + Emekli (34.250)',
      fixedExpenses: 51507.60,
      fixedDetail: 'Kart, Epilasyon, Eğitim, Aidat, Fatura',
      netDiff: 2327.07,
      netDiffDetail: 'Avans Borcunu Düşüren Nakit (Aralık Tasarrufu)',
      closingDebt: 118625.59,
      openingDebtDetail: 'Açılış: 120.953 TL (Limit: 120.000 TL)',
      totalExpense: 100922.93,
      totalExpenseShare: '97,7%',
      netDiffShare: '2,3%',
      incomeItems: [
        { name: 'Ana Maaş Geliri', detail: 'Ayın 5\'i & 20\'si', amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı Geliri', detail: 'Ayın 18\'i', amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Aralık)', detail: 'Kart: 26.898 TL', amount: 26897.60, share: '26,1%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Epilasyon Taksiti', detail: '1. Taksit (1/5)', amount: 4400.00, share: '4,3%' },
        { name: 'Eğitim Danışmanlığı', detail: 'Mart 2027\'de Bitecek', amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: '5\'i-19\'u ve 20\'si-4\'ü', amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'KMH %4,08 Brüt (%5,304 Vergili)', amount: 6415.33, share: '6,2%' }
      ]
    },
    'Oca 2027': {
      label: 'Oca 2027',
      fullMonthTitle: 'Ocak 2027',
      rangeText: '5 Oca – 4 Şub 2027',
      fullRangeText: '5 Ocak – 4 Şubat 2027',
      stageNote: '5 Oca – 4 Şub · Planlanan Dönem · Finansal Özgürlük Planı 1. Aşama',
      flexCeiling: 43000,
      income: 103250,
      incomeDetail: 'Ana Maaş (69.000) + Emekli (34.250)',
      fixedExpenses: 56931.00,
      fixedDetail: 'QNB 1. Taksit, Kart, Epilasyon, Eğitim, Sabit',
      netDiff: 3027.10,
      netDiffDetail: 'Avans Borcunu Düşüren Nakit (Ocak Tasarrufu)',
      closingDebt: 115598.49,
      openingDebtDetail: 'Açılış: 118.626 TL (Limit: 120.000 TL)',
      totalExpense: 100222.90,
      totalExpenseShare: '97,1%',
      netDiffShare: '2,9%',
      incomeItems: [
        { name: 'Ana Maaş Geliri', detail: 'Ayın 5\'i & 20\'si', amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı Geliri', detail: 'Ayın 18\'i', amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Ocak)', detail: 'Kart + QNB 1. Taksit', amount: 32321.00, share: '31,3%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Epilasyon Taksiti', detail: '2. Taksit (2/5)', amount: 4400.00, share: '4,3%' },
        { name: 'Eğitim Danışmanlığı', detail: 'Mart 2027\'de Bitecek', amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: '5\'i-19\'u ve 20\'si-4\'ü', amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'KMH %4,08 Brüt (%5,304 Vergili)', amount: 6291.90, share: '6,1%' }
      ]
    },
    'Şub 2027': {
      label: 'Şub 2027',
      fullMonthTitle: 'Şubat 2027',
      rangeText: '5 Şub – 4 Mar 2027',
      fullRangeText: '5 Şubat – 4 Mart 2027',
      stageNote: '5 Şub – 4 Mar · %30 Zamlı Maaş & Prim Dönemi',
      flexCeiling: 43000,
      income: 144575,
      incomeDetail: 'Ana Maaş + Prim (100.050) + Emekli (44.525)',
      fixedExpenses: 64123.00,
      fixedDetail: 'QNB (2. Taksit) + ING (1. Taksit) + Kart + Sabit',
      netDiff: 31964.00,
      netDiffDetail: 'Avans Borcunu Hızla Eriten Şubat Fazlası',
      closingDebt: 83634.49,
      openingDebtDetail: 'Açılış: 115.598 TL (Limit: 120.000 TL)',
      totalExpense: 112611.00,
      totalExpenseShare: '77,9%',
      netDiffShare: '22,1%',
      incomeItems: [
        { name: 'Ana Maaş + %15 Prim', detail: 'Zamlı (5\'i & 20\'si)', amount: 100050.00, share: '69,2%' },
        { name: 'Emekli Maaşı (%30 Zamlı)', detail: 'Ayın 18\'i', amount: 44525.00, share: '30,8%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '8,7%' },
        { name: 'Kredi Kartı & Epilasyon', detail: 'Kart (26.898) + Epilasyon (4.400)', amount: 31298.00, share: '21,6%' },
        { name: 'Sabit & Eğitim Giderleri', detail: 'Aidat, Fatura (10.210) + Eğitim (10.000)', amount: 20210.00, share: '14,0%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı Korunuyor', amount: 43000.00, share: '29,7%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'KMH %4,08 Brüt (%5,304 Vergili)', amount: 5488.00, share: '3,8%' }
      ]
    },
    'Mar 2027': {
      label: 'Mar 2027',
      fullMonthTitle: 'Mart 2027',
      rangeText: '5 Mar – 4 Nis 2027',
      fullRangeText: '5 Mart – 4 Nisan 2027',
      stageNote: '5 Mar – 4 Nis · Eğitim Ödemesinin Son Ayı',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'Ana Maaş (89.700) + Emekli (44.525)',
      fixedExpenses: 64123.00,
      fixedDetail: 'QNB, ING, Kart, Epilasyon, Eğitim (Son), Sabit',
      netDiff: 23175.00,
      netDiffDetail: 'Avans Borcuna Aktarılan Mart Tasarrufu',
      closingDebt: 60459.49,
      openingDebtDetail: 'Açılış: 83.634 TL (Limit: 120.000 TL)',
      totalExpense: 111050.00,
      totalExpenseShare: '82,7%',
      netDiffShare: '17,3%',
      incomeItems: [
        { name: 'Ana Maaş (Zamlı)', detail: 'Ayın 5\'i & 20\'si', amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı (Zamlı)', detail: 'Ayın 18\'i', amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '9,4%' },
        { name: 'Kredi Kartı & Epilasyon', detail: 'Kart (26.898) + Epilasyon (4.400)', amount: 31298.00, share: '23,3%' },
        { name: 'Sabit & Eğitim (Son Taksit)', detail: 'Aidat/Fatura (10.210) + Eğitim (10.000)', amount: 20210.00, share: '15,1%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı', amount: 43000.00, share: '32,0%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'KMH %4,08 Brüt (%5,304 Vergili)', amount: 3927.00, share: '2,9%' }
      ]
    },
    'Nis 2027': {
      label: 'Nis 2027',
      fullMonthTitle: 'Nisan 2027',
      rangeText: '5 Nis – 4 May 2027',
      fullRangeText: '5 Nisan – 4 Mayıs 2027',
      stageNote: '5 Nis – 4 May · Eğitim Gideri Bitti (+10.000 TL Rahatlama)',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'Ana Maaş (89.700) + Emekli (44.525)',
      fixedExpenses: 49723.00,
      fixedDetail: 'QNB, ING, Kart, Sabit (Eğitim & Epilasyon Bitti)',
      netDiff: 38792.00,
      netDiffDetail: 'Avans Borcuna Aktarılan Nisan Tasarrufu',
      closingDebt: 21667.49,
      openingDebtDetail: 'Açılış: 60.459 TL (Borç Sıfırlanmaya Yakın)',
      totalExpense: 95433.00,
      totalExpenseShare: '71,1%',
      netDiffShare: '28,9%',
      incomeItems: [
        { name: 'Ana Maaş (Zamlı)', detail: 'Ayın 5\'i & 20\'si', amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı (Zamlı)', detail: 'Ayın 18\'i', amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '9,4%' },
        { name: 'Kredi Kartı & Sabit Giderler', detail: 'Kart (26.898) + Aidat/Fatura (10.210)', amount: 37108.00, share: '27,6%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı', amount: 43000.00, share: '32,0%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'KMH %4,08 Brüt (%5,304 Vergili)', amount: 2710.00, share: '2,0%' }
      ]
    },
    'May 2027': {
      label: 'May 2027',
      fullMonthTitle: 'Mayıs 2027',
      rangeText: '5 May – 4 Haz 2027',
      fullRangeText: '5 Mayıs – 4 Haziran 2027',
      stageNote: '5 May – 4 Haz · 🎯 KMH Borcu Tamamen Sıfırlanıyor!',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'Ana Maaş (89.700) + Emekli (44.525)',
      fixedExpenses: 49723.00,
      fixedDetail: 'QNB, ING, Kart, Sabit Giderler',
      netDiff: 40762.00,
      netDiffDetail: 'Kalan 21.667 TL Kapatılır + 19.095 TL Birikime Geçer',
      closingDebt: 0.00,
      openingDebtDetail: 'Açılış: 21.667 TL → Kapanış: 0,00 TL (BORÇSUZ)',
      totalExpense: 93463.00,
      totalExpenseShare: '69,6%',
      netDiffShare: '30,4%',
      incomeItems: [
        { name: 'Ana Maaş (Zamlı)', detail: 'Ayın 5\'i & 20\'si', amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı (Zamlı)', detail: 'Ayın 18\'i', amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '9,4%' },
        { name: 'Kredi Kartı & Sabit Giderler', detail: 'Kart (26.898) + Aidat/Fatura (10.210)', amount: 37108.00, share: '27,6%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı', amount: 43000.00, share: '32,0%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Son Kısmi Faiz (%4,08)', amount: 740.00, share: '0,6%' }
      ]
    }
  };

  const WEEK_DEFINITIONS = {
    W1: { id: 'W1', shortLabel: '1. Hafta (5-11)', fullLabel: '1. Hafta (5 – 11)' },
    W2: { id: 'W2', shortLabel: '2. Hafta (12-18)', fullLabel: '2. Hafta (12 – 18)' },
    W3: { id: 'W3', shortLabel: '3. Hafta (19-25)', fullLabel: '3. Hafta (19 – 25)' },
    W4: { id: 'W4', shortLabel: '4. Hafta (26-4)', fullLabel: '4. Hafta (26 – 4)' }
  };

  function getActiveWeekFromDate(dateObj) {
    const d = dateObj instanceof Date && !isNaN(dateObj.getTime()) ? dateObj : new Date();
    const day = d.getDate();
    if (day >= 5 && day <= 11) return WEEK_DEFINITIONS.W1;
    if (day >= 12 && day <= 18) return WEEK_DEFINITIONS.W2;
    if (day >= 19 && day <= 25) return WEEK_DEFINITIONS.W3;
    return WEEK_DEFINITIONS.W4;
  }

  function getDefaultPeriodByDate(dateObj) {
    const d = dateObj instanceof Date && !isNaN(dateObj.getTime()) ? dateObj : new Date();
    const y = d.getFullYear();
    const m = d.getMonth();
    const day = d.getDate();
    if (y === 2026 && m === 11 && day < 5) return 'Kas 2026';
    if (y === 2026 && m === 11 && day >= 5) return 'Ara 2026';
    if (y === 2027 && m === 0 && day < 5) return 'Ara 2026';
    if (y === 2027 && m === 0 && day >= 5) return 'Oca 2027';
    if (y === 2027 && m === 1 && day < 5) return 'Oca 2027';
    if (y === 2027 && m === 1 && day >= 5) return 'Şub 2027';
    if (y === 2027 && m === 2 && day < 5) return 'Şub 2027';
    if (y === 2027 && m === 2 && day >= 5) return 'Mar 2027';
    if (y === 2027 && m === 3 && day < 5) return 'Mar 2027';
    if (y === 2027 && m === 3 && day >= 5) return 'Nis 2027';
    if (y === 2027 && m === 4 && day < 5) return 'Nis 2027';
    return 'May 2027';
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

  const savedTab = loadStorage(STORAGE_KEYS.TAB, 'cuzdan');
  const savedPeriod = loadStorage(STORAGE_KEYS.PERIOD, getDefaultPeriodByDate());

  const state = {
    apiUrl: loadStorage(STORAGE_KEYS.URL, ''),
    apiSecret: loadStorage(STORAGE_KEYS.SECRET, ''),
    activeTab: ['cuzdan', 'defter', 'plan'].includes(savedTab) ? savedTab : 'cuzdan',
    selectedPeriod: PERIOD_PLANS[savedPeriod] ? savedPeriod : getDefaultPeriodByDate(),
    activeWeekCode: getActiveWeekFromDate().id,
    categories: DEMO_CATEGORIES.slice(),
    manualCash: 1000.00,
    editingCashInline: false,
    searchQuery: '',
    transactions: DEMO_TRANSACTIONS.slice(),
    lastAddedTx: null,
    selectedAddCategory: DEMO_CATEGORIES[0].name,
    editingTxId: null,
    selectedEditCategory: null,
    confirmDeleteTxId: null,
    isLive: false,
    syncStatus: 'Örnek Mod'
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
    return {
      emoji: '💳',
      colorHex: FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
    };
  }

  function hydrateCategories(rawList) {
    if (!Array.isArray(rawList) || rawList.length === 0) return DEMO_CATEGORIES.slice();
    return rawList.map((item, idx) => {
      const fullName = String(item.name || '').trim();
      const style = resolveStyle(fullName, idx);
      const ceiling = Number(item.ceiling) || 0;
      const weeklyLimit = Number(item.weeklyLimit) || Math.round(ceiling / 4);
      const shortName = fullName.length <= 24 ? fullName : fullName.split(',')[0].slice(0, 24);
      return {
        id: item.id || ('cat-' + idx),
        name: fullName,
        shortName: shortName,
        emoji: style.emoji,
        colorHex: style.colorHex,
        ceiling: ceiling,
        weeklyLimit: weeklyLimit
      };
    });
  }

  function getCategoryMeta(catName) {
    const lower = String(catName || '').trim().toLowerCase();
    const found = state.categories.find((c) => c.name.toLowerCase() === lower);
    if (found) return found;
    return {
      id: 'fallback',
      name: catName || 'Diğer',
      shortName: catName || 'Diğer',
      emoji: '💳',
      colorHex: '#64748B',
      ceiling: 0,
      weeklyLimit: 0
    };
  }

  function showToast(msg, allowUndo) {
    const box = document.getElementById('toast-box');
    const txt = document.getElementById('toast-text');
    const undoBtn = document.getElementById('toast-undo-btn');
    if (!box || !txt) return;

    txt.textContent = msg;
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
    if (data.periodPlans && typeof data.periodPlans === 'object') {
      Object.keys(data.periodPlans).forEach((pKey) => {
        if (!PERIOD_PLANS[pKey]) return;
        const incoming = data.periodPlans[pKey];
        if (!incoming || typeof incoming !== 'object') return;
        PERIOD_PLANS[pKey] = Object.assign({}, PERIOD_PLANS[pKey], incoming);
        if (PERIOD_PLANS[pKey].income > 0 && PERIOD_PLANS[pKey].totalExpense > 0) {
          PERIOD_PLANS[pKey].totalExpenseShare = ((PERIOD_PLANS[pKey].totalExpense / PERIOD_PLANS[pKey].income) * 100).toFixed(1).replace('.', ',') + '%';
          if (PERIOD_PLANS[pKey].netDiff !== undefined) {
            PERIOD_PLANS[pKey].netDiffShare = ((PERIOD_PLANS[pKey].netDiff / PERIOD_PLANS[pKey].income) * 100).toFixed(1).replace('.', ',') + '%';
          }
        }
      });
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
    state.isLive = false;
    renderApp();

    try {
      const data = await api('snapshot', {});
      applySnapshot(data);
      const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      state.isLive = true;
      state.syncStatus = 'Canlı · ' + t;
      renderApp();
      if (!silent) showToast('Canlı E-Tablo verileri güncellendi', false);
    } catch (err) {
      state.isLive = false;
      state.syncStatus = 'Hata · ⚙';
      renderApp();
      if (!silent) showToast(err.message, false);
    }
  }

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

    return { elapsedDays, totalDays, remainingDays, remainingBudget, todayAllowance, expectedPct, actualPct, diffPct };
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function buildPeriodSelect() {
    const wrap = createEl('div', 'period-select-wrap');
    const sel = createEl('select', 'period-select');
    sel.setAttribute('aria-label', 'Bütçe Dönemi Seçin');
    sel.dataset.action = 'change-period';

    Object.keys(PERIOD_PLANS).forEach((key) => {
      const opt = createEl('option', '', PERIOD_PLANS[key].label);
      opt.value = key;
      if (key === state.selectedPeriod) opt.selected = true;
      sel.appendChild(opt);
    });

    wrap.appendChild(sel);
    wrap.appendChild(createEl('span', 'period-caret', '▼'));
    return wrap;
  }

  function renderCuzdanTab() {
    const frag = createEl('div', 'animate-tab');
    const period = PERIOD_PLANS[state.selectedPeriod] || PERIOD_PLANS['Ara 2026'];
    const periodTx = state.transactions.filter((tx) => tx.period === state.selectedPeriod);
    const activeWeekInfo = WEEK_DEFINITIONS[state.activeWeekCode] || getActiveWeekFromDate();
    const isFirstHalf = activeWeekInfo.id === 'W1' || activeWeekInfo.id === 'W2';
    const halfLabel = isFirstHalf ? '1. Dönem (5–19): 21.500 TL' : '2. Dönem (20–4): 21.500 TL';

    // Üst Başlık (Orijinal Aile Bütçesi + Canlı/Durum + Dönem + Çark)
    const header = createEl('header', 'top-header');
    const hLeft = createEl('div', 'header-left');
    hLeft.appendChild(createEl('h1', 'app-title truncate', 'Aile Bütçesi'));

    const syncBtn = createEl('button', 'status-pill');
    syncBtn.type = 'button';
    syncBtn.dataset.action = 'sync-now';
    syncBtn.appendChild(createEl('span', 'status-dot' + (state.isLive ? ' live' : '')));
    syncBtn.appendChild(createEl('span', '', state.isLive ? 'Canlı' : state.syncStatus));
    hLeft.appendChild(syncBtn);

    const hRight = createEl('div', 'header-right');
    hRight.appendChild(buildPeriodSelect());

    const gearBtn = createEl('button', 'gear-btn', '⚙️');
    gearBtn.type = 'button';
    gearBtn.dataset.action = 'open-settings';
    gearBtn.setAttribute('aria-label', 'Sheets Bağlantı Ayarları');
    hRight.appendChild(gearBtn);

    header.appendChild(hLeft);
    header.appendChild(hRight);
    frag.appendChild(header);

    // Kategori hesaplamaları
    let sumActiveWeekSpent = 0;
    let sumWeeklyLimits = 0;
    const categoryTotals = [];

    const cardsStack = createEl('div', 'card-stack');

    state.categories.forEach((cat) => {
      let activeWeekSpent = 0;
      let lastCatTx = null;

      periodTx.forEach((tx) => {
        if (tx.category.toLowerCase() !== cat.name.toLowerCase()) return;
        if (tx.week === activeWeekInfo.id) {
          activeWeekSpent += (Number(tx.amount) || 0);
          if (!lastCatTx) lastCatTx = tx;
        }
      });

      sumActiveWeekSpent += activeWeekSpent;
      sumWeeklyLimits += (Number(cat.weeklyLimit) || 0);
      categoryTotals.push({ cat, spent: activeWeekSpent });

      const weeklyLimit = Number(cat.weeklyLimit) || 0;
      const weeklyRemaining = weeklyLimit - activeWeekSpent;
      const ratio = weeklyLimit > 0 ? activeWeekSpent / weeklyLimit : 0;
      const pct = Math.min(100, Math.round(ratio * 100));

      const card = createEl('div', 'spendee-card');
      const top = createEl('div', 'cat-card-top');
      const cLeft = createEl('div', 'cat-card-left');

      const badge = createEl('span', 'cat-badge', cat.emoji);
      badge.style.backgroundColor = cat.colorHex;
      cLeft.appendChild(badge);

      const tBox = createEl('div', 'min-w-0');
      tBox.appendChild(createEl('p', 'cat-name truncate', cat.shortName || cat.name));
      tBox.appendChild(
        createEl(
          'p',
          'cat-sub truncate',
          lastCatTx ? ('Son: ' + lastCatTx.merchant + ' (-' + formatTL(lastCatTx.amount, false) + ')') : 'Bu hafta işlem yok'
        )
      );
      cLeft.appendChild(tBox);
      top.appendChild(cLeft);
      top.appendChild(createEl('span', 'cat-limit num', formatTL(weeklyLimit, false)));
      card.appendChild(top);

      const mid = createEl('div', 'cat-card-mid');
      const remDiv = createEl('div', 'min-w-0');
      remDiv.appendChild(createEl('span', 'cat-mid-label', 'Haftalık Kalan'));
      remDiv.appendChild(createEl('p', 'cat-mid-val num truncate' + (weeklyRemaining < 0 ? ' text-rose' : ''), formatTL(weeklyRemaining, false)));

      const spDiv = createEl('div', 'min-w-0 metric-right');
      spDiv.appendChild(createEl('span', 'cat-mid-label', 'Harcanan (%' + pct + ')'));
      spDiv.appendChild(createEl('p', 'cat-mid-val num truncate text-rose', formatTL(activeWeekSpent, false)));

      mid.appendChild(remDiv);
      mid.appendChild(spDiv);
      card.appendChild(mid);

      const pTrack = createEl('div', 'progress-track');
      const pFill = createEl('div', 'progress-fill');
      pFill.style.width = pct + '%';
      pFill.style.backgroundColor = ratio > 1 ? '#F43F5E' : (ratio >= 0.8 ? '#F59E0B' : cat.colorHex);
      pTrack.appendChild(pFill);
      card.appendChild(pTrack);

      cardsStack.appendChild(card);
    });

    const totalWeeklyLimit = sumWeeklyLimits > 0 ? sumWeeklyLimits : 10750;
    const pace = computePaceMetrics(activeWeekInfo.id, sumActiveWeekSpent, totalWeeklyLimit);
    const totalSpentPct = Math.min(100, Math.round((sumActiveWeekSpent / totalWeeklyLimit) * 100));

    // 1. HERO HAFTALIK HESAP ÖZETİ (Spendee Zümrüt Gradyan)
    const hero = createEl('section', 'hero-card');
    const hTop = createEl('div', 'hero-top-row');
    hTop.appendChild(createEl('span', 'hero-kicker', period.rangeText));
    hTop.appendChild(createEl('span', 'hero-badge', halfLabel));
    hero.appendChild(hTop);

    const hMain = createEl('div', 'hero-main-row');
    const hLeftBlock = createEl('div', 'min-w-0');
    hLeftBlock.appendChild(createEl('span', 'hero-sublabel', 'Haftalık Kalan Bütçe'));
    hLeftBlock.appendChild(createEl('div', 'hero-amount num', formatTL(pace.remainingBudget, true)));
    hMain.appendChild(hLeftBlock);

    const todayBox = createEl('div', 'today-pill-box');
    todayBox.appendChild(createEl('span', 'today-pill-label', 'Bugün harcayabileceğin'));
    todayBox.appendChild(
      createEl(
        'span',
        'today-pill-val num' + (pace.remainingBudget < 0 ? ' warn' : ''),
        formatTL(pace.todayAllowance, false)
      )
    );
    hMain.appendChild(todayBox);
    hero.appendChild(hMain);

    // Harcama Hızı Çubuğu
    const paceStrip = createEl('div', 'pace-strip');
    const pTop = createEl('div', 'pace-strip-top');
    pTop.appendChild(createEl('span', 'pace-strip-title', 'Harcama Hızı (' + pace.elapsedDays + '/' + pace.totalDays + '. gün)'));
    const overPace = pace.diffPct > 5;
    pTop.appendChild(
      createEl(
        'span',
        'pace-strip-tag' + (overPace ? ' over' : ''),
        overPace ? ('Hızlı (+%' + pace.diffPct + ')') : ('Dengede (%' + pace.actualPct + ')')
      )
    );
    paceStrip.appendChild(pTop);

    const pTrackHero = createEl('div', 'pace-track');
    const pFillHero = createEl('div', 'pace-fill ' + (pace.actualPct > 100 ? 'over' : (overPace ? 'warn' : '')));
    pFillHero.style.width = Math.min(100, pace.actualPct) + '%';
    pTrackHero.appendChild(pFillHero);

    const pMarker = createEl('div', 'pace-marker');
    pMarker.style.left = Math.min(98, Math.max(2, pace.expectedPct)) + '%';
    pTrackHero.appendChild(pMarker);
    paceStrip.appendChild(pTrackHero);
    hero.appendChild(paceStrip);

    // Hafta Seçici Haplar
    const pills = createEl('div', 'week-pills');
    ['W1', 'W2', 'W3', 'W4'].forEach((wKey, idx) => {
      const btn = createEl('button', 'week-pill' + (wKey === activeWeekInfo.id ? ' active' : ''), (idx + 1) + '. Hafta');
      btn.type = 'button';
      btn.dataset.action = 'select-week';
      btn.dataset.week = wKey;
      pills.appendChild(btn);
    });
    hero.appendChild(pills);

    // Çok Renkli Yığılmış Kategori Çubuğu (Orijinal Spendee Bar)
    const stackedBar = createEl('div', 'stacked-bar');
    const activeCats = categoryTotals.filter((item) => item.spent > 0);
    if (activeCats.length > 0) {
      activeCats.forEach((item) => {
        const sharePct = Math.max(4, Math.round((item.spent / Math.max(sumActiveWeekSpent, 1)) * 100));
        const seg = createEl('div', 'stacked-seg');
        seg.style.width = sharePct + '%';
        seg.style.backgroundColor = item.cat.colorHex;
        stackedBar.appendChild(seg);
      });
    } else {
      const emptySeg = createEl('div', 'stacked-seg');
      emptySeg.style.width = totalSpentPct + '%';
      emptySeg.style.backgroundColor = '#34D399';
      stackedBar.appendChild(emptySeg);
    }
    hero.appendChild(stackedBar);

    // Alt Metrikler
    const metrics = createEl('div', 'hero-metrics');
    const mLeft = createEl('div', 'min-w-0');
    mLeft.appendChild(createEl('span', 'metric-label', 'Haftalık Tavan'));
    mLeft.appendChild(createEl('span', 'metric-value num truncate', formatTL(totalWeeklyLimit, true)));

    const mRight = createEl('div', 'min-w-0 metric-right');
    mRight.appendChild(createEl('span', 'metric-label metric-label-rose', activeWeekInfo.shortLabel + ' Harcanan'));
    mRight.appendChild(createEl('span', 'metric-value num truncate text-rose-light', formatTL(sumActiveWeekSpent, true)));

    metrics.appendChild(mLeft);
    metrics.appendChild(mRight);
    hero.appendChild(metrics);
    frag.appendChild(hero);

    // 2. BÖLÜM 3: HAFTALIK TAKİP PLANI
    const secHead = createEl('div', 'section-header');
    secHead.appendChild(createEl('h2', 'section-kicker truncate', 'Bölüm 3 · ' + activeWeekInfo.shortLabel + ' Dağılımı'));
    secHead.appendChild(createEl('span', 'section-meta num', 'Tavan: ' + formatTL(totalWeeklyLimit, false)));
    frag.appendChild(secHead);
    frag.appendChild(cardsStack);

    return frag;
  }

  function renderDefterTab() {
    const frag = createEl('div', 'animate-tab');
    const periodTx = state.transactions.filter((tx) => tx.period === state.selectedPeriod);
    const totalSpentPeriod = periodTx.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    const q = (state.searchQuery || '').trim().toLowerCase();
    const filtered = periodTx.filter((tx) => {
      if (!q) return true;
      return tx.merchant.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q);
    });

    // Başlık
    const header = createEl('header', 'defter-header');
    const hLeft = createEl('div', '');
    hLeft.appendChild(createEl('h1', 'page-title', 'Günlük Defter'));
    hLeft.appendChild(createEl('p', 'page-sub', 'Genel hesap özeti ve harcama kayıtları'));
    header.appendChild(hLeft);
    header.appendChild(createEl('span', 'count-pill num', filtered.length + ' Kayıt'));
    frag.appendChild(header);

    // Genel Hesap Özeti Kutusu
    const sumBox = createEl('section', 'summary-box');
    const sumHead = createEl('div', 'summary-head');
    sumHead.appendChild(createEl('h2', 'summary-head-title', 'Genel Hesap Özeti'));
    sumHead.appendChild(createEl('span', 'summary-period-badge', state.selectedPeriod));
    sumBox.appendChild(sumHead);

    if (state.editingCashInline) {
      const row = createEl('div', 'summary-row');
      row.appendChild(createEl('span', 'form-label', 'Hesaptaki Para (Manuel)'));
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
      leftSpan.appendChild(createEl('span', 'edit-chip', 'Düzenle'));
      cashBtn.appendChild(leftSpan);
      cashBtn.appendChild(createEl('span', 'cat-mid-val num', formatTL(state.manualCash, true)));
      sumBox.appendChild(cashBtn);
    }

    const spentRow = createEl('div', 'summary-row');
    spentRow.appendChild(createEl('span', 'form-label', 'Toplam Harcama'));
    spentRow.appendChild(createEl('span', 'cat-mid-val num text-rose', formatTL(totalSpentPeriod, true)));
    sumBox.appendChild(spentRow);

    const remRow = createEl('div', 'summary-row');
    remRow.appendChild(createEl('span', 'modal-title', 'Anlık Kalan Para'));
    remRow.appendChild(
      createEl(
        'span',
        'instant-rem-val num' + (state.manualCash < 0 ? ' text-rose' : ''),
        formatTL(state.manualCash, true)
      )
    );
    sumBox.appendChild(remRow);
    frag.appendChild(sumBox);

    // Arama Kutusu
    const search = createEl('input', 'search-input');
    search.type = 'search';
    search.value = state.searchQuery;
    search.placeholder = 'İş yeri veya kategori ara...';
    search.dataset.action = 'search-defter';
    frag.appendChild(search);

    // İşlem Listesi
    const listCard = createEl('section', 'tx-list-card');
    if (filtered.length === 0) {
      listCard.appendChild(createEl('p', 'page-sub', 'Eşleşen harcama kaydı bulunamadı.'));
    } else {
      filtered.forEach((tx) => {
        const meta = getCategoryMeta(tx.category);
        const btn = createEl('button', 'tx-row');
        btn.type = 'button';
        btn.dataset.action = 'open-edit-tx';
        btn.dataset.txId = tx.id;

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
        right.appendChild(createEl('span', 'tx-edit-hint', 'Değiştir'));

        btn.appendChild(left);
        btn.appendChild(right);
        listCard.appendChild(btn);
      });
    }
    frag.appendChild(listCard);

    return frag;
  }

  function renderPlanTab() {
    const frag = createEl('div', 'animate-tab');
    const period = PERIOD_PLANS[state.selectedPeriod] || PERIOD_PLANS['Ara 2026'];
    const initialDebt = 120952.66;
    const currentDebt = Math.max(0, Number(period.closingDebt) || 0);
    const paidOff = Math.max(0, initialDebt - currentDebt);
    const debtFreePct = currentDebt === 0
      ? 100
      : Math.min(99, Math.max(2, Math.round((paidOff / initialDebt) * 100)));

    // Başlık & Mayıs 2027 İlerleme Çubuğu
    const header = createEl('header', '');
    const topRow = createEl('div', 'top-header');
    const hLeft = createEl('div', 'min-w-0');
    hLeft.appendChild(createEl('h1', 'page-title', period.fullMonthTitle || period.label));
    hLeft.appendChild(createEl('p', 'page-sub truncate', period.stageNote || period.rangeText));
    topRow.appendChild(hLeft);
    topRow.appendChild(buildPeriodSelect());
    header.appendChild(topRow);

    const goalBox = createEl('div', 'goal-banner');
    const gTop = createEl('div', 'goal-banner-top');
    gTop.appendChild(createEl('span', 'tx-merchant', '🎯 Mayıs 2027 Borçsuz Hedefi'));
    gTop.appendChild(createEl('span', 'section-meta num', '%' + debtFreePct + ' Tamamlandı'));
    goalBox.appendChild(gTop);

    const gTrack = createEl('div', 'progress-track');
    const gFill = createEl('div', 'progress-fill');
    gFill.style.width = debtFreePct + '%';
    gFill.style.background = 'linear-gradient(90deg, #10B981, #14B8A6)';
    gTrack.appendChild(gFill);
    goalBox.appendChild(gTrack);

    const gFoot = createEl('div', 'goal-banner-foot');
    gFoot.appendChild(createEl('span', '', 'Başlangıç: 120.953 TL'));
    gFoot.appendChild(createEl('span', '', 'Hedef Kapanış: ' + formatTL(currentDebt, false)));
    goalBox.appendChild(gFoot);
    header.appendChild(goalBox);
    frag.appendChild(header);

    // Aylık Gelir Kartı
    const incCard = createEl('div', 'spendee-card');
    incCard.style.marginTop = '12px';
    const incHead = createEl('div', 'cat-card-top');
    incHead.appendChild(createEl('span', 'section-kicker', 'Aylık Toplam Gelir'));
    incHead.appendChild(createEl('span', 'cat-sub truncate', period.incomeDetail || ''));
    incCard.appendChild(incHead);
    const incVal = createEl('p', 'hero-amount num', formatTL(period.income, true));
    incVal.style.color = '#020617';
    incVal.style.margin = '4px 0 0';
    incCard.appendChild(incVal);
    frag.appendChild(incCard);

    // Sabit & Esnek Tavan 2'li Izgara
    const g1 = createEl('div', 'grid-2');
    const fixedCard = createEl('div', 'spendee-card');
    fixedCard.appendChild(createEl('span', 'section-kicker', 'Sabit & Taksit'));
    fixedCard.appendChild(createEl('p', 'cat-mid-val num text-rose', formatTL(period.fixedExpenses, true)));
    fixedCard.appendChild(createEl('p', 'cat-sub', period.fixedDetail || ''));

    const flexCard = createEl('div', 'spendee-card');
    flexCard.appendChild(createEl('span', 'section-kicker text-emerald', 'Esnek Tavan'));
    flexCard.appendChild(createEl('p', 'cat-mid-val num text-emerald', formatTL(period.flexCeiling, true)));
    flexCard.appendChild(createEl('p', 'cat-sub', 'Haftalık: ~10.750 TL'));

    g1.appendChild(fixedCard);
    g1.appendChild(flexCard);
    frag.appendChild(g1);

    // Borcu Azaltan Fark & Hedef Kapanış Borcu
    const g2 = createEl('div', 'grid-2');
    const diffCard = createEl('div', 'emerald-tint-card');
    diffCard.appendChild(createEl('span', 'summary-head-title', 'Borcu Azaltan Fark'));
    diffCard.appendChild(createEl('p', 'cat-mid-val num text-emerald', formatTL(period.netDiff || 0, true)));
    diffCard.appendChild(createEl('p', 'cat-sub', period.netDiffDetail || ''));

    const debtCard = createEl('div', 'spendee-card');
    debtCard.appendChild(createEl('span', 'section-kicker', 'Hedef Kapanış Borcu'));
    debtCard.appendChild(createEl('p', 'cat-mid-val num', formatTL(period.closingDebt, true)));
    debtCard.appendChild(createEl('p', 'cat-sub', period.openingDebtDetail || ''));

    g2.appendChild(diffCard);
    g2.appendChild(debtCard);
    frag.appendChild(g2);

    // Bölüm 1: Gelir ve Gider Dağılımı Tablosu
    const sheetCard = createEl('section', 'plan-sheet-card');
    const sHead = createEl('div', 'plan-sheet-head');
    sHead.appendChild(createEl('h2', 'section-kicker', '📋 Bölüm 1: ' + (period.fullMonthTitle || period.label).toUpperCase() + ' Gelir ve Gider Dağılımı'));
    sheetCard.appendChild(sHead);

    const incRows = createEl('div', 'plan-rows-pad');
    (period.incomeItems || []).forEach((item) => {
      const r = createEl('div', 'plan-item-row');
      const l = createEl('div', 'min-w-0');
      l.appendChild(createEl('p', 'tx-merchant truncate', item.name));
      l.appendChild(createEl('p', 'tx-cat truncate', item.detail));
      const rt = createEl('div', 'tx-right');
      rt.appendChild(createEl('p', 'tx-merchant num', formatTL(item.amount, true)));
      rt.appendChild(createEl('span', 'tx-meta num', item.share));
      r.appendChild(l);
      r.appendChild(rt);
      incRows.appendChild(r);
    });
    sheetCard.appendChild(incRows);

    const totInc = createEl('div', 'plan-total-income');
    const tiL = createEl('div', 'min-w-0');
    tiL.appendChild(createEl('p', 'tx-merchant', 'TOPLAM GELİR'));
    tiL.appendChild(createEl('p', 'tx-meta truncate', period.fullRangeText || period.rangeText));
    const tiR = createEl('div', 'tx-right');
    tiR.appendChild(createEl('p', 'cat-mid-val num', formatTL(period.income, true)));
    tiR.appendChild(createEl('span', 'tx-edit-hint num', '100,0%'));
    totInc.appendChild(tiL);
    totInc.appendChild(tiR);
    sheetCard.appendChild(totInc);

    const expRows = createEl('div', 'plan-rows-pad');
    (period.expenseItems || []).forEach((item) => {
      const r = createEl('div', 'plan-item-row');
      const l = createEl('div', 'min-w-0');
      l.appendChild(createEl('p', 'tx-merchant truncate', item.name));
      l.appendChild(createEl('p', 'tx-cat truncate', item.detail));
      const rt = createEl('div', 'tx-right');
      rt.appendChild(createEl('p', 'tx-amount num', formatTL(item.amount, true)));
      rt.appendChild(createEl('span', 'tx-meta num', item.share));
      r.appendChild(l);
      r.appendChild(rt);
      expRows.appendChild(r);
    });
    sheetCard.appendChild(expRows);

    const totExp = createEl('div', 'plan-total-expense');
    const teL = createEl('div', 'min-w-0');
    teL.appendChild(createEl('p', 'tx-merchant', 'TOPLAM GİDER'));
    teL.appendChild(createEl('p', 'tx-meta', 'Tüm Yükümlülükler Toplamı'));
    const teR = createEl('div', 'tx-right');
    teR.appendChild(createEl('p', 'tx-amount num', formatTL(period.totalExpense || 0, true)));
    teR.appendChild(createEl('span', 'tx-meta num', period.totalExpenseShare || ''));
    totExp.appendChild(teL);
    totExp.appendChild(teR);
    sheetCard.appendChild(totExp);

    const netBar = createEl('div', 'plan-net-diff');
    const nbL = createEl('div', 'min-w-0');
    nbL.appendChild(createEl('p', 'modal-title', 'BORCU AZALTAN NET FARK')).style.color = '#FFFFFF';
    nbL.appendChild(createEl('p', 'tx-meta', 'Avans Borcuna Aktarılan'));
    const nbR = createEl('div', 'tx-right');
    const nbVal = createEl('p', 'cat-mid-val num', formatTL(period.netDiff || 0, true));
    nbVal.style.color = '#34D399';
    nbR.appendChild(nbVal);
    const nbShare = createEl('span', 'tx-meta num', period.netDiffShare || '');
    nbShare.style.color = '#6EE7B7';
    nbR.appendChild(nbShare);
    netBar.appendChild(nbL);
    netBar.appendChild(nbR);
    sheetCard.appendChild(netBar);

    frag.appendChild(sheetCard);
    return frag;
  }

  function renderApp() {
    const main = document.getElementById('main-content');
    if (!main) return;

    main.textContent = '';
    if (state.activeTab === 'defter') {
      main.appendChild(renderDefterTab());
    } else if (state.activeTab === 'plan') {
      main.appendChild(renderPlanTab());
    } else {
      main.appendChild(renderCuzdanTab());
    }

    ['cuzdan', 'defter', 'plan'].forEach((t) => {
      const btn = document.getElementById('nav-' + t);
      if (btn) btn.classList.toggle('active', state.activeTab === t);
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

  function renderAddCategoryGrid() {
    const grid = document.getElementById('add-category-grid');
    if (!grid) return;
    grid.textContent = '';

    state.categories.forEach((cat) => {
      const isSelected = cat.name === state.selectedAddCategory;
      const btn = createEl('button', 'cat-option-btn' + (isSelected ? ' selected' : ''));
      btn.type = 'button';
      btn.dataset.action = 'pick-add-category';
      btn.dataset.category = cat.name;

      const b = createEl('span', 'mini-badge', cat.emoji);
      b.style.backgroundColor = cat.colorHex;
      btn.appendChild(b);
      btn.appendChild(createEl('span', 'truncate', cat.shortName || cat.name));
      grid.appendChild(btn);
    });
  }

  function renderEditCategoryOptions() {
    const list = document.getElementById('edit-category-options');
    if (!list) return;
    list.textContent = '';

    state.categories.forEach((cat) => {
      const isSelected = cat.name === state.selectedEditCategory;
      const btn = createEl('button', 'edit-cat-row' + (isSelected ? ' selected' : ''));
      btn.type = 'button';
      btn.dataset.action = 'pick-edit-category';
      btn.dataset.category = cat.name;

      const left = createEl('div', 'cat-card-left');
      const b = createEl('span', 'mini-badge', cat.emoji);
      b.style.backgroundColor = cat.colorHex;
      left.appendChild(b);
      left.appendChild(createEl('span', 'truncate', cat.name));
      btn.appendChild(left);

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
    state.manualCash = 1000.00;
    removeStorage(STORAGE_KEYS.URL);
    removeStorage(STORAGE_KEYS.SECRET);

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
      showToast('Lütfen iş yeri veya not girin.', false);
      return;
    }

    closeModal('add-modal');

    if (!state.apiUrl || !state.apiSecret) {
      const tempTx = {
        id: 'demo-' + Date.now(),
        period: state.selectedPeriod,
        week: week,
        dateText: 'Bugün',
        merchant: merchant,
        category: category,
        amount: amount,
        source: 'Örnek'
      };
      state.transactions.unshift(tempTx);
      state.manualCash = Math.round((state.manualCash - amount) * 100) / 100;
      state.lastAddedTx = tempTx;
      renderApp();
      showToast(formatTL(amount, true) + ' bakiyeden düşüldü (Örnek)', true);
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
        dateText: 'Bugün',
        merchant: res.merchant || merchant,
        category: res.category || category,
        amount: Number(res.amount) || amount,
        source: 'Mobil Kokpit'
      };
      state.transactions.unshift(createdTx);
      if (res.manualCash !== undefined) state.manualCash = Number(res.manualCash);
      state.lastAddedTx = createdTx;
      renderApp();
      showToast(formatTL(amount, true) + ' bakiyeden düşüldü', true);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleSaveEditedCategory() {
    const tx = state.transactions.find((t) => t.id === state.editingTxId);
    if (!tx || !state.selectedEditCategory) return;

    const learnCb = document.getElementById('edit-modal-learn');
    const learnRule = Boolean(learnCb && learnCb.checked);
    const newCat = state.selectedEditCategory;

    closeModal('edit-modal');

    if (!state.apiUrl || !state.apiSecret) {
      tx.category = newCat;
      renderApp();
      showToast('Kategori güncellendi: ' + newCat, false);
      return;
    }

    try {
      await api('update_category', {
        id: tx.id,
        category: newCat,
        learnRule: learnRule
      });
      tx.category = newCat;
      renderApp();
      showToast('Kategori güncellendi: ' + newCat, false);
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
        delBtn.textContent = '⚠️ Emin misiniz? Silmek için tekrar dokunun';
        delBtn.classList.add('btn-danger-solid');
      }
      return;
    }

    closeModal('edit-modal');

    if (!state.apiUrl || !state.apiSecret) {
      state.transactions = state.transactions.filter((t) => t.id !== tx.id);
      state.manualCash = Math.round((state.manualCash + tx.amount) * 100) / 100;
      renderApp();
      showToast('"' + tx.merchant + '" silindi', false);
      return;
    }

    try {
      const res = await api('delete_expense', { id: tx.id });
      state.transactions = state.transactions.filter((t) => t.id !== tx.id);
      if (res && res.manualCash !== undefined) state.manualCash = Number(res.manualCash);
      renderApp();
      showToast('"' + tx.merchant + '" silindi (+' + formatTL(tx.amount, true) + ' iade)', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleUndoLast() {
    if (!state.lastAddedTx || !state.lastAddedTx.id) return;
    const removed = state.lastAddedTx;
    state.lastAddedTx = null;
    document.getElementById('toast-box').classList.add('hidden');

    if (!state.apiUrl || !state.apiSecret) {
      state.transactions = state.transactions.filter((t) => t.id !== removed.id);
      state.manualCash = Math.round((state.manualCash + removed.amount) * 100) / 100;
      renderApp();
      showToast('Son işlem geri alındı (+' + formatTL(removed.amount, true) + ')', false);
      return;
    }

    try {
      const res = await api('delete_expense', { id: removed.id });
      state.transactions = state.transactions.filter((t) => t.id !== removed.id);
      if (res && res.manualCash !== undefined) state.manualCash = Number(res.manualCash);
      renderApp();
      showToast('Son işlem geri alındı (+' + formatTL(removed.amount, true) + ')', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  async function handleSaveInlineCash() {
    const inp = document.getElementById('inline-cash-input');
    const parsed = inp ? parseFloat(String(inp.value).replace(',', '.')) : NaN;
    state.editingCashInline = false;

    if (isNaN(parsed) || parsed < 0 || parsed > 10000000) {
      renderApp();
      return;
    }

    if (!state.apiUrl || !state.apiSecret) {
      state.manualCash = parsed;
      renderApp();
      showToast('Hesaptaki Para güncellendi: ' + formatTL(parsed, true), false);
      return;
    }

    try {
      const res = await api('update_cash', { amount: parsed });
      state.manualCash = res && res.manualCash !== undefined ? Number(res.manualCash) : parsed;
      renderApp();
      showToast('Hesaptaki Para güncellendi: ' + formatTL(state.manualCash, true), false);
    } catch (err) {
      renderApp();
      showToast(err.message, false);
    }
  }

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
      renderAddCategoryGrid();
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
      renderAddCategoryGrid();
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
        delBtn.textContent = '🗑️ Bu Harcamayı Sil';
        delBtn.classList.remove('btn-danger-solid');
      }
      renderEditCategoryOptions();
      openModal('edit-modal');
    } else if (action === 'pick-edit-category') {
      state.selectedEditCategory = target.dataset.category;
      renderEditCategoryOptions();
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
      const currentCalendarPeriod = getDefaultPeriodByDate();
      state.activeWeekCode = (target.value === currentCalendarPeriod)
        ? getActiveWeekFromDate().id
        : 'W1';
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
