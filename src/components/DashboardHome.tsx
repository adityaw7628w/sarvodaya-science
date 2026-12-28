import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileQuestion,
  Flame,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import {
  ACADEMY,
  FEATURED_BATCHES,
  GRADES,
  SUBJECT_ORDER,
  getTotalChapters,
} from "../data/syllabus";
import { BatchInfo, Grade, NavView, UserProfileData } from "../types";

interface DashboardHomeProps {
  profile: UserProfileData;
  onSelectBatchToBuy: (batch: BatchInfo) => void;
  onNavigate: (view: NavView, grade?: Grade) => void;
  onOpenAuth: () => void;
}

function getCountdown(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    mins: Math.floor((diff / 60000) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

export function DashboardHome({
  profile,
  onSelectBatchToBuy,
  onNavigate,
  onOpenAuth,
}: DashboardHomeProps) {
  const [cd, setCd] = useState(() => getCountdown(ACADEMY.boardExamIso));

  useEffect(() => {
    const id = window.setInterval(() => {
      setCd(getCountdown(ACADEMY.boardExamIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayStr = new Date().toLocaleDateString("en-CA");
  const isDoneToday = profile.lastActiveDate === todayStr;

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    const key = d.toLocaleDateString("en-CA");
    return {
      key,
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      done: profile.activeDates.includes(key),
    };
  });

  return (
    <div className="space-y-8">
      {/* Premium Academy Hero + Board Countdown */}
      <section className="bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white rounded-2xl p-6 sm:p-8 border border-[#1E3A8A]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-300 bg-white shrink-0">
                <img
                  src={ACADEMY.logoUrl}
                  alt={ACADEMY.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <div className="text-xs font-medium text-amber-200 tracking-wide">
                  {ACADEMY.name} · {ACADEMY.tagline}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                  CBSE Board Preparation, Structured to Score 95+
                </h1>
              </div>
            </div>
            <p className="text-sm sm:text-[15px] text-blue-100 leading-relaxed mb-5 max-w-xl">
              Complete Class 8, 9 &amp; 10 portal for Science, Mathematics, Social Science, Hindi &amp; English with solved CBSE PYQs, concise notes, and instant AI MCQ test generation.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("class", profile.preferredClass)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#0F172A] text-sm font-semibold rounded-lg hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore {profile.preferredClass}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("mcq-generator")}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 text-white border border-white/25 text-sm font-semibold rounded-lg hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileQuestion className="w-4 h-4" />
                AI MCQ &amp; PYQ Generator
              </button>
            </div>
          </div>

          {/* Live Board Countdown */}
          <div className="bg-white/10 border border-white/20 rounded-xl p-4 sm:p-5 shrink-0 xl:min-w-[310px]">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200 mb-3">
              <Clock className="w-4 h-4" />
              CBSE Board Exam Countdown · 15 Feb 2027
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {[
                { val: cd.days, label: "Days" },
                { val: cd.hours, label: "Hours" },
                { val: cd.mins, label: "Mins" },
                { val: cd.secs, label: "Secs" },
              ].map((u) => (
                <div
                  key={u.label}
                  className="bg-[#0F172A]/45 border border-white/15 rounded-lg py-2.5 px-2 text-center"
                >
                  <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                    {String(u.val).padStart(2, "0")}
                  </div>
                  <div className="text-[11px] text-blue-200 mt-1 font-medium">{u.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Batches — Front Page */}
      <section aria-labelledby="featured-batches-heading">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2
              id="featured-batches-heading"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900"
            >
              Featured Batches
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              CBSE Class 8, 9 &amp; 10 high-yield batches curated by {ACADEMY.mentor}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("batches")}
            className="text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
          >
            View Details
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {FEATURED_BATCHES.map((batch) => {
            const enrolled = profile.enrolledBatches.includes(batch.id);
            const discount = Math.round(((batch.originalPrice - batch.price) / batch.originalPrice) * 100);
            const isTonic = batch.id === "tonic-batch";

            return (
              <div
                key={batch.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between transition-colors hover:border-[#1E3A8A]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-3">
                    <span className="font-semibold text-[#1E3A8A]">
                      {batch.badgeLabel} · {batch.target}
                    </span>
                    <span className="font-medium text-emerald-700">
                      Save {discount}%
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {batch.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {batch.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 pb-4 mb-4 border-b border-slate-100">
                    {batch.language} · {batch.validity}
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {batch.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display font-bold text-3xl text-slate-900 tabular-nums">
                      ₹{batch.price}
                    </span>
                    <span className="text-sm text-slate-400 line-through tabular-nums">
                      ₹{batch.originalPrice}
                    </span>
                    <span className="text-xs text-slate-500">one-time</span>
                  </div>

                  {enrolled ? (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(isTonic ? "class" : "mcq-generator", isTonic ? profile.preferredClass : undefined)
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-semibold rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Enrolled · Open Batch
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectBatchToBuy(batch)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        isTonic
                          ? "bg-[#1E3A8A] hover:bg-[#172554]"
                          : "bg-amber-600 hover:bg-amber-700"
                      }`}
                    >
                      Enroll Now · ₹{batch.price}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Study Tracker KPI Row + 7-Day Consistency */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Daily Streak</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {profile.streak} {profile.streak === 1 ? "Day" : "Days"}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Activities Completed</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {profile.completedItems.length}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Today&apos;s Status</div>
              <div
                className={`font-display text-lg font-bold mt-0.5 ${
                  isDoneToday ? "text-emerald-700" : "text-slate-700"
                }`}
              >
                {isDoneToday ? "Completed Today" : "Pending Practice"}
              </div>
            </div>
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                isDoneToday ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Last 7 Days Consistency
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Attempt at least one MCQ, note, or lecture daily to keep your streak alive.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap"
            >
              Account &amp; Sync
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((d) => (
              <div
                key={d.key}
                className={`rounded-lg py-3 px-1 text-center border ${
                  d.done
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-slate-50 border-slate-200/80 text-slate-500"
                }`}
              >
                <div className="text-[11px] font-medium">{d.label}</div>
                <div className="font-mono text-sm font-bold tabular-nums mt-0.5">{d.dayNum}</div>
                <div className="text-[11px] font-semibold mt-1">
                  {d.done ? "Done" : "—"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Class 10, 9 & 8 Quick Access */}
      <section aria-labelledby="classes-heading">
        <div className="mb-4">
          <h2
            id="classes-heading"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900"
          >
            Select Your Class
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            All 5 NCERT subjects: Science, Mathematics, Social Science, Hindi &amp; English
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onNavigate("class", g)}
              className="group bg-white border border-slate-200 rounded-2xl p-6 text-left hover:border-[#1E3A8A] transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    {getTotalChapters(g)} chapters
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors">
                  {g}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {SUBJECT_ORDER.join(" · ")}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#1E3A8A]">
                <span>Open Syllabus</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* AI MCQ & PYQ Generator Highlight */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold text-[#1E3A8A] mb-1">
            CBSE Board Practice Tool
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900">
            AI MCQ &amp; CBSE PYQ Generator for Class 8, 9 &amp; 10
          </h3>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Pick any chapter from Science, Mathematics, Social Science, Hindi, or English and generate instant NCERT Concept MCQs, Assertion-Reason, Case-Based, or CBSE PYQ mock tests with full solutions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("mcq-generator")}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileQuestion className="w-4 h-4" />
          Open MCQ Generator
        </button>
      </section>
    </div>
  );
}
