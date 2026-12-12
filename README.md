# Ümmetin Gençleri · Görev Panosu

Gençlik platformunun etkinlikleri için komite ve görev dağılım panosu.

- **Herkes** sayfayı giriş yapmadan görür.
- **Sorumlular** Google hesabıyla giriş yapıp görev, komite ve etkinlik ekler/düzenler.
- **Yöneticiler** "Yetkililer" sekmesinden sorumluları ekleyip çıkarır.

Sayfa GitHub Pages'te yayınlanır, veriler Firebase Firestore'da tutulur.

## Kurulum (bir kez)

1. <https://console.firebase.google.com> adresinde **Proje ekle** ile bir proje açın (Google Analytics gerekmez).
2. **Build > Firestore Database > Veritabanı oluştur**: konum olarak `eur3 (europe-west)` seçin, *üretim modu*nda başlatın.
3. **Firestore > Kurallar** sekmesine bu repodaki `firestore.rules` dosyasının içeriğini yapıştırın, `KURUCU_EPOSTA` yerine kendi Google e-postanızı yazın ve **Yayınla**'ya basın.
4. **Build > Authentication > Başlayın > Sign-in method**: **Google**'ı etkinleştirin.
5. **Authentication > Ayarlar > Yetkilendirilmiş alan adları**: `mbahattink.github.io` ekleyin.
6. **Proje ayarları (dişli) > Genel > Uygulamalarınız > Web (`</>`)**: bir web uygulaması kaydedin (Hosting gerekmez). Çıkan `firebaseConfig` içindeki `apiKey`, `authDomain`, `projectId`, `appId` değerlerini `firebase-config.js` dosyasına yazın.
7. Sayfayı açıp **Sorumlu girişi** ile kurucu hesapla girin. Pano boşsa çıkan düğmeyle başlangıç komitelerini, etkinliği ve taslak görevleri ekleyin; sonra görevlere tıklayıp üstlenenleri ve son tarihleri doldurun.
8. **Yetkililer** sekmesinden komite sorumlularının Gmail adreslerini ekleyin.

`firebase-config.js` içindeki değerler gizli değildir; kimin ne yazabileceğini `firestore.rules` belirler.
