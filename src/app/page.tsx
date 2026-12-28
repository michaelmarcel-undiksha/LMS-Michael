"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Code2,
  GitBranch,
  GraduationCap,
  Layers,
  Lock,
  Shield,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLms } from "@/context/LmsContext";

const STEP_ICONS = [Code2, Layers, GitBranch, Users];

export default function HomePage() {
  const router = useRouter();
  const {
    currentUser,
    isLoading,
    course,
    checkpoints,
    profiles,
    enrollments,
    supabaseAvailable,
    signInDemo,
    signInWithSupabase,
    signUpWithSupabase,
  } = useLms();

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [nimNip, setNimNip] = useState("");
  const [registerRole, setRegisterRole] = useState<"student" | "lecturer">(
    "student"
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && currentUser) {
      router.replace(
        currentUser.role === "lecturer" ? "/lecturer" : "/student"
      );
    }
  }, [currentUser, isLoading, router]);

  const studentProfiles = profiles.filter((p) => p.role === "student");
  const lecturerProfile = profiles.find((p) => p.role === "lecturer");

  const handleSupabaseAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setSubmitting(true);

    if (authMode === "login") {
      const res = await signInWithSupabase(email, password);
      if (res.error) setAuthError(res.error);
    } else {
      const res = await signUpWithSupabase({
        email,
        password,
        fullName,
        nimNip,
        role: registerRole,
      });
      if (res.error) setAuthError(res.error);
      if (res.message) setAuthSuccess(res.message);
    }

    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Course Overview & 4 PBL Checkpoints */}
          <section className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{course.semester} • Project-Based Learning</span>
              </div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {course.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {course.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Total Tahap
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    4 Modul PBL
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Sistem Unlock
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {course.sequential_unlock ? "Bertahap" : "Terbuka"}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-1">
                  <p className="text-xs font-medium text-slate-500">
                    Integrasi Ekosistem
                  </p>
                  <p className="mt-1 text-lg font-bold text-indigo-700">
                    TRPL DevHub
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Checkpoints */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Alur 4 Tahap Proyek Teknis
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Setiap tahap memvalidasi tautan artefak teknis dan dinilai
                menggunakan rubrik 4 dimensi.
              </p>

              <div className="mt-4 space-y-3">
                {checkpoints.map((cp, idx) => {
                  const Icon = STEP_ICONS[idx % STEP_ICONS.length];
                  return (
                    <div
                      key={cp.id}
                      className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                        {cp.step_number}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-sm font-semibold text-slate-900">
                            {cp.module_title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {cp.deliverable_description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right Column: Role-based Sign In */}
          <section className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Masuk ke Dashboard
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Pilih akun demo untuk mencoba alur Mahasiswa atau Dosen secara
                langsung, atau login menggunakan akun Supabase Anda.
              </p>

              {/* Quick Demo Login */}
              <div className="mt-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Akses Cepat Mode Demo
                </p>

                {lecturerProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      signInDemo("lecturer", lecturerProfile.id);
                      router.push("/lecturer");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-left transition hover:bg-indigo-100/80"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <Shield className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {lecturerProfile.full_name}
                        </p>
                        <p className="text-xs text-indigo-700">
                          Dosen / Asisten • Kelola Kelas, Rubrik & Gradebook
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-indigo-600" />
                  </button>
                )}

                <div className="space-y-2">
                  {studentProfiles.map((student) => {
                    const enrollment = enrollments.find(
                      (e) => e.student_id === student.id
                    );
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => {
                          signInDemo("student", student.id);
                          router.push("/student");
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-300 hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                            <GraduationCap className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {student.full_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {enrollment?.group_name ?? "Mahasiswa"} • NIM{" "}
                              {student.nim_nip}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Supabase Auth Form */}
              <div className="mt-6 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError(null);
                        setAuthSuccess(null);
                      }}
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        authMode === "login"
                          ? "text-indigo-700 underline underline-offset-4"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      Login Supabase
                    </button>
                    <span className="text-slate-300">/</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthError(null);
                        setAuthSuccess(null);
                      }}
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        authMode === "register"
                          ? "text-indigo-700 underline underline-offset-4"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      Daftar Akun
                    </button>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      supabaseAvailable
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {supabaseAvailable ? "Terkonfigurasi" : "Env Belum Diisi"}
                  </span>
                </div>

                <form onSubmit={handleSupabaseAuth} className="mt-3 space-y-3">
                  {authMode === "register" && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="I Made Arya Pratama"
                          required
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            NIM / NIP
                          </label>
                          <input
                            type="text"
                            value={nimNip}
                            onChange={(e) => setNimNip(e.target.value)}
                            placeholder="2415051001"
                            required
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Role
                          </label>
                          <select
                            value={registerRole}
                            onChange={(e) =>
                              setRegisterRole(
                                e.target.value as "student" | "lecturer"
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="student">Mahasiswa</option>
                            <option value="lecturer">Dosen</option>
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Email Kampus
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@trpl.ac.id"
                      required
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>

                  {authError && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {authError}
                    </p>
                  )}

                  {authSuccess && (
                    <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                      {authSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !supabaseAvailable}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    <span>
                      {submitting
                        ? "Memproses..."
                        : authMode === "login"
                          ? "Masuk dengan Supabase"
                          : "Daftar Akun Supabase"}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
