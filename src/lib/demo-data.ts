import type {
  Checkpoint,
  Course,
  Enrollment,
  Grade,
  PeerReview,
  Profile,
  Submission,
} from "@/types/lms";

export interface DemoStoreState {
  profiles: Profile[];
  course: Course;
  enrollments: Enrollment[];
  checkpoints: Checkpoint[];
  submissions: Submission[];
  peerReviews: PeerReview[];
  grades: Grade[];
}

export const DEMO_LECTURER_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_STUDENT_ID = "22222222-2222-2222-2222-222222222222";

export function createInitialDemoState(): DemoStoreState {
  const now = Date.parse("2026-12-28T00:00:00.000Z");
  const daysFromNow = (days: number) =>
    new Date(now + days * 24 * 60 * 60 * 1000).toISOString();
  const daysAgo = (days: number) =>
    new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  const profiles: Profile[] = [
    {
      id: DEMO_LECTURER_ID,
      full_name: "Dr. I Ketut Dharma Putra, M.Kom.",
      email: "dosen@trpl.ac.id",
      nim_nip: "198804122015041001",
      role: "lecturer",
      devhub_url: "https://devhub.trpl.ac.id/instructors/dharma",
      game_practice_score: 100,
    },
    {
      id: DEMO_STUDENT_ID,
      full_name: "I Made Arya Pratama",
      email: "made@student.trpl.ac.id",
      nim_nip: "2415051001",
      role: "student",
      devhub_url: "https://devhub.trpl.ac.id/u/made-arya",
      game_practice_score: 92,
    },
    {
      id: "33333333-3333-3333-3333-333333333333",
      full_name: "Komang Ayu Lestari",
      email: "komang@student.trpl.ac.id",
      nim_nip: "2415051014",
      role: "student",
      devhub_url: "https://devhub.trpl.ac.id/u/komang-ayu",
      game_practice_score: 88,
    },
    {
      id: "44444444-4444-4444-4444-444444444444",
      full_name: "Putu Bagus Wijaya",
      email: "putu@student.trpl.ac.id",
      nim_nip: "2415051027",
      role: "student",
      devhub_url: "https://devhub.trpl.ac.id/u/putu-bagus",
      game_practice_score: 79,
    },
  ];

  const course: Course = {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    code: "TRPL-PWL-2026",
    title: "Pemrograman Web & Rekayasa Perangkat Lunak",
    semester: "Ganjil 2026/2027",
    description:
      "Micro-LMS berbasis Project-Based Learning untuk penguasaan OOP & Algoritma, pemodelan UML/ERD, Version Control Git & GitHub, serta pengembangan aplikasi web tim.",
    lecturer_id: DEMO_LECTURER_ID,
    sequential_unlock: true,
    devhub_base_url:
      process.env.NEXT_PUBLIC_DEVHUB_URL || "https://devhub.trpl.ac.id",
  };

  const enrollments: Enrollment[] = [
    {
      id: "e1111111-1111-1111-1111-111111111111",
      course_id: course.id,
      student_id: DEMO_STUDENT_ID,
      group_name: "Kelompok 01 - AlphaStack",
      github_handle: "made-arya",
      devhub_profile_url: "https://devhub.trpl.ac.id/u/made-arya",
      game_score: 92,
    },
    {
      id: "e2222222-2222-2222-2222-222222222222",
      course_id: course.id,
      student_id: "33333333-3333-3333-3333-333333333333",
      group_name: "Kelompok 02 - ByteCraft",
      github_handle: "komang-ayu",
      devhub_profile_url: "https://devhub.trpl.ac.id/u/komang-ayu",
      game_score: 88,
    },
    {
      id: "e3333333-3333-3333-3333-333333333333",
      course_id: course.id,
      student_id: "44444444-4444-4444-4444-444444444444",
      group_name: "Kelompok 03 - CodeForge",
      github_handle: "putu-bagus",
      devhub_profile_url: "https://devhub.trpl.ac.id/u/putu-bagus",
      game_score: 79,
    },
  ];

  const checkpoints: Checkpoint[] = [
    {
      id: "c1111111-1111-1111-1111-111111111111",
      course_id: course.id,
      step_number: 1,
      module_title: "Pengenalan OOP & Algoritma",
      deliverable_description:
        "Link snippet kode Class/Object/Inheritance + penjelasan singkat alur logika",
      expected_url_type: "code_snippet",
      deadline: daysFromNow(5),
      is_locked: false,
      rubric_weights: {
        concept: 25,
        design: 25,
        implementation: 30,
        collaboration: 20,
      },
    },
    {
      id: "c2222222-2222-2222-2222-222222222222",
      course_id: course.id,
      step_number: 2,
      module_title: "Analisis & Desain Sistem (UML, ERD)",
      deliverable_description:
        "Link/embed diagram Draw.io atau Lucidchart + catatan kardinalitas & entitas",
      expected_url_type: "diagram",
      deadline: daysFromNow(12),
      is_locked: false,
      rubric_weights: {
        concept: 25,
        design: 25,
        implementation: 30,
        collaboration: 20,
      },
    },
    {
      id: "c3333333-3333-3333-3333-333333333333",
      course_id: course.id,
      step_number: 3,
      module_title: "Version Control (Git & GitHub)",
      deliverable_description:
        "URL repository & branch GitHub + bukti riwayat commit",
      expected_url_type: "github",
      deadline: daysFromNow(19),
      is_locked: false,
      rubric_weights: {
        concept: 25,
        design: 25,
        implementation: 30,
        collaboration: 20,
      },
    },
    {
      id: "c4444444-4444-4444-4444-444444444444",
      course_id: course.id,
      step_number: 4,
      module_title: "Pengembangan Aplikasi Web Tim",
      deliverable_description:
        "Link papan tugas Trello/Jira + catatan hasil code review antar-kelompok",
      expected_url_type: "board",
      deadline: daysFromNow(26),
      is_locked: false,
      rubric_weights: {
        concept: 25,
        design: 25,
        implementation: 30,
        collaboration: 20,
      },
    },
  ];

  const submissions: Submission[] = [
    {
      id: "s1111111-1111-1111-1111-111111111111",
      checkpoint_id: checkpoints[0].id,
      student_id: DEMO_STUDENT_ID,
      group_name: "Kelompok 01 - AlphaStack",
      external_url: "https://gist.github.com/made-arya/oop-inventory-class",
      secondary_url: null,
      attachment_path: null,
      notes:
        "Implementasi hierarki class User -> Student/Lecturer menggunakan TypeScript abstract class dan polymorphism untuk kalkulasi skor rubrik.",
      status: "lulus",
      submitted_at: daysAgo(4),
      updated_at: daysAgo(3),
    },
    {
      id: "s2222222-2222-2222-2222-222222222222",
      checkpoint_id: checkpoints[1].id,
      student_id: DEMO_STUDENT_ID,
      group_name: "Kelompok 01 - AlphaStack",
      external_url: "https://app.diagrams.net/#G1AlphaStackERD2026",
      secondary_url: null,
      attachment_path: null,
      notes:
        "ERD terdiri dari 6 entitas utama (courses, enrollments, checkpoints, submissions, peer_reviews, grades) dengan relasi 1:N dan 1:1 pada submission-grade.",
      status: "menunggu_review",
      submitted_at: daysAgo(1),
      updated_at: daysAgo(1),
    },
    {
      id: "s3333333-3333-3333-3333-333333333333",
      checkpoint_id: checkpoints[0].id,
      student_id: "33333333-3333-3333-3333-333333333333",
      group_name: "Kelompok 02 - ByteCraft",
      external_url: "https://gist.github.com/komang-ayu/sorting-oop-ts",
      secondary_url: null,
      attachment_path: null,
      notes:
        "Class DataProcessor dengan method encapsulation untuk validasi input array dan algoritma quick-sort rekursif.",
      status: "perlu_revisi",
      submitted_at: daysAgo(3),
      updated_at: daysAgo(2),
    },
  ];

  const grades: Grade[] = [
    {
      id: "g1111111-1111-1111-1111-111111111111",
      submission_id: "s1111111-1111-1111-1111-111111111111",
      grader_id: DEMO_LECTURER_ID,
      concept_score: 92,
      design_score: 88,
      implementation_score: 90,
      collaboration_score: 86,
      final_score: 89.2,
      feedback:
        "Struktur inheritance dan enkapsulasi sudah solid. Pertahankan penamaan method yang deskriptif.",
      graded_at: daysAgo(3),
    },
    {
      id: "g2222222-2222-2222-2222-222222222222",
      submission_id: "s3333333-3333-3333-3333-333333333333",
      grader_id: DEMO_LECTURER_ID,
      concept_score: 78,
      design_score: 70,
      implementation_score: 65,
      collaboration_score: 75,
      final_score: 71.5,
      feedback:
        "Perlu perbaikan pada edge case array kosong di algoritma sorting dan tambahkan access modifier private pada properti internal.",
      graded_at: daysAgo(2),
    },
  ];

  const peerReviews: PeerReview[] = [
    {
      id: "pr111111-1111-1111-1111-111111111111",
      submission_id: "s1111111-1111-1111-1111-111111111111",
      reviewer_id: "33333333-3333-3333-3333-333333333333",
      reviewer_group: "Kelompok 02 - ByteCraft",
      code_quality_rating: 5,
      architecture_notes:
        "Pemisahan base class dan subclass sudah mengikuti prinsip Single Responsibility.",
      security_readability_notes:
        "Penamaan variabel konsisten, tambahkan JSDoc singkat pada method kalkulasi.",
      created_at: daysAgo(2),
    },
  ];

  return {
    profiles,
    course,
    enrollments,
    checkpoints,
    submissions,
    peerReviews,
    grades,
  };
}
