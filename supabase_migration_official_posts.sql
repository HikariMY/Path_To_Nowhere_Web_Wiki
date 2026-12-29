-- ============================================================
-- PTN Wiki TH — โพสต์จากบัญชี X ทางการ (@PathtoNowhereEN) บนหน้าแรก
-- ============================================================
-- ตารางใหม่ 1 ตาราง ไม่แก้/ไม่ลบตารางเดิม
--   id = เลขโพสต์บน X (ข้อความ) ลิงก์และวันที่คำนวณจากเลขนี้ จึงไม่เก็บซ้ำ
--   ทุกคนอ่านโพสต์ที่เปิดแสดงได้ · เพิ่ม/แก้/ลบได้เฉพาะแอดมิน
-- รันซ้ำได้ แต่ข้อมูลตั้งต้นด้านล่างที่แอดมินลบไปแล้วจะกลับมา
-- ============================================================

create table if not exists public.official_posts (
  id            text primary key check (id ~ '^\d{15,20}$'),
  summary       text not null check (char_length(btrim(summary)) between 1 and 200),
  character_id  uuid references public.characters (id) on delete set null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create index if not exists idx_official_posts_character on public.official_posts (character_id);

alter table public.official_posts enable row level security;

drop policy if exists "Official posts are viewable by everyone" on public.official_posts;
create policy "Official posts are viewable by everyone"
  on public.official_posts for select using (is_active);

drop policy if exists "Admins manage official posts" on public.official_posts;
create policy "Admins manage official posts"
  on public.official_posts for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

insert into public.official_posts (id, summary, character_id) values
  ('2137745429622132793', 'ประกาศรายชื่อผู้ได้รางวัลกิจกรรมแจกของ Narcissus in Porcelain ทีมงานจะติดต่อทางข้อความส่วนตัว', null),
  ('2137398137673453729', 'ปิดปรับปรุงเซิร์ฟเวอร์ 29 ธ.ค. เวลา 12:00 ถึง 16:00 น. ตามเวลาไทย จบด่านที่เล่นค้างไว้ก่อนเวลา', null),
  ('2137367943063421342', 'วันเกิดของ Rahu', (select id from public.characters where slug = 'rahu')),
  ('2137367933172994176', 'วันเกิดของ Jelena', (select id from public.characters where slug = 'jelena')),
  ('2135208716144402604', 'เปิดตัว Gunsmoke, Lead and Roses เริ่ม 29 ธ.ค. พร้อมกิจกรรมแจกของที่ระลึก 6 รางวัล', (select id from public.characters where slug = 'arancia'))
on conflict (id) do nothing;
