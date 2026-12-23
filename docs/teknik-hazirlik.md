# Teknik hazırlık

## Microsoft Graph

Kişisel Microsoft hesaplarına açık bir Entra uygulama kaydı gerekir. Web istemcisi için yönlendirme adresi tanımlanır. Kullanıcı onayı ile `Tasks.Read` izni istenir. Liste, görev ve adımlar Graph üzerinden okunur. Sayfalama bağlantıları izlenir. Erişim belirteçleri görev verilerinden ayrı tutulur.

Kaynaklar:
- [Liste uç noktası](https://learn.microsoft.com/en-us/graph/api/todo-list-lists?view=graph-rest-1.0)
- [Görev uç noktası](https://learn.microsoft.com/en-us/graph/api/todotasklist-list-tasks?view=graph-rest-1.0)
- [İzinler](https://learn.microsoft.com/en-us/graph/permissions-reference#tasksread)

Microsoft, To Do uygulamalarının 30 Haziran 2027’de kapanacağını ve API bağlantılarının ayrı bir takvimle sonlandırılacağını belirtiyor. [Microsoft geçiş rehberi](https://support.microsoft.com/en-us/planner/to-do-to-planner)

## Supabase

Bir Supabase projesi açılacak. Önerilen tablolar: `lists`, `list_members`, `tasks`, `steps`, `invitations`. Her görev ve adım ayrı satırda tutulacak. Erişim kuralları üyeliğe göre uygulanacak. Davetler süreli, rastgele üretilmiş ve sunucuda özeti saklanan belirteçlerle kabul edilecek. Üyelik ekleme işlemi yalnızca doğrulanmış davet üzerinden yapılacak.

## Geliştirme başladığında

1. TypeScript web iskeletini ve oturum açmayı kur.
2. Graph verilerini sayfalayarak oku; içe aktarmada tekrarları önle.
3. Veritabanı geçişlerini ve erişim kurallarını oluştur.
4. İkinci hesabı davetle ekle; eşzamanlı değişiklikleri iki hesapla gözlemle.
5. Hatırlatıcıların zaman dilimi ve bildirim davranışını doğrula.

Gizli anahtarlar ve kullanıcı belirteçleri depoya eklenmez. Hesap kayıtları ve proje ayarları henüz oluşturulmadı.
