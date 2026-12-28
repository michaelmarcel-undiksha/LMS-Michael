"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileUp,
  Gamepad2,
  Lock,
  MessageSquareCode,
  Send,
  Star,
  Unlock,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLms } from "@/context/LmsContext";
import {
  getUrlRuleInfo,
  STATUS_META,
  validateExternalUrl,
  validateSecondaryUrl,
} from "@/lib/validators";
import type { Checkpoint, Submission } from "@/types/lms";

export default function StudentDashboardPage() {
  const router = useRouter();
  const {
    isLoading,
    currentUser,
    course,
    enrollments,
    checkpoints,
    submissions,
    peerReviews,
    grades,
    isCheckpointUnlocked,
    submitDeliverable,
    submitPeerReview,
  } = useLms();

  const [activeTab, setActiveTab] = useState<"checkpoints" | "peer_review">(
    "checkpoints"
  );
  const [selectedCheckpointId, setSelectedCheckpointId] = useState<string>(
    checkpoints[0]?.id ?? ""
  );

  // Submission form state
  const [externalUrl, setExternalUrl] = useState("");
  const [secondaryUrl, setSecondaryUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Peer review state
  const [reviewTargetSubId, setReviewTargetSubId] = useState<string>("");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [archNotes, setArchNotes] = useState("");
  const [securityNotes, setSecurityNotes] = useState("");
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading) {
      if (!currentUser) {
        router.replace("/");
      } else if (currentUser.role !== "student") {
        router.replace("/lecturer");
      }
    }
  }, [currentUser, isLoading, router]);

  const myEnrollment = useMemo(() => {
    if (!currentUser) return null;
    return enrollments.find((e) => e.student_id === currentUser.id) ?? null;
  }, [currentUser, enrollments]);

  const mySubmissions = useMemo(() => {
    if (!currentUser) return [];
    return submissions.filter((s) => s.student_id === currentUser.id);
  }, [currentUser, submissions]);

  const selectedCheckpoint: Checkpoint | undefined = useMemo(
    () =>
      checkpoints.find((c) => c.id === selectedCheckpointId) ?? checkpoints[0],
    [checkpoints, selectedCheckpointId]
  );

  const selectedSubmission: Submission | undefined = useMemo(() => {
    if (!selectedCheckpoint) return undefined;
    return mySubmissions.find((s) => s.checkpoint_id === selectedCheckpoint.id);
  }, [mySubmissions, selectedCheckpoint]);

  const selectedGrade = useMemo(() => {
    if (!selectedSubmission) return undefined;
    return grades.find((g) => g.submission_id === selectedSubmission.id);
  }, [grades, selectedSubmission]);

  const selectCheckpoint = (checkpointId: string) => {
    setSelectedCheckpointId(checkpointId);
    const sub = mySubmissions.find((s) => s.checkpoint_id === checkpointId);
    setExternalUrl(sub?.external_url ?? "");
    setSecondaryUrl(sub?.secondary_url ?? "");
    setNotes(sub?.notes ?? "");
    setAttachmentFile(null);
    setFormError(null);
    setFormSuccess(null);
  };

  const completedCount = useMemo(
    () => mySubmissions.filter((s) => s.status === "lulus").length,
    [mySubmissions]
  );

  const averageGrade = useMemo(() => {
    const mySubIds = new Set(mySubmissions.map((s) => s.id));
    const myGrades = grades.filter((g) => mySubIds.has(g.submission_id));
    if (myGrades.length === 0) return null;
    const sum = myGrades.reduce((acc, g) => acc + g.final_score, 0);
    return (sum / myGrades.length).toFixed(1);
  }, [grades, mySubmissions]);

  const peerSubmissionsToReview = useMemo(() => {
    if (!currentUser) return [];
    return submissions.filter((s) => s.student_id !== currentUser.id);
  }, [currentUser, submissions]);

  if (isLoading || !currentUser || currentUser.role !== "student") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat dashboard mahasiswa...
      </div>
    );
  }

  const handleSubmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCheckpoint) return;

    setFormError(null);
    setFormSuccess(null);

    const urlCheck = validateExternalUrl(
      externalUrl,
      selectedCheckpoint.expected_url_type
    );
    if (!urlCheck.valid) {
      setFormError(urlCheck.error ?? "URL tidak valid.");
      return;
    }

    const secCheck = validateSecondaryUrl(
      secondaryUrl,
      selectedCheckpoint.expected_url_type
    );
    if (!secCheck.valid) {
      setFormError(secCheck.error ?? "URL pendukung tidak valid.");
      return;
    }

    if (notes.trim().length < 15) {
      setFormError(
        "Penjelasan teknis minimal 15 karakter agar dosen dan peer reviewer dapat memahami konteksnya."
      );
      return;
    }

    setSubmitting(true);
    const res = await submitDeliverable({
      checkpointId: selectedCheckpoint.id,
      externalUrl,
      secondaryUrl,
      notes,
      attachmentFile,
    });
    setSubmitting(false);

    if (res.error) {
      setFormError(res.error);
    } else {
      setFormSuccess(
        "Tugas berhasil dikirim! Status berubah menjadi Menunggu Review."
      );
    }
  };

  const handlePeerReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMessage(null);
    const targetId = reviewTargetSubId || peerSubmissionsToReview[0]?.id;
    if (!targetId) return;

    if (archNotes.trim().length < 10 || securityNotes.trim().length < 10) {
      setReviewMessage(
        "Mohon isi catatan arsitektur dan keterbacaan kode minimal 10 karakter."
      );
      return;
    }

    const res = await submitPeerReview({
      submissionId: targetId,
      codeQualityRating: reviewRating,
      architectureNotes: archNotes,
      securityReadabilityNotes: securityNotes,
    });

    if (res.error) {
      setReviewMessage(res.error);
    } else {
      setReviewMessage("Peer code review berhasil disimpan!");
      setArchNotes("");
      setSecurityNotes("");
    }
  };

  const ruleInfo = selectedCheckpoint
    ? getUrlRuleInfo(selectedCheckpoint.expected_url_type)
    : null;
  const isSelectedUnlocked = selectedCheckpoint
    ? isCheckpointUnlocked(selectedCheckpoint, currentUser.id)
    : false;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Kelompok & NIM</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {myEnrollment?.group_name ?? "Kelompok Mandiri"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {currentUser.full_name} • {currentUser.nim_nip}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Progres Proyek PBL
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {completedCount} / {checkpoints.length} Tahap Lulus
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${(completedCount / Math.max(checkpoints.length, 1)) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Rata-rata Nilai Rubrik
              </p>
              <Award className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {averageGrade ?? "—"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Ambang kelulusan tahap: 75.0
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-indigo-800">
                TRPL DevHub & Game Skor
              </p>
              <Gamepad2 className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-indigo-950">
              {myEnrollment?.game_score ?? currentUser.game_practice_score} pts
            </p>
            <a
              href={
                myEnrollment?.devhub_profile_url ??
                currentUser.devhub_url ??
                course.devhub_base_url
              }
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              <span>Buka Profil DevHub</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("checkpoints")}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "checkpoints"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            4 Tahap Proyek & Pengumpulan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("peer_review")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "peer_review"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquareCode className="h-4 w-4" />
            <span>Peer Code Review ({peerSubmissionsToReview.length})</span>
          </button>
        </div>

        {activeTab === "checkpoints" ? (
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Left: 4 Checkpoints Stepper */}
            <div className="space-y-3 lg:col-span-5">
              {checkpoints.map((cp) => {
                const sub = mySubmissions.find(
                  (s) => s.checkpoint_id === cp.id
                );
                const status = sub?.status ?? "belum_kumpul";
                const unlocked = isCheckpointUnlocked(cp, currentUser.id);
                const isSelected = selectedCheckpoint?.id === cp.id;

                return (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => selectCheckpoint(cp.id)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                            unlocked
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-200 text-slate-500"
                          }`}
                        >
                          {cp.step_number}
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {cp.module_title}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="h-3 w-3" />
                            <span>
                              Deadline:{" "}
                              {new Date(cp.deadline).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[status].badgeClass}`}
                      >
                        {STATUS_META[status].label}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Unlock className="h-3.5 w-3.5" />
                          Terbuka
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Lock className="h-3.5 w-3.5" />
                          Terkunci (Selesaikan Tahap {cp.step_number - 1})
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Selected Checkpoint Details & Submission Form */}
            <div className="space-y-6 lg:col-span-7">
              {selectedCheckpoint && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Tahap {selectedCheckpoint.step_number}
                      </span>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">
                        {selectedCheckpoint.module_title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {selectedCheckpoint.deliverable_description}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        STATUS_META[
                          selectedSubmission?.status ?? "belum_kumpul"
                        ].badgeClass
                      }`}
                    >
                      {
                        STATUS_META[
                          selectedSubmission?.status ?? "belum_kumpul"
                        ].label
                      }
                    </span>
                  </div>

                  {!isSelectedUnlocked ? (
                    <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      <div className="flex items-center gap-2 font-semibold">
                        <Lock className="h-4 w-4" />
                        <span>Tahap Ini Masih Terkunci</span>
                      </div>
                      <p className="mt-1 text-xs text-amber-800">
                        {selectedCheckpoint.is_locked
                          ? "Dosen mengunci tahap ini untuk sementara."
                          : `Sistem unlock bertahap aktif. Selesaikan Tahap ${selectedCheckpoint.step_number - 1} hingga berstatus Lulus (nilai ≥ 75) untuk membuka form pengumpulan ini.`}
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmissionSubmit}
                      className="mt-5 space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          URL Artefak Utama ({ruleInfo?.label}) *
                        </label>
                        <input
                          type="url"
                          value={externalUrl}
                          onChange={(e) => setExternalUrl(e.target.value)}
                          placeholder={ruleInfo?.example}
                          required
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          Contoh valid: {ruleInfo?.example}
                        </p>
                      </div>

                      {selectedCheckpoint.expected_url_type === "github" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            URL Branch / Commit History (Opsional)
                          </label>
                          <input
                            type="url"
                            value={secondaryUrl}
                            onChange={(e) => setSecondaryUrl(e.target.value)}
                            placeholder="https://github.com/organisasi/nama-repo/commits/main"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Catatan Teknis & Penjelasan *
                        </label>
                        <textarea
                          rows={4}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Jelaskan alur logika class/algoritma, kardinalitas entitas ERD, struktur branch Git, atau ringkasan sprint & code review..."
                          required
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Lampiran Pendukung (PDF/PNG/ZIP - Opsional)
                        </label>
                        <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-100">
                          <FileUp className="h-4 w-4 text-slate-400" />
                          <span>
                            {attachmentFile
                              ? attachmentFile.name
                              : selectedSubmission?.attachment_path
                                ? `Tersimpan: ${selectedSubmission.attachment_path}`
                                : "Pilih file bukti pendukung"}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) =>
                              setAttachmentFile(e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                      </div>

                      {formError && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                          {formError}
                        </div>
                      )}

                      {formSuccess && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                          {formSuccess}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                        <span>
                          {submitting
                            ? "Mengirim..."
                            : selectedSubmission
                              ? "Perbarui Pengumpulan"
                              : "Kirim Tugas Tahap Ini"}
                        </span>
                      </button>
                    </form>
                  )}

                  {/* Rubric Feedback Card */}
                  {selectedGrade && (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">
                          Hasil Penilaian Rubrik Teknis
                        </h3>
                        <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                          Skor Akhir: {selectedGrade.final_score}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                          <p className="text-[11px] text-slate-500">
                            Konsep & Logika
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {selectedGrade.concept_score}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                          <p className="text-[11px] text-slate-500">
                            Desain Diagram
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {selectedGrade.design_score}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                          <p className="text-[11px] text-slate-500">
                            Kode & Git
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {selectedGrade.implementation_score}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                          <p className="text-[11px] text-slate-500">
                            Kolaborasi Tim
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {selectedGrade.collaboration_score}
                          </p>
                        </div>
                      </div>

                      {selectedGrade.feedback && (
                        <p className="mt-3 text-xs text-slate-700">
                          <span className="font-semibold">Feedback Dosen:</span>{" "}
                          {selectedGrade.feedback}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* Peer Code Review Tab */
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">
                  Review Tugas Kelompok Lain
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Berikan umpan balik konstruktif terkait struktur kode, desain
                  sistem, dan keterbacaan kode antar-kelompok.
                </p>

                {peerSubmissionsToReview.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    Belum ada submission kelompok lain yang tersedia untuk
                    direview.
                  </p>
                ) : (
                  <form
                    onSubmit={handlePeerReviewSubmit}
                    className="mt-4 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Pilih Submission Kelompok
                      </label>
                      <select
                        value={
                          reviewTargetSubId ||
                          peerSubmissionsToReview[0]?.id ||
                          ""
                        }
                        onChange={(e) => setReviewTargetSubId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      >
                        {peerSubmissionsToReview.map((sub) => {
                          const cp = checkpoints.find(
                            (c) => c.id === sub.checkpoint_id
                          );
                          return (
                            <option key={sub.id} value={sub.id}>
                              {sub.group_name} — Tahap {cp?.step_number}:{" "}
                              {cp?.module_title}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {(() => {
                      const activeSub =
                        peerSubmissionsToReview.find(
                          (s) =>
                            s.id ===
                            (reviewTargetSubId ||
                              peerSubmissionsToReview[0]?.id)
                        ) ?? peerSubmissionsToReview[0];
                      if (!activeSub) return null;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                          <a
                            href={activeSub.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:underline"
                          >
                            <span>Buka Tautan Artefak</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <p className="mt-1.5 text-slate-600">
                            {activeSub.notes}
                          </p>
                        </div>
                      );
                    })()}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Rating Kualitas Kode & Desain (1 - 5)
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className={`rounded-lg border p-2 transition ${
                              reviewRating >= star
                                ? "border-amber-300 bg-amber-50 text-amber-500"
                                : "border-slate-200 bg-white text-slate-300"
                            }`}
                          >
                            <Star className="h-4 w-4 fill-current" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Catatan Arsitektur / OOP / Pemodelan
                      </label>
                      <textarea
                        rows={3}
                        value={archNotes}
                        onChange={(e) => setArchNotes(e.target.value)}
                        placeholder="Contoh: Pemisahan class dan relasi entitas sudah jelas..."
                        required
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Catatan Keamanan & Keterbacaan Kode
                      </label>
                      <textarea
                        rows={3}
                        value={securityNotes}
                        onChange={(e) => setSecurityNotes(e.target.value)}
                        placeholder="Contoh: Validasi input perlu ditambahkan pada edge case..."
                        required
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    {reviewMessage && (
                      <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                        {reviewMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Send className="h-4 w-4" />
                      <span>Kirim Peer Review</span>
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Review Diterima Kelompok Anda
                </h3>
                <div className="mt-4 space-y-3">
                  {peerReviews
                    .filter((pr) =>
                      mySubmissions.some((s) => s.id === pr.submission_id)
                    )
                    .map((pr) => (
                      <div
                        key={pr.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            {pr.reviewer_group}
                          </span>
                          <span className="font-semibold text-amber-600">
                            ★ {pr.code_quality_rating}/5
                          </span>
                        </div>
                        <p className="mt-2 text-slate-700">
                          <span className="font-semibold">Arsitektur:</span>{" "}
                          {pr.architecture_notes}
                        </p>
                        <p className="mt-1 text-slate-700">
                          <span className="font-semibold">Keterbacaan:</span>{" "}
                          {pr.security_readability_notes}
                        </p>
                      </div>
                    ))}
                  {peerReviews.filter((pr) =>
                    mySubmissions.some((s) => s.id === pr.submission_id)
                  ).length === 0 && (
                    <p className="text-xs text-slate-500">
                      Belum ada peer review yang masuk untuk submission Anda.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
