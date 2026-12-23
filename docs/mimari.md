# Mimari

Bu belge Lisvela'nın kod yapısını ve veri akışını özetler. Yeni kod eklerken veya bir hatayı incelerken başlangıç noktasıdır.

## Katmanlar

```
src/            — tarayıcı istemcisi (TypeScript, Vite ile derlenir)
  main.ts       — uygulama ekranı: listeler, görevler, adımlar, üyelik, Realtime
  graph.ts      — Microsoft Graph To Do okuma (MSAL ile belirteç alımı)
  auth.ts       — Microsoft popup/redirect dönüşünü tamamlama
  landing.ts    — tanıtım sitesi + gizlilik sayfası (veri sorumlusu/destek dolgusu)
  install.ts    — PWA kurulum istemi + çevrimdışı durumu
  demo.ts       — yerel örnek demo istemcisi
desktop/        — Electron Windows uygulaması (CommonJS)
  main.cjs      — yerel HTTP sunucusu, OAuth dönüşü, MSAL Node, IPC köprüsü
  preload.cjs   — güvenli `window.lisvelaDesktop` köprüsü
supabase/migrations/ — sıralı SQL geçişleri (şema, RLS, RPC'ler)
scripts/        — derleme, doğrulama ve paketleme betikleri
docs/           — tasarım, doğrulama ve yayın belgeleri
public/         — PWA manifest, service worker, marka varlıkları
```

## Kimlik doğrulama

1. İstemci Supabase `signInWithOAuth` ile Google veya Microsoft'tan oturum ister (PKCE).
2. Web/pwa: tarayıcı `/app.html`'e döner. Windows: `/oauth-callback` yerel dönüşü `desktop/main.cjs` yönetir ve `exchangeCodeForSession` ile kodu değiştirir.
3. Microsoft To Do aktarımı **ayrı** bir adımdır; MSAL ile `Tasks.Read` kapsamında bir Microsoft Graph belirteci alınır. Web'de `@azure/msal-browser`, Windows'ta `@azure/msal-node`. Bu belirteç veritabanına yazılmaz.

## Veri modeli

- `lists` — liste; sahibi `owner_id`. `source_id` içe aktarma kaynağını temsil eder ve `(owner_id, source_id)` tekrar aktarımı önler.
- `list_members` — üyelik; üye başına liste erişimini tanımlar.
- `tasks` — görev; `list_id` ile listeye bağlı, `version` ile iyimser eşzamanlılık, `created_at` ile eklenme sırası. `due_at` JSONB'dir: saatli son tarihler UTC anına çevrilir, To Do'dan gelen saat içermeyen son tarihler `allDay` ile takvim günü olarak saklanır ve saat gösterilmez; `reminder_at` `timestamptz` değeridir.
- `steps` — adım; `task_id` ile göreve bağlı, `position` ile sıra.
- `private.invitations` — davet; yalnızca `sha256` özet tutulur, 7 gün geçerli, tek kullanımlık.

Sahiplik güvenliği RLS ve `security definer` RPC'lerle sağlanır. Üyelik yalnızca doğrulanmış davetle eklenir; yalnızca liste sahibi üyeyi çıkarabilir.

## Eşzamanlılık

Görev ve adım güncellemeleri `version` sütunuyla korunur; istemci güncellemeyi beklenen sürümle sınırlar. Sürüm uyuşmazsa istemci "kayıt değişti" bildirir ve yeniden yükler. Supabase Realtime `INSERT` ve `UPDATE` yayınlar; `DELETE` olayları RLS uygulanmadığı için yayınlanmaz — istemci silinen kayıtları yenileme ile uzaklaştırır.

## Doğrulama

- `verify` — canlı veriye dokunmadan tüm yerel kontrolleri sırayla çalıştırır.
- `verify:db` — yerel PGlite üzerinde migration'ları uygular ve RLS, davet, tekrar aktarım ve sürüm kontrolünü doğrular.
- `test:ui` — Playwright ile arayüz akışını ve üç ekran genişliğini doğrular (sahte Supabase).
- `verify:live` — geçici hesaplarla canlı Supabase RLS/Realtime doğrulaması (yalnızca geçici `lisvela-rls` hesaplarıyla).
- `check:release` — yayına hazır değerleri (HTTPS adresi, destek e-postası, veri sorumlusu) denetler.
