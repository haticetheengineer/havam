-- Havam: Supabase tablo kurulumu
-- Supabase > SQL Editor > New query içine yapıştır ve Run'a bas.

create table if not exists public.favori_sehirler (
  id bigint generated always as identity primary key,
  ad text not null check (char_length(ad) between 1 and 80),
  bolge text not null default '',
  ulke text not null default '',
  enlem double precision not null check (enlem between -90 and 90),
  boylam double precision not null check (boylam between -180 and 180),
  created_at timestamptz not null default now()
);

-- Satır düzeyinde güvenlik (RLS) açık olmalı
alter table public.favori_sehirler enable row level security;

-- DERS İÇİN AÇIK KURALLAR (gerçek uygulamada kullanıcı girişiyle sınırlandırılır)
create policy "favori herkes okur" on public.favori_sehirler for select to anon using (true);
create policy "favori herkes ekler" on public.favori_sehirler for insert to anon with check (true);
create policy "favori herkes siler" on public.favori_sehirler for delete to anon using (true);

grant select, insert, delete on public.favori_sehirler to anon;

-- Deneme verisi
insert into public.favori_sehirler (ad, bolge, ulke, enlem, boylam) values
  ('Nevşehir', 'Nevşehir', 'Türkiye', 38.6244, 34.7239),
  ('Ürgüp',    'Nevşehir', 'Türkiye', 38.6316, 34.9130),
  ('İstanbul', 'İstanbul', 'Türkiye', 41.0138, 28.9497),
  ('Ankara',   'Ankara',   'Türkiye', 39.9199, 32.8543),
  ('Antalya',  'Antalya',  'Türkiye', 36.9081, 30.6956);
