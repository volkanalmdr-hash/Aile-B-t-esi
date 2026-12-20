// Code.gs v2.8 · 20.12.2026
/**
- Aile Bütçesi — Zero-Trust Tek Giriş Noktalı (doPost) Web App & MacroDroid Sunucusu (v2.8)
- Güvenlik Anahtarı: Proje Ayarları > Komut Dosyası Özellikleri > WEBHOOK_SECRET
 */

const SHEETS = {
  DEFTER: 'Günlük Defter',
  HEDEF: 'Aylık Hedef Kağıdı',
  PLAN: 'Nakit Akışı Planı',
  CUZDAN: 'Cüzdan',
  SILINENLER: 'Silinenler',
  LOG: 'Sistem Kayıtları'
};

const MAX_FAILED_ATTEMPTS = 10;
const FAIL_WINDOW_SECONDS = 600;
const LOCKOUT_SECONDS = 900;
const MAX_TEXT_LENGTH = 120;

const ALLOWED_ACTIONS = [
  'snapshot',
  'get_period_plan',
  'add_expense',
  'record_fixed_payment',
  'update_category',
  'update_expense',
  'delete_expense',
  'restore_expense'
];

function doGet(e) {
  if (e && e.queryString) {
    return jsonResponse_({ ok: false, error: 'URL parametresi kullanılamaz.' });
  }
  return jsonResponse_({ ok: false, error: 'GET yöntemi desteklenmiyor.' });
}

function doPost(e) {
  try {
    if (e && e.queryString) {
      return jsonResponse_({ ok: false, error: 'URL parametresi kullanılamaz.' });
    }

    if (isBruteForceLocked_()) {
      return jsonResponse_({ ok: false, error: 'Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin.' });
    }

    const rawBody = (e && e.postData && typeof e.postData.contents === 'string')
      ? e.postData.contents
      : '';
    if (!rawBody || rawBody.length > 32768) {
      return jsonResponse_({ ok: false, error: 'Geçersiz istek gövdesi.' });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (_) {
      return jsonResponse_({ ok: false, error: 'JSON biçimi geçersiz.' });
    }

    if (!payload || typeof payload !== 'object') {
      return jsonResponse_({ ok: false, error: 'Geçersiz veri yapısı.' });
    }

    const providedSecret = typeof payload.sifre === 'string' ? payload.sifre : '';
    if (!verifySecretConstantTime_(providedSecret)) {
      recordFailedAttempt_();
      return jsonResponse_({ ok: false, error: 'Yetkisiz erişim.' });
    }

    clearFailedAttempts_();

    const action = typeof payload.action === 'string' ? payload.action.trim() : '';
    if (ALLOWED_ACTIONS.indexOf(action) === -1) {
      return jsonResponse_({ ok: false, error: 'Desteklenmeyen işlem.' });
    }

    if (action === 'snapshot') {
      return jsonResponse_({ ok: true, data: getBudgetSnapshot_(payload) });
    }

    if (action === 'get_period_plan') {
      return jsonResponse_({ ok: true, data: handleGetPeriodPlan_(payload) });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) {
      return jsonResponse_({ ok: false, error: 'Sunucu meşgul, lütfen tekrar deneyin.' });
    }

    try {
      let resultData = null;
      if (action === 'add_expense') {
        resultData = handleAddExpense_(payload);
      } else if (action === 'record_fixed_payment') {
        resultData = handleRecordFixedPayment_(payload);
      } else if (action === 'update_category') {
        resultData = handleUpdateCategory_(payload);
      } else if (action === 'update_expense') {
        resultData = handleUpdateExpense_(payload);
      } else if (action === 'delete_expense') {
        resultData = handleDeleteExpense_(payload);
      } else if (action === 'restore_expense') {
        resultData = handleRestoreExpense_(payload);
      }
      return jsonResponse_({ ok: true, data: resultData });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    const safeMsg = (err && err.isPublic) ? err.message : 'Sunucu işlemi gerçekleştirilemedi.';
    return jsonResponse_({ ok: false, error: safeMsg });
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function publicError_(msg) {
  const e = new Error(msg);
  e.isPublic = true;
  return e;
}

function verifySecretConstantTime_(provided) {
  const configured = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
  if (!configured || typeof configured !== 'string' || configured.trim().length < 6) {
    return false;
  }
  if (!provided || typeof provided !== 'string') {
    return false;
  }

  const hashA = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, configured, Utilities.Charset.UTF_8);
  const hashB = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, provided, Utilities.Charset.UTF_8);

  if (hashA.length !== hashB.length) return false;
  let diff = 0;
  for (let i = 0; i < hashA.length; i++) {
    diff |= (hashA[i] ^ hashB[i]);
  }
  return diff === 0;
}

function isBruteForceLocked_() {
  const cache = CacheService.getScriptCache();
  return cache.get('ab_bf_lock') === '1';
}

function recordFailedAttempt_() {
  const cache = CacheService.getScriptCache();
  const current = parseInt(cache.get('ab_bf_count') || '0', 10) + 1;
  if (current >= MAX_FAILED_ATTEMPTS) {
    cache.put('ab_bf_lock', '1', LOCKOUT_SECONDS);
    cache.remove('ab_bf_count');
    logSafeEvent_('GÜVENLİK_KİLİT', 0, '10 hatalı anahtar denemesi');
  } else {
    cache.put('ab_bf_count', String(current), FAIL_WINDOW_SECONDS);
  }
}

function clearFailedAttempts_() {
  const cache = CacheService.getScriptCache();
  cache.remove('ab_bf_count');
}

function sanitizeCell_(val, maxLen) {
  const limit = maxLen || MAX_TEXT_LENGTH;
  let s = String(val === null || val === undefined ? '' : val)
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  while (s.length > 0 && ['=', '+', '-', '@'].indexOf(s.charAt(0)) !== -1) {
    s = s.slice(1).trim();
  }
  if (s.length > limit) {
    s = s.slice(0, limit);
  }
  return s;
}

function normalizeTrLower_(val) {
  return String(val || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function logSafeEvent_(eventType, amount, merchantName) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEETS.LOG);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.LOG);
      sheet.getRange('A4:D4').setValues([['Zaman', 'Olay Türü', 'Tutar (TL)', 'İş Yeri / Ayrıntı']]);
      sheet.getRange('A4:D4').setFontWeight('bold');
    }
    const ts = Utilities.formatDate(new Date(), 'Europe/Istanbul', 'dd.MM.yyyy HH:mm:ss');
    const safeType = sanitizeCell_(eventType, 40);
    const safeAmount = isNaN(Number(amount)) ? 0 : Math.round(Number(amount) * 100) / 100;
    const safeMerchant = sanitizeCell_(merchantName, 80);
    sheet.appendRow([ts, safeType, safeAmount, safeMerchant]);
  } catch (_) {}
}

function readFlexCeilingFromHedef_(ss) {
  try {
    const hedef = ss.getSheetByName(SHEETS.HEDEF);
    if (!hedef) return 43000;
    const lastRow = Math.min(hedef.getLastRow(), 65);
    const grid = hedef.getRange(1, 1, lastRow, 6).getValues();
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const low = normalizeTrLower_(grid[r][c]);
        if (low.indexOf('esnek harcama') !== -1 || low.indexOf('esnek bütçe') !== -1) {
          for (let k = c + 1; k < grid[r].length; k++) {
            const n = parseTrNumber_(grid[r][k]);
            if (n >= 5000 && n <= 500000) return Math.round(n * 100) / 100;
          }
        }
      }
    }
  } catch (_) {}
  return 43000;
}

function readRealCashFromCuzdan_(ss, targetPeriod) {
  try {
    const cuzdan = ss.getSheetByName(SHEETS.CUZDAN);
    if (!cuzdan) return 0;

    const labelE5 = normalizeTrLower_(cuzdan.getRange('E5').getValue());
    if (labelE5.indexOf('gerçek para') !== -1 || labelE5.indexOf('kalan esnek') !== -1) {
      const rawE6 = cuzdan.getRange('E6').getValue();
      const parsedE6 = parseTrNumber_(rawE6);
      if (rawE6 !== '' && rawE6 !== null && !isNaN(parsedE6)) {
        return Math.round(parsedE6 * 100) / 100;
      }
    }

    const targetLabels = [
      'hesaptaki gerçek para',
      'kalan esnek bakiye',
      'anlık kalan esnek',
      'anlık kalan para'
    ];
    const grid = cuzdan.getRange('A1:H42').getValues();

    for (let t = 0; t < targetLabels.length; t++) {
      const needle = targetLabels[t];
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const txt = normalizeTrLower_(grid[r][c]);
          if (txt.indexOf(needle) !== -1) {
            for (let k = c + 1; k < grid[r].length; k++) {
              if (typeof grid[r][k] === 'number' && !isNaN(grid[r][k])) {
                return Math.round(grid[r][k] * 100) / 100;
              }
            }
            if (r + 1 < grid.length && typeof grid[r + 1][c] === 'number' && !isNaN(grid[r + 1][c])) {
              return Math.round(grid[r + 1][c] * 100) / 100;
            }
          }
        }
      }
    }

    const defter = ss.getSheetByName(SHEETS.DEFTER);
    if (defter) {
      const activePeriod = targetPeriod && isValidPeriodLabel_(targetPeriod)
        ? targetPeriod
        : computePeriodFromDate_(new Date());
      const cols = detectDefterColumns_(defter);
      const startRow = cols.headerRow + 1;
      const lastRow = defter.getLastRow();
      const flexCeiling = readFlexCeilingFromHedef_(ss);
      if (lastRow >= startRow) {
        const vals = defter.getRange(startRow, 1, lastRow - startRow + 1, cols.maxCol).getValues();
        let spent = 0;
        for (let i = 0; i < vals.length; i++) {
          const pCell = normalizePeriodCell_(vals[i][cols.periodCol - 1], parseFlexibleDate_(vals[i][cols.dateCol - 1]));
          const catCell = normalizeTrLower_(vals[i][cols.categoryCol - 1]);
          const srcCell = normalizeTrLower_(vals[i][cols.sourceCol - 1]);
          if (pCell === activePeriod && catCell !== 'sabit giderler' && srcCell !== 'sabit ödeme') {
            spent += parseTrNumber_(vals[i][cols.amountCol - 1]);
          }
        }
        return Math.round((flexCeiling - spent) * 100) / 100;
      }
    }
    return 0;
  } catch (_) {
    return 0;
  }
}

function computeDupDigest_(merchant, amount) {
  const raw = normalizeTrLower_(merchant) + '|' + Number(amount).toFixed(2);
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('').slice(0, 32);
}

function handleAddExpense_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.DEFTER);
  if (!sheet) throw publicError_('Günlük Defter sayfası bulunamadı.');

  const cols = detectDefterColumns_(sheet);
  let amount = 0;
  let merchant = '';
  let category = '';
  let source = sanitizeCell_(payload.source || 'Mobil Kokpit', 32);
  let isFromNotification = false;

  if (typeof payload.metin === 'string' && payload.metin.trim().length > 0) {
    isFromNotification = true;
    const rawText = payload.metin.trim();
    if (rawText === '{notification}') {
      logSafeEvent_('ATLANDI', 0, 'Boş bildirim şablonu');
      return { ignored: true };
    }
    if (isPromotionalNotification_(rawText)) {
      logSafeEvent_('ATLANDI', 0, '0056 dışı / Kampanya: ' + rawText.slice(0, 55));
      return { ignored: true };
    }
    if (isIncomingOrTransferNotification_(rawText)) {
      logSafeEvent_('ATLANDI', 0, 'Transfer/İade/Bilgi: ' + rawText.slice(0, 55));
      return { ignored: true };
    }
    const parsed = parseBankNotification_(rawText);
    if (!parsed || parsed.amount <= 0) {
      logSafeEvent_('ATLANDI', 0, 'Tutar/İşlem ayrıştırılamadı: ' + rawText.slice(0, 45));
      return { ignored: true };
    }
    amount = parsed.amount;
    merchant = sanitizeCell_(parsed.merchant || 'BANKA HARCAMASI', 80).toUpperCase();
    source = 'Otomatik';
  } else {
    amount = parseTrNumber_(payload.amount);
    merchant = sanitizeCell_(payload.merchant, 80).toUpperCase();
    category = sanitizeCell_(payload.category, 60);
  }

  if (isNaN(amount) || amount <= 0 || amount > 150000) {
    throw publicError_('Tutar 0 ile 150.000 TL arasında olmalıdır.');
  }
  if (!merchant) {
    throw publicError_('İş yeri adı boş olamaz.');
  }

  if (isFromNotification || normalizeTrLower_(source) === 'otomatik') {
    const dupCache = CacheService.getScriptCache();
    const dupKey = 'ab_dup_' + computeDupDigest_(merchant, amount);
    if (dupCache.get(dupKey) === '1') {
      logSafeEvent_('ATLANDI', amount, 'Mükerrer: ' + merchant);
      return { ignored: true, duplicate: true };
    }
    dupCache.put(dupKey, '1', 60);
  }

  const isFixedPayment = normalizeTrLower_(source) === 'sabit ödeme' || normalizeTrLower_(category) === 'sabit giderler';
  const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);
  const validCategories = readCategoriesFromHedef_(hedefSheet);
  const resolvedCategory = isFixedPayment
    ? 'Sabit Giderler'
    : resolveValidCategory_(category, merchant, validCategories, sheet, cols);

  const now = new Date();
  const dateStr = Utilities.formatDate(now, 'Europe/Istanbul', 'dd.MM.yyyy HH:mm:ss');
  const periodStr = normalizePeriodCell_(payload.period, now);
  const weekStr = ['W1', 'W2', 'W3', 'W4'].indexOf(String(payload.week || '').trim()) !== -1
    ? String(payload.week).trim()
    : computeWeekFromDate_(now);

  const uuid = Utilities.getUuid();
  const insertRow = findNextDefterRow_(sheet, cols);

  const rowValues = new Array(cols.maxCol).fill('');
  rowValues[cols.dateCol - 1] = dateStr;
  rowValues[cols.amountCol - 1] = Math.round(amount * 100) / 100;
  rowValues[cols.merchantCol - 1] = merchant;
  rowValues[cols.categoryCol - 1] = resolvedCategory;
  rowValues[cols.sourceCol - 1] = source;
  rowValues[cols.periodCol - 1] = periodStr;
  rowValues[cols.weekCol - 1] = weekStr;
  rowValues[cols.idCol - 1] = uuid;

  sheet.getRange(insertRow, 1, 1, cols.maxCol).setValues([rowValues]);
  sheet.getRange(insertRow, cols.periodCol).setNumberFormat('@');

  SpreadsheetApp.flush();
  const nextCash = readRealCashFromCuzdan_(ss, periodStr);
  logSafeEvent_(isFixedPayment ? 'SABİT_ÖDEME' : 'EKLENDİ', amount, merchant);

  return {
    id: uuid,
    amount: Math.round(amount * 100) / 100,
    merchant: merchant,
    category: resolvedCategory,
    period: periodStr,
    week: weekStr,
    manualCash: nextCash
  };
}

function handleUpdateCategory_(payload) {
  const txId = sanitizeCell_(payload.id, 64);
  const rawCat = sanitizeCell_(payload.newCategory || payload.category, 60);
  if (!txId) throw publicError_('Kayıt kimliği (ID) gerekli.');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.DEFTER);
  if (!sheet) throw publicError_('Günlük Defter sayfası bulunamadı.');

  const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);
  const validCategories = readCategoriesFromHedef_(hedefSheet);
  const matchedCat = normalizeTrLower_(rawCat) === 'sabit giderler'
    ? { name: 'Sabit Giderler' }
    : validCategories.find((c) => normalizeTrLower_(c.name) === normalizeTrLower_(rawCat));
  if (!matchedCat) {
    throw publicError_('Geçersiz kategori seçimi.');
  }

  const cols = detectDefterColumns_(sheet);
  const rowIndex = findRowByUuid_(sheet, cols, txId);
  if (rowIndex === -1) {
    throw publicError_('Kayıt bulunamadı.');
  }

  sheet.getRange(rowIndex, cols.categoryCol).setValue(matchedCat.name);
  const merchant = sanitizeCell_(payload.merchant || sheet.getRange(rowIndex, cols.merchantCol).getValue(), 80);

  if (payload.learnRule === true && merchant) {
    applyCategoryToMerchantHistory_(sheet, cols, merchant, matchedCat.name);
  }

  SpreadsheetApp.flush();
  logSafeEvent_('GÜNCELLENDİ', 0, merchant + ' -> ' + matchedCat.name);

  return { id: txId, category: matchedCat.name };
}

function handleUpdateExpense_(payload) {
  const txId = sanitizeCell_(payload.id, 64);
  if (!txId) throw publicError_('Kayıt kimliği (ID) gerekli.');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.DEFTER);
  if (!sheet) throw publicError_('Günlük Defter sayfası bulunamadı.');

  const cols = detectDefterColumns_(sheet);
  const rowIndex = findRowByUuid_(sheet, cols, txId);
  if (rowIndex === -1) {
    throw publicError_('Güncellenecek kayıt bulunamadı.');
  }

  const newAmount = parseTrNumber_(payload.amount);
  const newMerchant = sanitizeCell_(payload.merchant, 80).toUpperCase();
  if (isNaN(newAmount) || newAmount <= 0 || newAmount > 150000) {
    throw publicError_('Tutar 0 ile 150.000 TL arasında olmalıdır.');
  }
  if (!newMerchant) {
    throw publicError_('Açıklama / borç adı boş olamaz.');
  }

  const roundedAmt = Math.round(newAmount * 100) / 100;
  sheet.getRange(rowIndex, cols.amountCol).setValue(roundedAmt);
  sheet.getRange(rowIndex, cols.merchantCol).setValue(newMerchant);

  const requestedWeek = String(payload.week || '').trim();
  if (['W1', 'W2', 'W3', 'W4'].indexOf(requestedWeek) !== -1) {
    sheet.getRange(rowIndex, cols.weekCol).setValue(requestedWeek);
  }

  let resolvedCat = '';
  if (payload.category) {
    const rawCat = sanitizeCell_(payload.category, 60);
    if (normalizeTrLower_(rawCat) === 'sabit giderler') {
      resolvedCat = 'Sabit Giderler';
      sheet.getRange(rowIndex, cols.categoryCol).setValue(resolvedCat);
    } else {
      const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);
      const validCategories = readCategoriesFromHedef_(hedefSheet);
      const matchedCat = validCategories.find((c) => normalizeTrLower_(c.name) === normalizeTrLower_(rawCat));
      if (matchedCat) {
        resolvedCat = matchedCat.name;
        sheet.getRange(rowIndex, cols.categoryCol).setValue(resolvedCat);
      }
    }
  }

  if (payload.learnRule === true && resolvedCat) {
    applyCategoryToMerchantHistory_(sheet, cols, newMerchant, resolvedCat);
  }

  SpreadsheetApp.flush();
  const rowPeriod = normalizePeriodCell_(sheet.getRange(rowIndex, cols.periodCol).getValue(), new Date());
  const nextCash = readRealCashFromCuzdan_(ss, rowPeriod);
  logSafeEvent_('DÜZELTİLDİ', roundedAmt, newMerchant);

  return {
    id: txId,
    amount: roundedAmt,
    merchant: newMerchant,
    category: resolvedCat || undefined,
    week: ['W1', 'W2', 'W3', 'W4'].indexOf(requestedWeek) !== -1 ? requestedWeek : undefined,
    manualCash: nextCash
  };
}

function handleDeleteExpense_(payload) {
  const txId = sanitizeCell_(payload.id, 64);
  if (!txId) throw publicError_('Kayıt kimliği (ID) gerekli.');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.DEFTER);
  if (!sheet) throw publicError_('Günlük Defter sayfası bulunamadı.');

  const cols = detectDefterColumns_(sheet);
  const rowIndex = findRowByUuid_(sheet, cols, txId);
  if (rowIndex === -1) {
    throw publicError_('Silinecek kayıt bulunamadı.');
  }

  const rowValues = sheet.getRange(rowIndex, 1, 1, cols.maxCol).getValues()[0];
  const deletedAmount = parseTrNumber_(rowValues[cols.amountCol - 1]);
  const deletedMerchant = sanitizeCell_(rowValues[cols.merchantCol - 1], 80);
  const deletedPeriod = normalizePeriodCell_(rowValues[cols.periodCol - 1], new Date());

  let trashSheet = ss.getSheetByName(SHEETS.SILINENLER);
  if (!trashSheet) {
    trashSheet = ss.insertSheet(SHEETS.SILINENLER);
    trashSheet.getRange(1, 1, 1, 9).setValues([[
      'Silinme Zamanı', 'İşlem Tarihi', 'Tutar', 'İş Yeri', 'Kategori', 'Kaynak', 'Dönem', 'Hafta', 'Kayıt ID'
    ]]);
    trashSheet.getRange(1, 1, 1, 9).setFontWeight('bold');
  }

  const deletedAt = Utilities.formatDate(new Date(), 'Europe/Istanbul', 'dd.MM.yyyy HH:mm:ss');
  trashSheet.appendRow([
    deletedAt,
    rowValues[cols.dateCol - 1],
    deletedAmount,
    deletedMerchant,
    sanitizeCell_(rowValues[cols.categoryCol - 1], 60),
    sanitizeCell_(rowValues[cols.sourceCol - 1], 32),
    sanitizeCell_(rowValues[cols.periodCol - 1], 16),
    sanitizeCell_(rowValues[cols.weekCol - 1], 8),
    txId
  ]);

  // Yan sütunlarda formül olabileceği ihtimaline karşı satırı silmek yerine içeriğini temizliyoruz
  sheet.getRange(rowIndex, 1, 1, cols.maxCol).clearContent();

  SpreadsheetApp.flush();
  const nextCash = readRealCashFromCuzdan_(ss, deletedPeriod);
  logSafeEvent_('SİLİNDİ', deletedAmount, deletedMerchant);

  return { id: txId, manualCash: nextCash };
}

function handleRestoreExpense_(payload) {
  const txId = sanitizeCell_(payload.id, 64);
  if (!txId) throw publicError_('Geri yüklenecek kayıt kimliği (ID) gerekli.');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const defterSheet = ss.getSheetByName(SHEETS.DEFTER);
  const trashSheet = ss.getSheetByName(SHEETS.SILINENLER);
  if (!defterSheet || !trashSheet) {
    throw publicError_('Günlük Defter veya Silinenler sekmesi bulunamadı.');
  }

  const lastTrashRow = trashSheet.getLastRow();
  if (lastTrashRow < 2) {
    throw publicError_('Silinenler listesinde kayıt bulunamadı.');
  }

  const trashValues = trashSheet.getRange(2, 1, lastTrashRow - 1, 9).getValues();
  let foundIdx = -1;
  for (let i = trashValues.length - 1; i >= 0; i--) {
    if (String(trashValues[i][8] || '').trim() === txId) {
      foundIdx = i;
      break;
    }
  }

  if (foundIdx === -1) {
    throw publicError_('Kayıt Silinenler sekmesinde bulunamadı.');
  }

  const tRow = trashValues[foundIdx];
  const origDate = tRow[1] || Utilities.formatDate(new Date(), 'Europe/Istanbul', 'dd.MM.yyyy HH:mm:ss');
  const amount = parseTrNumber_(tRow[2]);
  const merchant = sanitizeCell_(tRow[3], 80).toUpperCase();
  const category = sanitizeCell_(tRow[4], 60);
  const source = sanitizeCell_(tRow[5] || 'Geri Yüklendi', 32);
  const parsedDate = parseFlexibleDate_(origDate);
  const periodStr = normalizePeriodCell_(tRow[6], parsedDate);
  const weekStr = ['W1', 'W2', 'W3', 'W4'].indexOf(String(tRow[7] || '').trim()) !== -1
    ? String(tRow[7]).trim()
    : computeWeekFromDate_(parsedDate);

  const cols = detectDefterColumns_(defterSheet);
  const insertRow = findNextDefterRow_(defterSheet, cols);

  const newRowValues = new Array(cols.maxCol).fill('');
  newRowValues[cols.dateCol - 1] = origDate;
  newRowValues[cols.amountCol - 1] = Math.round(amount * 100) / 100;
  newRowValues[cols.merchantCol - 1] = merchant;
  newRowValues[cols.categoryCol - 1] = category;
  newRowValues[cols.sourceCol - 1] = source;
  newRowValues[cols.periodCol - 1] = periodStr;
  newRowValues[cols.weekCol - 1] = weekStr;
  newRowValues[cols.idCol - 1] = txId;

  defterSheet.getRange(insertRow, 1, 1, cols.maxCol).setValues([newRowValues]);
  defterSheet.getRange(insertRow, cols.periodCol).setNumberFormat('@');

  trashSheet.deleteRow(foundIdx + 2);

  SpreadsheetApp.flush();
  const nextCash = readRealCashFromCuzdan_(ss, periodStr);
  logSafeEvent_('GERİ_YÜKLENDİ', amount, merchant);

  return {
    id: txId,
    period: periodStr,
    week: weekStr,
    dateText: formatShortDateTr_(parsedDate),
    merchant: merchant,
    category: category,
    amount: Math.round(amount * 100) / 100,
    source: source,
    manualCash: nextCash
  };
}

function readDeletedTransactionsFromTrash_(ss) {
  const deletedList = [];
  try {
    const trashSheet = ss.getSheetByName(SHEETS.SILINENLER);
    if (!trashSheet) return deletedList;

    const lastRow = trashSheet.getLastRow();
    if (lastRow < 2) return deletedList;

    const startRow = Math.max(2, lastRow - 14);
    const vals = trashSheet.getRange(startRow, 1, lastRow - startRow + 1, 9).getValues();

    for (let i = vals.length - 1; i >= 0; i--) {
      const r = vals[i];
      const txId = sanitizeCell_(r[8], 64);
      const amt = parseTrNumber_(r[2]);
      const merchant = sanitizeCell_(r[3], 80);
      if (!txId || !amt || amt <= 0 || !merchant) continue;

      const parsedDate = parseFlexibleDate_(r[1]);
      deletedList.push({
        id: txId,
        deletedAt: sanitizeCell_(r[0], 32),
        period: normalizePeriodCell_(r[6], parsedDate),
        week: ['W1', 'W2', 'W3', 'W4'].indexOf(String(r[7] || '').trim()) !== -1
          ? String(r[7]).trim()
          : computeWeekFromDate_(parsedDate),
        dateText: formatShortDateTr_(parsedDate),
        merchant: merchant.toUpperCase(),
        category: sanitizeCell_(r[4], 60),
        amount: amt,
        source: sanitizeCell_(r[5], 32) || 'Silindi'
      });

      if (deletedList.length >= 10) break;
    }
  } catch (_) {}
  return deletedList;
}

function handleGetPeriodPlan_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allPlans = readAllPeriodPlansFast_(ss);
  const requestedPeriod = sanitizeCell_(payload.period, 20);

  return {
    periodPlans: allPlans,
    plan: (requestedPeriod && allPlans[requestedPeriod]) ? allPlans[requestedPeriod] : null
  };
}

function readAllPeriodPlansFast_(ss) {
  const plans = {};
  try {
    const planSheet = ss.getSheetByName(SHEETS.PLAN);
    if (!planSheet) return plans;

    const lastRow = Math.min(planSheet.getLastRow(), 70);
    const lastCol = Math.min(planSheet.getLastColumn(), 40);
    if (lastRow < 5 || lastCol < 2) return plans;

    const grid = planSheet.getRange(1, 1, lastRow, lastCol).getValues();

    let headerRowIdx = -1;
    const colToPeriod = {};

    for (let r = 0; r < Math.min(grid.length, 10); r++) {
      let foundInRow = 0;
      for (let c = 1; c < grid[r].length; c++) {
        const cellVal = grid[r][c];
        let pLabel = '';
        if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
          const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
          pLabel = months[cellVal.getMonth()] + ' ' + cellVal.getFullYear();
        } else {
          const rawStr = sanitizeCell_(cellVal, 20);
          if (isValidPeriodLabel_(rawStr)) {
            pLabel = rawStr;
          } else {
            const norm = normalizePeriodCell_(rawStr, null);
            if (isValidPeriodLabel_(norm) && rawStr.length >= 6) {
              pLabel = norm;
            }
          }
        }
        if (pLabel && isValidPeriodLabel_(pLabel)) {
          colToPeriod[c] = pLabel;
          foundInRow++;
        }
      }
      if (foundInRow >= 3) {
        headerRowIdx = r;
        break;
      }
    }

    if (headerRowIdx === -1) return plans;

    Object.keys(colToPeriod).forEach((cIdx) => {
      const pKey = colToPeriod[cIdx];
      plans[pKey] = {
        label: pKey,
        incomeItems: [],
        expenseItems: []
      };
    });

    let sectionMode = 'income';
    for (let r = headerRowIdx + 1; r < grid.length; r++) {
      const labelA = sanitizeCell_(grid[r][0], 90);
      const labelB = sanitizeCell_(grid[r][1], 90);
      const rowLabel = (labelA && !colToPeriod[0]) ? labelA : labelB;
      if (!rowLabel) continue;

      const low = normalizeTrLower_(rowLabel);

      if (low.indexOf('giderler') !== -1 || low.indexOf('harcamalar') !== -1) {
        sectionMode = 'expense';
        continue;
      }
      if (low.indexOf('özet') !== -1 || low.indexOf('borç') !== -1 || low.indexOf('birikim') !== -1) {
        sectionMode = 'summary';
      }

      Object.keys(colToPeriod).forEach((cStr) => {
        const c = Number(cStr);
        const pKey = colToPeriod[c];
        const plan = plans[pKey];
        const numVal = parseTrNumber_(grid[r][c]);

        if (low.indexOf('toplam gelir') !== -1) {
          if (numVal > 0) plan.income = numVal;
          sectionMode = 'expense';
        } else if (low.indexOf('toplam gider') !== -1) {
          if (numVal > 0) plan.totalExpense = numVal;
        } else if (low.indexOf('esnek harcama') !== -1 || low.indexOf('esnek bütçe') !== -1) {
          if (numVal > 0) plan.flexCeiling = numVal;
          if (numVal > 0) {
            plan.expenseItems.push({ name: rowLabel, detail: 'Aylık Esnek Tavan', amount: numVal, share: '' });
          }
        } else if (low.indexOf('borcu azaltan') !== -1 || low.indexOf('net fark') !== -1 || low.indexOf('aylık fazla') !== -1) {
          plan.netDiff = numVal;
        } else if (low.indexOf('kapanış borc') !== -1 || low.indexOf('ek hesap kapanış') !== -1 || low.indexOf('kalan borç') !== -1) {
          plan.closingDebt = Math.max(0, numVal);
        } else if (low.indexOf('kümülatif birikim') !== -1 || low.indexOf('toplam birikim') !== -1) {
          if (numVal > 0) {
            plan.openingDebtDetail = 'Kümülatif Birikim: ' + Math.round(numVal).toLocaleString('tr-TR') + ' TL';
          }
        } else if (numVal > 0 && sectionMode === 'income' && low.indexOf('gelir') === -1) {
          plan.incomeItems.push({ name: rowLabel, detail: '', amount: numVal, share: '' });
        } else if (numVal > 0 && sectionMode === 'expense' && low.indexOf('toplam') === -1) {
          plan.expenseItems.push({ name: rowLabel, detail: '', amount: numVal, share: '' });
        }
      });
    }

    const defaultFlex = readFlexCeilingFromHedef_(ss);
    Object.keys(plans).forEach((pKey) => {
      const p = plans[pKey];
      const flex = p.flexCeiling || defaultFlex;
      p.flexCeiling = flex;
      if (p.totalExpense && p.totalExpense > flex) {
        p.fixedExpenses = Math.round((p.totalExpense - flex) * 100) / 100;
      } else if (p.expenseItems.length > 0) {
        const nonFlex = p.expenseItems
          .filter((it) => normalizeTrLower_(it.name).indexOf('esnek') === -1)
          .reduce((s, it) => s + it.amount, 0);
        if (nonFlex > 0) p.fixedExpenses = Math.round(nonFlex * 100) / 100;
      }

      if (p.income > 0) {
        p.incomeItems.forEach((it) => {
          it.share = ((it.amount / p.income) * 100).toFixed(1).replace('.', ',') + '%';
        });
        p.expenseItems.forEach((it) => {
          it.share = ((it.amount / p.income) * 100).toFixed(1).replace('.', ',') + '%';
        });
        if (p.totalExpense > 0) {
          p.totalExpenseShare = ((p.totalExpense / p.income) * 100).toFixed(1).replace('.', ',') + '%';
        }
        if (p.netDiff !== undefined) {
          p.netDiffShare = ((p.netDiff / p.income) * 100).toFixed(1).replace('.', ',') + '%';
        }
      }
    });
  } catch (_) {}

  return plans;
}

function parseFixedPaymentsFromSheet_(sheet, sheetPeriod) {
  const result = {
    period: sheetPeriod || '',
    items: [],
    totalPlanned: 0,
    totalPaid: 0,
    totalRemaining: 0
  };
  if (!sheet) return result;

  const lastRow = Math.min(sheet.getLastRow(), 60);
  if (lastRow < 2) return result;
  const grid = sheet.getRange(1, 1, lastRow, 8).getValues();
  let headerIdx = -1;
  let colName = 0;
  let colPlanned = 2;
  let colPaid = 4;
  let colStatus = 6;

  for (let r = 0; r < grid.length; r++) {
    const rowLow = grid[r].map((v) => normalizeTrLower_(v));
    if (rowLow.indexOf('ödeme kalemi') !== -1) {
      headerIdx = r;
      rowLow.forEach((h, idx) => {
        if (h === 'ödeme kalemi') colName = idx;
        else if (h.indexOf('planlanan') !== -1) colPlanned = idx;
        else if (h.indexOf('ödenen') !== -1) colPaid = idx;
        else if (h === 'durum') colStatus = idx;
      });
      break;
    }
  }

  if (headerIdx === -1) return result;

  for (let r = headerIdx + 1; r < grid.length; r++) {
    const name = sanitizeCell_(grid[r][colName], 80);
    if (!name) continue;
    const low = normalizeTrLower_(name);
    if (low.indexOf('kural') !== -1 || low.indexOf('bölüm') !== -1 || low.indexOf('gelir kaynağı') !== -1 || low.indexOf('toplam') !== -1) {
      break;
    }
    const planned = Math.round(parseTrNumber_(grid[r][colPlanned]) * 100) / 100;
    const paid = Math.round(parseTrNumber_(grid[r][colPaid]) * 100) / 100;
    const status = sanitizeCell_(grid[r][colStatus], 32);
    if (planned <= 0 && paid <= 0 && low.indexOf('kredi') === -1) continue;

    const remaining = Math.max(0, Math.round((planned - paid) * 100) / 100);
    result.items.push({
      id: 'sheet-f-' + (result.items.length + 1),
      name: name,
      planned: planned,
      paid: paid,
      remaining: remaining,
      status: status || (paid >= planned && planned > 0 ? 'Tam Ödendi' : (paid > 0 ? 'Kısmi Ödeme' : 'Bekliyor'))
    });
    result.totalPlanned += planned;
    result.totalPaid += paid;
    result.totalRemaining += remaining;
  }

  result.totalPlanned = Math.round(result.totalPlanned * 100) / 100;
  result.totalPaid = Math.round(result.totalPaid * 100) / 100;
  result.totalRemaining = Math.round(result.totalRemaining * 100) / 100;
  return result;
}

function readFixedPaymentsFromHedef_(ss, sheetPeriod) {
  const empty = {
    period: sheetPeriod || '',
    items: [],
    totalPlanned: 0,
    totalPaid: 0,
    totalRemaining: 0
  };
  try {
    const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);
    const cuzdanSheet = ss.getSheetByName(SHEETS.CUZDAN);
    const primary = parseFixedPaymentsFromSheet_(hedefSheet, sheetPeriod);
    if (primary.items.length > 0) return primary;
    const secondary = parseFixedPaymentsFromSheet_(cuzdanSheet, sheetPeriod);
    return secondary.items.length > 0 ? secondary : empty;
  } catch (_) {
    return empty;
  }
}

function handleRecordFixedPayment_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);
  if (!hedefSheet) throw publicError_('Aylık Hedef Kağıdı sekmesi bulunamadı.');

  const itemName = sanitizeCell_(payload.name || payload.merchant, 80);
  const amount = parseTrNumber_(payload.amount);
  const mode = sanitizeCell_(payload.mode || 'add', 16);
  const requestedPeriod = normalizePeriodCell_(payload.period, new Date());
  if (!itemName) throw publicError_('Ödeme kalemi adı gerekli.');
  if (isNaN(amount) || amount < 0 || amount > 250000) {
    throw publicError_('Geçerli bir ödeme tutarı girilmelidir.');
  }

  const lastRow = Math.min(hedefSheet.getLastRow(), 60);
  const grid = hedefSheet.getRange(1, 1, lastRow, 8).getValues();
  let headerIdx = -1;
  let colName = 0;
  let colPaid = 4;

  for (let r = 0; r < grid.length; r++) {
    const rowLow = grid[r].map((v) => normalizeTrLower_(v));
    if (rowLow.indexOf('ödeme kalemi') !== -1) {
      headerIdx = r;
      rowLow.forEach((h, idx) => {
        if (h === 'ödeme kalemi') colName = idx;
        else if (h.indexOf('ödenen') !== -1) colPaid = idx;
      });
      break;
    }
  }

  let updatedSheetRow = -1;
  let newPaidTotal = amount;
  const targetLow = normalizeTrLower_(itemName);

  if (headerIdx !== -1) {
    for (let r = headerIdx + 1; r < grid.length; r++) {
      const cellName = sanitizeCell_(grid[r][colName], 80);
      if (!cellName) continue;
      const cLow = normalizeTrLower_(cellName);
      if (cLow.indexOf('kural') !== -1 || cLow.indexOf('bölüm') !== -1) break;

      if (cLow === targetLow || cLow.indexOf(targetLow.slice(0, 10)) !== -1 || targetLow.indexOf(cLow.slice(0, 10)) !== -1) {
        updatedSheetRow = r + 1;
        const prevPaid = parseTrNumber_(grid[r][colPaid]);
        newPaidTotal = mode === 'set'
          ? Math.round(amount * 100) / 100
          : Math.round((prevPaid + amount) * 100) / 100;
        hedefSheet.getRange(updatedSheetRow, colPaid + 1).setValue(newPaidTotal);
        break;
      }
    }
  }

  let defterEntry = null;
  if (amount > 0 && mode !== 'set') {
    defterEntry = handleAddExpense_({
      amount: amount,
      merchant: itemName.toUpperCase(),
      category: 'Sabit Giderler',
      period: requestedPeriod,
      week: payload.week,
      source: 'Sabit Ödeme'
    });
  } else {
    SpreadsheetApp.flush();
    logSafeEvent_('SABİT_GÜNCELLE', newPaidTotal, itemName);
  }

  const sheetCurrentPeriod = computePeriodFromDate_(new Date());
  const fixedPayments = readFixedPaymentsFromHedef_(ss, sheetCurrentPeriod);
  const nextCash = readRealCashFromCuzdan_(ss, requestedPeriod);

  return {
    updatedRow: updatedSheetRow,
    itemName: itemName,
    paidTotal: newPaidTotal,
    fixedPayments: fixedPayments,
    transaction: defterEntry,
    manualCash: nextCash
  };
}

function getBudgetSnapshot_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const defterSheet = ss.getSheetByName(SHEETS.DEFTER);
  const hedefSheet = ss.getSheetByName(SHEETS.HEDEF);

  const now = new Date();
  const calendarPeriod = computePeriodFromDate_(now);
  const rawRequestedPeriod = sanitizeCell_(payload && payload.period, 24);
  const normalizedRequested = rawRequestedPeriod ? normalizePeriodCell_(rawRequestedPeriod, null) : '';
  const activePeriod = isValidPeriodLabel_(normalizedRequested) ? normalizedRequested : calendarPeriod;

  const categories = readCategoriesFromHedef_(hedefSheet);
  const periodPlans = readAllPeriodPlansFast_(ss);
  const fixedPayments = readFixedPaymentsFromHedef_(ss, calendarPeriod);
  const manualCash = readRealCashFromCuzdan_(ss, activePeriod);
  const deletedTransactions = readDeletedTransactionsFromTrash_(ss);

  const transactions = [];
  if (defterSheet) {
    const cols = detectDefterColumns_(defterSheet);
    const startRow = cols.headerRow + 1;
    const lastRow = defterSheet.getLastRow();

    if (lastRow >= startRow) {
      const range = defterSheet.getRange(startRow, 1, lastRow - startRow + 1, cols.maxCol);
      const values = range.getValues();
      let sheetsUpdated = false;

      for (let i = 0; i < values.length; i++) {
        const row = values[i];
        const amt = parseTrNumber_(row[cols.amountCol - 1]);
        const merchant = sanitizeCell_(row[cols.merchantCol - 1], 80);
        if (!amt || amt <= 0 || !merchant) continue;

        let uuid = sanitizeCell_(row[cols.idCol - 1], 64);
        if (!uuid) {
          uuid = Utilities.getUuid();
          defterSheet.getRange(startRow + i, cols.idCol).setValue(uuid);
          sheetsUpdated = true;
        }

        const rawDate = row[cols.dateCol - 1];
        const parsedDate = parseFlexibleDate_(rawDate);
        const rawPeriodCell = row[cols.periodCol - 1];
        const periodLabel = normalizePeriodCell_(rawPeriodCell, parsedDate);

        if (rawPeriodCell instanceof Date || !isValidPeriodLabel_(String(rawPeriodCell || '').trim())) {
          const periodCell = defterSheet.getRange(startRow + i, cols.periodCol);
          periodCell.setNumberFormat('@').setValue(periodLabel);
          sheetsUpdated = true;
        }

        const weekLabel = ['W1', 'W2', 'W3', 'W4'].indexOf(String(row[cols.weekCol - 1] || '').trim()) !== -1
          ? String(row[cols.weekCol - 1]).trim()
          : computeWeekFromDate_(parsedDate);

        transactions.push({
          id: uuid,
          period: periodLabel,
          week: weekLabel,
          dateText: formatShortDateTr_(parsedDate),
          merchant: merchant.toUpperCase(),
          category: sanitizeCell_(row[cols.categoryCol - 1], 60) || categories[0].name,
          amount: amt,
          source: sanitizeCell_(row[cols.sourceCol - 1], 32) || 'Kayıt'
        });
      }

      if (sheetsUpdated) SpreadsheetApp.flush();
    }
  }

  transactions.reverse();

  return {
    manualCash: manualCash,
    period: activePeriod,
    activePeriod: activePeriod,
    calendarPeriod: calendarPeriod,
    categories: categories,
    periodPlans: periodPlans,
    fixedPayments: fixedPayments,
    transactions: transactions,
    deletedTransactions: deletedTransactions
  };
}

function readCategoriesFromHedef_(hedefSheet) {
  const fallback = [
    { id: 'cat-0', name: 'Market ve yemek', ceiling: 21000, weeklyLimit: 5250 },
    { id: 'cat-1', name: 'Online alışveriş', ceiling: 4500, weeklyLimit: 1125 },
    { id: 'cat-2', name: 'Kozmetik ve kişisel bakım', ceiling: 2500, weeklyLimit: 625 },
    { id: 'cat-3', name: 'Fırın, ulaşım, sağlık, ufak giderler', ceiling: 6000, weeklyLimit: 1500 },
    { id: 'cat-4', name: 'Diğer harcamalar', ceiling: 9000, weeklyLimit: 2250 }
  ];
  if (!hedefSheet) return fallback;

  try {
    const lastRow = Math.min(hedefSheet.getLastRow(), 65);
    const data = hedefSheet.getRange(1, 1, lastRow, 5).getValues();
    const found = [];
    let inB3 = false;

    for (let r = 0; r < data.length; r++) {
      const label = sanitizeCell_(data[r][0], 80);
      if (!label) continue;
      const lower = normalizeTrLower_(label);

      if (lower.indexOf('bölüm 3') !== -1) {
        inB3 = true;
        continue;
      }
      if (!inB3) continue;
      if (lower.indexOf('toplam') !== -1 || lower.indexOf('iki dönemli') !== -1 || lower.indexOf('bölüm 4') !== -1) {
        break;
      }
      if (lower === 'kategori') continue;

      const rowNums = [
        parseTrNumber_(data[r][1]),
        parseTrNumber_(data[r][2]),
        parseTrNumber_(data[r][3]),
        parseTrNumber_(data[r][4])
      ].filter((n) => n >= 500 && n <= 100000);

      const ceiling = rowNums.length > 0 ? Math.max.apply(null, rowNums) : 0;
      if (ceiling >= 2000 && ceiling <= 100000) {
        const weekly = Math.round(ceiling / 4);
        found.push({
          id: 'cat-' + found.length,
          name: label,
          ceiling: ceiling,
          weeklyLimit: weekly
        });
      }
    }
    return found.length >= 4 ? found : fallback;
  } catch (_) {
    return fallback;
  }
}

function detectDefterColumns_(sheet) {
  const maxCheckRow = Math.min(sheet.getLastRow() || 10, 10);
  const grid = sheet.getRange(1, 1, maxCheckRow, 13).getValues();

  let headerRow = 4;
  const cols = {
    headerRow: 4,
    dateCol: 1,
    categoryCol: 2,
    amountCol: 3,
    merchantCol: 4,
    sourceCol: 5,
    periodCol: 11,
    weekCol: 12,
    idCol: 13,
    maxCol: 13
  };

  for (let r = 0; r < grid.length; r++) {
    const mainRowLower = grid[r].slice(0, 7).map((v) => normalizeTrLower_(v));
    if (mainRowLower.indexOf('tutar (tl)') !== -1 || mainRowLower.indexOf('tutar') !== -1 || mainRowLower.indexOf('kategori') !== -1) {
      headerRow = r + 1;
      cols.headerRow = headerRow;

      mainRowLower.forEach((h, idx) => {
        const colNum = idx + 1;
        if (!h) return;
        if (h.indexOf('tarih') !== -1) cols.dateCol = colNum;
        else if (h === 'kategori') cols.categoryCol = colNum;
        else if (h.indexOf('tutar') !== -1) cols.amountCol = colNum;
        else if (h === 'not' || h.indexOf('iş yeri') !== -1) cols.merchantCol = colNum;
        else if (h.indexOf('kaynak') !== -1) cols.sourceCol = colNum;
      });

      const metaRowLower = grid[r].slice(10, 13).map((v) => normalizeTrLower_(v));
      metaRowLower.forEach((h, idx) => {
        const colNum = 11 + idx;
        if (h === 'dönem') cols.periodCol = colNum;
        else if (h === 'hafta') cols.weekCol = colNum;
        else if (h === 'id' || h === 'kayıt id') cols.idCol = colNum;
      });
      break;
    }
  }

  const headerVal = String(sheet.getRange(headerRow, cols.idCol).getValue() || '').trim();
  if (!headerVal) {
    sheet.getRange(headerRow, cols.idCol).setValue('ID').setFontWeight('bold');
  }
  cols.maxCol = Math.max(cols.idCol, 13);
  return cols;
}

function findNextDefterRow_(sheet, cols) {
  const startRow = cols.headerRow + 1;
  const lastRow = Math.max(sheet.getLastRow(), startRow);
  const vals = sheet.getRange(startRow, cols.amountCol, lastRow - startRow + 1, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (parseTrNumber_(vals[i][0]) > 0) {
      return startRow + i + 1;
    }
  }
  return startRow;
}

function findRowByUuid_(sheet, cols, uuid) {
  const startRow = cols.headerRow + 1;
  const lastRow = sheet.getLastRow();
  if (lastRow < startRow) return -1;
  const ids = sheet.getRange(startRow, cols.idCol, lastRow - startRow + 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === uuid) {
      return startRow + i;
    }
  }
  return -1;
}

function resolveValidCategory_(requestedCat, merchant, validCategories, sheet, cols) {
  if (requestedCat) {
    const exact = validCategories.find((c) => normalizeTrLower_(c.name) === normalizeTrLower_(requestedCat));
    if (exact) return exact.name;
  }

  const startRow = cols.headerRow + 1;
  const lastRow = sheet.getLastRow();
  if (lastRow >= startRow) {
    const data = sheet.getRange(startRow, 1, lastRow - startRow + 1, cols.maxCol).getValues();
    for (let i = data.length - 1; i >= 0; i--) {
      const m = String(data[i][cols.merchantCol - 1] || '').trim().toUpperCase();
      const c = String(data[i][cols.categoryCol - 1] || '').trim();
      if (m === merchant && c) {
        const matched = validCategories.find((vc) => normalizeTrLower_(vc.name) === normalizeTrLower_(c));
        if (matched) return matched.name;
      }
    }
  }

  const lowerM = normalizeTrLower_(merchant);
  if (lowerM.indexOf('market') !== -1 || lowerM.indexOf('migros') !== -1 || lowerM.indexOf('bim') !== -1 || lowerM.indexOf('a101') !== -1 || lowerM.indexOf('şok') !== -1 || lowerM.indexOf('gross') !== -1) {
    return validCategories[0].name;
  }
  if (lowerM.indexOf('trendyol') !== -1 || lowerM.indexOf('hepsiburada') !== -1 || lowerM.indexOf('amazon') !== -1) {
    const online = validCategories.find((c) => normalizeTrLower_(c.name).indexOf('online') !== -1);
    if (online) return online.name;
  }
  if (lowerM.indexOf('gratis') !== -1 || lowerM.indexOf('watsons') !== -1 || lowerM.indexOf('rossmann') !== -1 || lowerM.indexOf('eczane') !== -1) {
    const koz = validCategories.find((c) => normalizeTrLower_(c.name).indexOf('kozmetik') !== -1);
    if (koz) return koz.name;
  }

  return validCategories[validCategories.length - 1].name;
}

function applyCategoryToMerchantHistory_(sheet, cols, merchant, newCatName) {
  const startRow = cols.headerRow + 1;
  const lastRow = sheet.getLastRow();
  if (lastRow < startRow) return;
  const data = sheet.getRange(startRow, 1, lastRow - startRow + 1, cols.maxCol).getValues();
  for (let i = 0; i < data.length; i++) {
    const m = String(data[i][cols.merchantCol - 1] || '').trim().toUpperCase();
    if (m === merchant.toUpperCase()) {
      sheet.getRange(startRow + i, cols.categoryCol).setValue(newCatName);
    }
  }
}

function isPromotionalNotification_(text) {
  const lower = normalizeTrLower_(text);

  if (lower.indexOf('0056') === -1) {
    return true;
  }

  const promoKeywords = [
    'bonusla dolsun', 'sizi bekliyor', 'varan bonus', 'harcamalarınıza',
    'ödeyeceğiniz', 'tl üzeri', 'kampanya', 'fırsat', 'indirim', 'kazan',
    'çekiliş', 'puan hediye', 'bonus kazan', 'taksit fırsatı',
    'ekstre erteleme', 'kredi teklifi', 'başvurun', 'detaylar için',
    'son gün', 'ücretsiz', 'katılın', 'hediye bonus'
  ];
  if (promoKeywords.some((kw) => lower.indexOf(kw) !== -1)) {
    return true;
  }

  const validTransactionHints = [
    'tutarındaki', 'tutarında', 'işleminizin', 'dijital slibi',
    'harcama', 'provizyon', 'pos', 'onaylandı', 'çekilmiştir', 'alışveriş'
  ];
  const hasValidHint = validTransactionHints.some((hint) => lower.indexOf(hint) !== -1);
  return !hasValidHint;
}

function isIncomingOrTransferNotification_(text) {
  const lower = normalizeTrLower_(text);
  const skipKeywords = [
    'gelen transfer', 'hesabınıza', 'yatırıldı', 'iade', 'iptal',
    'borç ödeme', 'kart ödemesi', 'ekstre', 'otomatik ödeme talimatı',
    'bakiye yetersiz', 'reddedildi', 'doğrulama kodu', 'şifreniz'
  ];
  return skipKeywords.some((kw) => lower.indexOf(kw) !== -1);
}

function parseBankNotification_(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;

  const amountMatch = raw.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})|\d+(?:[.,]\d{1,2})?)\s*(?:TL|TRY|₺)/i);
  if (!amountMatch) return null;

  const amount = parseTrNumber_(amountMatch[1]);
  if (isNaN(amount) || amount <= 0) return null;

  let merchant = '';

  const bonusFlesMatch = raw.match(/tutarındaki\s+(.+?)\s+işleminizin/i);
  if (bonusFlesMatch) {
    merchant = bonusFlesMatch[1].trim();
  } else {
    const trMatch = raw.match(/(?:işyerinde|iş yerinden|adresinde|firmasında)\s+(.+?)(?=\s+(?:harcaması|işlemi|yapılmıştır|onaylandı|tutarında|$))/i);
    if (trMatch) {
      merchant = trMatch[1].trim();
    } else {
      merchant = raw
        .replace(amountMatch[0], ' ')
        .replace(/son\s+4\s+hanesi\s+\d{4}\s+olan/gi, ' ')
        .replace(/dijital\s+slibi\s+oluşturulmuştur.*$/gi, ' ')
        .replace(/\b(?:kartınızla|kredi kartınızla|harcama|harcaması|yapılmıştır|tutarında|tutarındaki|işlem|işleminizin|onaylandı|garanti|bonus|bonusflaş)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }

  merchant = merchant
    .replace(/^[\s\-–—.,:;/*]+|[\s\-–—.,:;/*]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

  return {
    amount: amount,
    merchant: merchant || 'BANKA HARCAMASI'
  };
}

function parseTrNumber_(val) {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  let s = String(val).replace(/[^\d.,-]/g, '').trim();
  if (!s) return 0;
  if (s.indexOf(',') !== -1 && s.indexOf('.') !== -1) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.indexOf(',') !== -1) {
    s = s.replace(',', '.');
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function parseFlexibleDate_(raw) {
  if (raw instanceof Date && !isNaN(raw.getTime())) return raw;
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{1,2})[.\s/-](\d{1,2})[.\s/-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = Number(m[3]);
    const hour = m[4] !== undefined ? Number(m[4]) : 0;
    const minute = m[5] !== undefined ? Number(m[5]) : 0;
    const second = m[6] !== undefined ? Number(m[6]) : 0;
    return new Date(year, month, day, hour, minute, second);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date() : d;
}

function formatShortDateTr_(d) {
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const day = String(d.getDate()).padStart(2, '0');
  const mon = months[d.getMonth()] || '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return day + ' ' + mon + ' · ' + hh + ':' + mm;
}

function isValidPeriodLabel_(val) {
  return /^(Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)\s+20\d{2}$/.test(String(val || '').trim());
}

function normalizePeriodCell_(cellVal, fallbackDate) {
  if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
    if (cellVal.getDate() === 1 && fallbackDate instanceof Date && !isNaN(fallbackDate.getTime())) {
      return computePeriodFromDate_(fallbackDate);
    }
    return computePeriodFromDate_(cellVal);
  }
  const str = String(cellVal || '').trim();
  if (isValidPeriodLabel_(str)) {
    return str;
  }
  const lower = normalizeTrLower_(str);
  const monthMap = {
    'ocak': 'Oca', 'oca': 'Oca',
    'şubat': 'Şub', 'subat': 'Şub', 'şub': 'Şub',
    'mart': 'Mar', 'mar': 'Mar',
    'nisan': 'Nis', 'nis': 'Nis',
    'mayıs': 'May', 'mayis': 'May', 'may': 'May',
    'haziran': 'Haz', 'haz': 'Haz',
    'temmuz': 'Tem', 'tem': 'Tem',
    'ağustos': 'Ağu', 'agustos': 'Ağu', 'ağu': 'Ağu',
    'eylül': 'Eyl', 'eylul': 'Eyl', 'eyl': 'Eyl',
    'ekim': 'Eki', 'eki': 'Eki',
    'kasım': 'Kas', 'kasim': 'Kas', 'kas': 'Kas',
    'aralık': 'Ara', 'aralik': 'Ara', 'ara': 'Ara'
  };
  const parts = lower.split(/\s+/);
  if (parts.length >= 2 && monthMap[parts[0]] && /^20\d{2}$/.test(parts[1])) {
    return monthMap[parts[0]] + ' ' + parts[1];
  }
  if (!fallbackDate) return '';
  return computePeriodFromDate_(fallbackDate instanceof Date && !isNaN(fallbackDate.getTime()) ? fallbackDate : new Date());
}

function computePeriodFromDate_(d) {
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
  return months[m] + ' ' + y;
}

function computeWeekFromDate_(d) {
  const day = d.getDate();
  if (day >= 5 && day <= 11) return 'W1';
  if (day >= 12 && day <= 18) return 'W2';
  if (day >= 19 && day <= 25) return 'W3';
  return 'W4';
}
