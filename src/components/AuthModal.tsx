import { useEffect, useState } from "react";
import { CheckCircle2, LogOut, Receipt, User, X } from "lucide-react";
import { GRADES } from "../data/syllabus";
import { BatchOrder, Grade, UserProfileData } from "../types";

interface AuthModalProps {
  open: boolean;
  isSignedIn: boolean;
  profile: UserProfileData;
  orders: BatchOrder[];
  authBusy: boolean;
  authError: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (updates: {
    displayName: string;
    phone: string;
    preferredClass: Grade;
  }) => Promise<void>;
}

export function AuthModal({
  open,
  isSignedIn,
  profile,
  orders,
  authBusy,
  authError,
  onClose,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
}: AuthModalProps) {
  const [name, setName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [grade, setGrade] = useState<Grade>(profile.preferredClass);
  const [savedMsg, setSavedMsg] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.displayName);
    setPhone(profile.phone);
    setGrade(profile.preferredClass);
  }, [profile.displayName, profile.phone, profile.preferredClass, open]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setSavedMsg(false);
    try {
      await onSaveProfile({
        displayName: name.trim().slice(0, 80),
        phone: phone.trim().slice(0, 20),
        preferredClass: grade,
      });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isSignedIn ? "Student Account" : "Student Login"}
            </h2>
            <p className="text-xs text-slate-500">
              {isSignedIn
                ? "Your streak, batches & quizzes sync automatically."
                : "Sign in to save daily streaks, quiz history & batches."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close login modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!isSignedIn ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <User className="w-4 h-4" />
                {authBusy ? "Signing in..." : "Continue with Google"}
              </button>
              {authError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {authError}
                </div>
              )}
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-700 mb-3">
                  Or update your local student profile
                </p>
                <form onSubmit={handleSave} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Student Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Apna naam likhein"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Target Class
                    </label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value as Grade)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                  {savedMsg && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Profile saved
                    </div>
                  )}
                </form>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="font-display font-bold text-slate-900">{profile.displayName}</div>
                <div className="text-xs text-slate-500 mt-0.5">{profile.email}</div>
                <div className="text-xs text-slate-600 mt-2 tabular-nums">
                  Streak: <strong>{profile.streak} days</strong> · Enrolled Batches:{" "}
                  <strong>{profile.enrolledBatches.length}</strong>
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Class
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value as Grade)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] cursor-pointer"
                >
                  {saving ? "Saving..." : "Update Profile"}
                </button>
                {savedMsg && (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Changes saved to cloud
                  </div>
                )}
              </form>

              {orders.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2">
                    <Receipt className="w-4 h-4 text-[#1E3A8A]" />
                    Batch Receipts
                  </div>
                  <div className="space-y-2">
                    {orders.slice(0, 5).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{o.batchTitle}</div>
                          <div className="text-slate-500 font-mono">
                            {o.paymentMethod.toUpperCase()} · {o.createdAtLabel}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-emerald-700 tabular-nums">
                          ₹{o.amount}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
