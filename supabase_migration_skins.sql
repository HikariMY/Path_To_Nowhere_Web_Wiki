-- ============================================================
-- PTN Wiki TH — ชุด (สกิน) ของตัวละคร
-- ============================================================
-- characters.skins เป็นอาร์เรย์ เรียงจากใหม่ไปเก่า แต่ละชุด:
--   { "id": "<รหัสสั้น>", "name_cn": "...", "name_th": "...",
--     "released_cn": "YYYY-MM-DD" | null,
--     "obtain": "shop" | "pass" | "event" | "other" | "retired",
--     "image_url": "/skins/<slug>-<id>.webp" หรือ URL ใน bucket characters }
--
-- เพิ่มคอลัมน์อย่างเดียว ไม่แตะข้อมูลเดิม · สิทธิ์ใช้ policy เดิมของ characters
-- ปลอดภัยต่อการรันซ้ำ (idempotent)
-- วิธีใช้: Supabase Dashboard → SQL Editor → วางทั้งไฟล์ → Run
-- ============================================================

alter table public.characters
  add column if not exists skins jsonb;

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'characters_skins_is_array'
  ) then
    alter table public.characters
      add constraint characters_skins_is_array
      check (skins is null or jsonb_typeof(skins) = 'array');
  end if;
end $$;
