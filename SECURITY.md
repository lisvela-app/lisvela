# Güvenlik

Güvenlik açığı bulduysanız lütfen herkese açık olarak bildirmeyin. GitHub deposunda özel güvenlik bildirimi etkinse Security → Report a vulnerability yolunu kullanın. Bildirim sorunun açıklamasını ve yeniden üretme adımlarını içermelidir. Depo sahibi yayından sonra özel güvenlik bildirimini etkinleştirmelidir.

## Bu projede güvenlik

- Gizli anahtarlar ve OAuth istemci sırları hiçbir zaman `VITE_` değişkenlerine, koda veya Git'e konmaz. Yalnızca sunucu tarafı yapılandırmasında tutulur.
- Kullanıcı belirteçleri (Microsoft Graph erişim belirteçleri dahil) veritabanına yazılmaz.
- Satır düzeyi güvenlik (RLS) listeye erişimi üyeliğe göre sınırlar. Üyelik yalnızca doğrulanmış, süreli, tek kullanımlık bir davetle eklenir.
- Davet belirteçleri yalnızca `sha256` özeti olarak saklanır.
- Görev ve adım değişiklikleri `version` sütunuyla iyimser eşzamanlılık koruması altındadır.
- Windows köprüsü (`preload.cjs`) bağlam yalıtımı ve sandbox altında yalnızca iki yöntem sunar; ana süreç istek göndereni ve adresi doğrular.
