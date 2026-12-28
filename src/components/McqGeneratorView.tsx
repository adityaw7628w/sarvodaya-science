import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  FileQuestion,
  Loader2,
  Printer,
  Trash2,
  XCircle,
} from "lucide-react";
import { ACADEMY, GRADES, SUBJECT_ORDER, SYLLABUS } from "../data/syllabus";
import { Grade, McqItem, SavedQuiz, SubjectName } from "../types";

interface McqGeneratorViewProps {
  initialGrade: Grade;
  initialSubject: SubjectName;
  initialChapter: string;
  savedQuizzes: SavedQuiz[];
  isSignedIn: boolean;
  onSaveQuiz: (quiz: {
    grade: Grade;
    subject: SubjectName;
    chapter: string;
    questionType: "mixed" | "normal" | "assertion" | "case" | "pyq";
    score: number;
    totalQuestions: number;
    questions: McqItem[];
  }) => Promise<void>;
  onDeleteQuiz: (id: string) => Promise<void>;
  onRecordActivity: (tag: string) => void;
  onOpenAuth: () => void;
}

type GenType = "pyq" | "mixed" | "normal" | "assertion" | "case";

export function McqGeneratorView({
  initialGrade,
  initialSubject,
  initialChapter,
  savedQuizzes,
  isSignedIn,
  onSaveQuiz,
  onDeleteQuiz,
  onRecordActivity,
  onOpenAuth,
}: McqGeneratorViewProps) {
  const [grade, setGrade] = useState<Grade>(initialGrade);
  const [subject, setSubject] = useState<SubjectName>(initialSubject);
  const [chapter, setChapter] = useState<string>(initialChapter);
  const [customTopic, setCustomTopic] = useState("");
  const [questionType, setQuestionType] = useState<GenType>("pyq");
  const [difficulty, setDifficulty] = useState<"Easy" | "Board Standard" | "Hard">("Board Standard");
  const [count, setCount] = useState<number>(5);
  const [language, setLanguage] = useState<"English" | "Hinglish" | "Hindi">(
    initialSubject === "Hindi" ? "Hindi" : "English"
  );

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<McqItem[]>([]);
  const [activeTitle, setActiveTitle] = useState("");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const chapters = SYLLABUS[grade][subject];

  useEffect(() => {
    setGrade(initialGrade);
    setSubject(initialSubject);
    if (initialChapter) setChapter(initialChapter);
    setLanguage(initialSubject === "Hindi" ? "Hindi" : "English");
  }, [initialGrade, initialSubject, initialChapter]);

  useEffect(() => {
    if (!chapters.includes(chapter)) {
      setChapter(chapters[0] || "Full Syllabus");
    }
  }, [grade, subject, chapters, chapter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError("");
    setSavedNotice(false);
    setAnswers({});
    setShowAnalysis(false);

    const targetChapter = customTopic.trim() || chapter;
    try {
      const res = await fetch("/api/generate-mcq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade,
          subject,
          chapter: targetChapter,
          questionType,
          difficulty,
          count,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate questions.");
      }
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("No questions returned. Please try again.");
      }
      setQuestions(data.questions);
      setActiveTitle(`${grade} · ${subject} — ${targetChapter}`);
      onRecordActivity(`ai_mcq_${grade}_${subject}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate MCQs.");
    } finally {
      setGenerating(false);
    }
  };

  const score = questions.reduce((acc, q, idx) => {
    return answers[idx] === q.ans ? acc + 1 : acc;
  }, 0);
  const attempted = Object.keys(answers).length;
  const accuracy = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  const handleSave = async () => {
    if (questions.length === 0) return;
    if (!isSignedIn) {
      onOpenAuth();
      return;
    }
    setSaving(true);
    try {
      await onSaveQuiz({
        grade,
        subject,
        chapter: customTopic.trim() || chapter,
        questionType,
        score,
        totalQuestions: questions.length,
        questions,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const openSavedQuiz = (sq: SavedQuiz) => {
    setQuestions(sq.questions);
    setActiveTitle(`${sq.grade} · ${sq.subject} — ${sq.chapter}`);
    setAnswers({});
    setShowAnalysis(false);
    setSavedNotice(true);
    setError("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          AI CBSE MCQ &amp; PYQ Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate custom NCERT-aligned MCQs, Assertion-Reason, Case-Based &amp; CBSE PYQ mock tests for Class 8, 9 &amp; 10 — across Science, Mathematics, Social Science, Hindi &amp; English.
        </p>
      </div>

      {/* Generator Controls */}
      <form
        onSubmit={handleGenerate}
        className="no-print bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class</label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value as Grade)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
            <select
              value={subject}
              onChange={(e) => {
                const s = e.target.value as SubjectName;
                setSubject(s);
                setLanguage(s === "Hindi" ? "Hindi" : "English");
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              {SUBJECT_ORDER.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Chapter</label>
            <select
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              {chapters.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
              <option value="Full Syllabus Revision">Full Syllabus Revision</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Question Pattern
            </label>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as GenType)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              <option value="pyq">CBSE PYQs (2018–2025 Style)</option>
              <option value="mixed">Mixed Board Test</option>
              <option value="normal">NCERT Concept MCQs</option>
              <option value="assertion">Assertion &amp; Reason</option>
              <option value="case">Case-Based / Competency</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "Easy" | "Board Standard" | "Hard")
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              <option value="Easy">Easy</option>
              <option value="Board Standard">Board Standard</option>
              <option value="Hard">Hard / HOTS</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Questions ({count})
            </label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              {[3, 5, 8, 10, 15].map((n) => (
                <option key={n} value={n}>
                  {n} Questions
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as "English" | "Hinglish" | "Hindi")}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
            >
              <option value="English">English</option>
              <option value="Hinglish">English + Hinglish Solutions</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Custom Topic (Optional — overrides chapter dropdown)
          </label>
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="e.g. Ohm's Law numericals, Active-Passive Voice, या समास और अलंकार"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
          />
        </div>

        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Includes full step-by-step NCERT explanations and CBSE board pattern tags.
          </p>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileQuestion className="w-4 h-4" />
            )}
            {generating ? "Generating Questions..." : "Generate CBSE Test"}
          </button>
        </div>
      </form>

      {/* Active Quiz Paper */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display text-base font-bold text-slate-900">{activeTitle}</div>
              <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                Live Score: {score} / {questions.length} · Attempted {attempted}
              </div>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || savedNotice}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-70 cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                {savedNotice ? "Saved" : saving ? "Saving..." : isSignedIn ? "Save Quiz" : "Sign In to Save"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Test
              </button>
            </div>
          </div>

          {questions.map((q, qIdx) => {
            const chosen = answers[qIdx];
            const isAnswered = chosen !== undefined;
            const isRight = isAnswered && chosen === q.ans;
            return (
              <div
                key={`${qIdx}-${q.q.slice(0, 20)}`}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
              >
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  Q{qIdx + 1} · {q.yearTag || "CBSE Practice"} ·{" "}
                  {q.type === "assertion"
                    ? "Assertion & Reason"
                    : q.type === "case"
                      ? "Case-Based"
                      : "Concept MCQ"}
                </div>
                <div className="text-[15px] font-semibold text-slate-900 whitespace-pre-line leading-relaxed mb-4">
                  {q.q}
                </div>
                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isCorrectOpt = oIdx === q.ans;
                    const isChosenOpt = oIdx === chosen;
                    let cls = "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100";
                    if (isAnswered) {
                      if (isCorrectOpt) cls = "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold";
                      else if (isChosenOpt) cls = "bg-red-50 border-red-400 text-red-900";
                      else cls = "bg-slate-50 border-slate-200 text-slate-500";
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          if (isAnswered) return;
                          setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
                        }}
                        className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 ${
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
                    className={`mt-3 p-3.5 rounded-lg border text-sm ${
                      isRight
                        ? "bg-emerald-50/70 border-emerald-200 text-slate-800"
                        : "bg-red-50/70 border-red-200 text-slate-800"
                    }`}
                  >
                    <strong>{ACADEMY.mentor}&apos;s Explanation:</strong> {q.sol}
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setShowAnalysis(true)}
            disabled={attempted === 0}
            className="no-print w-full py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] disabled:opacity-50 cursor-pointer"
          >
            View Final Test Analysis
          </button>

          {showAnalysis && (
            <div className="bg-white border border-[#1E3A8A]/30 rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#1E3A8A] mb-3">
                Quiz Summary
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">Score</div>
                  <div className="font-mono text-xl font-bold tabular-nums">
                    {score}/{questions.length}
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <div className="text-xs text-emerald-700">Accuracy</div>
                  <div className="font-mono text-xl font-bold text-emerald-800 tabular-nums">
                    {accuracy}%
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">Unattempted</div>
                  <div className="font-mono text-xl font-bold tabular-nums">
                    {questions.length - attempted}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved Quizzes Library */}
      {savedQuizzes.length > 0 && (
        <section className="no-print bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-slate-900">
              Saved Practice Sets
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {savedQuizzes.map((sq) => (
              <div
                key={sq.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {sq.grade} · {sq.subject} — {sq.chapter}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {sq.totalQuestions} questions · Last score {sq.score}/{sq.totalQuestions} ·{" "}
                    {sq.createdAtLabel}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openSavedQuiz(sq)}
                    className="px-3 py-1.5 bg-blue-50 text-[#1E3A8A] text-xs font-semibold rounded-md hover:bg-blue-100 cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuiz(sq.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                    aria-label="Delete saved quiz"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
