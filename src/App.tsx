import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from "firebase/auth";
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { Flame, LogIn, Menu, User } from "lucide-react";
import { ACADEMY } from "./data/syllabus";
import { getStarterChapterContent } from "./data/starterContent";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from "./lib/firebase";
import {
  BatchInfo,
  BatchOrder,
  ChapterBank,
  Grade,
  McqItem,
  NavView,
  SavedQuiz,
  SubjectName,
  UserProfileData,
} from "./types";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Sidebar } from "./components/Sidebar";
import { DashboardHome } from "./components/DashboardHome";
import { ClassSyllabusView } from "./components/ClassSyllabusView";
import { ChapterView } from "./components/ChapterView";
import { BatchDetailView } from "./components/BatchDetailView";
import { BatchCheckoutModal } from "./components/BatchCheckoutModal";
import { AuthModal } from "./components/AuthModal";
import { McqGeneratorView } from "./components/McqGeneratorView";
import { ContactView } from "./components/ContactView";

const GUEST_STORAGE_KEY = "sarvodya_lms_guest_v2";
const GUEST_ORDERS_KEY = "sarvodya_lms_orders_v2";

function getTodayStr(): string {
  return new Date().toLocaleDateString("en-CA");
}

function getYesterdayStr(): string {
  return new Date(Date.now() - 86400000).toLocaleDateString("en-CA");
}

function createDefaultGuestProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfileData>;
      const today = getTodayStr();
      const yesterday = getYesterdayStr();
      const last = typeof parsed.lastActiveDate === "string" ? parsed.lastActiveDate : "";
      const validStreak =
        last && last !== today && last !== yesterday ? 0 : Number(parsed.streak) || 0;
      return {
        uid: "guest",
        displayName: parsed.displayName || "Student",
        email: parsed.email || "",
        phone: parsed.phone || "",
        preferredClass:
          parsed.preferredClass === "Class 8" ||
          parsed.preferredClass === "Class 9" ||
          parsed.preferredClass === "Class 10"
            ? parsed.preferredClass
            : "Class 10",
        streak: validStreak,
        lastActiveDate: last,
        activeDates: Array.isArray(parsed.activeDates) ? parsed.activeDates : [],
        completedItems: Array.isArray(parsed.completedItems) ? parsed.completedItems : [],
        enrolledBatches: Array.isArray(parsed.enrolledBatches) ? parsed.enrolledBatches : [],
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    uid: "guest",
    displayName: "Student",
    email: "",
    phone: "",
    preferredClass: "Class 10",
    streak: 0,
    lastActiveDate: "",
    activeDates: [],
    completedItems: [],
    enrolledBatches: [],
  };
}

function loadGuestOrders(): BatchOrder[] {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_KEY);
    if (raw) return JSON.parse(raw) as BatchOrder[];
  } catch {
    // ignore
  }
  return [];
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function AppContent() {
  const [chapterBank, setChapterBank] = useState<ChapterBank>({});
  const [activeView, setActiveView] = useState<NavView>("home");
  const [selectedGrade, setSelectedGrade] = useState<Grade>("Class 10");
  const [selectedSubject, setSelectedSubject] = useState<SubjectName>("Science");
  const [selectedChapter, setSelectedChapter] = useState<string>("");
  const [mcqGenDefaults, setMcqGenDefaults] = useState<{
    grade: Grade;
    subject: SubjectName;
    chapter: string;
  }>({
    grade: "Class 10",
    subject: "Science",
    chapter: "1. Chemical Reactions and Equations",
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutBatch, setCheckoutBatch] = useState<BatchInfo | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfileData>(() => createDefaultGuestProfile());
  const [orders, setOrders] = useState<BatchOrder[]>(() => loadGuestOrders());
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>([]);

  // Test Firestore connectivity once on boot
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Load bundled Class 10 Science bank (13 chapters × 50 CBSE PYQs + structured notes)
  useEffect(() => {
    let cancelled = false;
    fetch("/data/c10-science.json")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: ChapterBank) => {
        if (!cancelled && data && typeof data === "object") {
          setChapterBank(data);
        }
      })
      .catch(() => {
        // Starter fallback still works cleanly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user profile, orders & saved quizzes from Firestore when signed in
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setProfile(createDefaultGuestProfile());
      setOrders(loadGuestOrders());
      setSavedQuizzes([]);
      return;
    }

    const uid = firebaseUser.uid;
    const loadUserData = async () => {
      const userRef = doc(db, "users", uid);
      try {
        const snap = await getDoc(userRef);
        const today = getTodayStr();
        const yesterday = getYesterdayStr();

        if (snap.exists()) {
          const d = snap.data();
          const last = typeof d.lastActiveDate === "string" ? d.lastActiveDate : "";
          const streakVal =
            last && last !== today && last !== yesterday ? 0 : Number(d.streak) || 0;
          setProfile({
            uid,
            displayName: String(d.displayName || firebaseUser.displayName || "Student"),
            email: String(d.email || firebaseUser.email || ""),
            phone: String(d.phone || ""),
            preferredClass:
              d.preferredClass === "Class 8" ||
              d.preferredClass === "Class 9" ||
              d.preferredClass === "Class 10"
                ? d.preferredClass
                : "Class 10",
            streak: streakVal,
            lastActiveDate: last,
            activeDates: Array.isArray(d.activeDates) ? d.activeDates : [],
            completedItems: Array.isArray(d.completedItems) ? d.completedItems : [],
            enrolledBatches: Array.isArray(d.enrolledBatches) ? d.enrolledBatches : [],
          });
        } else {
          const guest = createDefaultGuestProfile();
          const initial: UserProfileData = {
            uid,
            displayName: (firebaseUser.displayName || guest.displayName || "Student").slice(0, 80),
            email: (firebaseUser.email || "").slice(0, 120),
            phone: guest.phone.slice(0, 20),
            preferredClass: guest.preferredClass,
            streak: guest.streak,
            lastActiveDate: guest.lastActiveDate,
            activeDates: guest.activeDates.slice(0, 366),
            completedItems: guest.completedItems.slice(0, 500),
            enrolledBatches: guest.enrolledBatches.filter(
              (b) => b === "tonic-batch" || b === "english-crash-course"
            ),
          };
          await setDoc(userRef, {
            ...initial,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(initial);
        }
      } catch (err) {
        console.warn("Could not sync user profile:", err);
      }

      // Load orders
      try {
        const oq = query(
          collection(db, "users", uid, "orders"),
          orderBy("createdAt", "desc"),
          limit(20)
        );
        const oSnap = await getDocs(oq);
        setOrders(
          oSnap.docs.map((docItem) => {
            const d = docItem.data();
            const dt = d.createdAt?.toDate ? d.createdAt.toDate() : new Date();
            return {
              id: docItem.id,
              userId: uid,
              batchId: d.batchId,
              batchTitle: String(d.batchTitle || ""),
              amount: Number(d.amount) || 0,
              paymentMethod: d.paymentMethod || "upi",
              referenceId: String(d.referenceId || ""),
              status: d.status || "confirmed",
              createdAtLabel: dt.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
            };
          })
        );
      } catch {
        // leave empty
      }

      // Load saved quizzes
      try {
        const qq = query(
          collection(db, "users", uid, "savedQuizzes"),
          orderBy("createdAt", "desc"),
          limit(25)
        );
        const qSnap = await getDocs(qq);
        setSavedQuizzes(
          qSnap.docs.map((docItem) => {
            const d = docItem.data();
            const dt = d.createdAt?.toDate ? d.createdAt.toDate() : new Date();
            return {
              id: docItem.id,
              grade: d.grade,
              subject: d.subject,
              chapter: String(d.chapter || ""),
              questionType: d.questionType || "mixed",
              score: Number(d.score) || 0,
              totalQuestions: Number(d.totalQuestions) || 0,
              questions: Array.isArray(d.questions) ? (d.questions as McqItem[]) : [],
              createdAtLabel: dt.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
            };
          })
        );
      } catch {
        // leave empty
      }
    };

    loadUserData();
  }, [authReady, firebaseUser]);

  // Helper to persist guest data
  const saveGuest = (next: UserProfileData) => {
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleRecordActivity = async (tag: string) => {
    const today = getTodayStr();
    const yesterday = getYesterdayStr();
    const cleanTag = tag.slice(0, 140);

    setProfile((prev) => {
      const nextStreak =
        prev.lastActiveDate === today
          ? prev.streak
          : prev.lastActiveDate === yesterday
            ? prev.streak + 1
            : 1;
      const nextDates = prev.activeDates.includes(today)
        ? prev.activeDates
        : [...prev.activeDates, today].slice(-366);
      const nextItems = prev.completedItems.includes(cleanTag)
        ? prev.completedItems
        : [...prev.completedItems, cleanTag].slice(-500);
      const updated: UserProfileData = {
        ...prev,
        streak: nextStreak,
        lastActiveDate: today,
        activeDates: nextDates,
        completedItems: nextItems,
      };
      if (!firebaseUser) {
        saveGuest(updated);
      } else {
        updateDoc(doc(db, "users", firebaseUser.uid), {
          streak: nextStreak,
          lastActiveDate: today,
          activeDates: nextDates,
          completedItems: nextItems,
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn("Activity update skipped:", err);
        });
      }
      return updated;
    });
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError("");
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Could not sign in with Google. Please retry."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAuthModalOpen(false);
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    phone: string;
    preferredClass: Grade;
  }) => {
    const next: UserProfileData = {
      ...profile,
      displayName: updates.displayName,
      phone: updates.phone,
      preferredClass: updates.preferredClass,
    };
    setProfile(next);

    if (!firebaseUser) {
      saveGuest(next);
      return;
    }

    const userRef = doc(db, "users", firebaseUser.uid);
    try {
      await updateDoc(userRef, {
        displayName: updates.displayName,
        phone: updates.phone,
        preferredClass: updates.preferredClass,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const handleConfirmPayment = async ({
    batch,
    paymentMethod,
    referenceId,
  }: {
    batch: BatchInfo;
    paymentMethod: "upi" | "card" | "netbanking";
    referenceId: string;
  }) => {
    const orderId = generateDocId("ord");
    const todayLabel = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const newOrder: BatchOrder = {
      id: orderId,
      userId: profile.uid,
      batchId: batch.id,
      batchTitle: batch.title,
      amount: batch.price,
      paymentMethod,
      referenceId,
      status: "confirmed",
      createdAtLabel: todayLabel,
    };

    if (!firebaseUser) {
      const nextEnrolled = profile.enrolledBatches.includes(batch.id)
        ? profile.enrolledBatches
        : [...profile.enrolledBatches, batch.id];
      const nextProfile = { ...profile, enrolledBatches: nextEnrolled };
      setProfile(nextProfile);
      saveGuest(nextProfile);
      const nextOrders = [newOrder, ...orders].slice(0, 20);
      setOrders(nextOrders);
      try {
        localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(nextOrders));
      } catch {
        // ignore
      }
      return;
    }

    const uid = firebaseUser.uid;
    try {
      await setDoc(doc(db, "users", uid, "orders", orderId), {
        userId: uid,
        batchId: batch.id,
        batchTitle: batch.title,
        amount: batch.price,
        paymentMethod,
        referenceId,
        status: "confirmed",
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "users", uid), {
        enrolledBatches: arrayUnion(batch.id),
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => [newOrder, ...prev]);
      setProfile((prev) => ({
        ...prev,
        enrolledBatches: prev.enrolledBatches.includes(batch.id)
          ? prev.enrolledBatches
          : [...prev.enrolledBatches, batch.id],
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/orders/${orderId}`);
    }
  };

  const handleSaveQuiz = async (quiz: {
    grade: Grade;
    subject: SubjectName;
    chapter: string;
    questionType: "mixed" | "normal" | "assertion" | "case" | "pyq";
    score: number;
    totalQuestions: number;
    questions: McqItem[];
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const quizId = generateDocId("quiz");
    const todayLabel = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    try {
      await setDoc(doc(db, "users", uid, "savedQuizzes", quizId), {
        userId: uid,
        grade: quiz.grade,
        subject: quiz.subject,
        chapter: quiz.chapter.slice(0, 160),
        questionType: quiz.questionType,
        score: quiz.score,
        totalQuestions: quiz.totalQuestions,
        questions: quiz.questions.slice(0, 20),
        createdAt: serverTimestamp(),
      });
      setSavedQuizzes((prev) => [
        {
          id: quizId,
          ...quiz,
          createdAtLabel: todayLabel,
        },
        ...prev,
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/savedQuizzes/${quizId}`);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, "users", uid, "savedQuizzes", quizId));
      setSavedQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/savedQuizzes/${quizId}`);
    }
  };

  const handleSubmitInquiry = async (data: {
    name: string;
    phone: string;
    email: string;
    studentClass: "Class 8" | "Class 9" | "Class 10" | "Parent / Other";
    message: string;
  }): Promise<boolean> => {
    if (firebaseUser) {
      const id = generateDocId("inq");
      try {
        await setDoc(doc(db, "inquiries", id), {
          userId: firebaseUser.uid,
          name: data.name.slice(0, 80),
          phone: data.phone.slice(0, 20),
          ...(data.email ? { email: data.email.slice(0, 120) } : {}),
          studentClass: data.studentClass,
          message: data.message.slice(0, 1000),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
      }
    }
    return true;
  };

  const handleNavigate = (view: NavView, grade?: Grade) => {
    if (grade) setSelectedGrade(grade);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenChapter = (grade: Grade, subject: SubjectName, chapter: string) => {
    setSelectedGrade(grade);
    setSelectedSubject(subject);
    setSelectedChapter(chapter);
    setActiveView("chapter");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenMcqGenerator = (grade: Grade, subject: SubjectName, chapter: string) => {
    setMcqGenDefaults({ grade, subject, chapter });
    setActiveView("mcq-generator");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeChapterContent =
    chapterBank[`${selectedGrade}_${selectedSubject}_${selectedChapter}`] ||
    getStarterChapterContent(selectedGrade, selectedSubject, selectedChapter);

  const pageTitle =
    activeView === "home"
      ? "Study Home"
      : activeView === "batches"
        ? "Batches"
        : activeView === "class"
          ? selectedGrade
          : activeView === "chapter"
            ? `${selectedGrade} / ${selectedSubject}`
            : activeView === "mcq-generator"
              ? "AI MCQ & PYQ Generator"
              : "Contact Us";

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] text-[#0F172A]">
      <Sidebar
        activeView={activeView}
        selectedGrade={selectedGrade}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={handleNavigate}
        userName={profile.displayName}
        isSignedIn={Boolean(firebaseUser)}
        streak={profile.streak}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="font-display text-sm sm:text-base font-bold text-slate-900 truncate whitespace-nowrap">
              {pageTitle}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-amber-700 tabular-nums whitespace-nowrap">
              <Flame className="w-4 h-4" />
              {profile.streak}d Streak
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <a
              href={`tel:+91${ACADEMY.phone}`}
              className="font-mono hover:text-[#1E3A8A] tabular-nums whitespace-nowrap"
            >
              {ACADEMY.phone}
            </a>
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1E3A8A] text-white text-xs sm:text-sm font-semibold hover:bg-[#172554] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {firebaseUser ? (
              <>
                <User className="w-4 h-4" />
                <span className="max-w-[110px] truncate">{profile.displayName}</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            )}
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === "home" && (
            <DashboardHome
              profile={profile}
              onSelectBatchToBuy={(b) => setCheckoutBatch(b)}
              onNavigate={handleNavigate}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeView === "batches" && (
            <BatchDetailView
              enrolledBatches={profile.enrolledBatches}
              orders={orders}
              preferredClass={profile.preferredClass}
              onSelectBatchToBuy={(b) => setCheckoutBatch(b)}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === "class" && (
            <ClassSyllabusView
              grade={selectedGrade}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
              onOpenChapter={handleOpenChapter}
              chapterBank={chapterBank}
            />
          )}

          {activeView === "chapter" && (
            <ChapterView
              grade={selectedGrade}
              subject={selectedSubject}
              chapter={selectedChapter}
              content={activeChapterContent}
              onBack={() => setActiveView("class")}
              onRecordActivity={handleRecordActivity}
              onOpenMcqGenerator={handleOpenMcqGenerator}
            />
          )}

          {activeView === "mcq-generator" && (
            <McqGeneratorView
              initialGrade={mcqGenDefaults.grade}
              initialSubject={mcqGenDefaults.subject}
              initialChapter={mcqGenDefaults.chapter}
              savedQuizzes={savedQuizzes}
              isSignedIn={Boolean(firebaseUser)}
              onSaveQuiz={handleSaveQuiz}
              onDeleteQuiz={handleDeleteQuiz}
              onRecordActivity={handleRecordActivity}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeView === "contact" && (
            <ContactView
              studentName={profile.displayName}
              studentEmail={profile.email}
              studentPhone={profile.phone}
              isSignedIn={Boolean(firebaseUser)}
              onSubmitInquiry={handleSubmitInquiry}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="no-print border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-5 mt-8">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              © 2026 <strong className="text-slate-800">{ACADEMY.name}</strong> · {ACADEMY.tagline}
            </div>
            <div className="flex items-center gap-3">
              <a href={`tel:+91${ACADEMY.phone}`} className="font-mono hover:text-[#1E3A8A]">
                {ACADEMY.phone}
              </a>
              <span aria-hidden="true">·</span>
              <a href={`mailto:${ACADEMY.email}`} className="hover:text-[#1E3A8A]">
                {ACADEMY.email}
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Payment Mode Modal */}
      <BatchCheckoutModal
        batch={checkoutBatch}
        studentName={profile.displayName}
        studentEmail={profile.email}
        onClose={() => setCheckoutBatch(null)}
        onConfirmPayment={handleConfirmPayment}
      />

      {/* Login / Profile Modal */}
      <AuthModal
        open={authModalOpen}
        isSignedIn={Boolean(firebaseUser)}
        profile={profile}
        orders={orders}
        authBusy={authBusy}
        authError={authError}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
