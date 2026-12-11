(function () {
  'use strict';

  const STORAGE_KEYS = {
    URL: 'ab_api_url_v2',
    SECRET: 'ab_api_secret_v2',
    TAB: 'ab_active_tab_v3',
    PERIOD: 'ab_selected_period_v3',
    USER_PERIOD_LOCKED: 'ab_user_period_locked_v3',
    SNAPSHOT_CACHE: 'ab_snapshot_cache_v3',
    PERIOD_PLANS_CACHE: 'ab_period_plans_cache_v3'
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
    { keywords: ['harçlık', 'çocuk', 'okul', 'meryem'], emoji: '🎒', colorHex: '#0EA5E9' },
    { keywords: ['online', 'alışveriş', 'eticaret'], emoji: '🛍️', colorHex: '#8B5CF6' },
    { keywords: ['kişisel', 'spor', 'volkan'], emoji: '🎯', colorHex: '#6366F1' },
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
        { name: 'Ana Maaş Geliri', detail: "Ayın 5'i & 20'si", amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı Geliri', detail: "Ayın 18'i", amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Kasım)', detail: 'Kart ve Dönem Ödemeleri', amount: 27990.00, share: '27,1%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Eğitim Danışmanlığı', detail: "Mart 2027'de Bitecek", amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '41,6%' },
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
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Aralık)', detail: 'Kart: 21.401,36 TL', amount: 21401.36, share: '20,7%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Epilasyon Taksiti', detail: '1. Taksit (1/5)', amount: 4400.00, share: '4,3%' },
        { name: 'Eğitim Danışmanlığı', detail: "Şubat 2027'de Bitecek", amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Garanti KMH (%5,525)', amount: 4934.87, share: '4,8%' }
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
      incomeDetail: 'İş Yeri (69.000 TL) + Emekli (34.250 TL)',
      fixedExpenses: 39812.00,
      fixedDetail: 'QNB 1. Taksit, Kart, Epilasyon, Eğitim, Sabit',
      netDiff: 15503.00,
      netDiffDetail: 'Avans Borcunu Düşüren Nakit (Ocak Tasarrufu)',
      closingDebt: 96145.89,
      openingDebtDetail: 'Açılış: 111.649 TL (Limit: 120.000 TL)',
      totalExpense: 87747.00,
      totalExpenseShare: '85,0%',
      netDiffShare: '15,0%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 69000.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 34250.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Ocak)', detail: 'Kart + QNB 1. Taksit', amount: 15202.00, share: '14,7%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '9,9%' },
        { name: 'Epilasyon Taksiti', detail: '2. Taksit (2/5)', amount: 4400.00, share: '4,3%' },
        { name: 'Eğitim Danışmanlığı', detail: "Şubat 2027'de Bitecek", amount: 10000.00, share: '9,7%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '41,6%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Garanti KMH (%5,525)', amount: 4935.00, share: '4,8%' }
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
      fixedExpenses: 47004.00,
      fixedDetail: 'QNB (2. Taksit) + ING (1. Taksit) + Kart + Sabit',
      netDiff: 50571.00,
      netDiffDetail: 'Avans Borcunu Hızla Eriten Şubat Fazlası',
      closingDebt: 45574.89,
      openingDebtDetail: 'Açılış: 96.146 TL (Limit: 120.000 TL)',
      totalExpense: 94004.00,
      totalExpenseShare: '65,0%',
      netDiffShare: '35,0%',
      incomeItems: [
        { name: 'İş Yeri Maaşı + Prim', detail: "Zamlı (5'i & 20'si)", amount: 100050.00, share: '69,2%' },
        { name: 'Emekli Maaşı (%30 Zamlı)', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '30,8%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '8,7%' },
        { name: 'Kredi Kartı & Epilasyon', detail: 'Kart + Epilasyon (4.400)', amount: 14179.00, share: '9,8%' },
        { name: 'Sabit & Eğitim Giderleri', detail: 'Aidat/Fatura (10.210) + Eğitim (10.000)', amount: 20210.00, share: '14,0%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı Korunuyor', amount: 43000.00, share: '29,7%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Garanti KMH (%5,525)', amount: 4000.00, share: '2,8%' }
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
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 37004.00,
      fixedDetail: 'QNB, ING, Kart, Epilasyon, Sabit',
      netDiff: 52221.00,
      netDiffDetail: 'Avans Borcuna Aktarılan Mart Tasarrufu',
      closingDebt: 0.00,
      openingDebtDetail: 'Açılış: 45.575 TL → Kapanış: 0,00 TL',
      totalExpense: 82004.00,
      totalExpenseShare: '61,1%',
      netDiffShare: '38,9%',
      incomeItems: [
        { name: 'İş Yeri Maaşı (Zamlı)', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı (Zamlı)', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '9,4%' },
        { name: 'Kredi Kartı & Epilasyon', detail: 'Kart + Epilasyon (4.400)', amount: 14179.00, share: '10,6%' },
        { name: 'Sabit Giderler', detail: 'Aidat/Fatura (10.210)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı', amount: 43000.00, share: '32,0%' },
        { name: 'Avans Faiz Tahakkuku', detail: 'Garanti KMH', amount: 2000.00, share: '1,5%' }
      ]
    },
    'Nis 2027': {
      label: 'Nis 2027',
      fullMonthTitle: 'Nisan 2027',
      rangeText: '5 Nis – 4 May 2027',
      fullRangeText: '5 Nisan – 4 Mayıs 2027',
      stageNote: '5 Nis – 4 May · Birikim Fonu Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 32604.00,
      fixedDetail: 'QNB, ING, Kart, Sabit Giderler',
      netDiff: 58621.00,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'KMH Borcu Sıfırlandı (BORÇSUZ)',
      totalExpense: 75604.00,
      totalExpenseShare: '56,3%',
      netDiffShare: '43,7%',
      incomeItems: [
        { name: 'İş Yeri Maaşı (Zamlı)', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı (Zamlı)', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'QNB & ING Kredi Taksitleri', detail: 'QNB (5.423) + ING (7.192)', amount: 12615.00, share: '9,4%' },
        { name: 'Kredi Kartı & Sabit Giderler', detail: 'Kart + Aidat/Fatura (10.210)', amount: 19989.00, share: '14,9%' },
        { name: 'Esnek Harcama Tavanı', detail: '50/50 Kuralı', amount: 43000.00, share: '32,0%' }
      ]
    },
    'May 2027': {
      label: 'May 2027',
      fullMonthTitle: 'Mayıs 2027',
      rangeText: '5 May – 4 Haz 2027',
      fullRangeText: '5 Mayıs – 4 Haziran 2027',
      stageNote: '5 May – 4 Haz · 🎯 Tam Borçsuz & Birikim Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: '🎉 Borç kapandı! Kümülatif Birikim: 70.604 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Mayıs)', detail: 'Kart: 0 TL | ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Haz 2027': {
      label: 'Haz 2027',
      fullMonthTitle: 'Haziran 2027',
      rangeText: '5 Haz – 4 Tem 2027',
      fullRangeText: '5 Haziran – 4 Temmuz 2027',
      stageNote: '5 Haz – 4 Tem · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 134.120 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Haziran)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Tem 2027': {
      label: 'Tem 2027',
      fullMonthTitle: 'Temmuz 2027',
      rangeText: '5 Tem – 4 Ağu 2027',
      fullRangeText: '5 Temmuz – 4 Ağustos 2027',
      stageNote: '5 Tem – 4 Ağu · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 197.637 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Temmuz)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Ağu 2027': {
      label: 'Ağu 2027',
      fullMonthTitle: 'Ağustos 2027',
      rangeText: '5 Ağu – 4 Eyl 2027',
      fullRangeText: '5 Ağustos – 4 Eylül 2027',
      stageNote: '5 Ağu – 4 Eyl · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 261.153 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Ağustos)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Eyl 2027': {
      label: 'Eyl 2027',
      fullMonthTitle: 'Eylül 2027',
      rangeText: '5 Eyl – 4 Eki 2027',
      fullRangeText: '5 Eylül – 4 Ekim 2027',
      stageNote: '5 Eyl – 4 Eki · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 324.670 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Eylül)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Eki 2027': {
      label: 'Eki 2027',
      fullMonthTitle: 'Ekim 2027',
      rangeText: '5 Eki – 4 Kas 2027',
      fullRangeText: '5 Ekim – 4 Kasım 2027',
      stageNote: '5 Eki – 4 Kas · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 388.186 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Ekim)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Kas 2027': {
      label: 'Kas 2027',
      fullMonthTitle: 'Kasım 2027',
      rangeText: '5 Kas – 4 Ara 2027',
      fullRangeText: '5 Kasım – 4 Aralık 2027',
      stageNote: '5 Kas – 4 Ara · Birikim Fonu Büyüme Dönemi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 451.703 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Kasım)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Ara 2027': {
      label: 'Ara 2027',
      fullMonthTitle: 'Aralık 2027',
      rangeText: '5 Ara – 4 Oca 2028',
      fullRangeText: '5 Aralık – 4 Ocak 2028',
      stageNote: '5 Ara – 4 Oca · 2027 Yıl Sonu Birikim Hedefi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 515.219 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Aralık)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    },
    'Oca 2028': {
      label: 'Oca 2028',
      fullMonthTitle: 'Ocak 2028',
      rangeText: '5 Oca – 4 Şub 2028',
      fullRangeText: '5 Ocak – 4 Şubat 2028',
      stageNote: '5 Oca – 4 Şub · 🎯 2028 Ocak Birikim Hedefi',
      flexCeiling: 43000,
      income: 134225,
      incomeDetail: 'İş Yeri (89.700) + Emekli (44.525)',
      fixedExpenses: 27708.56,
      fixedDetail: 'ING Kredisi + Sabit Giderler',
      netDiff: 63516.44,
      netDiffDetail: 'Birikim Fonuna Aktarılan Net Fazla',
      closingDebt: 0.00,
      openingDebtDetail: 'Kümülatif Birikim: 578.736 TL',
      totalExpense: 70708.56,
      totalExpenseShare: '52,7%',
      netDiffShare: '47,3%',
      incomeItems: [
        { name: 'İş Yeri Maaşı', detail: "Çetinkaya (5'i & 20'si)", amount: 89700.00, share: '66,8%' },
        { name: 'Emekli Maaşı', detail: "Garanti Emekli (18'i)", amount: 44525.00, share: '33,2%' }
      ],
      expenseItems: [
        { name: 'Kredi & Kart Taksitleri (Ocak 2028)', detail: 'ING: 17.499 TL', amount: 17498.56, share: '13,0%' },
        { name: 'Sabit Giderler', detail: 'Site (5.210) + Fatura (5.000)', amount: 10210.00, share: '7,6%' },
        { name: 'Esnek Harcama Tavanı', detail: "5'i-19'u ve 20'si-4'ü", amount: 43000.00, share: '32,0%' }
      ]
    }
  };

  const WEEK_DEFINITIONS = {
    W1: { id: 'W1', shortLabel: '1. Hafta (5-11)', fullLabel: '1. Hafta (5 – 11)' },
    W2: { id: 'W2', shortLabel: '2. Hafta (12-18)', fullLabel: '2. Hafta (12 – 18)' },
    W3: { id: 'W3', shortLabel: '3. Hafta (19-25)', fullLabel: '3. Hafta (19 – 25)' },
    W4: { id: 'W4', shortLabel: '4. Hafta (26-4)', fullLabel: '4. Hafta (26 – 4)' }
  };

  // Tüm dönem formatlarını ("Aralık 2026", "ARA 2026", "Ara 2026") standart kısa anahtara çevirir
  function normalizePeriodKey(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (PERIOD_PLANS[str]) return str;

    const lower = str
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase();

    const yearMatch = lower.match(/(20\d{2})/);
    if (!yearMatch) return '';
    const year = yearMatch[1];

    const monthMap = [
      { keys: ['oca', 'ocak', '01'], short: 'Oca' },
      { keys: ['şub', 'şubat', 'sub', 'subat', '02'], short: 'Şub' },
      { keys: ['mar', 'mart', '03'], short: 'Mar' },
      { keys: ['nis', 'nisan', '04'], short: 'Nis' },
      { keys: ['may', 'mayıs', 'mayis', '05'], short: 'May' },
      { keys: ['haz', 'haziran', '06'], short: 'Haz' },
      { keys: ['tem', 'temmuz', '07'], short: 'Tem' },
      { keys: ['ağu', 'ağustos', 'agu', 'agustos', '08'], short: 'Ağu' },
      { keys: ['eyl', 'eylül', 'eylul', '09'], short: 'Eyl' },
      { keys: ['eki', 'ekim', '10'], short: 'Eki' },
      { keys: ['kas', 'kasım', 'kasim', '11'], short: 'Kas' },
      { keys: ['ara', 'aralık', 'aralik', '12'], short: 'Ara' }
    ];

    for (let i = 0; i < monthMap.length; i++) {
      if (monthMap[i].keys.some((k) => lower.includes(k))) {
        const candidate = monthMap[i].short + ' ' + year;
        if (PERIOD_PLANS[candidate]) return candidate;
      }
    }
    return '';
  }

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
    const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    let y = d.getFullYear();
    let m = d.getMonth();
    if (d.getDate() < 5) {
      m -= 1;
      if (m < 0) {
        m = 11;
        y -= 1;
      }
    }
    const candidate = months[m] + ' ' + y;
    if (PERIOD_PLANS[candidate]) return candidate;
    if (y < 2026 || (y === 2026 && m < 10)) return 'Kas 2026';
    return 'Oca 2028';
  }

  // Kokpit döneminde aktif dönemden (Ara 2026) başlar ve sonraki dönemi (Oca 2027) gösterir
  function getCockpitPeriodKeys() {
    const allKeys = Object.keys(PERIOD_PLANS);
    const currentKey = getDefaultPeriodByDate();
    const idx = allKeys.indexOf(currentKey);
    const visible = [];

    if (idx === -1) {
      visible.push(...allKeys.slice(0, 2));
    } else {
      visible.push(allKeys[idx]);
      if (allKeys[idx + 1]) visible.push(allKeys[idx + 1]);
    }

    if (state && state.selectedPeriod && PERIOD_PLANS[state.selectedPeriod] && !visible.includes(state.selectedPeriod)) {
      visible.push(state.selectedPeriod);
    }
    return visible;
  }

  function computeCumulativeSavingsForPeriod(targetKey) {
    const periodKeys = Object.keys(PERIOD_PLANS);
    const targetIdx = periodKeys.indexOf(targetKey);
    if (targetIdx === -1) return 0;

    let running = 0;
    for (let i = 0; i <= targetIdx; i++) {
      const p = PERIOD_PLANS[periodKeys[i]];
      if (!p || (Number(p.closingDebt) || 0) > 0) continue;

      const match = String(p.openingDebtDetail || '').match(/Kümülatif Birikim:\s*([\d.,]+)/i);
      if (match) {
        running = parseFloat(match[1].replace(/\./g, '').replace(',', '.')) || running;
      } else {
        running += Math.max(0, Number(p.netDiff) || 0);
      }
    }
    return Math.round(running * 100) / 100;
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

  function saveSnapshotCache(data) {
    if (!data || typeof data !== 'object') return;
    try {
      localStorage.setItem(STORAGE_KEYS.SNAPSHOT_CACHE, JSON.stringify({
        savedAt: Date.now(),
        data: data
      }));
    } catch (_) {}
  }

  function loadSnapshotCache() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SNAPSHOT_CACHE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.data ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function loadCachedPeriodPlans() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PERIOD_PLANS_CACHE);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveCachedPeriodPlan(periodKey, planObj) {
    if (!periodKey || !planObj || typeof planObj !== 'object') return;
    try {
      const current = loadCachedPeriodPlans();
      current[periodKey] = planObj;
      localStorage.setItem(STORAGE_KEYS.PERIOD_PLANS_CACHE, JSON.stringify(current));
    } catch (_) {}
  }

  function hydratePeriodPlansFromCache() {
    const cachedMap = loadCachedPeriodPlans();
    Object.keys(cachedMap).forEach((pKey) => {
      const normKey = normalizePeriodKey(pKey);
      if (normKey && PERIOD_PLANS[normKey] && cachedMap[pKey] && typeof cachedMap[pKey] === 'object') {
        PERIOD_PLANS[normKey] = Object.assign({}, PERIOD_PLANS[normKey], cachedMap[pKey]);
      }
    });
  }

  const savedTab = loadStorage(STORAGE_KEYS.TAB, 'cuzdan');
  const rawSavedPeriod = loadStorage(STORAGE_KEYS.PERIOD, getDefaultPeriodByDate());
  const normalizedSavedPeriod = normalizePeriodKey(rawSavedPeriod);
  const isPeriodLocked = loadStorage(STORAGE_KEYS.USER_PERIOD_LOCKED, '0') === '1';
  const initialPeriod = PERIOD_PLANS[normalizedSavedPeriod] ? normalizedSavedPeriod : getDefaultPeriodByDate();

  const state = {
    apiUrl: loadStorage(STORAGE_KEYS.URL, ''),
    apiSecret: loadStorage(STORAGE_KEYS.SECRET, ''),
    activeTab: ['cuzdan', 'defter', 'plan'].includes(savedTab) ? savedTab : 'cuzdan',
    selectedPeriod: initialPeriod,
    activeWeekCode: initialPeriod === getDefaultPeriodByDate() ? getActiveWeekFromDate().id : 'W1',
    categories: DEMO_CATEGORIES.slice(),
    manualCash: 1000.00,
    searchQuery: '',
    defterCategoryFilter: 'ALL',
    transactions: DEMO_TRANSACTIONS.slice(),
    lastAddedTx: null,
    selectedAddCategory: DEMO_CATEGORIES[0].name,
    expandedCategoryName: null,
    editingTxId: null,
    selectedEditCategory: null,
    confirmDeleteTxId: null,
    isSubmitting: false,
    userPickedPeriod: isPeriodLocked,
    loadingPeriodKey: null,
    loadedPeriods: {},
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
      cache: 'no-store',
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
    const incomingActive = normalizePeriodKey(data.activePeriod);
    if (incomingActive && PERIOD_PLANS[incomingActive] && !state.userPickedPeriod) {
      state.selectedPeriod = incomingActive;
      saveStorage(STORAGE_KEYS.PERIOD, state.selectedPeriod);
      const currentCalendarPeriod = getDefaultPeriodByDate();
      state.activeWeekCode = (incomingActive === currentCalendarPeriod)
        ? getActiveWeekFromDate().id
        : 'W1';
    }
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
        const normKey = normalizePeriodKey(pKey);
        if (!normKey || !PERIOD_PLANS[normKey]) return;
        const incoming = data.periodPlans[pKey];
        if (!incoming || typeof incoming !== 'object') return;

        const merged = Object.assign({}, PERIOD_PLANS[normKey], incoming);
        if (Array.isArray(incoming.incomeItems) && incoming.incomeItems.length > 0) {
          merged.incomeItems = incoming.incomeItems;
        }
        if (Array.isArray(incoming.expenseItems) && incoming.expenseItems.length > 0) {
          merged.expenseItems = incoming.expenseItems;
          if (!incoming.fixedExpenses) {
            const nonFlexSum = incoming.expenseItems
              .filter((it) => String(it.name || '').toLowerCase().indexOf('esnek') === -1)
              .reduce((s, it) => s + (Number(it.amount) || 0), 0);
            if (nonFlexSum > 0) merged.fixedExpenses = Math.round(nonFlexSum * 100) / 100;
          }
        }
        if (merged.income > 0 && merged.totalExpense > 0) {
          merged.totalExpenseShare = ((merged.totalExpense / merged.income) * 100).toFixed(1).replace('.', ',') + '%';
          if (merged.netDiff !== undefined) {
            merged.netDiffShare = ((merged.netDiff / merged.income) * 100).toFixed(1).replace('.', ',') + '%';
          }
        }
        PERIOD_PLANS[normKey] = merged;
        state.loadedPeriods[normKey] = true;
        saveCachedPeriodPlan(normKey, merged);
      });
    }
    if (Array.isArray(data.transactions)) {
      state.transactions = data.transactions.map((tx) => ({
        id: String(tx.id || ''),
        period: normalizePeriodKey(tx.period) || state.selectedPeriod,
        week: ['W1', 'W2', 'W3', 'W4'].includes(tx.week) ? tx.week : 'W1',
        dateText: String(tx.dateText || ''),
        merchant: String(tx.merchant || ''),
        category: String(tx.category || ''),
        amount: Number(tx.amount) || 0,
        source: String(tx.source || '')
      }));
    }
  }

  function hydrateFromCacheOnBoot() {
    if (!state.apiUrl || !state.apiSecret) return false;
    const cached = loadSnapshotCache();
    if (!cached || !cached.data) return false;

    applySnapshot(cached.data);
    const t = new Date(cached.savedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    state.isLive = true;
    state.syncStatus = 'Önbellek · ' + t;
    return true;
  }

  function persistCurrentStateToCache() {
    if (!state.apiUrl || !state.apiSecret) return;
    const periodPlansCopy = {};
    Object.keys(PERIOD_PLANS).forEach((k) => {
      periodPlansCopy[k] = PERIOD_PLANS[k];
    });
    saveSnapshotCache({
      activePeriod: state.selectedPeriod,
      categories: state.categories.map((c) => ({
        id: c.id,
        name: c.name,
        ceiling: c.ceiling,
        weeklyLimit: c.weeklyLimit
      })),
      manualCash: state.manualCash,
      periodPlans: periodPlansCopy,
      transactions: state.transactions
    });
  }

  async function syncSnapshot(silent, resetToCurrentPeriod) {
    if (!state.apiUrl || !state.apiSecret) {
      state.isLive = false;
      state.syncStatus = 'Örnek Mod';
      renderApp();
      if (!silent) openModal('settings-modal');
      return;
    }

    // Kullanıcı "Güncelle / Canlı" butonuna bastıysa kilidi kaldırıp aktif döneme (Ara 2026) döner
    if (resetToCurrentPeriod) {
      state.userPickedPeriod = false;
      removeStorage(STORAGE_KEYS.USER_PERIOD_LOCKED);
      const currentCal = getDefaultPeriodByDate();
      state.selectedPeriod = currentCal;
      state.activeWeekCode = getActiveWeekFromDate().id;
      saveStorage(STORAGE_KEYS.PERIOD, currentCal);
    }

    const hadCache = Boolean(loadSnapshotCache());
    if (!hadCache || !silent) {
      state.syncStatus = hadCache ? 'Güncelleniyor...' : 'Bağlanıyor...';
      if (!hadCache) state.isLive = false;
      renderApp();
    }

    try {
      const reqPayload = resetToCurrentPeriod
        ? { _ts: Date.now() }
        : { selectedPeriod: state.selectedPeriod, _ts: Date.now() };
      const data = await api('snapshot', reqPayload);
      applySnapshot(data);
      persistCurrentStateToCache();
      const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      state.isLive = true;
      state.syncStatus = 'Canlı · ' + t;
      renderApp();
      if (!silent) showToast('Güncel veri alındı (' + state.transactions.length + ' işlem · ' + state.selectedPeriod + ')', false);
    } catch (err) {
      if (!hadCache) {
        state.isLive = false;
        state.syncStatus = 'Hata · ⚙';
      } else {
        state.syncStatus = 'Önbellek (Çevrimdışı)';
      }
      renderApp();
      if (!silent) showToast('Bağlantı hatası: ' + err.message, false);
    }
  }

  async function fetchPeriodPlanIfNeeded(periodKey) {
    const normKey = normalizePeriodKey(periodKey);
    if (!normKey || !PERIOD_PLANS[normKey]) return;
    if (!state.apiUrl || !state.apiSecret) return;
    if (state.loadedPeriods[normKey]) return;

    const cachedPlans = loadCachedPeriodPlans();
    if (cachedPlans[normKey]) {
      PERIOD_PLANS[normKey] = Object.assign({}, PERIOD_PLANS[normKey], cachedPlans[normKey]);
      state.loadedPeriods[normKey] = true;
      renderApp();
      return;
    }

    state.loadingPeriodKey = normKey;
    renderApp();

    try {
      const data = await api('get_period_plan', { period: normKey });
      if (data && typeof data === 'object') {
        const planPayload = data.periodPlans && data.periodPlans[normKey]
          ? data.periodPlans[normKey]
          : (data.plan || data);
        if (planPayload && typeof planPayload === 'object') {
          const merged = Object.assign({}, PERIOD_PLANS[normKey], planPayload);
          if (merged.income > 0 && merged.totalExpense > 0) {
            merged.totalExpenseShare = ((merged.totalExpense / merged.income) * 100).toFixed(1).replace('.', ',') + '%';
            if (merged.netDiff !== undefined) {
              merged.netDiffShare = ((merged.netDiff / merged.income) * 100).toFixed(1).replace('.', ',') + '%';
            }
          }
          PERIOD_PLANS[normKey] = merged;
          saveCachedPeriodPlan(normKey, merged);
        }
      }
      state.loadedPeriods[normKey] = true;
    } catch (_) {
    } finally {
      if (state.loadingPeriodKey === normKey) {
        state.loadingPeriodKey = null;
      }
      renderApp();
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

  function buildSmartStatusBanner(weekInfo, pace, periodKey) {
    const currentCalPeriod = getDefaultPeriodByDate();
    const currentCalWeek = getActiveWeekFromDate().id;
    const isCurrentWeek = periodKey === currentCalPeriod && weekInfo.id === currentCalWeek;
    const weekNum = weekInfo.id.replace('W', '');

    if (!isCurrentWeek) {
      if (pace.actualPct > 100) {
        return {
          icon: '⚠️',
          text: weekNum + '. Hafta tamamlandı · Tavan %' + (pace.actualPct - 100) + ' aşıldı',
          tone: 'danger'
        };
      }
      return {
        icon: '✅',
        text: weekNum + '. Hafta özeti · Bütçenin %' + pace.actualPct + "'i kullanıldı (" + formatTL(pace.remainingBudget, false) + ' arttı)',
        tone: 'good'
      };
    }

    const daysLeftAfterToday = Math.max(0, pace.totalDays - pace.elapsedDays);
    const dayInfo = daysLeftAfterToday === 0
      ? (weekNum + '. Haftanın son günü')
      : (weekNum + '. Hafta bitimine ' + daysLeftAfterToday + ' gün kaldı');

    if (pace.actualPct > 100) {
      return {
        icon: '🚨',
        text: dayInfo + ' · Haftalık tavan ' + formatTL(Math.abs(pace.remainingBudget), false) + ' aşıldı',
        tone: 'danger'
      };
    }
    if (pace.actualPct >= 85) {
      return {
        icon: '⚠️',
        text: dayInfo + ' · Tavanın %' + pace.actualPct + "'i doldu (Kalan: " + formatTL(pace.remainingBudget, false) + ')',
        tone: 'warn'
      };
    }
    if (pace.diffPct > 8) {
      return {
        icon: '⚡',
        text: dayInfo + ' · Harcama hızı planın %' + pace.diffPct + ' üzerinde',
        tone: 'warn'
      };
    }
    if (pace.diffPct <= -5) {
      return {
        icon: '🌿',
        text: dayInfo + ' · Hedef hızın %' + Math.abs(pace.diffPct) + ' altındasınız',
        tone: 'good'
      };
    }
    return {
      icon: '🎯',
      text: dayInfo + ' · Harcama hızı planla tam uyumlu',
      tone: 'normal'
    };
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function buildPeriodSelect(onlyCockpitWindow) {
    const wrap = createEl('div', 'period-select-wrap');
    const sel = createEl('select', 'period-select');
    sel.setAttribute('aria-label', 'Bütçe Dönemi Seçin');
    sel.dataset.action = 'change-period';

    const keys = onlyCockpitWindow ? getCockpitPeriodKeys() : Object.keys(PERIOD_PLANS);
    keys.forEach((key) => {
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
    if (!PERIOD_PLANS[state.selectedPeriod]) {
      state.selectedPeriod = getDefaultPeriodByDate();
    }
    const period = PERIOD_PLANS[state.selectedPeriod] || PERIOD_PLANS['Ara 2026'];
    const periodTx = state.transactions.filter((tx) => tx.period === state.selectedPeriod);
    const activeWeekInfo = WEEK_DEFINITIONS[state.activeWeekCode] || getActiveWeekFromDate();
    const isFirstHalf = activeWeekInfo.id === 'W1' || activeWeekInfo.id === 'W2';
    const halfLabel = isFirstHalf ? '1. Dönem (5–19): 21.500 TL' : '2. Dönem (20–4): 21.500 TL';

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
    hRight.appendChild(buildPeriodSelect(true));

    const gearBtn = createEl('button', 'gear-btn', '⚙️');
    gearBtn.type = 'button';
    gearBtn.dataset.action = 'open-settings';
    gearBtn.setAttribute('aria-label', 'Sheets Bağlantı Ayarları');
    hRight.appendChild(gearBtn);

    header.appendChild(hLeft);
    header.appendChild(hRight);
    frag.appendChild(header);

    let sumActiveWeekSpent = 0;
    let sumWeeklyLimits = 0;
    const categoryTotals = [];

    const cardsStack = createEl('div', 'card-stack');

    state.categories.forEach((cat) => {
      let activeWeekSpent = 0;
      let lastCatTx = null;
      const catWeekTxs = [];

      periodTx.forEach((tx) => {
        if (tx.category.toLowerCase() !== cat.name.toLowerCase()) return;
        if (tx.week === activeWeekInfo.id) {
          activeWeekSpent += (Number(tx.amount) || 0);
          catWeekTxs.push(tx);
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
      const isSingleCompleted = catWeekTxs.length === 1 && activeWeekSpent >= weeklyLimit;
      const hasExpandableDetails = catWeekTxs.length > 0 && !isSingleCompleted;
      const isExpanded = hasExpandableDetails && state.expandedCategoryName === cat.name;

      const card = createEl('div', 'spendee-card');
      card.dataset.catCard = cat.name;
      card.style.padding = '0';
      card.style.overflow = 'hidden';
      card.style.scrollMarginBottom = '105px';
      if (isExpanded) {
        card.style.borderColor = cat.colorHex;
      }

      const toggleBtn = createEl(hasExpandableDetails ? 'button' : 'div', '');
      if (hasExpandableDetails) {
        toggleBtn.type = 'button';
        toggleBtn.dataset.action = 'toggle-category-detail';
        toggleBtn.dataset.categoryName = cat.name;
        toggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
        toggleBtn.style.cssText = 'width:100%;background:transparent;border:none;padding:13px;text-align:left;cursor:pointer;touch-action:manipulation;display:block;';
      } else {
        toggleBtn.style.cssText = 'width:100%;padding:13px;display:block;';
      }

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
      const chevron = hasExpandableDetails ? (isExpanded ? ' ▾' : ' ›') : '';
      top.appendChild(createEl('span', 'cat-limit num', formatTL(weeklyLimit, false) + chevron));
      toggleBtn.appendChild(top);

      const mid = createEl('div', 'cat-card-mid');
      const remDiv = createEl('div', 'min-w-0');
      remDiv.appendChild(createEl('span', 'cat-mid-label', 'Haftalık Kalan'));
      remDiv.appendChild(createEl('p', 'cat-mid-val num truncate' + (weeklyRemaining < 0 ? ' text-rose' : ''), formatTL(weeklyRemaining, false)));

      const spDiv = createEl('div', 'min-w-0 metric-right');
      spDiv.appendChild(createEl('span', 'cat-mid-label', 'Harcanan (%' + pct + ')'));
      spDiv.appendChild(createEl('p', 'cat-mid-val num truncate text-rose', formatTL(activeWeekSpent, false)));

      mid.appendChild(remDiv);
      mid.appendChild(spDiv);
      toggleBtn.appendChild(mid);

      const pTrack = createEl('div', 'progress-track');
      const pFill = createEl('div', 'progress-fill');
      pFill.style.width = pct + '%';
      pFill.style.backgroundColor = ratio > 1 ? '#F43F5E' : (ratio >= 0.8 ? '#F59E0B' : cat.colorHex);
      pTrack.appendChild(pFill);
      toggleBtn.appendChild(pTrack);

      card.appendChild(toggleBtn);

      if (isExpanded && hasExpandableDetails) {
        const drawer = createEl('div', '');
        drawer.style.cssText = 'background:#F8FAFC;border-top:1px solid #E2E8F0;padding:10px 13px 12px;';

        const dHead = createEl('div', '');
        dHead.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11px;font-weight:700;color:#475569;';
        dHead.appendChild(createEl('span', '', activeWeekInfo.shortLabel + ' Harcamaları (' + catWeekTxs.length + ')'));
        drawer.appendChild(dHead);

        catWeekTxs.forEach((tx) => {
          const rowBtn = createEl('button', 'tx-row');
          rowBtn.type = 'button';
          rowBtn.style.padding = '8px 0';
          rowBtn.dataset.action = 'open-edit-tx';
          rowBtn.dataset.txId = tx.id;

          const rLeft = createEl('div', 'min-w-0');
          rLeft.appendChild(createEl('p', 'tx-merchant truncate', tx.merchant));
          rLeft.appendChild(createEl('p', 'tx-meta truncate', tx.dateText + ' · ' + tx.source));

          const rRight = createEl('div', 'tx-right');
          rRight.appendChild(createEl('p', 'tx-amount num', '-' + formatTL(tx.amount, true)));
          rRight.appendChild(createEl('span', 'tx-edit-hint', 'Düzenle'));

          rowBtn.appendChild(rLeft);
          rowBtn.appendChild(rRight);
          drawer.appendChild(rowBtn);
        });

        card.appendChild(drawer);
      }

      cardsStack.appendChild(card);
    });

    const totalWeeklyLimit = sumWeeklyLimits > 0 ? sumWeeklyLimits : 10750;
    const pace = computePaceMetrics(activeWeekInfo.id, sumActiveWeekSpent, totalWeeklyLimit);
    const totalSpentPct = Math.min(100, Math.round((sumActiveWeekSpent / totalWeeklyLimit) * 100));

    const hero = createEl('section', 'hero-card');

    const smartInfo = buildSmartStatusBanner(activeWeekInfo, pace, state.selectedPeriod);
    const smartStrip = createEl('div', 'smart-status-strip');
    smartStrip.style.cssText = 'display:flex;align-items:center;gap:6px;padding:7px 10px;margin-bottom:10px;border-radius:10px;font-size:11.5px;font-weight:600;line-height:1.35;';
    if (smartInfo.tone === 'danger') {
      smartStrip.style.backgroundColor = 'rgba(244, 63, 94, 0.22)';
      smartStrip.style.border = '1px solid rgba(251, 113, 133, 0.45)';
      smartStrip.style.color = '#FFE4E6';
    } else if (smartInfo.tone === 'warn') {
      smartStrip.style.backgroundColor = 'rgba(245, 158, 11, 0.22)';
      smartStrip.style.border = '1px solid rgba(251, 191, 36, 0.45)';
      smartStrip.style.color = '#FEF3C7';
    } else if (smartInfo.tone === 'good') {
      smartStrip.style.backgroundColor = 'rgba(16, 185, 129, 0.22)';
      smartStrip.style.border = '1px solid rgba(52, 211, 153, 0.4)';
      smartStrip.style.color = '#D1FAE5';
    } else {
      smartStrip.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      smartStrip.style.border = '1px solid rgba(255, 255, 255, 0.16)';
      smartStrip.style.color = '#E2E8F0';
    }
    smartStrip.appendChild(createEl('span', '', smartInfo.icon));
    smartStrip.appendChild(createEl('span', 'truncate', smartInfo.text));
    hero.appendChild(smartStrip);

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

    const pills = createEl('div', 'week-pills');
    ['W1', 'W2', 'W3', 'W4'].forEach((wKey, idx) => {
      const btn = createEl('button', 'week-pill' + (wKey === activeWeekInfo.id ? ' active' : ''), (idx + 1) + '. Hafta');
      btn.type = 'button';
      btn.dataset.action = 'select-week';
      btn.dataset.week = wKey;
      pills.appendChild(btn);
    });
    hero.appendChild(pills);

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
    const activeCatFilter = state.defterCategoryFilter || 'ALL';
    const filtered = periodTx.filter((tx) => {
      const catMatch = activeCatFilter === 'ALL' || tx.category.toLowerCase() === activeCatFilter.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return tx.merchant.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q);
    });

    const header = createEl('header', 'defter-header');
    const hLeft = createEl('div', '');
    hLeft.appendChild(createEl('h1', 'page-title', 'Günlük Defter'));
    hLeft.appendChild(createEl('p', 'page-sub', 'Genel hesap özeti ve harcama kayıtları'));
    header.appendChild(hLeft);
    header.appendChild(createEl('span', 'count-pill num', filtered.length + ' Kayıt'));
    frag.appendChild(header);

    const sumBox = createEl('section', 'summary-box');
    const sumHead = createEl('div', 'summary-head');
    sumHead.appendChild(createEl('h2', 'summary-head-title', 'Genel Hesap Özeti'));
    sumHead.appendChild(createEl('span', 'summary-period-badge', state.selectedPeriod));
    sumBox.appendChild(sumHead);

    const cashRow = createEl('div', 'summary-row');
    cashRow.appendChild(createEl('span', 'form-label', 'Hesaptaki Gerçek Para'));
    cashRow.appendChild(createEl('span', 'cat-mid-val num', formatTL(state.manualCash, true)));
    sumBox.appendChild(cashRow);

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

    const search = createEl('input', 'search-input');
    search.type = 'search';
    search.value = state.searchQuery;
    search.placeholder = 'İş yeri veya not ara...';
    search.dataset.action = 'search-defter';
    frag.appendChild(search);

    const chipsBar = createEl('div', '');
    chipsBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px;width:100%;max-width:100%;box-sizing:border-box;';

    const allChip = createEl('button', '', 'Tümü (' + periodTx.length + ')');
    allChip.type = 'button';
    allChip.dataset.action = 'set-defter-cat-filter';
    allChip.dataset.categoryName = 'ALL';
    const isAllActive = activeCatFilter === 'ALL';
    allChip.style.cssText = 'border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;max-width:100%;border:1px solid ' + (isAllActive ? '#047857' : '#CBD5E1') + ';background:' + (isAllActive ? '#047857' : '#FFFFFF') + ';color:' + (isAllActive ? '#FFFFFF' : '#334155') + ';';
    chipsBar.appendChild(allChip);

    state.categories.forEach((cat) => {
      const catCount = periodTx.filter((t) => t.category.toLowerCase() === cat.name.toLowerCase()).length;
      const isSelected = activeCatFilter.toLowerCase() === cat.name.toLowerCase();
      const chip = createEl('button', '', cat.emoji + ' ' + (cat.shortName || cat.name) + ' (' + catCount + ')');
      chip.type = 'button';
      chip.dataset.action = 'set-defter-cat-filter';
      chip.dataset.categoryName = cat.name;
      chip.style.cssText = 'border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:1px solid ' + (isSelected ? cat.colorHex : '#CBD5E1') + ';background:' + (isSelected ? cat.colorHex : '#FFFFFF') + ';color:' + (isSelected ? '#FFFFFF' : '#334155') + ';';
      chipsBar.appendChild(chip);
    });
    frag.appendChild(chipsBar);

    if (filtered.length === 0) {
      const emptyCard = createEl('section', 'tx-list-card');
      emptyCard.appendChild(createEl('p', 'page-sub', 'Bu filtreye uygun harcama kaydı bulunamadı.'));
      frag.appendChild(emptyCard);
      return frag;
    }

    const groupsMap = {};
    filtered.forEach((tx) => {
      const key = tx.category || 'Diğer';
      if (!groupsMap[key]) groupsMap[key] = [];
      groupsMap[key].push(tx);
    });

    const orderedCatNames = state.categories.map((c) => c.name);
    Object.keys(groupsMap).forEach((k) => {
      if (!orderedCatNames.includes(k)) orderedCatNames.push(k);
    });

    orderedCatNames.forEach((catName) => {
      const items = groupsMap[catName];
      if (!items || items.length === 0) return;

      const meta = getCategoryMeta(catName);
      const groupTotal = items.reduce((s, t) => s + (Number(t.amount) || 0), 0);

      const groupCard = createEl('section', 'tx-list-card');
      groupCard.style.paddingTop = '10px';
      groupCard.style.paddingBottom = '6px';

      const gHead = createEl('div', '');
      gHead.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;margin-bottom:4px;border-bottom:1px solid #E2E8F0;';

      const gLeft = createEl('div', 'cat-card-left');
      gLeft.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:0;flex:1;';
      const gBadge = createEl('span', 'mini-badge', meta.emoji);
      gBadge.style.backgroundColor = meta.colorHex;
      gLeft.appendChild(gBadge);
      const gTitle = createEl('span', 'cat-name truncate', meta.shortName || meta.name);
      gTitle.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;';
      gLeft.appendChild(gTitle);

      const gRight = createEl('span', 'cat-limit num', formatTL(groupTotal, true));
      gRight.style.flexShrink = '0';
      gHead.appendChild(gLeft);
      gHead.appendChild(gRight);
      groupCard.appendChild(gHead);

      items.forEach((tx) => {
        const btn = createEl('button', 'tx-row');
        btn.type = 'button';
        btn.dataset.action = 'open-edit-tx';
        btn.dataset.txId = tx.id;

        const info = createEl('div', 'min-w-0');
        info.appendChild(createEl('p', 'tx-merchant truncate', tx.merchant));
        info.appendChild(createEl('p', 'tx-meta truncate', tx.week + ' · ' + tx.dateText + ' · ' + tx.source));

        const right = createEl('div', 'tx-right');
        right.appendChild(createEl('p', 'tx-amount num', '-' + formatTL(tx.amount, true)));
        right.appendChild(createEl('span', 'tx-edit-hint', 'Değiştir'));

        btn.appendChild(info);
        btn.appendChild(right);
        groupCard.appendChild(btn);
      });

      frag.appendChild(groupCard);
    });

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

    const header = createEl('header', '');
    const topRow = createEl('div', 'top-header');
    const hLeft = createEl('div', 'min-w-0');
    hLeft.appendChild(createEl('h1', 'page-title', period.fullMonthTitle || period.label));
    const subText = (state.loadingPeriodKey === state.selectedPeriod)
      ? (period.label + ' dönemi sunucudan yükleniyor...')
      : (period.stageNote || period.rangeText);
    hLeft.appendChild(createEl('p', 'page-sub truncate', subText));
    topRow.appendChild(hLeft);
    topRow.appendChild(buildPeriodSelect(false));
    header.appendChild(topRow);

    const goalBox = createEl('div', 'goal-banner');
    const gTop = createEl('div', 'goal-banner-top');
    gTop.appendChild(createEl('span', 'tx-merchant', '🎯 Mayıs 2027 Borçsuz Hedefi'));
    gTop.appendChild(createEl('span', 'section-meta num', '%' + debtFreePct + ' Tamamlandı'));
    goalBox.appendChild(gTop);

    const gTrack = createEl('div', 'progress-track');
    const gFill = createEl('div', 'progress-fill');
    gFill.style.width = debtFreePct + '%';
    gFill.style.background = 'linear-gradient(90deg, #047857, #10B981)';
    gTrack.appendChild(gFill);
    goalBox.appendChild(gTrack);

    const gFoot = createEl('div', 'goal-banner-foot');
    gFoot.appendChild(createEl('span', '', 'Başlangıç: 120.953 TL'));
    gFoot.appendChild(createEl('span', '', 'Hedef Kapanış: ' + formatTL(currentDebt, false)));
    goalBox.appendChild(gFoot);
    header.appendChild(goalBox);
    frag.appendChild(header);

    const incCard = createEl('div', 'spendee-card');
    incCard.style.marginTop = '12px';
    incCard.style.marginLeft = '16px';
    incCard.style.marginRight = '16px';
    const incHead = createEl('div', 'cat-card-top');
    incHead.appendChild(createEl('span', 'section-kicker', 'Aylık Toplam Gelir'));
    incHead.appendChild(createEl('span', 'cat-sub truncate', period.incomeDetail || ''));
    incCard.appendChild(incHead);
    const incVal = createEl('p', 'hero-amount num', formatTL(period.income, true));
    incVal.style.color = '#020617';
    incVal.style.margin = '4px 0 0';
    incCard.appendChild(incVal);
    frag.appendChild(incCard);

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

    const g2 = createEl('div', 'grid-2');
    const isDebtFree = currentDebt === 0;
    const cumulativeSavings = isDebtFree ? computeCumulativeSavingsForPeriod(state.selectedPeriod) : 0;

    const diffCard = createEl('div', 'emerald-tint-card');
    diffCard.appendChild(createEl('span', 'summary-head-title', isDebtFree ? 'Birikime Aktarılan Fark' : 'Borcu Azaltan Fark'));
    diffCard.appendChild(createEl('p', 'cat-mid-val num text-emerald', formatTL(period.netDiff || 0, true)));
    diffCard.appendChild(
      createEl(
        'p',
        'cat-sub',
        isDebtFree ? 'Birikim Fonuna Aktarılan Net Fazla' : (period.netDiffDetail || '')
      )
    );

    const debtCard = createEl('div', 'spendee-card');
    debtCard.appendChild(createEl('span', 'section-kicker', isDebtFree ? 'Kümülatif Birikim' : 'Hedef Kapanış Borcu'));
    const debtMainVal = createEl(
      'p',
      'cat-mid-val num' + (isDebtFree && cumulativeSavings > 0 ? ' text-emerald' : ''),
      formatTL(isDebtFree && cumulativeSavings > 0 ? cumulativeSavings : period.closingDebt, true)
    );
    debtCard.appendChild(debtMainVal);
    debtCard.appendChild(createEl('p', 'cat-sub', period.openingDebtDetail || ''));

    g2.appendChild(diffCard);
    g2.appendChild(debtCard);
    frag.appendChild(g2);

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
    nbL.appendChild(
      createEl('p', 'modal-title', isDebtFree ? 'BİRİKİME AKTARILAN NET FARK' : 'BORCU AZALTAN NET FARK')
    ).style.color = '#FFFFFF';
    nbL.appendChild(
      createEl(
        'p',
        'tx-meta',
        isDebtFree
          ? ('Birikim Fonuna Aktarılan' + (cumulativeSavings > 0 ? (' · Kümülatif: ' + formatTL(cumulativeSavings, false)) : ''))
          : 'Avans Borcuna Aktarılan'
      )
    ).style.color = '#A7F3D0';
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
    await syncSnapshot(false, true);
  }

  function handleForgetSettings() {
    state.apiUrl = '';
    state.apiSecret = '';
    state.isLive = false;
    state.syncStatus = 'Örnek Mod';
    state.categories = DEMO_CATEGORIES.slice();
    state.transactions = DEMO_TRANSACTIONS.slice();
    state.manualCash = 1000.00;
    state.userPickedPeriod = false;
    removeStorage(STORAGE_KEYS.URL);
    removeStorage(STORAGE_KEYS.SECRET);
    removeStorage(STORAGE_KEYS.USER_PERIOD_LOCKED);
    removeStorage(STORAGE_KEYS.SNAPSHOT_CACHE);
    removeStorage(STORAGE_KEYS.PERIOD_PLANS_CACHE);
    state.loadedPeriods = {};

    const urlInp = document.getElementById('settings-url');
    const secInp = document.getElementById('settings-secret');
    if (urlInp) urlInp.value = '';
    if (secInp) secInp.value = '';

    closeModal('settings-modal');
    renderApp();
    showToast('Bağlantı bilgileri silindi.', false);
  }

  function setupSmartExpenseInputs() {
    const amtInp = document.getElementById('add-amount');
    const merchInp = document.getElementById('add-merchant');

    if (amtInp) {
      amtInp.setAttribute('inputmode', 'decimal');
      amtInp.setAttribute('enterkeyhint', 'next');
      amtInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (merchInp) merchInp.focus();
        }
      });
    }

    if (merchInp) {
      merchInp.setAttribute('enterkeyhint', 'done');
      merchInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSubmitExpense();
        }
      });
    }
  }

  async function handleSubmitExpense() {
    if (state.isSubmitting) return;

    const amtInp = document.getElementById('add-amount');
    const weekSel = document.getElementById('add-week');
    const merchInp = document.getElementById('add-merchant');

    const amount = amtInp ? parseFloat(amtInp.value) : 0;
    const week = weekSel ? weekSel.value : state.activeWeekCode;
    const merchant = merchInp ? merchInp.value.trim().toUpperCase() : '';
    const category = state.selectedAddCategory;

    if (!amount || amount <= 0 || amount > 100000) {
      showToast('Tutar 0 ile 100.000 TL arasında olmalıdır.', false);
      if (amtInp) amtInp.focus();
      return;
    }
    if (!merchant) {
      showToast('Lütfen iş yeri veya not girin.', false);
      if (merchInp) merchInp.focus();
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

    state.isSubmitting = true;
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
        period: normalizePeriodKey(res.period) || state.selectedPeriod,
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
      persistCurrentStateToCache();
      renderApp();
      showToast(formatTL(amount, true) + ' bakiyeden düşüldü', true);
    } catch (err) {
      showToast(err.message, false);
    } finally {
      state.isSubmitting = false;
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
      persistCurrentStateToCache();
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
      persistCurrentStateToCache();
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
      persistCurrentStateToCache();
      renderApp();
      showToast('Son işlem geri alındı (+' + formatTL(removed.amount, true) + ')', false);
    } catch (err) {
      showToast(err.message, false);
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    if (action === 'switch-tab') {
      state.activeTab = target.dataset.tab || 'cuzdan';
      saveStorage(STORAGE_KEYS.TAB, state.activeTab);
      renderApp();
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      if (state.activeTab === 'plan') {
        fetchPeriodPlanIfNeeded(state.selectedPeriod);
      }
    } else if (action === 'toggle-category-detail') {
      const catName = target.dataset.categoryName || '';
      const willOpen = state.expandedCategoryName !== catName;
      state.expandedCategoryName = willOpen ? catName : null;
      renderApp();
      if (willOpen) {
        requestAnimationFrame(() => {
          const cardEl = Array.from(document.querySelectorAll('[data-cat-card]')).find(
            (el) => el.dataset.catCard === catName
          );
          if (cardEl) {
            cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      }
    } else if (action === 'set-defter-cat-filter') {
      state.defterCategoryFilter = target.dataset.categoryName || 'ALL';
      renderApp();
    } else if (action === 'select-week') {
      state.activeWeekCode = target.dataset.week || 'W1';
      renderApp();
    } else if (action === 'sync-now') {
      syncSnapshot(false, true);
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
      if (amtInp) {
        requestAnimationFrame(() => amtInp.focus());
      }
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
      const merchInp = document.getElementById('add-merchant');
      if (merchInp && !merchInp.value.trim()) merchInp.focus();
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
      const chosen = normalizePeriodKey(target.value) || target.value;
      state.userPickedPeriod = true;
      state.selectedPeriod = chosen;
      saveStorage(STORAGE_KEYS.PERIOD, state.selectedPeriod);
      saveStorage(STORAGE_KEYS.USER_PERIOD_LOCKED, '1');
      const currentCalendarPeriod = getDefaultPeriodByDate();
      state.activeWeekCode = (chosen === currentCalendarPeriod)
        ? getActiveWeekFromDate().id
        : 'W1';
      renderApp();
      if (state.apiUrl && state.apiSecret) {
        syncSnapshot(true, false);
      }
      if (state.activeTab === 'plan') {
        fetchPeriodPlanIfNeeded(state.selectedPeriod);
      }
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
      navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
    }
    setupSmartExpenseInputs();
    hydrateFromCacheOnBoot();
    hydratePeriodPlansFromCache();
    renderApp();
    if (state.apiUrl && state.apiSecret) {
      // Açılışta her zaman güncel aktif döneme (Ara 2026) hizalanır
      syncSnapshot(true, true);
    }
  });
})();
