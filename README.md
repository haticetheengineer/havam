# Havam

Open-Meteo'dan hava durumunu alan, favori şehirleri Supabase'te tutan, Electron ile masaüstünde çalışan hava durumu uygulaması.
Kapadokya Üniversitesi KMYO, "Yapay Zekâ Destekli Modern Yazılım Geliştirme".

## Özellikler

- Şehir arama (yazarken öneriler gelir)
- Anlık hava: sıcaklık, hissedilen, nem, rüzgâr ve yönü, UV, basınç, gün doğumu/batımı
- 24 saatlik tahmin ve sıcaklık grafiği
- 7 günlük tahmin, haftalık ölçekte sıcaklık aralığı çubukları
- Favori şehirler (Supabase) ve her birinin anlık sıcaklığı
- Arka plan havaya ve gece-gündüze göre değişir (açık, bulutlu, yağmurlu, karlı, sisli, fırtınalı, gece)
- Her 15 dakikada bir kendiliğinden yenilenir

## Gereksinimler

- Node.js 26 LTS (en az 22.12)
- Bir Supabase projesi (yalnızca favoriler için; olmadan da hava durumu çalışır)

## Kurulum

1. Bağımlılıkları kur:
   ```
   npm install
   ```
2. Supabase'te `supabase/kurulum.sql` dosyasını SQL Editor'de çalıştır.
3. `.env.example` dosyasını kopyala, adını `.env` yap ve kendi Supabase URL'ini ve publishable anahtarını yaz.

## Çalıştırma

```
npm start
```

## Testler

```
npx vitest
```

## Proje yapısı

| Dosya | Görevi |
| --- | --- |
| `main.js`, `preload.js` | Electron ana süreci ve güvenli köprü |
| `index.html`, `style.css` | Arayüz ve havaya göre değişen tasarım |
| `app.js` | Open-Meteo'dan veri alır, ekranı çizer, favorileri Supabase'te tutar |
| `src/hava.js` | Saf fonksiyonlar: hava kodları, rüzgâr yönü, UV, saatlik/günlük veri, grafik yolu |
| `tests/hava.test.js` | `src/hava.js` için 19 test |
| `supabase/kurulum.sql` | `favori_sehirler` tablosu, RLS kuralları ve deneme verisi |

## Veri kaynağı

Hava verisi [Open-Meteo.com](https://open-meteo.com) servisinden alınır (CC BY 4.0, atıf zorunlu).
Ücretsiz sürüm yalnızca ticari olmayan kullanım içindir ve günde 10.000 çağrı sınırı vardır. API anahtarı gerekmez.

## Yapay zekâ kullanım beyanı

| Ne için | Hangi araç | Nasıl doğruladım |
| --- | --- | --- |
| (doldur) | (doldur) | (doldur) |
