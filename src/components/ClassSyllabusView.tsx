import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  Languages,
  Search,
} from "lucide-react";
import { SUBJECT_META, SUBJECT_ORDER, SYLLABUS } from "../data/syllabus";
import { ChapterBank, Grade, SubjectName } from "../types";

interface ClassSyllabusViewProps {
  grade: Grade;
  selectedSubject: SubjectName;
  onSelectSubject: (s: SubjectName) => void;
  onOpenChapter: (grade: Grade, subject: SubjectName, chapter: string) => void;
  chapterBank: ChapterBank;
}

const SUBJECT_ICONS: Record<SubjectName, typeof FlaskConical> = {
  Science: FlaskConical,
  Mathematics: Calculator,
  "Social Science": Globe,
  Hindi: Languages,
  English: BookOpen,
};

export function ClassSyllabusView({
  grade,
  selectedSubject,
  onSelectSubject,
  onOpenChapter,
  chapterBank,
}: ClassSyllabusViewProps) {
  const [search, setSearch] = useState("");

  const chapters = useMemo(() => {
    const list = SYLLABUS[grade][selectedSubject] || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => c.toLowerCase().includes(q));
  }, [grade, selectedSubject, search]);

  const meta = SUBJECT_META[selectedSubject];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {grade} — Complete NCERT Syllabus
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Science, Mathematics, Social Science, Hindi &amp; English chapters with notes, PYQs &amp; AI tests.
          </p>
        </div>

        {/* Live Search */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${selectedSubject}...`}
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {/* 5 Subject Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {SUBJECT_ORDER.map((sub) => {
          const Icon = SUBJECT_ICONS[sub];
          const active = selectedSubject === sub;
          const count = SYLLABUS[grade][sub].length;
          return (
            <button
              key={sub}
              type="button"
              onClick={() => {
                onSelectSubject(sub);
                setSearch("");
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? "bg-[#1E3A8A] text-white border-[#1E3A8A]"
                  : "bg-white text-slate-800 border-slate-200 hover:border-[#1E3A8A]/40"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <Icon
                  className={`w-4 h-4 ${active ? "text-amber-300" : "text-[#1E3A8A]"}`}
                />
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    active ? "text-blue-100" : "text-slate-400"
                  }`}
                >
                  {count} ch
                </span>
              </div>
              <div className="font-display text-sm font-bold leading-tight">{sub}</div>
            </button>
          );
        })}
      </div>

      {/* Subject Context Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-200">
        <span>
          <strong className="text-slate-900">{selectedSubject}</strong> · {meta.shortDesc}
        </span>
        <span className="font-mono tabular-nums">{chapters.length} chapters</span>
      </div>

      {/* Chapters Grid */}
      {chapters.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No chapters matched &ldquo;{search}&rdquo;. Try clearing your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {chapters.map((chap, idx) => {
            const key = `${grade}_${selectedSubject}_${chap}`;
            const rich = chapterBank[key];
            const mcqCount = rich?.mcqs.length ?? 0;

            return (
              <button
                key={chap}
                type="button"
                onClick={() => onOpenChapter(grade, selectedSubject, chap)}
                className="group bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#1E3A8A] transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-lg ${meta.accentBg} ${meta.accentText} font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-[15px] font-bold text-slate-900 leading-snug group-hover:text-[#1E3A8A] transition-colors">
                      {chap}
                    </h3>
                    <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
                      {mcqCount > 0
                        ? `${mcqCount} CBSE PYQs · Full Notes`
                        : "Notes · Starter Quiz · AI PYQs"}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#1E3A8A]">
                  <span>Open Chapter</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
