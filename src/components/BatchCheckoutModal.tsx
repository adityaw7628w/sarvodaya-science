import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { ACADEMY } from "../data/syllabus";
import { BatchInfo } from "../types";

interface BatchCheckoutModalProps {
  batch: BatchInfo | null;
  studentName: string;
  studentEmail: string;
  onClose: () => void;
  onConfirmPayment: (payload: {
    batch: BatchInfo;
    paymentMethod: "upi" | "card" | "netbanking";
    referenceId: string;
  }) => Promise<void>;
}

const BANKS = ["State Bank of India (SBI)", "HDFC Bank", "ICICI Bank", "Axis Bank", "Punjab National Bank"];

export function BatchCheckoutModal({
  batch,
  studentName,
  studentEmail,
  onClose,
  onConfirmPayment,
}: BatchCheckoutModalProps) {
  const [method, setMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const [upiRef, setUpiRef] = useState("");
  const [cardHolder, setCardHolder] = useState(studentName);
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receiptRef, setReceiptRef] = useState("");

  if (!batch) return null;

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(ACADEMY.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    let ref = "";
    if (method === "upi") {
      const cleaned = upiRef.trim().replace(/[^a-zA-Z0-9_\-@.]/g, "");
      if (cleaned.length < 4) {
        setError("Enter your UPI ID or 12-digit UTR / transaction reference number.");
        return;
      }
      ref = cleaned;
    } else if (method === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (!cardHolder.trim()) {
        setError("Enter cardholder name.");
        return;
      }
      if (digits.length < 12) {
        setError("Enter a valid card number.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError("Use MM/YY expiry format.");
        return;
      }
      if (cardCvv.replace(/\D/g, "").length < 3) {
        setError("Enter a valid 3 or 4 digit CVV.");
        return;
      }
      ref = `CARD-${digits.slice(-4)}-${Date.now().toString().slice(-6)}`;
    } else {
      const bankCode = selectedBank.replace(/[^A-Z]/g, "").slice(0, 6) || "BANK";
      ref = `NB-${bankCode}-${Date.now().toString().slice(-6)}`;
    }

    setSubmitting(true);
    try {
      await onConfirmPayment({
        batch,
        paymentMethod: method,
        referenceId: ref,
      });
      setReceiptRef(ref);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete enrollment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {receiptRef ? "Enrollment Confirmed" : `Enroll in ${batch.title}`}
            </h2>
            <p className="text-xs text-slate-500">
              {batch.target} · {batch.validity}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receiptRef ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Welcome to {batch.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Your batch access is now unlocked. For any help, contact{" "}
                <span className="font-mono font-semibold text-[#1E3A8A]">{ACADEMY.phone}</span>.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Batch</span>
                <span className="font-semibold text-slate-900">{batch.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">₹{batch.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode</span>
                <span className="font-semibold text-slate-900 uppercase">{method}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Reference ID</span>
                <span className="font-mono text-xs font-semibold text-[#1E3A8A] truncate">
                  {receiptRef}
                </span>
              </div>
              {studentEmail && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Student Email</span>
                  <span className="text-xs text-slate-700 truncate">{studentEmail}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors cursor-pointer"
            >
              Start Studying Now
            </button>
          </div>
        ) : (
          <form onSubmit={handlePay} className="p-6 space-y-5">
            {/* Order Summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-display font-bold text-slate-900">{batch.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{batch.language}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  ₹{batch.price}
                </div>
                <div className="text-xs text-slate-400 line-through tabular-nums">
                  ₹{batch.originalPrice}
                </div>
              </div>
            </div>

            {/* Payment Mode Tabs */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Select Payment Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "upi" as const, label: "UPI / QR", icon: Smartphone },
                  { id: "card" as const, label: "Card", icon: CreditCard },
                  { id: "netbanking" as const, label: "Net Banking", icon: Building2 },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMethod(m.id);
                        setError("");
                      }}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-[#1E3A8A] text-white border-[#1E3A8A]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Method-Specific Fields */}
            {method === "upi" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white">
                  {/* Minimal geometric QR guide (zero external image URLs) */}
                  <div className="w-28 h-28 shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-2 flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-full h-full" aria-label="UPI QR Pattern">
                      <rect width="100" height="100" fill="#ffffff" />
                      <rect x="6" y="6" width="26" height="26" fill="none" stroke="#0F172A" strokeWidth="5" />
                      <rect x="13" y="13" width="12" height="12" fill="#0F172A" />
                      <rect x="68" y="6" width="26" height="26" fill="none" stroke="#0F172A" strokeWidth="5" />
                      <rect x="75" y="13" width="12" height="12" fill="#0F172A" />
                      <rect x="6" y="68" width="26" height="26" fill="none" stroke="#0F172A" strokeWidth="5" />
                      <rect x="13" y="75" width="12" height="12" fill="#0F172A" />
                      <rect x="42" y="10" width="8" height="8" fill="#1E3A8A" />
                      <rect x="52" y="20" width="8" height="8" fill="#0F172A" />
                      <rect x="42" y="34" width="16" height="8" fill="#0F172A" />
                      <rect x="10" y="42" width="10" height="10" fill="#0F172A" />
                      <rect x="26" y="46" width="12" height="8" fill="#1E3A8A" />
                      <rect x="46" y="48" width="12" height="12" fill="#1E3A8A" />
                      <rect x="66" y="42" width="10" height="10" fill="#0F172A" />
                      <rect x="82" y="46" width="12" height="14" fill="#0F172A" />
                      <rect x="44" y="68" width="10" height="10" fill="#0F172A" />
                      <rect x="60" y="66" width="12" height="12" fill="#1E3A8A" />
                      <rect x="78" y="70" width="14" height="8" fill="#0F172A" />
                      <rect x="44" y="84" width="20" height="8" fill="#0F172A" />
                      <rect x="72" y="82" width="20" height="10" fill="#1E3A8A" />
                    </svg>
                  </div>
                  <div className="flex-1 text-center sm:text-left min-w-0">
                    <div className="text-xs text-slate-500 mb-1">
                      Pay <strong className="text-slate-900">₹{batch.price}</strong> via PhonePe, GPay, Paytm or BHIM
                    </div>
                    <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
                      <span className="font-mono text-xs sm:text-sm font-semibold text-[#1E3A8A] bg-blue-50 px-2.5 py-1.5 rounded-md border border-blue-200 truncate">
                        {ACADEMY.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={copyUpi}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      After paying, enter your UPI ID or 12-digit UTR number below to confirm.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your UPI ID or UTR Reference Number
                  </label>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="e.g. yourname@okicici or 432198765432"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            )}

            {method === "card" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Full name on card"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Card Number (Demo Verification)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 16);
                      setCardNumber(d.replace(/(\d{4})(?=\d)/g, "$1 "));
                    }}
                    placeholder="4532 •••• •••• 1234"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => {
                        let v = e.target.value.replace(/\D/g, "").slice(0, 4);
                        if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                        setCardExpiry(v);
                      }}
                      placeholder="08/28"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      CVV
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="•••"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </div>
            )}

            {method === "netbanking" && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Choose Your Bank
                </label>
                <div className="space-y-2">
                  {BANKS.map((bank) => (
                    <label
                      key={bank}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer text-sm ${
                        selectedBank === bank
                          ? "border-[#1E3A8A] bg-blue-50/50 text-slate-900 font-medium"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="bank"
                        checked={selectedBank === bank}
                        onChange={() => setSelectedBank(bank)}
                        className="accent-[#1E3A8A]"
                      />
                      <span>{bank}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </div>
            )}

            <div className="text-[11px] text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Direct enrollment checkout. Payment confirmation is saved to your academy account and helpline support is available on {ACADEMY.phone}.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Confirming Enrollment..." : `Confirm & Pay ₹${batch.price}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
