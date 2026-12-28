import {
  BookOpen,
  FileQuestion,
  GraduationCap,
  Home,
  Layers,
  LogIn,
  Phone,
  User,
  X,
} from "lucide-react";
import { ACADEMY, getTotalChapters } from "../data/syllabus";
import { Grade, NavView } from "../types";

interface SidebarProps {
  activeView: NavView;
  selectedGrade: Grade | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (view: NavView, grade?: Grade) => void;
  userName: string;
  isSignedIn: boolean;
  streak: number;
  onOpenAuth: () => void;
}

export function Sidebar({
  activeView,
  selectedGrade,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  userName,
  isSignedIn,
  streak,
  onOpenAuth,
}: SidebarProps) {
  const navBtn = (active: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
      active
        ? "bg-[#1E3A8A] text-white"
        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const go = (view: NavView, grade?: Grade) => {
    onNavigate(view, grade);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200 select-none">
      {/* Brand Lockup */}
      <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go("home")}
          className="flex items-center gap-3 text-left cursor-pointer min-w-0"
        >
          <div className="w-10 h-10 rounded-full overflow-hidden border border-amber-300/80 bg-white shrink-0">
            <img
              src={ACADEMY.logoUrl}
              alt={ACADEMY.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-[15px] leading-tight text-slate-900 truncate">
              Sarvodya Academy
            </div>
            <div className="text-[11px] font-medium text-amber-700 truncate">
              {ACADEMY.tagline}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
            Study Portal
          </div>
          <button type="button" onClick={() => go("home")} className={navBtn(activeView === "home")}>
            <span className="flex items-center gap-2.5">
              <Home className="w-4 h-4 shrink-0" />
              Study Home
            </span>
          </button>
          <button
            type="button"
            onClick={() => go("batches")}
            className={navBtn(activeView === "batches")}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 shrink-0" />
              Batches
            </span>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                activeView === "batches" ? "text-blue-100" : "text-slate-400"
              }`}
            >
              2
            </span>
          </button>
          <button
            type="button"
            onClick={() => go("mcq-generator")}
            className={navBtn(activeView === "mcq-generator")}
          >
            <span className="flex items-center gap-2.5">
              <FileQuestion className="w-4 h-4 shrink-0" />
              AI MCQ &amp; PYQs
            </span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
            NCERT Classes
          </div>
          {(["Class 10", "Class 9", "Class 8"] as Grade[]).map((g) => {
            const active =
              (activeView === "class" || activeView === "chapter") && selectedGrade === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => go("class", g)}
                className={navBtn(active)}
              >
                <span className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  {g}
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    active ? "text-blue-100" : "text-slate-400"
                  }`}
                >
                  {getTotalChapters(g)} ch
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
            Support
          </div>
          <button
            type="button"
            onClick={() => go("contact")}
            className={navBtn(activeView === "contact")}
          >
            <span className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0" />
              Contact Us
            </span>
          </button>
        </div>

        {/* Quiet Academy Contact Note */}
        <div className="mx-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1">
            <BookOpen className="w-3.5 h-3.5 text-[#1E3A8A]" />
            Direct Helpdesk
          </div>
          <p className="text-xs text-slate-500 leading-relaxed mb-2">
            Call or WhatsApp for batch doubts and enrollment support.
          </p>
          <a
            href={`tel:+91${ACADEMY.phone}`}
            className="block font-mono text-xs font-semibold text-[#1E3A8A] hover:underline tabular-nums"
          >
            {ACADEMY.phoneDisplay}
          </a>
        </div>
      </div>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/60">
        <button
          type="button"
          onClick={() => {
            onOpenAuth();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#1E3A8A]/40 transition-colors cursor-pointer text-left"
        >
          <div className="w-8 h-8 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
            {isSignedIn ? <User className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {isSignedIn ? userName : "Student Sign In"}
            </div>
            <div className="text-[11px] text-slate-500 truncate tabular-nums">
              {isSignedIn ? `${streak} day streak · Synced` : "Save streak & batches"}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
