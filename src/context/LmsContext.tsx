"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createInitialDemoState,
  DEMO_LECTURER_ID,
  DEMO_STUDENT_ID,
  type DemoStoreState,
} from "@/lib/demo-data";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  calculateRubricFinalScore,
  determineStatusFromScore,
} from "@/lib/validators";
import type {
  Checkpoint,
  Course,
  Enrollment,
  Grade,
  PeerReview,
  Profile,
  RubricScoreInput,
  Submission,
  UserRole,
} from "@/types/lms";

const DEMO_STORAGE_KEY = "trpl_micro_lms_demo_state_v1";
const DEMO_USER_KEY = "trpl_micro_lms_demo_user_id_v1";

interface SubmitDeliverablePayload {
  checkpointId: string;
  externalUrl: string;
  secondaryUrl?: string;
  notes: string;
  attachmentFile?: File | null;
}

interface SubmitPeerReviewPayload {
  submissionId: string;
  codeQualityRating: number;
  architectureNotes: string;
  securityReadabilityNotes: string;
}

interface GradeSubmissionPayload {
  submissionId: string;
  scores: RubricScoreInput;
  feedback: string;
}

interface LmsContextValue {
  isLoading: boolean;
  isDemoMode: boolean;
  supabaseAvailable: boolean;
  currentUser: Profile | null;
  course: Course;
  profiles: Profile[];
  enrollments: Enrollment[];
  checkpoints: Checkpoint[];
  submissions: Submission[];
  peerReviews: PeerReview[];
  grades: Grade[];
  signInDemo: (role: UserRole, profileId?: string) => void;
  signInWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  signUpWithSupabase: (payload: {
    email: string;
    password: string;
    fullName: string;
    nimNip: string;
    role: UserRole;
  }) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  isCheckpointUnlocked: (checkpoint: Checkpoint, studentId?: string) => boolean;
  submitDeliverable: (
    payload: SubmitDeliverablePayload
  ) => Promise<{ error?: string }>;
  submitPeerReview: (
    payload: SubmitPeerReviewPayload
  ) => Promise<{ error?: string }>;
  gradeSubmission: (
    payload: GradeSubmissionPayload
  ) => Promise<{ error?: string }>;
  toggleSequentialUnlock: (enabled: boolean) => Promise<void>;
  toggleCheckpointLock: (
    checkpointId: string,
    isLocked: boolean
  ) => Promise<void>;
  updateCheckpointDeadline: (
    checkpointId: string,
    deadlineIso: string
  ) => Promise<void>;
  resetDemoData: () => void;
}

const LmsContext = createContext<LmsContextValue | null>(null);

export function LmsProvider({ children }: { children: React.ReactNode }) {
  const supabaseAvailable = useMemo(() => isSupabaseConfigured(), []);
  const [state, setState] = useState<DemoStoreState>(() =>
    createInitialDemoState()
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadSupabaseData = useCallback(async (userId: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return false;

    const [
      { data: profilesData },
      { data: coursesData },
      { data: enrollmentsData },
      { data: checkpointsData },
      { data: submissionsData },
      { data: reviewsData },
      { data: gradesData },
    ] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("courses").select("*").limit(1),
      supabase.from("enrollments").select("*"),
      supabase
        .from("checkpoints")
        .select("*")
        .order("step_number", { ascending: true }),
      supabase.from("submissions").select("*"),
      supabase.from("peer_reviews").select("*"),
      supabase.from("grades").select("*"),
    ]);

    if (coursesData && coursesData.length > 0 && profilesData) {
      setState({
        profiles: profilesData as Profile[],
        course: coursesData[0] as Course,
        enrollments: (enrollmentsData as Enrollment[]) ?? [],
        checkpoints: (checkpointsData as Checkpoint[]) ?? [],
        submissions: (submissionsData as Submission[]) ?? [],
        peerReviews: (reviewsData as PeerReview[]) ?? [],
        grades: (gradesData as Grade[]) ?? [],
      });
      setCurrentUserId(userId);
      setIsDemoMode(false);
      return true;
    }

    return false;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        if (supabaseAvailable) {
          const supabase = createSupabaseBrowserClient();
          if (supabase) {
            const {
              data: { user },
            } = await supabase.auth.getUser();
            if (user && mounted) {
              const ok = await loadSupabaseData(user.id);
              if (ok && mounted) {
                setIsLoading(false);
                return;
              }
            }
          }
        }

        // Fallback to persisted Demo Mode
        if (typeof window !== "undefined") {
          const savedState = window.localStorage.getItem(DEMO_STORAGE_KEY);
          if (savedState) {
            try {
              const parsed = JSON.parse(savedState) as DemoStoreState;
              if (parsed?.course && Array.isArray(parsed?.checkpoints)) {
                setState(parsed);
              }
            } catch {
              // ignore corrupt localStorage
            }
          }
          const savedUserId = window.localStorage.getItem(DEMO_USER_KEY);
          if (savedUserId) {
            setCurrentUserId(savedUserId);
          }
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [loadSupabaseData, supabaseAvailable]);

  const persistDemoState = useCallback((next: DemoStoreState) => {
    setState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return state.profiles.find((p) => p.id === currentUserId) ?? null;
  }, [currentUserId, state.profiles]);

  const signInDemo = useCallback((role: UserRole, profileId?: string) => {
    const targetId =
      profileId ?? (role === "lecturer" ? DEMO_LECTURER_ID : DEMO_STUDENT_ID);
    setIsDemoMode(true);
    setCurrentUserId(targetId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_USER_KEY, targetId);
    }
  }, []);

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return {
          error:
            "Supabase belum dikonfigurasi pada .env.local. Gunakan Mode Demo terlebih dahulu.",
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        return { error: error?.message ?? "Gagal login ke Supabase." };
      }

      const loaded = await loadSupabaseData(data.user.id);
      if (!loaded) {
        return {
          error:
            "Akun berhasil login, tetapi data course/profile belum di-seed di database Supabase.",
        };
      }
      return {};
    },
    [loadSupabaseData]
  );

  const signUpWithSupabase = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      nimNip: string;
      role: UserRole;
    }) => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return {
          error: "Supabase belum dikonfigurasi pada .env.local.",
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          data: {
            full_name: payload.fullName.trim(),
            nim_nip: payload.nimNip.trim(),
            role: payload.role,
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (data.session && data.user) {
        await loadSupabaseData(data.user.id);
        return {};
      }

      return {
        message:
          "Registrasi berhasil! Silakan cek email untuk verifikasi (jika aktif), lalu login.",
      };
    },
    [loadSupabaseData]
  );

  const signOut = useCallback(async () => {
    if (!isDemoMode && supabaseAvailable) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    setCurrentUserId(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_USER_KEY);
    }
  }, [isDemoMode, supabaseAvailable]);

  const isCheckpointUnlocked = useCallback(
    (checkpoint: Checkpoint, studentId?: string) => {
      if (checkpoint.is_locked) return false;
      if (!state.course.sequential_unlock) return true;
      if (checkpoint.step_number === 1) return true;

      const targetStudentId = studentId ?? currentUserId;
      if (!targetStudentId) return false;

      const prevCheckpoint = state.checkpoints.find(
        (cp) => cp.step_number === checkpoint.step_number - 1
      );
      if (!prevCheckpoint) return true;

      const prevSubmission = state.submissions.find(
        (s) =>
          s.checkpoint_id === prevCheckpoint.id &&
          s.student_id === targetStudentId
      );

      return prevSubmission?.status === "lulus";
    },
    [
      currentUserId,
      state.checkpoints,
      state.course.sequential_unlock,
      state.submissions,
    ]
  );

  const submitDeliverable = useCallback(
    async (payload: SubmitDeliverablePayload) => {
      if (!currentUser) {
        return { error: "Anda harus login terlebih dahulu." };
      }

      const enrollment = state.enrollments.find(
        (e) => e.student_id === currentUser.id
      );
      const groupName = enrollment?.group_name ?? "Kelompok Mandiri";
      const nowIso = new Date().toISOString();

      let attachmentPath: string | null = null;

      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) return { error: "Koneksi Supabase tidak tersedia." };

        if (payload.attachmentFile) {
          const safeName = payload.attachmentFile.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
          );
          const filePath = `${currentUser.id}/${payload.checkpointId}/${Date.now()}-${safeName}`;
          const { error: uploadError } = await supabase.storage
            .from("submissions")
            .upload(filePath, payload.attachmentFile, { upsert: true });

          if (uploadError) {
            return { error: `Gagal mengunggah file: ${uploadError.message}` };
          }
          attachmentPath = filePath;
        }

        const { data, error } = await supabase
          .from("submissions")
          .upsert(
            {
              checkpoint_id: payload.checkpointId,
              student_id: currentUser.id,
              group_name: groupName,
              external_url: payload.externalUrl.trim(),
              secondary_url: payload.secondaryUrl?.trim() || null,
              attachment_path: attachmentPath,
              notes: payload.notes.trim(),
              status: "menunggu_review",
              updated_at: nowIso,
            },
            { onConflict: "checkpoint_id,student_id" }
          )
          .select()
          .single();

        if (error) {
          return { error: error.message };
        }

        setState((prev) => {
          const others = prev.submissions.filter(
            (s) =>
              !(
                s.checkpoint_id === payload.checkpointId &&
                s.student_id === currentUser.id
              )
          );
          return { ...prev, submissions: [...others, data as Submission] };
        });

        return {};
      }

      // Demo mode persistence
      if (payload.attachmentFile) {
        attachmentPath = `demo-storage/${currentUser.id}/${payload.attachmentFile.name}`;
      }

      const existing = state.submissions.find(
        (s) =>
          s.checkpoint_id === payload.checkpointId &&
          s.student_id === currentUser.id
      );

      const newSubmission: Submission = {
        id: existing?.id ?? `sub-${Date.now()}`,
        checkpoint_id: payload.checkpointId,
        student_id: currentUser.id,
        group_name: groupName,
        external_url: payload.externalUrl.trim(),
        secondary_url: payload.secondaryUrl?.trim() || null,
        attachment_path: attachmentPath ?? existing?.attachment_path ?? null,
        notes: payload.notes.trim(),
        status: "menunggu_review",
        submitted_at: existing?.submitted_at ?? nowIso,
        updated_at: nowIso,
      };

      const others = state.submissions.filter((s) => s.id !== newSubmission.id);
      persistDemoState({
        ...state,
        submissions: [...others, newSubmission],
      });

      return {};
    },
    [currentUser, isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const submitPeerReview = useCallback(
    async (payload: SubmitPeerReviewPayload) => {
      if (!currentUser) {
        return { error: "Anda harus login terlebih dahulu." };
      }

      const enrollment = state.enrollments.find(
        (e) => e.student_id === currentUser.id
      );
      const reviewerGroup = enrollment?.group_name ?? "Kelompok Reviewer";
      const nowIso = new Date().toISOString();

      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) return { error: "Koneksi Supabase tidak tersedia." };

        const { data, error } = await supabase
          .from("peer_reviews")
          .upsert(
            {
              submission_id: payload.submissionId,
              reviewer_id: currentUser.id,
              reviewer_group: reviewerGroup,
              code_quality_rating: payload.codeQualityRating,
              architecture_notes: payload.architectureNotes.trim(),
              security_readability_notes:
                payload.securityReadabilityNotes.trim(),
            },
            { onConflict: "submission_id,reviewer_id" }
          )
          .select()
          .single();

        if (error) return { error: error.message };

        setState((prev) => {
          const others = prev.peerReviews.filter(
            (r) =>
              !(
                r.submission_id === payload.submissionId &&
                r.reviewer_id === currentUser.id
              )
          );
          return { ...prev, peerReviews: [...others, data as PeerReview] };
        });

        return {};
      }

      const existing = state.peerReviews.find(
        (r) =>
          r.submission_id === payload.submissionId &&
          r.reviewer_id === currentUser.id
      );

      const newReview: PeerReview = {
        id: existing?.id ?? `pr-${Date.now()}`,
        submission_id: payload.submissionId,
        reviewer_id: currentUser.id,
        reviewer_group: reviewerGroup,
        code_quality_rating: payload.codeQualityRating,
        architecture_notes: payload.architectureNotes.trim(),
        security_readability_notes: payload.securityReadabilityNotes.trim(),
        created_at: nowIso,
      };

      const others = state.peerReviews.filter((r) => r.id !== newReview.id);
      persistDemoState({
        ...state,
        peerReviews: [...others, newReview],
      });

      return {};
    },
    [currentUser, isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const gradeSubmission = useCallback(
    async (payload: GradeSubmissionPayload) => {
      if (!currentUser || currentUser.role !== "lecturer") {
        return { error: "Hanya dosen atau asisten yang dapat memberi nilai." };
      }

      const submission = state.submissions.find(
        (s) => s.id === payload.submissionId
      );
      if (!submission) {
        return { error: "Submission tidak ditemukan." };
      }

      const checkpoint = state.checkpoints.find(
        (cp) => cp.id === submission.checkpoint_id
      );
      const finalScore = calculateRubricFinalScore(
        payload.scores,
        checkpoint?.rubric_weights
      );
      const nextStatus = determineStatusFromScore(finalScore);
      const nowIso = new Date().toISOString();

      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) return { error: "Koneksi Supabase tidak tersedia." };

        const { data: gradeData, error: gradeErr } = await supabase
          .from("grades")
          .upsert(
            {
              submission_id: payload.submissionId,
              grader_id: currentUser.id,
              concept_score: payload.scores.concept_score,
              design_score: payload.scores.design_score,
              implementation_score: payload.scores.implementation_score,
              collaboration_score: payload.scores.collaboration_score,
              feedback: payload.feedback.trim(),
              graded_at: nowIso,
            },
            { onConflict: "submission_id" }
          )
          .select()
          .single();

        if (gradeErr) return { error: gradeErr.message };

        const { error: subErr } = await supabase
          .from("submissions")
          .update({ status: nextStatus, updated_at: nowIso })
          .eq("id", payload.submissionId);

        if (subErr) return { error: subErr.message };

        setState((prev) => ({
          ...prev,
          grades: [
            ...prev.grades.filter(
              (g) => g.submission_id !== payload.submissionId
            ),
            gradeData as Grade,
          ],
          submissions: prev.submissions.map((s) =>
            s.id === payload.submissionId
              ? { ...s, status: nextStatus, updated_at: nowIso }
              : s
          ),
        }));

        return {};
      }

      const existingGrade = state.grades.find(
        (g) => g.submission_id === payload.submissionId
      );
      const newGrade: Grade = {
        id: existingGrade?.id ?? `grade-${Date.now()}`,
        submission_id: payload.submissionId,
        grader_id: currentUser.id,
        concept_score: payload.scores.concept_score,
        design_score: payload.scores.design_score,
        implementation_score: payload.scores.implementation_score,
        collaboration_score: payload.scores.collaboration_score,
        final_score: finalScore,
        feedback: payload.feedback.trim(),
        graded_at: nowIso,
      };

      persistDemoState({
        ...state,
        grades: [
          ...state.grades.filter(
            (g) => g.submission_id !== payload.submissionId
          ),
          newGrade,
        ],
        submissions: state.submissions.map((s) =>
          s.id === payload.submissionId
            ? { ...s, status: nextStatus, updated_at: nowIso }
            : s
        ),
      });

      return {};
    },
    [currentUser, isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const toggleSequentialUnlock = useCallback(
    async (enabled: boolean) => {
      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("courses")
            .update({ sequential_unlock: enabled })
            .eq("id", state.course.id);
        }
      }

      persistDemoState({
        ...state,
        course: { ...state.course, sequential_unlock: enabled },
      });
    },
    [isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const toggleCheckpointLock = useCallback(
    async (checkpointId: string, isLocked: boolean) => {
      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("checkpoints")
            .update({ is_locked: isLocked })
            .eq("id", checkpointId);
        }
      }

      persistDemoState({
        ...state,
        checkpoints: state.checkpoints.map((cp) =>
          cp.id === checkpointId ? { ...cp, is_locked: isLocked } : cp
        ),
      });
    },
    [isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const updateCheckpointDeadline = useCallback(
    async (checkpointId: string, deadlineIso: string) => {
      if (!isDemoMode && supabaseAvailable) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("checkpoints")
            .update({ deadline: deadlineIso })
            .eq("id", checkpointId);
        }
      }

      persistDemoState({
        ...state,
        checkpoints: state.checkpoints.map((cp) =>
          cp.id === checkpointId ? { ...cp, deadline: deadlineIso } : cp
        ),
      });
    },
    [isDemoMode, persistDemoState, state, supabaseAvailable]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    persistDemoState(fresh);
  }, [persistDemoState]);

  const value: LmsContextValue = {
    isLoading,
    isDemoMode,
    supabaseAvailable,
    currentUser,
    course: state.course,
    profiles: state.profiles,
    enrollments: state.enrollments,
    checkpoints: state.checkpoints,
    submissions: state.submissions,
    peerReviews: state.peerReviews,
    grades: state.grades,
    signInDemo,
    signInWithSupabase,
    signUpWithSupabase,
    signOut,
    isCheckpointUnlocked,
    submitDeliverable,
    submitPeerReview,
    gradeSubmission,
    toggleSequentialUnlock,
    toggleCheckpointLock,
    updateCheckpointDeadline,
    resetDemoData,
  };

  return <LmsContext.Provider value={value}>{children}</LmsContext.Provider>;
}

export function useLms(): LmsContextValue {
  const ctx = useContext(LmsContext);
  if (!ctx) {
    throw new Error("useLms must be used within LmsProvider");
  }
  return ctx;
}
