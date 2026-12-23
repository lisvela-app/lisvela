# Canlı RLS testi

Supabase REST ve Realtime API’leri geçici A ve B hesaplarıyla sınandı. Chrome’un geçici kalıcı profili A, gizli bağlamı B için kullanıldı. Realtime abonelikleri ayrı API istemcileriyle açıldı. Test hesapları ve onlara bağlı test verileri sonrasında kaldırıldı.

| Adım | Sonuç |
| --- | --- |
| 1 | Geçti. A iki liste, bir görev ve bir adım oluşturdu. |
| 2 | Geçti. Davetsiz B liste, görev, adım ve üyeleri okuyamadı. Ekleme, güncelleme ve silme girişimleri engellendi. A güncelleme olayını aldı, B sıfır olay aldı. |
| 3 | Geçti. B liste kimliğini bilmesine rağmen kendini ekleyemedi veya davet oluşturamadı. |
| 4 | Geçti. Davet sonrası B yalnızca davet edilen listeyi gördü ve güncelleme olayını aldı. |
| 5 | Geçti. Üyelik kaldırılınca B’nin okuması ve güncellemesi engellendi. A güncellemeyi aldı, B yeni olay almadı. |

Olay yokluğu sınırlı gözlem aralıklarında doğrulandı. Supabase DELETE olaylarına RLS uygulamadığı için canlı yayın INSERT ve UPDATE ile sınırlandı. Silmeler abonelere iletilmez.
