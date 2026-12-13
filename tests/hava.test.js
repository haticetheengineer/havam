import { describe, it, expect } from 'vitest';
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
} from '../src/hava.js';

describe('havaBilgisi', () => {
  it('açık havayı gündüz güneş, gece ay olarak gösterir', () => {
    expect(havaBilgisi(0, true)).toEqual({ aciklama: 'Açık', simge: '☀️', tema: 'acik' });
    expect(havaBilgisi(0, false)).toEqual({ aciklama: 'Açık', simge: '🌙', tema: 'gece' });
  });

  it('yağmur ve karın temasını gece de korur', () => {
    expect(havaBilgisi(63, false).tema).toBe('yagmur');
    expect(havaBilgisi(73, false).tema).toBe('kar');
  });

  it('bilinmeyen kodda çökmez', () => {
    expect(havaBilgisi(1234).aciklama).toBe('Bilinmiyor');
  });
});

describe('ruzgarYonu', () => {
  it('dereceyi pusula yönüne çevirir', () => {
    expect(ruzgarYonu(0)).toBe('K');
    expect(ruzgarYonu(90)).toBe('D');
    expect(ruzgarYonu(225)).toBe('GB');
  });

  it('360 ve üstünü, eksi değerleri doğru çevirir', () => {
    expect(ruzgarYonu(359)).toBe('K');
    expect(ruzgarYonu(-45)).toBe('KB');
  });
});

describe('uvSeviyesi', () => {
  it('sınır değerlerde doğru seviyeyi verir', () => {
    expect(uvSeviyesi(2.9)).toBe('Düşük');
    expect(uvSeviyesi(3)).toBe('Orta');
    expect(uvSeviyesi(7.5)).toBe('Yüksek');
    expect(uvSeviyesi(11)).toBe('Aşırı');
  });
});

describe('saatYaz ve uzunTarih', () => {
  it('saati ve uzun tarihi yazar', () => {
    expect(saatYaz('2026-12-08T14:00')).toBe('14:00');
    expect(uzunTarih('2026-12-08T14:15')).toBe('8 Aralık Salı, 14:15');
  });
});

describe('saatlikDilim', () => {
  const saatlik = {
    time: ['2026-12-08T12:00', '2026-12-08T13:00', '2026-12-08T14:00', '2026-12-08T15:00', '2026-12-08T16:00'],
    temperature_2m: [5.4, 6.1, 6.6, 5.9, 4.2],
    precipitation_probability: [0, 10, 20, 40, 60],
    weather_code: [0, 1, 2, 61, 63],
    is_day: [1, 1, 1, 1, 0],
  };

  it('şimdiki saatten başlar ve ilkine "Şimdi" der', () => {
    const dilim = saatlikDilim(saatlik, '2026-12-08T14:15', 3);
    expect(dilim.map((s) => s.saat)).toEqual(['Şimdi', '15:00', '16:00']);
    expect(dilim.map((s) => s.sicaklik)).toEqual([7, 6, 4]);
    expect(dilim[1].yagis).toBe(40);
  });

  it('istenenden az veri varsa olanı döndürür', () => {
    expect(saatlikDilim(saatlik, '2026-12-08T15:00', 24)).toHaveLength(2);
  });
});

describe('gunlukListe', () => {
  const gunluk = {
    time: ['2026-12-08', '2026-12-09', '2026-12-10'],
    temperature_2m_min: [-1.6, 0.2, 2.5],
    temperature_2m_max: [7.4, 9.5, 11],
    precipitation_probability_max: [10, 70, 0],
    weather_code: [2, 63, 0],
  };

  it('ilk iki güne Bugün ve Yarın, sonrakilere kısa gün adı verir', () => {
    expect(gunlukListe(gunluk).map((g) => g.ad)).toEqual(['Bugün', 'Yarın', 'Per']);
  });

  it('sıcaklıkları yuvarlar ve havayı açıklar', () => {
    const [bugun, yarin] = gunlukListe(gunluk);
    expect(bugun.enDusuk).toBe(-2);
    expect(bugun.enYuksek).toBe(7);
    expect(yarin.aciklama).toBe('Yağmur');
    expect(yarin.yagis).toBe(70);
  });
});

describe('aralikCubugu', () => {
  it('günün sıcaklık aralığını haftalık ölçeğe yerleştirir', () => {
    expect(aralikCubugu(0, 10, -10, 10)).toEqual({ sol: 50, genislik: 50 });
    expect(aralikCubugu(-10, 10, -10, 10)).toEqual({ sol: 0, genislik: 100 });
  });

  it('bütün günler aynı sıcaklıktaysa tam genişlik verir', () => {
    expect(aralikCubugu(5, 5, 5, 5)).toEqual({ sol: 0, genislik: 100 });
  });
});

describe('grafikYolu', () => {
  it('en sıcak noktayı yukarıya, en soğuğu aşağıya koyar', () => {
    const { yol, noktalar } = grafikYolu([0, 10, 5], 200, 100, 10);
    expect(noktalar).toEqual([{ x: 0, y: 90 }, { x: 100, y: 10 }, { x: 200, y: 50 }]);
    expect(yol).toBe('M0 90 L100 10 L200 50');
  });

  it('boş listede boş yol döndürür', () => {
    expect(grafikYolu([], 200, 100).yol).toBe('');
  });
});

describe('şehirler', () => {
  it('etiketi oluşturur, il adı şehirle aynıysa tekrar etmez', () => {
    expect(sehirEtiketi({ ad: 'Nevşehir', bolge: 'Nevşehir', ulke: 'Türkiye' })).toBe('Nevşehir, Türkiye');
    expect(sehirEtiketi({ ad: 'Ürgüp', bolge: 'Nevşehir', ulke: 'Türkiye' })).toBe('Ürgüp, Nevşehir, Türkiye');
  });

  it('arama cevabını çözer, sonuç yoksa boş liste döner', () => {
    const yanit = { results: [{ name: 'Ürgüp', admin1: 'Nevşehir', country: 'Türkiye', latitude: 38.63, longitude: 34.91 }] };
    expect(aramaSonuclariniCoz(yanit)).toEqual([{ ad: 'Ürgüp', bolge: 'Nevşehir', ulke: 'Türkiye', enlem: 38.63, boylam: 34.91 }]);
    expect(aramaSonuclariniCoz({})).toEqual([]);
  });

  it('geçersiz koordinatlı şehri reddeder', () => {
    expect(sehirGecerliMi({ ad: 'Nevşehir', enlem: 38.62, boylam: 34.72 })).toBe(true);
    expect(sehirGecerliMi({ ad: 'Hata', enlem: 120, boylam: 34 })).toBe(false);
    expect(sehirGecerliMi({ ad: '', enlem: 38, boylam: 34 })).toBe(false);
  });

  it('favorilerde olup olmadığını koordinatla bulur', () => {
    const favoriler = [{ ad: 'Nevşehir', enlem: 38.6244, boylam: 34.7239 }];
    expect(favorideMi(favoriler, { enlem: 38.625, boylam: 34.724 })).toBe(true);
    expect(favorideMi(favoriler, { enlem: 41.01, boylam: 28.97 })).toBe(false);
  });
});
