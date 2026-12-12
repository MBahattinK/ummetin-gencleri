# Ümmetin Gençleri · Görev Panosu

Gençlik platformunun etkinlikleri için komite ve görev dağılım panosu.

- **Herkes** sayfayı giriş yapmadan görür.
- **Sorumlular** yöneticinin verdiği kişiye özel giriş koduyla girip görev, komite ve etkinlik ekler/düzenler. Görevlerde son düzenleyenin adı görünür.
- **Yöneticiler** "Yetkililer" sekmesinden kişileri adıyla ekler; sistem her birine 8 karakterlik bir kod üretir. Kod kaldırılınca yetki hemen biter.

**İki bölüm:** Erkekler <https://mbahattink.github.io/ummetin-gencleri/>, Hanımlar <https://mbahattink.github.io/ummetin-gencleri/hanimlar/>. Etkinlikler ortaktır; komite ve görevler her bölümün kendinedir. Sorumlu kodu tek bölüme aittir, yönetici kodu ikisini de yönetir. `hanimlar/index.html`, `index.html`'in kopyasıdır (yalnızca `data-sec="h"`, başlık ve `../` yolları farklı); birini değiştirirken diğerini de güncelleyin.

Sayfa GitHub Pages'te yayınlanır, veriler Firebase Firestore'da tutulur.

## Kurulum (bir kez)

1. <https://console.firebase.google.com> adresinde **Proje ekle** ile bir proje açın (Google Analytics gerekmez).
2. **Build > Firestore Database > Veritabanı oluştur**: konum olarak `eur3 (europe-west)` seçin, *üretim modu*nda başlatın.
3. **Firestore > Kurallar** sekmesine bu repodaki `firestore.rules` dosyasının içeriğini yapıştırın, `KURUCU_EPOSTA` yerine kendi Google e-postanızı yazın ve **Yayınla**'ya basın.
4. **Build > Authentication > Sign-in method**: **Anonymous**'u (otomatik temizlik kapalı) ve ilk kurulum için **Google**'ı etkinleştirin.
5. **Authentication > Ayarlar > Yetkilendirilmiş alan adları**: `mbahattink.github.io` ekleyin.
6. **Proje ayarları (dişli) > Genel > Uygulamalarınız > Web (`</>`)**: bir web uygulaması kaydedin (Hosting gerekmez). Çıkan `firebaseConfig` içindeki `apiKey`, `authDomain`, `projectId`, `appId` değerlerini `firebase-config.js` dosyasına yazın.
7. İlk yönetici kodunu oluşturmak için kurucu Google hesabıyla bir kez giriş yapılır ve Yetkililer sekmesinden kendinize "Yönetici" kodu üretilir. Sonrasında herkes kodla girer.

`firebase-config.js` içindeki değerler gizli değildir; kimin ne yazabileceğini `firestore.rules` belirler.
