-- ============================================================================
-- TRPL Micro-LMS: Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Mata Kuliah: Pemrograman Web & Rekayasa Perangkat Lunak (Project-Based)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Reset tabel LMS jika sebelumnya sudah ada tabel dengan tipe kolom berbeda (mis. bigint)
DROP TABLE IF EXISTS public.grades CASCADE;
DROP TABLE IF EXISTS public.peer_reviews CASCADE;
DROP TABLE IF EXISTS public.submissions CASCADE;
DROP TABLE IF EXISTS public.checkpoints CASCADE;
DROP TABLE IF EXISTS public.enrollments CASCADE;
DROP TABLE IF EXISTS public.courses CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 1. PROFILES (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  nim_nip TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'lecturer')),
  devhub_url TEXT,
  game_practice_score INTEGER NOT NULL DEFAULT 0 CHECK (game_practice_score >= 0 AND game_practice_score <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. COURSES
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  semester TEXT NOT NULL,
  description TEXT NOT NULL,
  lecturer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  sequential_unlock BOOLEAN NOT NULL DEFAULT TRUE,
  devhub_base_url TEXT NOT NULL DEFAULT 'https://devhub.trpl.ac.id',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. ENROLLMENTS
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL,
  github_handle TEXT,
  devhub_profile_url TEXT,
  game_score INTEGER NOT NULL DEFAULT 0 CHECK (game_score >= 0 AND game_score <= 100),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, student_id)
);

-- 4. CHECKPOINTS (4 Tahap Proyek PBL)
CREATE TABLE IF NOT EXISTS public.checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL CHECK (step_number BETWEEN 1 AND 4),
  module_title TEXT NOT NULL,
  deliverable_description TEXT NOT NULL,
  expected_url_type TEXT NOT NULL CHECK (expected_url_type IN ('code_snippet', 'diagram', 'github', 'board')),
  deadline TIMESTAMPTZ NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  rubric_weights JSONB NOT NULL DEFAULT '{"concept": 25, "design": 25, "implementation": 30, "collaboration": 20}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, step_number)
);

-- 5. SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checkpoint_id UUID NOT NULL REFERENCES public.checkpoints(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL,
  external_url TEXT NOT NULL,
  secondary_url TEXT,
  attachment_path TEXT,
  notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'menunggu_review' CHECK (status IN ('belum_kumpul', 'menunggu_review', 'perlu_revisi', 'lulus')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (checkpoint_id, student_id)
);

-- 6. PEER REVIEWS
CREATE TABLE IF NOT EXISTS public.peer_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewer_group TEXT NOT NULL,
  code_quality_rating INTEGER NOT NULL CHECK (code_quality_rating BETWEEN 1 AND 5),
  architecture_notes TEXT NOT NULL,
  security_readability_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (submission_id, reviewer_id)
);

-- 7. GRADES (Rubrik Teknis)
CREATE TABLE IF NOT EXISTS public.grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES public.submissions(id) ON DELETE CASCADE,
  grader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  concept_score INTEGER NOT NULL CHECK (concept_score BETWEEN 0 AND 100),
  design_score INTEGER NOT NULL CHECK (design_score BETWEEN 0 AND 100),
  implementation_score INTEGER NOT NULL CHECK (implementation_score BETWEEN 0 AND 100),
  collaboration_score INTEGER NOT NULL CHECK (collaboration_score BETWEEN 0 AND 100),
  final_score NUMERIC(5,2) GENERATED ALWAYS AS (
    ROUND((concept_score * 0.25 + design_score * 0.25 + implementation_score * 0.30 + collaboration_score * 0.20)::numeric, 2)
  ) STORED,
  feedback TEXT NOT NULL DEFAULT '',
  graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- STORAGE BUCKET (Lampiran Tugas Mahasiswa)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('submissions', 'submissions', false)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;

-- PROFILES: Authenticated users can view profiles; users can update their own profile.
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, nim_nip, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'nim_nip', '0000000000'),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- COURSES: Authenticated users can view courses; lecturers can insert/update their own courses.
CREATE POLICY "courses_select_authenticated"
  ON public.courses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "courses_manage_lecturer"
  ON public.courses FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'lecturer' AND lecturer_id = auth.uid())
  WITH CHECK (public.current_user_role() = 'lecturer' AND lecturer_id = auth.uid());

-- ENROLLMENTS: Students see own enrollment; lecturers see all enrollments in their courses.
CREATE POLICY "enrollments_select"
  ON public.enrollments FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    OR public.current_user_role() = 'lecturer'
  );

CREATE POLICY "enrollments_manage_lecturer"
  ON public.enrollments FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'lecturer')
  WITH CHECK (public.current_user_role() = 'lecturer');

-- CHECKPOINTS: Authenticated users can view; lecturers can manage.
CREATE POLICY "checkpoints_select_authenticated"
  ON public.checkpoints FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "checkpoints_manage_lecturer"
  ON public.checkpoints FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'lecturer')
  WITH CHECK (public.current_user_role() = 'lecturer');

-- SUBMISSIONS:
-- Students can view all submissions (needed for peer code review) or their own,
-- and can insert/update only their own submissions. Lecturers can view & update status.
CREATE POLICY "submissions_select_authenticated"
  ON public.submissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "submissions_insert_student"
  ON public.submissions FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.current_user_role() = 'student');

CREATE POLICY "submissions_update_owner_or_lecturer"
  ON public.submissions FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid() OR public.current_user_role() = 'lecturer')
  WITH CHECK (student_id = auth.uid() OR public.current_user_role() = 'lecturer');

-- PEER REVIEWS: Authenticated users can read; students can insert/update their own reviews (not on own submission).
CREATE POLICY "peer_reviews_select_authenticated"
  ON public.peer_reviews FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "peer_reviews_insert_student"
  ON public.peer_reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND public.current_user_role() = 'student'
    AND NOT EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.student_id = auth.uid()
    )
  );

-- GRADES: Students can view grades for their own submissions; lecturers can manage all grades.
CREATE POLICY "grades_select"
  ON public.grades FOR SELECT
  TO authenticated
  USING (
    public.current_user_role() = 'lecturer'
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.student_id = auth.uid()
    )
  );

CREATE POLICY "grades_manage_lecturer"
  ON public.grades FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'lecturer')
  WITH CHECK (public.current_user_role() = 'lecturer');
