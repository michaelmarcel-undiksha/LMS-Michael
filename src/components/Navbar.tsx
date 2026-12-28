"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Code2,
  ExternalLink,
  GraduationCap,
  LogOut,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useLms } from "@/context/LmsContext";

export function Navbar() {
  const router = useRouter();
  const { currentUser, course, isDemoMode, signOut, resetDemoData } = useLms();

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            href={
              currentUser?.role === "lecturer"
                ? "/lecturer"
                : currentUser?.role === "student"
                  ? "/student"
                  : "/"
            }
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  TRPL Micro-LMS
                </span>
                <span className="hidden rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 sm:inline-block">
                  {course.code}
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                {course.title}
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={course.devhub_base_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <span>TRPL DevHub</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>

          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium md:inline-flex ${
              isDemoMode
                ? "bg-amber-50 text-amber-800 border border-amber-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isDemoMode ? "Mode Demo" : "Supabase Live"}
          </span>

          {currentUser && (
            <>
              <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 text-right sm:flex">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {currentUser.full_name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {currentUser.role === "lecturer"
                      ? `Dosen / Asisten • ${currentUser.nim_nip}`
                      : `Mahasiswa • ${currentUser.nim_nip}`}
                  </p>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                  <GraduationCap className="h-4 w-4" />
                </div>
              </div>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={resetDemoData}
                  title="Reset data demo ke kondisi awal"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 p-1.5 text-xs text-slate-600 transition hover:bg-slate-100"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
