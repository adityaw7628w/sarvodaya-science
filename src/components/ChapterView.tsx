import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileQuestion,
  FileText,
  Loader2,
  Printer,
  Video,
  XCircle,
} from "lucide-react";
import { ACADEMY } from "../data/syllabus";
import { ChapterContent, Grade, NoteBlock, SubjectName } from "../types";

interface ChapterViewProps {
  grade: Grade;
  subject: SubjectName;
  chapter: string;
  content: ChapterContent;
  onBack: () => void;
  onRecordActivity: (tag: string) => void;
  onOpenMcqGenerator: (grade: Grade, subject: SubjectName, chapter: string) => void;
}

type ChapterTab = "videos" | "mcq" | "notes";
type McqFilter = "all" | "normal" | "assertion" | "case";

export function ChapterView({
  grade,
  subject,
  chapter,
  content,
  onBack,
  onRecordActivity,
  onOpenMcqGenerator,
}: ChapterViewProps) {
  const [tab, setTab] = useState<ChapterTab>("mcq");
  const [mcqFilter, setMcqFilter] = useState<McqFilter>("all");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [aiNoteBlocks, setAiNoteBlocks] = useState<NoteBlock[] | null>(null);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [watchedMsg, setWatchedMsg] = useState(false);

  const chapterKey = `${grade}_${subject}_${chapter}`;

  useEffect(() => {
    setMcqFilter("all");
    setAnswers({});
    setShowAnalysis(false);
    setAiNoteBlocks(null);
    setNotesError("");
    setWatchedMsg(false);
  }, [chapterKey]);

  const counts = useMemo(() => {
    let normal = 0;
    let assertion = 0;
    let caseBased = 0;
    for (const q of content.mcqs) {
      if (q.type === "assertion") assertion++;
      else if (q.type === "case") caseBased++;
      else normal++;
    }
    return { all: content.mcqs.length, normal, assertion, caseBased };
  }, [content.mcqs]);

  const filteredQs = useMemo(() => {
    if (mcqFilter === "all") return content.mcqs;
    return content.mcqs.filter((q) => q.type === mcqFilter);
  }, [content.mcqs, mcqFilter]);

  const score = useMemo(() => {
    let s = 0;
    for (const [idxStr, chosen] of Object.entries(answers)) {
      const q = filteredQs[Number(idxStr)];
      if (q && chosen === q.ans) s++;
    }
    return s;
  }, [answers, filteredQs]);

  const attemptedCount = Object.keys(answers).length;

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (answers[qIdx] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    onRecordActivity(`${chapterKey}_mcq`);
  };

  const handleGenerateNotes = async () => {
    setNotesLoading(true);
    setNotesError("");
    try {
      const res = await fetch("/api/generate-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade, subject, chapter }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate notes.");
      }
      const sections: NoteBlock[] = (Array.isArray(data.sections) ? data.sections : []).map(
        (sec: { title?: string; items?: { label?: string; text?: string }[] }) => ({
          kind: "section" as const,
          title: String(sec.title || "Key Points"),
          items: Array.isArray(sec.items)
            ? sec.items.map((it) => ({
                label: it.label ? String(it.label) : undefined,
                text: String(it.text || ""),
              }))
            : [],
        })
      );
      sections.push({
        kind: "signature",
        text: `— Generated for ${ACADEMY.name} · ${ACADEMY.mentor}`,
      });
      setAiNoteBlocks(sections);
      onRecordActivity(`${chapterKey}_notes`);
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : "Could not generate notes right now.");
    } finally {
      setNotesLoading(false);
    }
  };

  const activeNoteBlocks = aiNoteBlocks || content.noteBlocks;

  const totalQs = filteredQs.length;
  const accuracy = totalQs > 0 ? Math.round((score / totalQs) * 100) : 0;
  const feedback =
    accuracy >= 80
      ? "Excellent performance! Aapke concepts bilkul clear hain. Ab agle chapter par badhein."
      : accuracy >= 50
        ? "Good effort! Kuch NCERT lines aur Assertion-Reason mein confusion hai. Galat hue questions ke solutions zaroor padhein."
        : "Revision needed! Pehle is chapter ke Short Notes aur Lecture dhyan se dekhein, phir dobara practice karein.";

  return (
    <div className="space-y-6">
      {/* Chapter Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <button
          type="button"
          onClick={onBack}
          className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {grade} · {subject}
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">
              {grade} · {subject}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
              {chapter}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onOpenMcqGenerator(grade, subject, chapter)}
            className="no-print inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1E3A8A] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileQuestion className="w-4 h-4" />
            Generate AI MCQs &amp; PYQs
          </button>
        </div>

        {/* Section Tabs */}
        <div className="no-print mt-5 flex flex-wrap gap-2 p-1 bg-slate-100 rounded-xl w-fit">
          {[
            { id: "videos" as const, label: "Video Lectures", icon: Video },
            { id: "mcq" as const, label: `MCQ & PYQs (${content.mcqs.length})`, icon: FileQuestion },
            { id: "notes" as const, label: "Short Notes & PDF", icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-white text-[#1E3A8A] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Videos */}
      {tab === "videos" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {content.videos.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              Video lectures for this chapter are being uploaded soon. Practice MCQs and Short Notes meanwhile.
            </div>
          ) : (
            content.videos.map((v, i) => (
              <div
                key={`${v.title}-${i}`}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">
                    Lecture {i + 1} · {grade} {subject}
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{v.title}</h3>
                  <div className="mt-4 rounded-xl bg-slate-900 text-slate-200 p-8 text-center">
                    <Video className="w-8 h-8 mx-auto mb-2 text-blue-300" />
                    <div className="text-xs text-slate-300">
                      {v.yt
                        ? "Video ready to stream."
                        : "Classroom lecture recording will be linked here by Rahul Bhaiya."}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onRecordActivity(`${chapterKey}_vid`);
                      setWatchedMsg(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {watchedMsg ? "Marked Watched" : "Mark Lecture Watched"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("mcq")}
                    className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                  >
                    Solve Chapter PYQs
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: MCQs */}
      {tab === "mcq" && (
        <div className="space-y-5">
          {/* Filter Segmented Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: "all" as const, title: "All Mixed", count: counts.all, sub: "Complete chapter drill" },
              { id: "normal" as const, title: "Concept & PYQs", count: counts.normal, sub: "Direct 1-mark MCQs" },
              { id: "assertion" as const, title: "Assertion & Reason", count: counts.assertion, sub: "Logic verification" },
              { id: "case" as const, title: "Case-Based", count: counts.caseBased, sub: "Competency scenarios" },
            ].map((f) => {
              const active = mcqFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setMcqFilter(f.id);
                    setAnswers({});
                    setShowAnalysis(false);
                  }}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1E3A8A] text-white border-[#1E3A8A]"
                      : "bg-white text-slate-900 border-slate-200 hover:border-[#1E3A8A]/40"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold">{f.title}</span>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        active ? "text-amber-300" : "text-[#1E3A8A]"
                      }`}
                    >
                      {f.count}
                    </span>
                  </div>
                  <div className={`text-[11px] mt-1 ${active ? "text-blue-100" : "text-slate-500"}`}>
                    {f.sub}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Score Header */}
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-700">
              Showing <strong className="text-slate-900">{filteredQs.length}</strong> questions ·{" "}
              <span className="text-slate-500">
                Attempted {attemptedCount} of {filteredQs.length}
              </span>
            </div>
            <div className="font-mono text-sm font-bold text-[#1E3A8A] tabular-nums">
              Live Score: {score} / {filteredQs.length}
            </div>
          </div>

          {/* Questions List */}
          {filteredQs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No questions in this filter yet. Generate fresh CBSE board questions with AI.
              </p>
              <button
                type="button"
                onClick={() => onOpenMcqGenerator(grade, subject, chapter)}
                className="px-4 py-2 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] cursor-pointer"
              >
                Generate with AI
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQs.map((q, qIdx) => {
                const chosen = answers[qIdx];
                const isAnswered = chosen !== undefined;
                const isRight = isAnswered && chosen === q.ans;
                const typeLabel =
                  q.type === "assertion"
                    ? "Assertion & Reason"
                    : q.type === "case"
                      ? "Case-Based / Competency"
                      : "NCERT Concept MCQ";

                return (
                  <div
                    key={`${qIdx}-${q.q.slice(0, 24)}`}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
                  >
                    <div className="text-xs font-semibold text-slate-500 mb-2">
                      Question {qIdx + 1} · {typeLabel}
                      {q.yearTag ? ` · ${q.yearTag}` : ""}
                    </div>
                    <div className="text-[15px] font-semibold text-slate-900 leading-relaxed whitespace-pre-line mb-4">
                      {q.q}
                    </div>

                    <div className="space-y-2.5">
                      {q.options.map((opt, oIdx) => {
                        const isCorrectOpt = oIdx === q.ans;
                        const isChosenOpt = oIdx === chosen;
                        let cls =
                          "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100";
                        if (isAnswered) {
                          if (isCorrectOpt) {
                            cls = "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold";
                          } else if (isChosenOpt && !isCorrectOpt) {
                            cls = "bg-red-50 border-red-400 text-red-900";
                          } else {
                            cls = "bg-slate-50 border-slate-200 text-slate-500";
                          }
                        }

                        return (
                          <button
                            key={`${qIdx}-${oIdx}`}
                            type="button"
                            onClick={() => handleSelectOption(qIdx, oIdx)}
                            className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${
                              isAnswered ? "cursor-default" : "cursor-pointer"
                            } ${cls}`}
                          >
                            <span>
                              <strong className="font-mono mr-2">
                                {String.fromCharCode(65 + oIdx)}.
                              </strong>
                              {opt}
                            </span>
                            {isAnswered && isCorrectOpt && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {isAnswered && isChosenOpt && !isCorrectOpt && (
                              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`mt-4 p-4 rounded-lg border text-sm leading-relaxed ${
                          isRight
                            ? "bg-emerald-50/70 border-emerald-200 text-slate-800"
                            : "bg-red-50/70 border-red-200 text-slate-800"
                        }`}
                      >
                        <div className="font-semibold text-slate-900 mb-1">
                          {isRight ? "Correct Answer" : "Incorrect"} · {ACADEMY.mentor}&apos;s Solution
                        </div>
                        <p>{q.sol}</p>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Submit & Analysis */}
              <div className="no-print flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setShowAnalysis(true)}
                  disabled={attemptedCount === 0}
                  className="flex-1 min-w-[220px] py-3 px-5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] disabled:opacity-50 cursor-pointer"
                >
                  Submit Test &amp; View Analysis
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMcqGenerator(grade, subject, chapter)}
                  className="py-3 px-5 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Generate More with AI
                </button>
              </div>

              {showAnalysis && (
                <div className="bg-white border border-[#1E3A8A]/30 rounded-2xl p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#1E3A8A]">
                    Test Score &amp; Performance Analysis
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                      <div className="text-xs text-slate-500">Score</div>
                      <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                        {score}/{totalQs}
                      </div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                      <div className="text-xs text-emerald-700">Correct</div>
                      <div className="font-mono text-xl font-bold text-emerald-800 tabular-nums mt-0.5">
                        {score}
                      </div>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                      <div className="text-xs text-red-700">Wrong</div>
                      <div className="font-mono text-xl font-bold text-red-800 tabular-nums mt-0.5">
                        {attemptedCount - score}
                      </div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                      <div className="text-xs text-[#1E3A8A]">Accuracy</div>
                      <div className="font-mono text-xl font-bold text-[#1E3A8A] tabular-nums mt-0.5">
                        {accuracy}%
                      </div>
                    </div>
                  </div>
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-sm text-slate-800">
                    <strong className="text-amber-900">{ACADEMY.mentor}&apos;s Feedback:</strong>{" "}
                    {feedback}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Short Notes */}
      {tab === "notes" && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1E3A8A]">
                  {ACADEMY.name} — Quick Revision Notes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {grade} · {subject} · {chapter}
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateNotes}
                  disabled={notesLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1E3A8A] text-white text-xs font-semibold rounded-lg hover:bg-[#172554] disabled:opacity-60 cursor-pointer"
                >
                  {notesLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  {notesLoading ? "Generating..." : "Generate AI Revision Notes"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
              </div>
            </div>

            {notesError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {notesError}
              </div>
            )}

            <div className="space-y-5 text-sm text-slate-800 leading-relaxed">
              {activeNoteBlocks.map((block, idx) => {
                if (block.kind === "signature") {
                  return (
                    <p
                      key={idx}
                      className="pt-3 border-t border-slate-100 text-right font-semibold text-[#1E3A8A] text-sm"
                    >
                      {block.text}
                    </p>
                  );
                }
                if (block.kind === "paragraph") {
                  return <p key={idx}>{block.text}</p>;
                }
                return (
                  <div key={idx} className="space-y-2">
                    <h3 className="font-display font-bold text-base text-slate-900">
                      {block.title}
                    </h3>
                    {block.body && <p className="text-slate-700">{block.body}</p>}
                    {block.items.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                        {block.items.map((item, j) => (
                          <li key={j}>
                            {item.label ? (
                              <>
                                <strong className="text-slate-900">{item.label}:</strong>{" "}
                                {item.text}
                              </>
                            ) : (
                              item.text
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {content.notes.length > 0 && (
            <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.notes.map((n, i) => (
                <div
                  key={`${n.title}-${i}`}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-slate-500">Downloadable PDF</div>
                    <div className="font-display font-bold text-slate-900 text-sm mt-0.5">
                      {n.title}
                    </div>
                  </div>
                  <a
                    href={n.pdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onRecordActivity(`${chapterKey}_pdf`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 whitespace-nowrap"
                  >
                    Open PDF
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
