(function () {
  'use strict';

  const STORAGE_KEYS = {
    URL: 'ab_api_url_v2',
    SECRET: 'ab_api_secret_v2',
    TAB: 'ab_active_tab_v2',
    PERIOD: 'ab_selected_period_v2',
    SNAPSHOT: 'ab_snapshot_cache_v3'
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

  // Finansal Özgürlük Planı Dönem Projeksiyonları (Canlı E-Tablo verisi gelince üzerine yazılır)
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
      stageNote: '5 Ara – 4 Oca · Aktif Dönem · Finansal Özgürlük Planı 1. Aşama',
      flexCeiling: 43000,
      income: 103250,
      incomeDetail: 'İş Yeri (69.000 TL) + Emekli (34.250 TL)',
      fixedExpenses: 50946.23,
      fixedDetail: 'Kart, Faiz, Epilasyon, Eğitim, Aidat, Fatura',
      netDiff: 9303.77,
      netDiffDetail: 'Avans Borcunu Düşüren Nakit (Aralık Tasarrufu)',
      closingDebt: 111648.89,
      openingDebtDetail: 'Açılış: 120.953 TL (Limit: 120.000 TL)',
      totalExpense: 93946.23,
      totalExpenseShare: '91,0%',
      netDiffShare: '9,0%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: 'Çetinkaya (5\'i & 20\'si)', amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: 'Garanti Emekli (18\'i)', amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Aralık)', detail: 'Kart: 21.401,36 TL', amount: 21401.36, share: '20,7%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Epilasyon Taksiti', detail: '1. Taksit (1/5)', amount: 4400.00, share: '4,3%' },
        { name: 'Eğitim Danışmanlığı', detail: 'Şubat 2027\'de Bitecek', amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: '5\'i-19\'u ve 20\'si-4\'ü', amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Garanti KMH (%5,525)', amount: 4934.87, share: '4,8%' }
      ]
    },
    'Oca 2027': {
      label: 'Oca 2027',
      fullMonthTitle: 'Ocak 2027',
      rangeText: '5 Oca – 4 Şub 2027',
      fullRangeText: '5 Ocak – 4 Şubat 2027',
      stageNote: '5 Oca – 4 Şub · Aktif Dönem · Finansal Özgürlük Planı 1. Aşama',
      flexCeiling: 43000,
      income: 10
