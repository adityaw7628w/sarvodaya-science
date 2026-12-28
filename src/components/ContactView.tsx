import { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, Phone, Send } from "lucide-react";
import { ACADEMY } from "../data/syllabus";

interface ContactViewProps {
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  isSignedIn: boolean;
  onSubmitInquiry: (data: {
    name: string;
    phone: string;
    email: string;
    studentClass: "Class 8" | "Class 9" | "Class 10" | "Parent / Other";
    message: string;
  }) => Promise<boolean>;
}

export function ContactView({
  studentName,
  studentEmail,
  studentPhone,
  isSignedIn,
  onSubmitInquiry,
}: ContactViewProps) {
  const [name, setName] = useState(studentName === "Student" ? "" : studentName);
  const [phone, setPhone] = useState(studentPhone);
  const [email, setEmail] = useState(studentEmail);
  const [studentClass, setStudentClass] = useState<
    "Class 8" | "Class 9" | "Class 10" | "Parent / Other"
  >("Class 10");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (message.trim().length < 5) {
      setError("Please write a brief message about your query.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitInquiry({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        studentClass,
        message: message.trim(),
      });
      setSent(true);
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message. Please call or WhatsApp us.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Contact Us
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reach {ACADEMY.name} directly for admission, Tonic Batch (₹99), English Crash Course (₹199), or academic doubts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Direct Channels */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-amber-300 bg-white shrink-0">
                <img
                  src={ACADEMY.logoUrl}
                  alt={ACADEMY.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <div className="font-display font-bold text-slate-900">{ACADEMY.name}</div>
                <div className="text-xs text-amber-700 font-medium">{ACADEMY.tagline}</div>
              </div>
            </div>

            <div className="space-y-4">
              <a
                href={`tel:+91${ACADEMY.phone}`}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#1E3A8A]/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Call Helpline</div>
                  <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {ACADEMY.phoneDisplay}
                  </div>
                </div>
              </a>

              <a
                href={`mailto:${ACADEMY.email}`}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#1E3A8A]/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500">Official Email</div>
                  <div className="text-sm font-semibold text-slate-900 break-all">
                    {ACADEMY.email}
                  </div>
                </div>
              </a>

              <a
                href={`https://wa.me/91${ACADEMY.phone}?text=${encodeURIComponent("Namaste Sarvodya Science Academy, I need help with batches / study material.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Message on WhatsApp · {ACADEMY.phone}
              </a>
            </div>
          </div>
        </div>

        {/* Support Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            Send a Message
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            {isSignedIn
              ? "Your inquiry will be saved directly to the academy support inbox."
              : "Submit your details below or message us directly on WhatsApp."}
          </p>

          {sent ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="font-display font-bold text-slate-900">
                Message Sent Successfully
              </div>
              <p className="text-sm text-slate-600">
                Our team will reach back shortly on your phone number or email.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="px-4 py-2 bg-[#1E3A8A] text-white text-xs font-semibold rounded-lg hover:bg-[#172554] cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Student or parent name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Class
                  </label>
                  <select
                    value={studentClass}
                    onChange={(e) =>
                      setStudentClass(
                        e.target.value as "Class 8" | "Class 9" | "Class 10" | "Parent / Other"
                      )
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  >
                    <option value="Class 10">Class 10</option>
                    <option value="Class 9">Class 9</option>
                    <option value="Class 8">Class 8</option>
                    <option value="Parent / Other">Parent / Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your question about batches, chapters, or payment..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                />
              </div>

              {error && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending..." : "Send Inquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
