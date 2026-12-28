-- ============================================================================
-- TRPL Micro-LMS: Demo Seed Data (Termasuk Akun Demo Supabase Auth)
-- Password untuk semua akun demo di bawah: Password123!
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 0. Buat 4 akun demo di auth.users agar FK profiles_id_fkey terpenuhi
--    dan akun bisa langsung dipakai login di aplikasi.
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'dosen@trpl.ac.id',
    crypt('Password123!', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Dr. I Ketut Dharma Putra, M.Kom.","nim_nip":"198804122015041001","role":"lecturer"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'made@student.trpl.ac.id',
    crypt('Password123!', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"I Made Arya Pratama","nim_nip":"2415051001","role":"student"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'komang@student.trpl.ac.id',
    crypt('Password123!', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Komang Ayu Lestari","nim_nip":"2415051014","role":"student"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-4444-444444444444',
    'authenticated',
    'authenticated',
    'putu@student.trpl.ac.id',
    crypt('Password123!', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Putu Bagus Wijaya","nim_nip":"2415051027","role":"student"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  id,
  id,
  jsonb_build_object('sub', id::text, 'email', email),
  'email',
  id::text,
  NOW(),
  NOW(),
  NOW()
FROM auth.users
WHERE id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
)
ON CONFLICT DO NOTHING;

-- 1. Profiles
INSERT INTO public.profiles (id, full_name, email, nim_nip, role, devhub_url, game_practice_score)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Dr. I Ketut Dharma Putra, M.Kom.', 'dosen@trpl.ac.id', '198804122015041001', 'lecturer', 'https://devhub.trpl.ac.id/instructors/dharma', 100),
  ('22222222-2222-2222-2222-222222222222', 'I Made Arya Pratama', 'made@student.trpl.ac.id', '2415051001', 'student', 'https://devhub.trpl.ac.id/u/made-arya', 92),
  ('33333333-3333-3333-3333-333333333333', 'Komang Ayu Lestari', 'komang@student.trpl.ac.id', '2415051014', 'student', 'https://devhub.trpl.ac.id/u/komang-ayu', 88),
  ('44444444-4444-4444-4444-444444444444', 'Putu Bagus Wijaya', 'putu@student.trpl.ac.id', '2415051027', 'student', 'https://devhub.trpl.ac.id/u/putu-bagus', 79)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  nim_nip = EXCLUDED.nim_nip,
  role = EXCLUDED.role,
  devhub_url = EXCLUDED.devhub_url,
  game_practice_score = EXCLUDED.game_practice_score;

-- 2. Course
INSERT INTO public.courses (id, code, title, semester, description, lecturer_id, sequential_unlock, devhub_base_url)
VALUES (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'TRPL-PWL-2026',
  'Pemrograman Web & Rekayasa Perangkat Lunak',
  'Ganjil 2026/2027',
  'Mata kuliah berbasis Project-Based Learning yang mencakup paradigma OOP, pemodelan UML/ERD, kolaborasi Git & GitHub, serta pengembangan aplikasi web tim.',
  '11111111-1111-1111-1111-111111111111',
  TRUE,
  'https://devhub.trpl.ac.id'
)
ON CONFLICT (id) DO NOTHING;

-- 3. Enrollments
INSERT INTO public.enrollments (course_id, student_id, group_name, github_handle, devhub_profile_url, game_score)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Kelompok 01 - AlphaStack', 'made-arya', 'https://devhub.trpl.ac.id/u/made-arya', 92),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Kelompok 02 - ByteCraft', 'komang-ayu', 'https://devhub.trpl.ac.id/u/komang-ayu', 88),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'Kelompok 03 - CodeForge', 'putu-bagus', 'https://devhub.trpl.ac.id/u/putu-bagus', 79)
ON CONFLICT (course_id, student_id) DO NOTHING;

-- 4. Checkpoints
INSERT INTO public.checkpoints (id, course_id, step_number, module_title, deliverable_description, expected_url_type, deadline, is_locked)
VALUES
  (
    'c1111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    1,
    'Pengenalan OOP & Algoritma',
    'Link snippet kode Class/Object/Inheritance + penjelasan singkat alur logika',
    'code_snippet',
    NOW() + INTERVAL '7 days',
    FALSE
  ),
  (
    'c2222222-2222-2222-2222-222222222222',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    2,
    'Analisis & Desain Sistem (UML, ERD)',
    'Link/embed diagram Draw.io atau Lucidchart + catatan kardinalitas & entitas',
    'diagram',
    NOW() + INTERVAL '14 days',
    FALSE
  ),
  (
    'c3333333-3333-3333-3333-333333333333',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    3,
    'Version Control (Git & GitHub)',
    'URL repository & branch GitHub + bukti riwayat commit',
    'github',
    NOW() + INTERVAL '21 days',
    FALSE
  ),
  (
    'c4444444-4444-4444-4444-444444444444',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    4,
    'Pengembangan Aplikasi Web Tim',
    'Link papan tugas Trello/Jira + catatan hasil code review antar-kelompok',
    'board',
    NOW() + INTERVAL '28 days',
    FALSE
  )
ON CONFLICT (course_id, step_number) DO NOTHING;

-- 5. Submissions
INSERT INTO public.submissions (id, checkpoint_id, student_id, group_name, external_url, secondary_url, notes, status)
VALUES
  (
    '51111111-1111-1111-1111-111111111111',
    'c1111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'Kelompok 01 - AlphaStack',
    'https://gist.github.com/made-arya/oop-inventory-class',
    NULL,
    'Implementasi hierarki class User -> Student/Lecturer menggunakan TypeScript abstract class dan polymorphism untuk kalkulasi skor rubrik.',
    'lulus'
  ),
  (
    '52222222-2222-2222-2222-222222222222',
    'c2222222-2222-2222-2222-222222222222',
    '22222222-2222-2222-2222-222222222222',
    'Kelompok 01 - AlphaStack',
    'https://app.diagrams.net/#G1AlphaStackERD2026',
    NULL,
    'ERD terdiri dari 6 entitas utama (courses, enrollments, checkpoints, submissions, peer_reviews, grades) dengan relasi 1:N dan 1:1 pada submission-grade.',
    'menunggu_review'
  ),
  (
    '53333333-3333-3333-3333-333333333333',
    'c1111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    'Kelompok 02 - ByteCraft',
    'https://gist.github.com/komang-ayu/sorting-oop-ts',
    NULL,
    'Class DataProcessor dengan method encapsulation untuk validasi input array dan quick-sort.',
    'perlu_revisi'
  )
ON CONFLICT (checkpoint_id, student_id) DO NOTHING;

-- 6. Grades
INSERT INTO public.grades (submission_id, grader_id, concept_score, design_score, implementation_score, collaboration_score, feedback)
VALUES
  (
    '51111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    92, 88, 90, 86,
    'Struktur inheritance dan enkapsulasi sudah solid. Pertahankan penamaan method yang deskriptif.'
  ),
  (
    '53333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    78, 70, 65, 75,
    'Perlu perbaikan pada edge case array kosong di algoritma sorting dan tambahkan access modifier private pada properti internal.'
  )
ON CONFLICT (submission_id) DO NOTHING;

-- 7. Peer Reviews
INSERT INTO public.peer_reviews (submission_id, reviewer_id, reviewer_group, code_quality_rating, architecture_notes, security_readability_notes)
VALUES
  (
    '51111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    'Kelompok 02 - ByteCraft',
    5,
    'Pemisahan base class dan subclass sudah mengikuti prinsip Single Responsibility.',
    'Penamaan variabel konsisten, tambahkan JSDoc singkat pada method kalkulasi.'
  )
ON CONFLICT (submission_id, reviewer_id) DO NOTHING;
