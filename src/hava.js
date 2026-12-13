// Hava durumu için saf fonksiyonlar: ekrana, internete ve Supabase'e dokunmaz.

// Open-Meteo hava kodları (WMO). Her kod: [açıklama, gündüz simgesi, gece simgesi, tema]
const HAVA_KODLARI = {
  0: ['Açık', '☀️', '🌙', 'acik'],
  1: ['Çoğunlukla açık', '🌤️', '🌙', 'acik'],
  2: ['Parçalı bulutlu', '⛅', '☁️', 'bulut'],
  3: ['Kapalı', '☁️', '☁️', 'bulut'],
  45: ['Sisli', '🌫️', '🌫️', 'sis'],
  48: ['Kırağılı sis', '🌫️', '🌫️', 'sis'],
  51: ['Hafif çisenti', '🌦️', '🌧️', 'yagmur'],
  53: ['Çisenti', '🌦️', '🌧️', 'yagmur'],
  55: ['Yoğun çisenti', '🌧️', '🌧️', 'yagmur'],
  56: ['Donan çisenti', '🌧️', '🌧️', 'yagmur'],
  57: ['Yoğun donan çisenti', '🌧️', '🌧️', 'yagmur'],
  61: ['Hafif yağmur', '🌦️', '🌧️', 'yagmur'],
  63: ['Yağmur', '🌧️', '🌧️', 'yagmur'],
  65: ['Şiddetli yağmur', '🌧️', '🌧️', 'yagmur'],
  66: ['Donan yağmur', '🌧️', '🌧️', 'yagmur'],
  67: ['Şiddetli donan yağmur', '🌧️', '🌧️', 'yagmur'],
  71: ['Hafif kar', '🌨️', '🌨️', 'kar'],
  73: ['Kar', '❄️', '❄️', 'kar'],
  75: ['Yoğun kar', '❄️', '❄️', 'kar'],
  77: ['Kar taneleri', '🌨️', '🌨️', 'kar'],
  80: ['Hafif sağanak', '🌦️', '🌧️', 'yagmur'],
  81: ['Sağanak', '🌧️', '🌧️', 'yagmur'],
  82: ['Şiddetli sağanak', '⛈️', '⛈️', 'firtina'],
  85: ['Kar sağanağı', '🌨️', '🌨️', 'kar'],
  86: ['Yoğun kar sağanağı', '❄️', '❄️', 'kar'],
  95: ['Gök gürültülü fırtına', '⛈️', '⛈️', 'firtina'],
  96: ['Dolulu fırtına', '⛈️', '⛈️', 'firtina'],
  99: ['Şiddetli dolulu fırtına', '⛈️', '⛈️', 'firtina'],
};

const GUN_ADLARI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const KISA_GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
  'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/**
 * Hava kodunu açıklamaya, simgeye ve arka plan temasına çevirir.
 * Gece açık havanın teması "gece" olur.
 * @param {number} kod
 * @param {boolean} gunduzMu
 * @returns {{ aciklama: string, simge: string, tema: string }}
 */
export function havaBilgisi(kod, gunduzMu = true) {
  const kayit = HAVA_KODLARI[kod] || ['Bilinmiyor', '🌡️', '🌡️', 'bulut'];
  const [aciklama, gunduzSimge, geceSimge, tema] = kayit;
  return {
    aciklama,
    simge: gunduzMu ? gunduzSimge : geceSimge,
    tema: !gunduzMu && (tema === 'acik' || tema === 'bulut') ? 'gece' : tema,
  };
}

/**
 * Rüzgârın geldiği yönü yazar: 0 → "K", 45 → "KD", 225 → "GB"
 * @param {number} derece
 */
export function ruzgarYonu(derece) {
  const yonler = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  const normal = ((derece % 360) + 360) % 360;
  return yonler[Math.round(normal / 45) % 8];
}

/**
 * UV indeksinin seviyesini yazar.
 * @param {number} uv
 */
export function uvSeviyesi(uv) {
  if (uv < 3) return 'Düşük';
  if (uv < 6) return 'Orta';
  if (uv < 8) return 'Yüksek';
  if (uv < 11) return 'Çok yüksek';
  return 'Aşırı';
}

/**
 * "2026-12-08T14:00" → "14:00"
 */
export function saatYaz(isoZaman) {
  return isoZaman.slice(11, 16);
}

/**
 * Open-Meteo'nun saatlik verisinden şimdiki saatten başlayarak N saat alır.
 * @param {{ time: string[], temperature_2m: number[], precipitation_probability: number[], weather_code: number[], is_day: number[] }} saatlik
 * @param {string} simdi  Open-Meteo'nun current.time değeri, ör. "2026-12-08T14:15"
 * @param {number} adet
 */
export function saatlikDilim(saatlik, simdi, adet = 24) {
  const buSaat = simdi.slice(0, 13); // "2026-12-08T14"
  let baslangic = saatlik.time.findIndex((t) => t.slice(0, 13) === buSaat);
  if (baslangic === -1) baslangic = 0;
  return saatlik.time.slice(baslangic, baslangic + adet).map((zaman, i) => {
    const j = baslangic + i;
    return {
      saat: i === 0 ? 'Şimdi' : saatYaz(zaman),
      sicaklik: Math.round(saatlik.temperature_2m[j]),
      yagis: saatlik.precipitation_probability?.[j] ?? 0,
      ...havaBilgisi(saatlik.weather_code[j], saatlik.is_day?.[j] !== 0),
    };
  });
}

/**
 * Günlük veriyi listeye çevirir. İlk gün "Bugün", ikinci gün "Yarın" olarak adlandırılır.
 */
export function gunlukListe(gunluk) {
  return gunluk.time.map((tarih, i) => {
    const [y, a, g] = tarih.split('-').map(Number);
    const haftaGunu = new Date(Date.UTC(y, a - 1, g)).getUTCDay();
    let ad = KISA_GUNLER[haftaGunu];
    if (i === 0) ad = 'Bugün';
    if (i === 1) ad = 'Yarın';
    return {
      tarih,
      ad,
      enDusuk: Math.round(gunluk.temperature_2m_min[i]),
      enYuksek: Math.round(gunluk.temperature_2m_max[i]),
      yagis: gunluk.precipitation_probability_max?.[i] ?? 0,
      ...havaBilgisi(gunluk.weather_code[i], true),
    };
  });
}

/**
 * 7 günlük listede bir günün sıcaklık çubuğunun yerini hesaplar (yüzde olarak).
 * Böylece bütün günlerin çubukları aynı ölçekte olur.
 * @returns {{ sol: number, genislik: number }}
 */
export function aralikCubugu(enDusuk, enYuksek, genelEnDusuk, genelEnYuksek) {
  const aralik = genelEnYuksek - genelEnDusuk;
  if (aralik <= 0) return { sol: 0, genislik: 100 };
  const sol = ((enDusuk - genelEnDusuk) / aralik) * 100;
  const genislik = Math.max(((enYuksek - enDusuk) / aralik) * 100, 4);
  return { sol: Math.round(sol), genislik: Math.round(Math.min(genislik, 100 - sol)) };
}

/**
 * Sıcaklık grafiği için SVG çizgi yolu üretir.
 * @param {number[]} degerler
 * @param {number} genislik
 * @param {number} yukseklik
 * @param {number} bosluk  üstten ve alttan bırakılan boşluk
 * @returns {{ yol: string, noktalar: { x: number, y: number }[] }}
 */
export function grafikYolu(degerler, genislik, yukseklik, bosluk = 10) {
  if (degerler.length === 0) return { yol: '', noktalar: [] };
  const enAz = Math.min(...degerler);
  const enCok = Math.max(...degerler);
  const aralik = enCok - enAz || 1;
  const adim = degerler.length > 1 ? genislik / (degerler.length - 1) : 0;
  const noktalar = degerler.map((d, i) => ({
    x: Math.round(i * adim * 10) / 10,
    y: Math.round((bosluk + (1 - (d - enAz) / aralik) * (yukseklik - 2 * bosluk)) * 10) / 10,
  }));
  const yol = noktalar.map((n, i) => `${i === 0 ? 'M' : 'L'}${n.x} ${n.y}`).join(' ');
  return { yol, noktalar };
}

/**
 * Şehir arama sonucunu tek satırlık etikete çevirir: "Nevşehir, Türkiye"
 * İl adı şehir adından farklıysa ekler: "Ürgüp, Nevşehir, Türkiye"
 */
export function sehirEtiketi({ ad, bolge, ulke }) {
  const parcalar = [ad];
  if (bolge && bolge !== ad) parcalar.push(bolge);
  if (ulke) parcalar.push(ulke);
  return parcalar.join(', ');
}

/**
 * Open-Meteo şehir arama cevabını uygulamanın kullandığı biçime çevirir.
 */
export function aramaSonuclariniCoz(yanit) {
  if (!yanit || !Array.isArray(yanit.results)) return [];
  return yanit.results.map((s) => ({
    ad: s.name,
    bolge: s.admin1 || '',
    ulke: s.country || '',
    enlem: s.latitude,
    boylam: s.longitude,
  }));
}

/**
 * Favoriye eklenecek şehri kontrol eder.
 */
export function sehirGecerliMi(sehir) {
  if (!sehir || typeof sehir.ad !== 'string' || sehir.ad.trim() === '') return false;
  if (typeof sehir.enlem !== 'number' || sehir.enlem < -90 || sehir.enlem > 90) return false;
  if (typeof sehir.boylam !== 'number' || sehir.boylam < -180 || sehir.boylam > 180) return false;
  return true;
}

/**
 * Bir şehrin favorilerde olup olmadığını koordinata bakarak bulur (küçük farkları yok sayar).
 */
export function favorideMi(favoriler, sehir) {
  return favoriler.some((f) => Math.abs(f.enlem - sehir.enlem) < 0.01 && Math.abs(f.boylam - sehir.boylam) < 0.01);
}

/**
 * Uzun tarih: "2026-12-08T14:15" → "8 Aralık Salı, 14:15"
 */
export function uzunTarih(isoZaman) {
  const [y, a, g] = isoZaman.slice(0, 10).split('-').map(Number);
  const haftaGunu = new Date(Date.UTC(y, a - 1, g)).getUTCDay();
  return `${g} ${AYLAR[a - 1]} ${GUN_ADLARI[haftaGunu]}, ${saatYaz(isoZaman)}`;
}
