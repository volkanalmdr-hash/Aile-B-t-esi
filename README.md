Aile Bütçesi · Mobil Kokpit PWA (v8.2.0)

Kişisel ve aile bütçesi yönetimi, haftalık esnek harcama takibi, sabit gider yönetimi ve borç eritme (KMH sıfırlama) hedefleri için geliştirilmiş; Garanti BBVA Mobil tasarım dilini (Aydınlık + Karanlık Mod) benimseyen tek dosya mimarili İlerici Web Uygulaması (PWA).

🤖 Yapay Zekâ (Gemini) Çalışma & Devir Protokolü

AI Asistan İçin Sistem Notu: Kullanıcı bu dosyayı paylaştığında projeyi sıfırdan kurgulama; aşağıdaki mevcut mimariyi, tasarım token'larını ve çalışma kurallarını %100 koruyarak doğrudan mevcut index.html dosyası üzerinden güncelleme yapmaya başla.

Çalışma Tarzımız & Kesin Kurallar

1. Tek Dosya Bütünlüğü (index.html): HTML, CSS (<style>) ve JavaScript (<script>) tek bir index.html dosyasında tutulur. Kod verirken veya düzenlerken mevcut Google E-Tablo API fonksiyonlarını, DOM ID'lerini ve çalışan iş mantığını asla silme veya ... ile kısaltma.
2. Garanti BBVA Mobil UI Disiplini:
	• Yarım açılan web modalları (popup/bottom sheet) yasaktır; tüm form ve detay ekranları sağdan sola pürüzsüz kayan tam sayfa (translateX(100%) -> 0) olarak açılır ve bu ekranlarda alt navigasyon barı gizlenir.
	• Ana aksiyon rengi olan Garanti yeşili (#008744 / #00A859) yalnızca birincil butonlarda (CTA), aktif sekme/hafta seçimlerinde ve pozitif bakiye vurgularında kullanılır; tüm ekrana yayılmaz.
	• Tüm açılır/kapanır çekmeceler (Hero detayı, Sabit Ödemeler, Kategori alt listeleri) 0.16s cubic-bezier(0.2, 0.9, 0.3, 1) seri animasyon hızıyla çalışır.
3. Adım Adım ve Doğrulanabilir İlerleme: Büyük değişiklikleri tek seferde karmaşıklaştırmak yerine, mevcut çalışan yapıyı bozmadan net ve odaklı adımlarla ilerle.

1. Proje Dosya Mimarisi

• index.html: Uygulamanın tüm arayüzünü, aydınlık/karanlık tema sistemini, animasyonlarını ve Google Apps Script API istemcisini barındıran ana tek parça uygulama dosyası.
• manifest.json: Android/iOS ana ekran kurulumu (display: "standalone"), tam ekran sistem çubuğu renkleri (#070B12) ve harici PNG dosyasına bağımlı olmayan gömülü SVG uygulama ikonu (data:image/svg+xml).
• sw.js (Service Worker): Ağ öncelikli (Network-First) stratejisiyle çalışır; GitHub'a yeni index.html yüklendiğinde manuel sürüm numarası değiştirmeye gerek kalmadan en güncel arayüzü getirir, internet kesikse önbellekten açar.
• Code.gs (Google Apps Script Backend): Google E-Tablo ile haberleşen sunucu tarafı API köprüsü (snapshot, add_expense, update_expense, delete_expense, restore_expense, sabit ödeme ve dönem verileri).

2. Görsel Tasarım Sistemi (Garanti BBVA Mobil Uyumu)


Renk Token'ları

• Aydınlık Mod ([data-theme="light"]):
	• Ana Zemin (--bg-app): #F2F4F7 (Soğuk açık gri)
	• Kart Yüzeyleri (--bg-card): #FFFFFF (1px solid #E2E8F0)
	• Kurumsal Ana Metin (--text-primary): #072146 (BBVA Core Navy)
	• Detay & Yönlendirme Vurgusu (--brand-blue): #0066B3
	• Birincil Aksiyon & Aktif Seçim (--accent): #008744 (Garanti Yeşili)
• Karanlık Mod ([data-theme="dark"]):
	• Ana Zemin (--bg-app): #0B0D10 (Saf koyu siyah)
	• Kart Yüzeyleri (--bg-card): #16191D (Nötr koyu füme/antrasit)
	• İç Katmanlar (--hero-pill-bg): #1E2228
	• Turkuaz-Mavi Vurgu (--brand-blue): #38BDF8
	• Birincil Aksiyon (--accent): #00A859

Tipografi & Para Formatı Standardı

• Font Ailesi: Plus Jakarta Sans (başlıklar ve ana bakiyeler) + Inter (gövde, tarihler ve listeler).
• Para Birimi Kuralları: Tüm ana bakiyeler ve işlem tutarları font-variant-numeric: tabular-nums ile kuruşlu (00 dahil) gösterilir; kuruş hanesi ve TL birimi (11px, opacity: 0.65) ana rakamın taban çizgisine (vertical-align: baseline) hizalanır. Sadece sabit tavan/limit etiketleri tam sayıdır.

3. Ekran Yapısı ve Navigasyon


Ortak Hero Üst Satır Standardı

Üç ana sekmenin de en üst satırı tek çizgide ve aynı yükseklikte standartlaştırılmıştır:
1. Cüzdan (ESNEK HESAP · ARA 2026):
	• Sağ üstte banka hesabındaki gerçek nakit rozeti (Cüzdan!E6) ve ⋮ sistem menüsü.
	• Kalan haftalık bakiye + sağında metinsiz yuvarlak ok (⌄) ile açılıp kapanan Günlük Limit (içinde Haftalık Tavan bilgisi) ve Bugün Harcanan (içinde Haftalık Harcanan bilgisi) çekmecesi.
	• Harcama hızı çubuğu, 4'lü hafta seçici, limit aşımı varsa öne çıkan akıllı uyarı şeridi ve tek ekrana sığan 5 monokrom çizgisel ikonlu kategori kartı (Market & Yemek, Online Alışveriş, Kozmetik & Bakım, Fırın, Ulaşım & Sağlık, Diğer Harcamalar).
2. Defter (HAREKETLER · ARA 2026):
	• İşlem adedi rozeti, seçili dönem/filtre toplam tutarı, entegre arama çubuğu (metin girildiğinde beliren ✕ temizleme butonlu) ve 5'li dönem/hafta seçici (Tümü, 1. Hafta–4. Hafta).
	• Tarih gruplamalı (Bugün, Dün, 12 Aralık Cumartesi vb.) ve solunda Gün + Ay/Saat bloğu (15 / Ara · 12:01) bulunan banka ekstresi listesi.
3. Hedef Kağıdı (HEDEF KAĞIDI · MAY 2027):
	• %8 Hedef ilerleme rozeti, 120.952,66 TL KMH borç eritme çubuğu, yan yana Toplam Gelir (Yeşil) ve Toplam Gider (Mercan) çift halka grafikleri (Donut Chart) ve altında Borca Giden Net Fazla bandı.
	• 2. Sırada Sabit Ödemeler: Varsayılan olarak kapalı açılır; üzerinde Tümü / Bekleyen / Ödenen hap filtresi bulunur.
	• 3. Sırada Özgürlük Kilometre Taşları: Şubat 2027 – Mayıs 2027+ arası borçsuzluğa giden dönüm noktaları.

Alt Navigasyon & Yana Kayan Tam Sayfa Ekranlar

• 4 Eşit Sütunlu Alt Bar: Cüzdan · Defter · Hedef Kağıdı · İşlemler (Cüzdan ve Defter'de yuvarlak yeşil +, Hedef Kağıdı'nda Ödeme Yap kart ikonu).
• Sağdan Sola Kayan Tam Sayfalar (← Başlık):
	• ← Harcama Ekle
	• ← Borç / Sabit Ödeme Yap
	• ← İşlem Detayı (Dekont özeti, düzenleme ve geri alma destekli silme)
	• ← Dönem & Sistem Ayarları (Özel alt çekmece dönem seçici, Aydınlık/Karanlık tema geçişi, E-Tablo köprü ayarları)
• Kaydırma & Açılış Kuralları: Uygulama her zaman Cüzdan sekmesiyle başlar, sekme geçişlerinde sayfa en tepeden (scrollTop = 0) açılır ve görünür dikey scrollbar gizlidir.

4. Gelecek Geliştirme Fikirleri (Opsiyonel Yol Haritası)

• [ ] Hedef Kağıdı sekmesinin en altındaki 3. kilometre taşı için alt kaydırma nefes payının (padding-bottom) biraz artırılması.
• [ ] Aylık bazda borç azalışını veya kategori dağılımını gösteren geçmiş dönem karşılaştırma grafiği.
• [ ] Haftalık artan bakiyenin bir sonraki haftaya otomatik devredilmesi (Devir Sistemi).
