export type UserRole = "student" | "lecturer";

export type ExpectedUrlType = "code_snippet" | "diagram" | "github" | "board";

export type SubmissionStatus =
  | "belum_kumpul"
  | "menunggu_review"
  | "perlu_revisi"
  | "lulus";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  nim_nip: string;
  role: UserRole;
  devhub_url?: string | null;
  game_practice_score: number;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  semester: string;
  description: string;
  lecturer_id: string;
  sequential_unlock: boolean;
  devhub_base_url: string;
}

export interface Enrollment {
  id: string;
  course_id: string;
  student_id: string;
  group_name: string;
  github_handle?: string | null;
  devhub_profile_url?: string | null;
  game_score: number;
  student?: Profile;
}

export interface RubricWeights {
  concept: number;
  design: number;
  implementation: number;
  collaboration: number;
}

export interface Checkpoint {
  id: string;
  course_id: string;
  step_number: 1 | 2 | 3 | 4;
  module_title: string;
  deliverable_description: string;
  expected_url_type: ExpectedUrlType;
  deadline: string;
  is_locked: boolean;
  rubric_weights: RubricWeights;
}

export interface Submission {
  id: string;
  checkpoint_id: string;
  student_id: string;
  group_name: string;
  external_url: string;
  secondary_url?: string | null;
  attachment_path?: string | null;
  notes: string;
  status: SubmissionStatus;
  submitted_at: string;
  updated_at: string;
}

export interface PeerReview {
  id: string;
  submission_id: string;
  reviewer_id: string;
  reviewer_group: string;
  code_quality_rating: number;
  architecture_notes: string;
  security_readability_notes: string;
  created_at: string;
}

export interface Grade {
  id: string;
  submission_id: string;
  grader_id: string;
  concept_score: number;
  design_score: number;
  implementation_score: number;
  collaboration_score: number;
  final_score: number;
  feedback: string;
  graded_at: string;
}

export interface RubricScoreInput {
  concept_score: number;
  design_score: number;
  implementation_score: number;
  collaboration_score: number;
}

export interface GradebookRow {
  enrollment: Enrollment;
  student: Profile;
  checkpoint: Checkpoint;
  submission: Submission | null;
  grade: Grade | null;
  peer_reviews_count: number;
  effective_status: SubmissionStatus;
}
