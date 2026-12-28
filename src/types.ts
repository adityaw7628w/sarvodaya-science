export type Grade = "Class 10" | "Class 9" | "Class 8";

export type SubjectName =
  | "Science"
  | "Mathematics"
  | "Social Science"
  | "Hindi"
  | "English";

export type McqType = "normal" | "assertion" | "case";

export interface McqItem {
  type: McqType;
  yearTag?: string;
  q: string;
  options: string[];
  ans: number;
  sol: string;
}

export type NoteBlock =
  | { kind: "section"; title: string; body?: string; items: { label?: string; text: string }[] }
  | { kind: "paragraph"; text: string }
  | { kind: "signature"; text: string };

export interface ChapterContent {
  videos: { title: string; yt: string }[];
  notes: { title: string; pdf: string }[];
  noteBlocks: NoteBlock[];
  mcqs: McqItem[];
}

export type ChapterBank = Record<string, ChapterContent>;

export interface BatchInfo {
  id: "tonic-batch" | "english-crash-course";
  title: string;
  subtitle: string;
  target: string;
  price: number;
  originalPrice: number;
  validity: string;
  badgeLabel: string;
  language: string;
  highlights: string[];
  subjects: string[];
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  preferredClass: Grade;
  streak: number;
  lastActiveDate: string;
  activeDates: string[];
  completedItems: string[];
  enrolledBatches: string[];
}

export interface BatchOrder {
  id: string;
  userId: string;
  batchId: "tonic-batch" | "english-crash-course";
  batchTitle: string;
  amount: number;
  paymentMethod: "upi" | "card" | "netbanking";
  referenceId: string;
  status: "confirmed" | "pending_verification";
  createdAtLabel: string;
}

export interface SavedQuiz {
  id: string;
  grade: Grade;
  subject: SubjectName;
  chapter: string;
  questionType: "mixed" | "normal" | "assertion" | "case" | "pyq";
  score: number;
  totalQuestions: number;
  questions: McqItem[];
  createdAtLabel: string;
}

export type NavView =
  | "home"
  | "batches"
  | "class"
  | "chapter"
  | "mcq-generator"
  | "contact";
