import { ArrowRight, CheckCircle2, Phone, Receipt, ShieldCheck } from "lucide-react";
import { ACADEMY, FEATURED_BATCHES } from "../data/syllabus";
import { BatchInfo, BatchOrder, Grade, NavView } from "../types";

interface BatchDetailViewProps {
  enrolledBatches: string[];
  orders: BatchOrder[];
  preferredClass: Grade;
  onSelectBatchToBuy: (batch: BatchInfo) => void;
  onNavigate: (view: NavView, grade?: Grade) => void;
}

export function BatchDetailView({
  enrolledBatches,
  orders,
  preferredClass,
  onSelectBatchToBuy,
  onNavigate,
}: BatchDetailViewProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Premium Batches
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Affordable, board-focused batches for CBSE Class 8, 9 &amp; 10 with instant activation via UPI, Card, or Net Banking.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {FEATURED_BATCHES.map((batch) => {
          const enrolled = enrolledBatches.includes(batch.id);
          const discount = Math.round(((batch.originalPrice - batch.price) / batch.originalPrice) * 100);
          const isTonic = batch.id === "tonic-batch";

          return (
            <div
              key={batch.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-[#1E3A8A]">
                    {batch.badgeLabel} · {batch.target}
                  </span>
                  <span className="font-semibold text-emerald-700">{discount}% off</span>
                </div>

                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {batch.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {batch.subtitle}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    Subjects Covered
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    {batch.subjects.join(" · ")}
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  {batch.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 text-xs text-slate-500">
                  Medium: {batch.language} · {batch.validity}
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    ₹{batch.price}
                  </span>
                  <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                    ₹{batch.originalPrice}
                  </span>
                </div>

                {enrolled ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(isTonic ? "class" : "mcq-generator", preferredClass)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-semibold rounded-lg hover:bg-emerald-100 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Enrolled · Go to Study
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectBatchToBuy(batch)}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      isTonic
                        ? "bg-[#1E3A8A] hover:bg-[#172554]"
                        : "bg-amber-600 hover:bg-amber-700"
                    }`}
                  >
                    Buy Now · ₹{batch.price}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment History Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#1E3A8A]" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Your Enrollment Receipts
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No batch purchases yet. Enroll in Tonic Batch (₹99) or English Crash Course (₹199) above to see your receipts here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                  <th className="py-3 px-6">Batch</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Reference ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-medium text-slate-900">{o.batchTitle}</td>
                    <td className="py-3 px-4 uppercase text-xs font-semibold text-slate-600">
                      {o.paymentMethod}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      {o.referenceId}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                      {o.createdAtLabel}
                    </td>
                    <td className="py-3 px-6 text-right font-mono font-bold text-emerald-700 tabular-nums">
                      ₹{o.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Helpline Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Need help with payment or batch access?
            </div>
            <div className="text-xs text-slate-500">
              Call or WhatsApp {ACADEMY.phoneDisplay} · Email {ACADEMY.email}
            </div>
          </div>
        </div>
        <a
          href={`https://wa.me/91${ACADEMY.phone}?text=${encodeURIComponent("Hello Sarvodya Science Academy, I have a query about Tonic Batch / English Crash Course.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 whitespace-nowrap"
        >
          Chat on WhatsApp
        </a>
      </div>
    </div>
  );
}
