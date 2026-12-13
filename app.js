// app.js: Arayüzü yönetir, Open-Meteo'dan hava durumunu alır, favorileri Supabase'te tutar.
import {
  havaBilgisi,
  ruzgarYonu,
  uvSeviyesi,
  saatYaz,
  saatlikDilim,
  gunlukListe,
  aralikCubugu,
  grafikYolu,
  sehirEtiketi,
  aramaSonuclariniCoz,
  sehirGecerliMi,
  favorideMi,
  uzunTarih,
} from './src/hava.js';

const VARSAYILAN_SEHIR = { ad: 'Nevşehir', bolge: 'Nevşehir', ulke: 'Türkiye', enlem: 38.6244, boylam: 34.7239 };
const SAATLIK_GENISLIK = 64; // CSS'teki .saatlik grid-auto-columns ile aynı olmalı

const $ = (id) => document.getElementById(id);
let db = null;
let favoriler = [];
let seciliSehir = VARSAYILAN_SEHIR;
let aramaSonuclari = [];
let aramaZamanlayici = null;

function hataGoster(mesaj) {
  $('hata').textContent = mesaj;
  $('hata').hidden = false;
}

function hatayiGizle() {
  $('hata').hidden = true;
}

function ogeOlustur(etiket, sinif, yazi) {
  const oge = document.createElement(etiket);
  if (sinif) oge.className = sinif;
  if (yazi !== undefined) oge.textContent = yazi; // textContent: dışarıdan gelen metin HTML olarak çalışmaz
  return oge;
}

// ---------- Open-Meteo ----------

function tahminAdresi(enlem, boylam) {
  const parametreler = new URLSearchParams({
    latitude: enlem,
    longitude: boylam,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: 7,
  });
  return `https://api.open-meteo.com/v1/forecast?${parametreler}`;
}

async function jsonGetir(adres) {
  const cevap = await fetch(adres);
  if (!cevap.ok) throw new Error(`Sunucu ${cevap.status} hatası verdi.`);
  return cevap.json();
}

async function tahminiYukle(sehir) {
  seciliSehir = sehir;
  favoriListesiniCiz(); // aktif şehri hemen işaretle
  try {
    const tahmin = await jsonGetir(tahminAdresi(sehir.enlem, sehir.boylam));
    hatayiGizle();
    tahminiCiz(tahmin);
  } catch (hata) {
    hataGoster(`Hava durumu alınamadı. İnternet bağlantını kontrol et. (${hata.message})`);
  }
}

// ---------- Çizim ----------

function tahminiCiz(tahmin) {
  const simdi = tahmin.current;
  const gunluk = gunlukListe(tahmin.daily);
  const bilgi = havaBilgisi(simdi.weather_code, simdi.is_day === 1);

  document.body.dataset.tema = bilgi.tema;
  $('sehir-adi').textContent = seciliSehir.ad;
  $('sehir-adi').title = sehirEtiketi(seciliSehir);
  $('tarih').textContent = uzunTarih(simdi.time);
  $('anlik-sicaklik').textContent = `${Math.round(simdi.temperature_2m)}°`;
  $('anlik-simge').textContent = bilgi.simge;
  $('durum').textContent = bilgi.aciklama;
  $('en-yuksek-dusuk').textContent = `En yüksek ${gunluk[0].enYuksek}° · En düşük ${gunluk[0].enDusuk}°`;
  $('guncelleme').textContent = saatYaz(simdi.time);
  favoriDugmesiniGuncelle();

  detaylariCiz(simdi, tahmin.daily);
  saatlikCiz(saatlikDilim(tahmin.hourly, simdi.time, 24));
  gunlukCiz(gunluk);
}

function detaylariCiz(simdi, gunluk) {
  const uv = gunluk.uv_index_max[0] ?? 0;
  const detaylar = [
    ['Hissedilen', `${Math.round(simdi.apparent_temperature)}°`, simdi.apparent_temperature < simdi.temperature_2m ? 'Rüzgâr serinletiyor' : 'Gerçeğe yakın'],
    ['Nem', `%${simdi.relative_humidity_2m}`, simdi.relative_humidity_2m > 70 ? 'Nemli' : 'Rahat'],
    ['Rüzgâr', `${Math.round(simdi.wind_speed_10m)} km/s`, `${ruzgarYonu(simdi.wind_direction_10m)} yönünden`],
    ['UV indeksi', String(Math.round(uv)), uvSeviyesi(uv)],
    ['Basınç', `${Math.round(simdi.pressure_msl)}`, 'hPa'],
    ['Gün doğumu', saatYaz(gunluk.sunrise[0]), `Batım ${saatYaz(gunluk.sunset[0])}`],
  ];
  const kutu = $('detaylar');
  kutu.innerHTML = '';
  for (const [ad, deger, alt] of detaylar) {
    const kart = ogeOlustur('div', 'cam detay');
    const degerOgesi = ogeOlustur('strong', '', deger);
    if (ad === 'Rüzgâr') {
      // Ok, rüzgârın estiği yönü gösterir (geldiği yönün tersi)
      const ok = ogeOlustur('span', 'ruzgar-ok', '↑');
      ok.style.transform = `rotate(${simdi.wind_direction_10m + 180}deg)`;
      degerOgesi.append(ok);
    }
    kart.append(ogeOlustur('span', '', ad), degerOgesi, ogeOlustur('small', '', alt));
    kutu.append(kart);
  }
}

function saatlikCiz(saatler) {
  const kutu = $('saatlik');
  kutu.innerHTML = '';

  for (const s of saatler) {
    const sutun = ogeOlustur('div', 'saat');
    sutun.append(
      ogeOlustur('span', 's-saat', s.saat),
      ogeOlustur('span', 's-simge', s.simge),
      ogeOlustur('span', 's-yagis', s.yagis >= 10 ? `%${s.yagis}` : ''),
      ogeOlustur('span', 's-bosluk'),
      ogeOlustur('span', 's-sicaklik', `${s.sicaklik}°`),
    );
    kutu.append(sutun);
  }

  // Sıcaklık çizgisi: SVG öğeleri createElementNS ile oluşturulur
  const genislik = (saatler.length - 1) * SAATLIK_GENISLIK;
  const yukseklik = 64;
  const { yol, noktalar } = grafikYolu(saatler.map((s) => s.sicaklik), genislik, yukseklik, 10);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'grafik');
  svg.setAttribute('width', String(genislik));
  svg.setAttribute('height', String(yukseklik));
  svg.setAttribute('aria-hidden', 'true');

  const defs = document.createElementNS(ns, 'defs');
  const dolgu = document.createElementNS(ns, 'linearGradient');
  dolgu.setAttribute('id', 'grafik-dolgu');
  dolgu.setAttribute('x1', '0'); dolgu.setAttribute('y1', '0'); dolgu.setAttribute('x2', '0'); dolgu.setAttribute('y2', '1');
  for (const [konum, opaklik] of [['0', '0.35'], ['1', '0']]) {
    const durak = document.createElementNS(ns, 'stop');
    durak.setAttribute('offset', konum);
    durak.setAttribute('stop-color', '#ffffff');
    durak.setAttribute('stop-opacity', opaklik);
    dolgu.append(durak);
  }
  defs.append(dolgu);

  const alan = document.createElementNS(ns, 'path');
  alan.setAttribute('class', 'alan');
  alan.setAttribute('d', `${yol} L${genislik} ${yukseklik} L0 ${yukseklik} Z`);
  const cizgi = document.createElementNS(ns, 'path');
  cizgi.setAttribute('class', 'cizgi');
  cizgi.setAttribute('d', yol);
  svg.append(defs, alan, cizgi);
  for (const n of noktalar) {
    const nokta = document.createElementNS(ns, 'circle');
    nokta.setAttribute('cx', String(n.x));
    nokta.setAttribute('cy', String(n.y));
    nokta.setAttribute('r', '3');
    svg.append(nokta);
  }
  kutu.append(svg);
}

function gunlukCiz(gunler) {
  const kutu = $('gunluk');
  kutu.innerHTML = '';
  const genelEnDusuk = Math.min(...gunler.map((g) => g.enDusuk));
  const genelEnYuksek = Math.max(...gunler.map((g) => g.enYuksek));

  for (const g of gunler) {
    const satir = ogeOlustur('div', 'gun');
    const { sol, genislik } = aralikCubugu(g.enDusuk, g.enYuksek, genelEnDusuk, genelEnYuksek);
    const aralik = ogeOlustur('div', 'aralik');
    const dolu = ogeOlustur('i');
    dolu.style.left = `${sol}%`;
    dolu.style.width = `${genislik}%`;
    aralik.append(dolu);
    satir.title = g.aciklama;
    satir.append(
      ogeOlustur('span', 'g-ad', g.ad),
      ogeOlustur('span', 'g-simge', g.simge),
      ogeOlustur('span', 'g-yagis', g.yagis >= 10 ? `💧%${g.yagis}` : ''),
      ogeOlustur('span', 'g-min', `${g.enDusuk}°`),
      aralik,
      ogeOlustur('span', 'g-max', `${g.enYuksek}°`),
    );
    kutu.append(satir);
  }
}

// ---------- Favoriler (Supabase) ----------

async function favorileriYukle() {
  const { data, error } = await db.from('favori_sehirler').select('*').order('created_at', { ascending: true });
  if (error) return hataGoster('Favoriler yüklenemedi: ' + error.message);
  favoriler = data;
  favoriListesiniCiz();
  favoriDugmesiniGuncelle();
  await favoriSicakliklariniYukle();
}

function favoriListesiniCiz(sicakliklar = favoriListesiniCiz.sonSicakliklar || []) {
  favoriListesiniCiz.sonSicakliklar = sicakliklar;
  const liste = $('favori-listesi');
  liste.innerHTML = '';
  $('favori-bos').hidden = favoriler.length > 0;

  favoriler.forEach((sehir, i) => {
    const aktif = favorideMi([seciliSehir], sehir);
    const oge = ogeOlustur('li', `favori ${aktif ? 'aktif' : ''}`);
    oge.tabIndex = 0;
    const mini = sicakliklar[i];
    oge.append(
      ogeOlustur('strong', '', sehir.ad),
      ogeOlustur('span', 'mini-sicaklik', mini ? `${mini.sicaklik}°` : ''),
      ogeOlustur('small', '', mini ? `${mini.simge} ${mini.aciklama}` : sehir.ulke),
    );
    oge.addEventListener('click', () => tahminiYukle(sehir));
    oge.addEventListener('keydown', (olay) => { if (olay.key === 'Enter') tahminiYukle(sehir); });
    // Köşedeki × düğmesi: şehri açmadan favorilerden çıkarır
    const sil = ogeOlustur('button', 'favori-sil', '×');
    sil.type = 'button';
    sil.title = `${sehir.ad} favorilerden çıkar`;
    sil.setAttribute('aria-label', `${sehir.ad} favorilerden çıkar`);
    sil.addEventListener('click', (olay) => {
      olay.stopPropagation(); // satırın kendi tıklaması (şehri açma) çalışmasın
      favoriSil(sehir);
    });
    oge.append(sil);

    liste.append(oge);
  });
}


// Bütün favorilerin anlık sıcaklığını tek istekle alır (Open-Meteo çoklu konumu destekler)
async function favoriSicakliklariniYukle() {
  if (favoriler.length === 0) return;
  const parametreler = new URLSearchParams({
    latitude: favoriler.map((f) => f.enlem).join(','),
    longitude: favoriler.map((f) => f.boylam).join(','),
    current: 'temperature_2m,weather_code,is_day',
    timezone: 'auto',
  });
  try {
    let cevap = await jsonGetir(`https://api.open-meteo.com/v1/forecast?${parametreler}`);
    if (!Array.isArray(cevap)) cevap = [cevap]; // tek şehirde dizi yerine nesne gelir
    favoriListesiniCiz(cevap.map((c) => ({
      sicaklik: Math.round(c.current.temperature_2m),
      ...havaBilgisi(c.current.weather_code, c.current.is_day === 1),
    })));
  } catch {
    // mini sıcaklıklar isteğe bağlı, alınamazsa yalnızca adlar görünür
  }
}

function favoriDugmesiniGuncelle() {
  const dugme = $('favori-dugme');
  const favori = favorideMi(favoriler, seciliSehir);
  dugme.textContent = favori ? '★' : '☆';
  dugme.classList.toggle('dolu', favori);
  dugme.setAttribute('aria-label', favori ? 'Favorilerden çıkar' : 'Favorilere ekle');
  dugme.title = favori ? 'Favorilerden çıkar' : 'Favorilere ekle';
}
// Listedeki × düğmesi için: verilen şehri favorilerden siler
async function favoriSil(sehir) {
  if (!db) return;
  const { error } = await db.from('favori_sehirler').delete().eq('id', sehir.id);
  if (error) return hataGoster('Favorilerden çıkarılamadı: ' + error.message);
  await favorileriYukle();
}

async function favoriDegistir() {
  if (!db) return;
  const mevcut = favoriler.find((f) => favorideMi([f], seciliSehir));
  if (mevcut) {
    const { error } = await db.from('favori_sehirler').delete().eq('id', mevcut.id);
    if (error) return hataGoster('Favorilerden çıkarılamadı: ' + error.message);
  } else {
    if (!sehirGecerliMi(seciliSehir)) return hataGoster('Bu şehir favorilere eklenemiyor.');
    const { ad, bolge, ulke, enlem, boylam } = seciliSehir;
    const { error } = await db.from('favori_sehirler').insert({ ad, bolge, ulke, enlem, boylam });
    if (error) return hataGoster('Favorilere eklenemedi: ' + error.message);
  }
  await favorileriYukle();
}

// ---------- Şehir arama ----------

function aramaListesiniCiz() {
  const liste = $('arama-sonuclari');
  liste.innerHTML = '';
  liste.hidden = false;
  if (aramaSonuclari.length === 0) {
    liste.append(ogeOlustur('li', 'sonuc-yok', 'Şehir bulunamadı'));
    return;
  }
  aramaSonuclari.forEach((sehir, i) => {
    const oge = ogeOlustur('li', i === 0 ? 'secili' : '');
    oge.append(document.createTextNode(sehir.ad), ogeOlustur('small', '', [sehir.bolge, sehir.ulke].filter(Boolean).join(', ')));
    oge.addEventListener('mousedown', (olay) => {
      olay.preventDefault(); // kutu odağı kaybetmeden önce seçimi yap
      sehirSec(sehir);
    });
    liste.append(oge);
  });
}

function aramayiKapat() {
  $('arama-sonuclari').hidden = true;
}

function sehirSec(sehir) {
  $('arama-kutusu').value = '';
  aramayiKapat();
  tahminiYukle(sehir);
}

async function sehirAra(metin) {
  const adres = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: metin, count: 6, language: 'tr', format: 'json' })}`;
  try {
    aramaSonuclari = aramaSonuclariniCoz(await jsonGetir(adres));
    if ($('arama-kutusu').value.trim() === metin) aramaListesiniCiz();
  } catch {
    hataGoster('Şehir araması yapılamadı. İnternet bağlantını kontrol et.');
  }
}

$('arama-kutusu').addEventListener('input', (olay) => {
  const metin = olay.target.value.trim();
  clearTimeout(aramaZamanlayici);
  if (metin.length < 2) return aramayiKapat();
  // Her tuşta değil, yazmayı bıraktıktan 300 ms sonra ara (sunucuyu yormamak için)
  aramaZamanlayici = setTimeout(() => sehirAra(metin), 300);
});
$('arama-kutusu').addEventListener('keydown', (olay) => {
  if (olay.key === 'Enter' && aramaSonuclari.length > 0 && !$('arama-sonuclari').hidden) sehirSec(aramaSonuclari[0]);
  if (olay.key === 'Escape') aramayiKapat();
});
$('arama-kutusu').addEventListener('blur', aramayiKapat);

$('favori-dugme').addEventListener('click', favoriDegistir);
$('yenile').addEventListener('click', () => {
  tahminiYukle(seciliSehir);
  favoriSicakliklariniYukle();
});

// Pencere açık kaldıkça her 15 dakikada bir yenile
setInterval(() => {
  tahminiYukle(seciliSehir);
  favoriSicakliklariniYukle();
}, 15 * 60 * 1000);

// ---------- Başlangıç ----------

async function baslat() {
  if (window.api && (await window.api.platformGetir()) === 'darwin') document.body.classList.add('mac');

  // Supabase olmadan da hava durumu çalışır; yalnızca favoriler kaydedilemez
  if (window.api) {
    const ayarlar = await window.api.ayarlariGetir();
    if (ayarlar.supabaseUrl && ayarlar.supabaseKey) {
      db = window.supabase.createClient(ayarlar.supabaseUrl, ayarlar.supabaseKey);
      await favorileriYukle();
    } else {
      hataGoster('.env dosyası bulunamadı: Favoriler kaydedilemez, hava durumu yine de çalışır.');
    }
  }

  await tahminiYukle(favoriler[0] || VARSAYILAN_SEHIR);
}

baslat();
