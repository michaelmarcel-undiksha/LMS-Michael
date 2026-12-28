"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Filter,
  Lock,
  Search,
  Settings2,
  Unlock,
  Users,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLms } from "@/context/LmsContext";
import {
  calculateRubricFinalScore,
  determineStatusFromScore,
  STATUS_META,
} from "@/lib/validators";
import type { GradebookRow, RubricScoreInput, SubmissionStatus } from "@/types/lms";

export default function LecturerDashboardPage() {
  const router = useRouter();
  const {
    isLoading,
    currentUser,
    course,
    profiles,
    enrollments,
    checkpoints,
    submissions,
    peerReviews,
    grades,
    gradeSubmission,
    toggleSequentialUnlock,
    toggleCheckpointLock,
    updateCheckpointDeadline,
  } = useLms();

  const [activeTab, setActiveTab] = useState<"gradebook" | "settings">(
    "gradebook"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | SubmissionStatus>(
    "all"
  );
  const [checkpointFilter, setCheckpointFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Grading modal state
  const [gradingRow, setGradingRow] = useState<GradebookRow | null>(null);
  const [scores, setScores] = useState<RubricScoreInput>({
    concept_score: 85,
    design_score: 85,
    implementation_score: 85,
    collaboration_score: 85,
  });
  const [feedback, setFeedback] = useState("");
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeMessage, setGradeMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading) {
      if (!currentUser) {
        router.replace("/");
      } else if (currentUser.role !== "lecturer") {
        router.replace("/student");
      }
    }
  }, [currentUser, isLoading, router]);

  const gradebookRows: GradebookRow[] = useMemo(() => {
    const rows: GradebookRow[] = [];

    for (const enrollment of enrollments) {
      const student = profiles.find((p) => p.id === enrollment.student_id);
      if (!student) continue;

      for (const cp of checkpoints) {
        const sub =
          submissions.find(
            (s) => s.checkpoint_id === cp.id && s.student_id === student.id
          ) ?? null;
        const grade = sub
          ? (grades.find((g) => g.submission_id === sub.id) ?? null)
          : null;
        const prCount = sub
          ? peerReviews.filter((pr) => pr.submission_id === sub.id).length
          : 0;

        const effectiveStatus: SubmissionStatus =
          sub?.status ?? "belum_kumpul";

        rows.push({
          enrollment,
          student,
          checkpoint: cp,
          submission: sub,
          grade,
          peer_reviews_count: prCount,
          effective_status: effectiveStatus,
        });
      }
    }

    return rows;
  }, [checkpoints, enrollments, grades, peerReviews, profiles, submissions]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gradebookRows.filter((row) => {
      if (statusFilter !== "all" && row.effective_status !== statusFilter) {
        return false;
      }
      if (
        checkpointFilter !== "all" &&
        row.checkpoint.id !== checkpointFilter
      ) {
        return false;
      }
      if (q) {
        const matchName = row.student.full_name.toLowerCase().includes(q);
        const matchGroup = row.enrollment.group_name.toLowerCase().includes(q);
        const matchNim = row.student.nim_nip.toLowerCase().includes(q);
        if (!matchName && !matchGroup && !matchNim) return false;
      }
      return true;
    });
  }, [checkpointFilter, gradebookRows, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const pendingReview = submissions.filter(
      (s) => s.status === "menunggu_review"
    ).length;
    const passed = submissions.filter((s) => s.status === "lulus").length;
    const avgGame =
      enrollments.length > 0
        ? (
            enrollments.reduce((acc, e) => acc + e.game_score, 0) /
            enrollments.length
          ).toFixed(1)
        : "0";
    return {
      totalStudents: enrollments.length,
      pendingReview,
      passed,
      avgGame,
    };
  }, [enrollments, submissions]);

  if (isLoading || !currentUser || currentUser.role !== "lecturer") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat dashboard dosen...
      </div>
    );
  }

  const openGradingModal = (row: GradebookRow) => {
    setGradingRow(row);
    setGradeMessage(null);
    if (row.grade) {
      setScores({
        concept_score: row.grade.concept_score,
        design_score: row.grade.design_score,
        implementation_score: row.grade.implementation_score,
        collaboration_score: row.grade.collaboration_score,
      });
      setFeedback(row.grade.feedback);
    } else {
      setScores({
        concept_score: 85,
        design_score: 85,
        implementation_score: 85,
        collaboration_score: 85,
      });
      setFeedback("");
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingRow?.submission) return;
    setSavingGrade(true);
    setGradeMessage(null);

    const res = await gradeSubmission({
      submissionId: gradingRow.submission.id,
      scores,
      feedback,
    });
    setSavingGrade(false);

    if (res.error) {
      setGradeMessage(res.error);
    } else {
      setGradingRow(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "NIM",
      "Mahasiswa",
      "Kelompok",
      "Tahap",
      "Modul",
      "Status",
      "Konsep",
      "Desain",
      "Implementasi",
      "Kolaborasi",
      "Nilai Akhir",
      "Skor Game",
      "URL Artefak",
    ];

    const csvRows = filteredRows.map((row) => [
      row.student.nim_nip,
      `"${row.student.full_name}"`,
      `"${row.enrollment.group_name}"`,
      row.checkpoint.step_number,
      `"${row.checkpoint.module_title}"`,
      STATUS_META[row.effective_status].label,
      row.grade?.concept_score ?? "",
      row.grade?.design_score ?? "",
      row.grade?.implementation_score ?? "",
      row.grade?.collaboration_score ?? "",
      row.grade?.final_score ?? "",
      row.enrollment.game_score,
      row.submission?.external_url ?? "",
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-nilai-${course.code.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const liveFinalScore = gradingRow
    ? calculateRubricFinalScore(scores, gradingRow.checkpoint.rubric_weights)
    : 0;
  const liveStatus = determineStatusFromScore(liveFinalScore);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Metrics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Mahasiswa / Kelompok
              </p>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {stats.totalStudents} Tim
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Kelas {course.code}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-amber-800">
                Menunggu Review
              </p>
              <ClipboardCheck className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-amber-950">
              {stats.pendingReview} Tugas
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Siap dinilai dengan rubrik
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Tahap Berstatus Lulus
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {stats.passed} Submission
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Skor akhir ≥ 75.0
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">
              Rata-rata Skor Game Latihan
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">
              {stats.avgGame} pts
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Tersinkron dari TRPL DevHub
            </p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("gradebook")}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "gradebook"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Gradebook & Penilaian Rubrik
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "settings"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Settings2 className="h-4 w-4" />
              <span>Kelola Kelas, Unlock & Deadline</span>
            </button>
          </div>

          {activeTab === "gradebook" && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor CSV Rekap Nilai</span>
            </button>
          )}
        </div>

        {activeTab === "gradebook" ? (
          <section className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, NIM, atau kelompok..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  value={checkpointFilter}
                  onChange={(e) => setCheckpointFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">Semua Tahap (1–4)</option>
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      Tahap {cp.step_number}: {cp.module_title}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | SubmissionStatus)
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="belum_kumpul">Belum Kumpul</option>
                  <option value="menunggu_review">Menunggu Review</option>
                  <option value="perlu_revisi">Perlu Revisi</option>
                  <option value="lulus">Lulus</option>
                </select>
              </div>
            </div>

            {/* Gradebook Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Mahasiswa / Kelompok</th>
                      <th className="px-4 py-3">Tahap Proyek</th>
                      <th className="px-4 py-3">Artefak & Peer Review</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Skor Rubrik</th>
                      <th className="px-4 py-3">Game / DevHub</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((row) => (
                      <tr
                        key={`${row.enrollment.id}-${row.checkpoint.id}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {row.student.full_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {row.enrollment.group_name} • {row.student.nim_nip}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-slate-800">
                            Tahap {row.checkpoint.step_number}
                          </span>
                          <p className="text-[11px] text-slate-500">
                            {row.checkpoint.module_title}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          {row.submission ? (
                            <div className="space-y-1">
                              <a
                                href={row.submission.external_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline"
                              >
                                <span>Buka Link</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              <p className="text-[11px] text-slate-500">
                                {row.peer_reviews_count} peer review
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[row.effective_status].badgeClass}`}
                          >
                            {STATUS_META[row.effective_status].label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">
                          {row.grade ? `${row.grade.final_score}` : "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800">
                            {row.enrollment.game_score} pts
                          </p>
                          {row.enrollment.devhub_profile_url && (
                            <a
                              href={row.enrollment.devhub_profile_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-indigo-600 hover:underline"
                            >
                              DevHub
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {row.submission ? (
                            <button
                              type="button"
                              onClick={() => openGradingModal(row)}
                              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                            >
                              {row.grade ? "Edit Nilai" : "Nilai Rubrik"}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Menunggu unggahan
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredRows.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-sm text-slate-500"
                        >
                          Tidak ada data yang sesuai dengan filter saat ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : (
          /* Course & Checkpoint Settings */
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Sistem Unlock Bertahap Antar-Modul
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Jika aktif, mahasiswa harus berstatus <strong>Lulus</strong>{" "}
                  pada tahap sebelumnya untuk membuka tahap berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleSequentialUnlock(!course.sequential_unlock)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  course.sequential_unlock
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {course.sequential_unlock ? (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Unlock Bertahap: AKTIF</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4" />
                    <span>Unlock Bertahap: NONAKTIF (Semua Terbuka)</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">
                Pengaturan Deadline & Kunci Manual per Tahap
              </h3>
              <div className="mt-4 space-y-3">
                {checkpoints.map((cp) => (
                  <div
                    key={cp.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Tahap {cp.step_number}: {cp.module_title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {cp.deliverable_description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <input
                          type="date"
                          value={cp.deadline.slice(0, 10)}
                          onChange={(e) => {
                            if (e.target.value) {
                              updateCheckpointDeadline(
                                cp.id,
                                new Date(e.target.value).toISOString()
                              );
                            }
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          toggleCheckpointLock(cp.id, !cp.is_locked)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          cp.is_locked
                            ? "bg-rose-100 text-rose-800 hover:bg-rose-200"
                            : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        }`}
                      >
                        {cp.is_locked ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Terkunci Manual</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Terbuka</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Rubric Grading Modal */}
      {gradingRow && gradingRow.submission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Penilaian Rubrik Teknis • Tahap{" "}
                  {gradingRow.checkpoint.step_number}
                </span>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {gradingRow.student.full_name} ({gradingRow.enrollment.group_name})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGradingRow(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Submission preview */}
            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={gradingRow.submission.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:underline"
                >
                  <span>Buka URL Artefak Utama</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {gradingRow.submission.secondary_url && (
                  <a
                    href={gradingRow.submission.secondary_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:underline"
                  >
                    <span>Branch / Commit</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <p className="text-slate-700">{gradingRow.submission.notes}</p>
            </div>

            <form onSubmit={handleSaveGrade} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    key: "concept_score" as const,
                    label: "Konsep / Logika (25%)",
                  },
                  {
                    key: "design_score" as const,
                    label: "Desain Diagram (25%)",
                  },
                  {
                    key: "implementation_score" as const,
                    label: "Implementasi Kode & Git (30%)",
                  },
                  {
                    key: "collaboration_score" as const,
                    label: "Kolaborasi Tim (20%)",
                  },
                ].map((field) => (
                  <div
                    key={field.key}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>{field.label}</span>
                      <span className="text-indigo-700">
                        {scores[field.key]}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={scores[field.key]}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value),
                        }))
                      }
                      className="mt-2 w-full accent-indigo-600"
                    />
                  </div>
                ))}
              </div>

              {/* Live Calculated Score */}
              <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-indigo-800">
                    Skor Akhir Terhitung Otomatis
                  </p>
                  <p className="text-xl font-bold text-indigo-950">
                    {liveFinalScore} / 100
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_META[liveStatus].badgeClass}`}
                >
                  Status: {STATUS_META[liveStatus].label}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Feedback Teknis untuk Mahasiswa / Kelompok
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Tuliskan catatan evaluasi OOP, ERD, struktur Git, atau perbaikan yang diperlukan..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {gradeMessage && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {gradeMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGradingRow(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingGrade}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingGrade ? "Menyimpan..." : "Simpan Nilai & Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
