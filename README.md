# 💰 Aile Bütçesi & Mobil Kokpit PWA — Teknik Mimari ve Proje Rehberi

**Sistem Sürüm Kodu:** `v2.3.0-stable` (Build: `2026.12.13`)

**Durum:** Üretim (Production) · 4 Katman Tam Senkronize · Samsung Galaxy A36 Responsive Optimize

---

## 🏗️ 1. Uçtan Uca 4 Katmanlı Sistem Mimarisi

Bu proje, harcama anından bütçe analizine kadar insan müdahalesini en aza indiren **Zero-Trust** (Sıfır Güven) tabanlı 4 katmanlı bir finansal otomasyon sistemidir:

```
┌─────────────────────────┐      JSON POST (HTTPS)      ┌──────────────────────────────┐
│  1. MacroDroid (Android)│ ──────────────────────────► │  2. Google Apps Script API   │
│  Butce_oto_kayit_v2     │  {not_title}-{notification} │  Code.gs (v2.3+)             │
└─────────────────────────┘                             └──────────────┬───────────────┘
                                                                       │
                                                       Okuma / Yazma   │  LockService
                                                                       ▼
┌─────────────────────────┐      JSON POST (HTTPS)      ┌──────────────────────────────┐
│  4. Mobil Kokpit PWA    │ ◄─────────────────────────► │  3. Google E-Tablo           │
│  GitHub Pages (v29)     │  snapshot / get_period_plan │  "Aile Bütçesi" (8 Sekme)    │
└─────────────────────────┘                             └──────────────────────────────┘
```

### Katman Bileşenleri ve Versiyon Kodları

| Katman | Bileşen / Dosya | Versiyon | Görevi ve Sorumluluğu |
| :--- | :--- | :--- | :--- |
| **1. Yakalayıcı** | `Butce_oto_kayit_v2.macro` | `v2.0` | Garanti BBVA & BonusFlaş bildirimlerini (`{not_title} - {notification}`) yakalar ve Webhook'a POST eder. |
| **2. Sunucu (API)** | `Code.gs` (Google Apps Script) | `v2.3` | SHA-256 sabit zamanlı doğrulama, brute-force kilidi, banka bildirimi ayrıştırma, 15 aylık toplu plan okuma ve E-Tablo köprüsü. |
| **3. Veri Tabanı** | `Aile Bütçesi` (Google Sheets) | `v2.1` | 8 sekmeli dinamik formül motoru (`Cüzdan`, `Günlük Defter`, `Aylık Hedef Kağıdı`, `Nakit Akışı Planı`, `Silinenler`, vb.). |
| **4. Arayüz (PWA)** | `index.html`, `app.js`, `style.css`, `sw.js` | `v29` (`app.js` v19) | Çevrimdışı önbellekli (`aile-butcesi-static-v29`), Samsung Galaxy A36 Super AMOLED ekrana özel responsive Mobil Kokpit. |

---

## 📊 2. Finansal Kurallar ve Sabit Parametreler

* **Bütçe Takvimi (Ayın 5'i Kuralı):** Her bütçe dönemi ilgili ayın **5'inde** başlar ve bir sonraki ayın **4'ünde** sona erer (`W1`: 5–11, `W2`: 12–18, `W3`: 19–25, `W4`: 26–4).
* **İkili Cüzdan Ayrımı:**
  * **Esnek Hesap (`43.000,00 TL` / Ay · `~10.750,00 TL` / Hafta):** `Günlük Defter` üzerinden girilen veya MacroDroid ile yakalanan değişken harcamalar bu bakiyeden düşer.
  * **Genel Gider Hesabı (`51.446,23 TL` / Aralık 2026):** Kredi/kart taksitleri, faturalar, site aidatı ve aylık **`500,00 TL` Düzenli Bağış** kalemini kapsar.
* **Kart Güvenlik Filtresi:** Otomatik bildirim ayrıştırıcı yalnızca son 4 hanesi **`0056`** olan gerçek harcama slipleriyle tetiklenir; kampanya, iade ve transfer bildirimleri `Sistem Kayıtları` sekmesine `ATLANDI` olarak işlenir.
* **Ana Hedef:** Açılış bakiyesi `120.952,66 TL` olan ek hesap (KMH) borcunun **Mart–Nisan 2027** döneminde sıfırlanması ve **Mayıs 2027** itibarıyla birikim fonuna geçilmesi.

---

## 🔐 3. Güvenlik Mimarisi (Zero-Trust)

1. **GET Engeli:** `doGet` uç noktası tamamen kapalıdır; tüm iletişim yalnızca `doPost` gövdesindeki JSON ile yapılır.
2. **Timing-Attack Koruması:** `WEBHOOK_SECRET` anahtarı `Utilities.DigestAlgorithm.SHA_256` ile bayt bazında sabit zamanlı karşılaştırılır.
3. **Brute-Force Koruması:** 10 dakika içinde 10 hatalı anahtar denemesi yapılırsa `CacheService` üzerinden **15 dakikalık otomatik IP/sistem kilidi** devreye girer.
4. **Formül Enjeksiyon & Mükerrer Koruması:** Hücre başındaki `=`, `+`, `-`, `@` karakterleri temizlenir (`sanitizeCell_`); aynı iş yeri ve tutar 60 saniye içinde tekrar gelirse (`ab_dup_`) engellenir.
5. **Çöp Kutusu Koruması:** Kokpitten silinen işlemler kalıcı olarak yok edilmez, `Silinenler` sekmesine zaman damgasıyla arşivlenir.

---

## 📜 4. Sürüm Notları (Changelog)

### 🆕 `v2.3.0-stable` — Samsung Galaxy A36 Responsive & Mobil UX Optimizasyonu (13 Aralık 2026)

**Bir Önceki Sürüme (`v2.2.0-stable`) Göre Neler Değişti?**

* **📱 Samsung Galaxy A36 Özel Responsive Ekran Düzeni (`style.css`):**
  * 6.7 inç geniş Super AMOLED ekran (`384px–412px` viewport) için ana uygulama kapsayıcısı (`max-width: 520px`) ve kart genişlikleri kenar boşlukları dengelenerek yeniden ölçeklendirildi.
  * Android hareket çubuğu (Gesture Bar) ve sanal navigasyon tuşlarının alt menü ile modalların üzerine binmemesi için `100dvh` ve `env(safe-area-inset-bottom)` tam uyumu sağlandı.
* **✨ Üst Akıllı Durum Şeridi & Kart Tipografisi İyileştirmesi:**
  * Cüzdan Hero kartının en üstündeki akıllı durum uyarısında (*"2. Hafta bitimine X gün kaldı..."*) dar ekranda metnin kesilip `...` ile gizlenmesi düzeltildi; metin `white-space: normal` ile iki satıra zarifçe sığacak hale getirildi.
  * Kategori kartlarında (`cat-card-top`) başlık, son işlem özeti ve sağdaki haftalık limit tutarı arasındaki boşluklar (`gap: 8px`) ferahlatıldı.
  * Tüm ana tutarlar (`clamp(24px, 7.2vw, 30px)`) ve kart rakamları ekran genişliğine göre akıcı ölçeklenen yapıya geçirildi.
* **🧭 Alt Navigasyon Çubuğu & Dokunma Ergonomisi (Thumb-Zone):**
  * Alt menü butonlarının (`Cüzdan`, `Defter`, `Hedef Kağıdı`, `+ Harcama`) minimum dokunma yüksekliği `48px` olarak sabitlendi ve SVG ikon boyutları (`22px` / `+` butonu `26px`) tüm mobil tarayıcılarda kilitlendi.
  * `Günlük Defter` ekranındaki 5'li hafta filtresi (`Tümü`, `1. Hafta` – `4. Hafta`) ve kronolojik banka ekstresi akışı tek elle kullanıma uygun şekilde korundu.
* **🔄 Service Worker Önbellek Güncellemesi (`sw.js` `v29`):**
  * Eski deneysel tasarım denemelerinin (`v20`–`v26`) tarayıcı önbelleğinden tamamen temizlenmesi ve en güncel Samsung A36 responsive arayüzünün yüklenmesi için önbellek sürümü **`aile-butcesi-static-v29`** seviyesine yükseltildi.

---

### `v2.2.0-stable` — Uçtan Uca Tam Senkronizasyon (12 Aralık 2026)

* **\[Apps Script `v2.2`\]** Eksik olan `get_period_plan` API aksiyonu eklendi; **Hedef Kağıdı** sekmesinden `Kas 2026 – Oca 2028` arasındaki 15 dönemin tamamı canlı çekilebilir hale getirildi.
* **\[Apps Script `v2.2`\]** `snapshot` açılış hızı 2–3 saniye hızlandırıldı (açılışta 7 dönemlik bekleme döngüsü kaldırılarak tek toplu okuma ile hızlandırıldı).
* **\[Apps Script `v2.2`\]** `readRealCashFromCuzdan_` fonksiyonu yeni çift cüzdan yapısındaki **Kalan Esnek Bakiye** hücresini akıllı taramayla okuyacak şekilde güncellendi.
* **\[Apps Script `v2.2`\]** `parseFlexibleDate_` fonksiyonundaki saat/dakika sıfırlanma hatası giderildi; Defter listesinde gerçek işlem saatleri (`HH:mm`) gösterilmeye başlandı.
* **\[MacroDroid `v2.0`\]** Bildirim gönderim şablonu `"{not_title} - {notification}"` olarak güncellendi; bildirim başlığında kalan kart numarası (`0056`) veya tutar bilgisinin kaçma riski sıfırlandı.
* **\[Mobil Kokpit `v19`\]** `app.js` içindeki yedek dönem projeksiyonlarına (`PERIOD_PLANS`) aylık **`500,00 TL` Bağış** kalemi işlendi; Günlük Defter'e **5'li Hafta Filtresi** (`Tümü`, `W1`–`W4`) ve **Kronolojik Banka Ekstresi** görünümü eklendi.

---

### `v2.1.0` — İkili Cüzdan Dönüşümü

* Tekil hesap özeti kaldırılarak **Esnek Hesap (`43.000 TL`)** ve **Genel Gider Hesabı** ayrımına geçildi.
* `Günlük Defter` toplam harcama formülü dinamik olarak `'Aylık Hedef Kağıdı'!H3` aktif dönem hücresine bağlandı.
* Sabit giderlere aylık `500,00 TL` Bağış kalemi eklendi.

---

### `v1.0.0` — İlk Kurulum

* Zero-Trust `doPost` sunucusu, MacroDroid temel bildirimi ve 3 sekmeli PWA kokpit yayına alındı.

---

## 🚀 5. Sonraki Çalışmalar İçin Yol Haritası (Backlog)

1. **Genel Gider Ödeme Takibi (Kokpit Entegrasyonu):** `Aylık Hedef Kağıdı` Bölüm 2'deki sabit giderlerin (Kredi, Aidat, Fatura, Bağış) ödendi/bekliyor durumunun doğrudan Mobil Kokpit üzerinden işaretlenebilmesi.
2. **Haftalık Bütçe Devir Sistemi:** Bir haftada artan esnek bakiyenin (`W1`) bir sonraki haftaya (`W2`) otomatik devretmesi seçeneği.
3. **Aylık Kapanış Raporu:** Her ayın 4'ünde (dönem kapanışında) Telegram veya e-posta üzerinden otomatik dönem özeti gönderimi.
