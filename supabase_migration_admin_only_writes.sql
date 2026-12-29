-- ============================================================
-- PTN Wiki TH — ให้เฉพาะแอดมินเพิ่มหรือแก้ข้อมูลได้ และปิดไฟล์ backup ไม่ให้คนนอกอ่าน
-- ============================================================
-- ทำไม: หน้าเว็บปิดส่วนสมาชิกไปแล้ว แต่กฎในฐานข้อมูลยังให้ทุกบัญชีที่ล็อกอินเขียนได้
--   * เพิ่มไกด์ (ขึ้นหน้าตัวละครทันที) ทีม เทียร์ลิสต์ โพสต์ คอมเมนต์ โหวต ฯลฯ
--   * อัปโหลดไฟล์เข้าที่เก็บรูปตัวละครและอีเวนต์
--   * policy "Public read all buckets" เปิดให้ทุกคนอ่านทุก bucket รวมถึง backups ที่ควรเป็นส่วนตัว
--
-- วิธีแก้: เพิ่ม policy แบบ RESTRICTIVE ซ้อนบนกฎเดิม (ต้องผ่านทั้งกฎเดิมและกฎนี้)
--   * ไม่ลบกฎเดิม ไม่ลบบัญชี ไม่ลบข้อมูล การอ่านหน้าเว็บเหมือนเดิม
--   * เจ้าของยังลบของตัวเองได้ตามเดิม (ไม่ได้แตะ DELETE)
--   * moderator จะเขียนตารางเหล่านี้ไม่ได้ด้วย (ตอนนี้ไม่มีบัญชี moderator)
--   * งาน backup รายคืนและงานปิดอีเวนต์อัตโนมัติไม่กระทบ เพราะไม่ผ่าน RLS
--
-- ปลอดภัยต่อการรันซ้ำ และถ้าผิดกลางทางจะไม่มีอะไรเปลี่ยน (begin/commit)
-- วิธีใช้: Supabase Dashboard → SQL Editor → วางทั้งไฟล์ → Run
--          ตารางท้ายไฟล์ต้องได้ 25 แถว
-- ย้อนกลับ: ดูคำสั่งท้ายไฟล์
-- ============================================================

begin;

-- 1) ตารางที่สมาชิกเคยเขียนได้: เพิ่มและแก้ได้เฉพาะแอดมิน
do $$
declare
  t text;
  is_admin constant text :=
    'exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = ''admin'')';
begin
  foreach t in array array[
    'character_guides', 'character_guide_votes', 'guide_comments',
    'forum_posts', 'forum_replies',
    'teams', 'tier_lists', 'tier_list_votes',
    'favorite_characters', 'reports', 'profiles'
  ] loop
    execute format('drop policy if exists "Only admins insert" on public.%I', t);
    execute format('create policy "Only admins insert" on public.%I as restrictive for insert with check (%s)', t, is_admin);

    execute format('drop policy if exists "Only admins update" on public.%I', t);
    execute format('create policy "Only admins update" on public.%I as restrictive for update using (%s) with check (%s)', t, is_admin, is_admin);
  end loop;
end;
$$;

-- 2) ที่เก็บไฟล์ทุก bucket: อัปโหลดและเขียนทับได้เฉพาะแอดมิน
drop policy if exists "Only admins upload" on storage.objects;
create policy "Only admins upload" on storage.objects
  as restrictive for insert
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Only admins overwrite" on storage.objects;
create policy "Only admins overwrite" on storage.objects
  as restrictive for update
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 3) backups: อ่านผ่านเว็บไม่ได้เลย เหลือแค่ service role กับ Supabase Dashboard
drop policy if exists "Backups stay private" on storage.objects;
create policy "Backups stay private" on storage.objects
  as restrictive for select
  using (bucket_id <> 'backups');

commit;

-- ตรวจผล: ต้องได้ 25 แถว (11 ตาราง x 2 + storage 3)
select schemaname, tablename, policyname, cmd
from pg_policies
where permissive = 'RESTRICTIVE'
  and policyname in ('Only admins insert', 'Only admins update', 'Only admins upload', 'Only admins overwrite', 'Backups stay private')
order by schemaname, tablename, cmd;

-- ============================================================
-- ย้อนกลับ (ก๊อปเฉพาะคำสั่งระหว่างเครื่องหมายคอมเมนต์ไปรัน)
-- ไม่รวมกฎ "Backups stay private" เพราะ backup ไม่ควรกลับไปเปิดให้คนนอกอ่าน
-- ============================================================
/*
begin;
do $$
declare t text;
begin
  foreach t in array array[
    'character_guides', 'character_guide_votes', 'guide_comments',
    'forum_posts', 'forum_replies',
    'teams', 'tier_lists', 'tier_list_votes',
    'favorite_characters', 'reports', 'profiles'
  ] loop
    execute format('drop policy if exists "Only admins insert" on public.%I', t);
    execute format('drop policy if exists "Only admins update" on public.%I', t);
  end loop;
end;
$$;
drop policy if exists "Only admins upload" on storage.objects;
drop policy if exists "Only admins overwrite" on storage.objects;
commit;
*/
