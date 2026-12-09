import React, { useState } from 'react';
import {
  PiggyBank,
  Plus,
  Search,
  Filter,
  Calendar,
  CreditCard,
  CheckCircle2,
  X,
  Printer,
  TrendingUp,
  Receipt,
  User,
  ArrowDownLeft,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { PaymentMode, SavingsRecord } from '../types';

export const SavingsView: React.FC = () => {
  const {
    members,
    savings,
    recordSavings,
    stats,
    settings,
    currentUser,
    hasPermission,
  } = useSHG();

  const canManageSavings = hasPermission('manage_savings');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [monthFilter, setMonthFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');

  // Modals
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<SavingsRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const initialForm = {
    memberId: members[0]?.id || '',
    amount: settings.defaultMonthlySavings || 500,
    date: new Date().toISOString().split('T')[0],
    paymentMode: 'Cash' as PaymentMode,
    remarks: 'Regular monthly savings',
  };
  const [formData, setFormData] = useState(initialForm);
  const [formError, setFormError] = useState('');

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSavings) return;
    if (!formData.memberId) {
      setFormError('Please select a member.');
      return;
    }
    if (formData.amount <= 0) {
      setFormError('Amount must be greater than 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newRecord = await recordSavings({
        memberId: formData.memberId,
        amount: Number(formData.amount),
        date: formData.date,
        paymentMode: formData.paymentMode,
        remarks: formData.remarks,
      });

      setShowRecordModal(false);
      setFormData(initialForm);
      setFormError('');

      // Offer to view receipt immediately
      setSelectedReceipt(newRecord);
    } catch {
      setFormError('Could not record savings deposit. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Distinct months in savings list
  const availableMonths = Array.from(new Set(savings.map((s) => s.monthYear)));

  // Filtered savings records
  const filteredSavings = savings.filter((record) => {
    const matchesSearch =
      record.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.receiptNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.remarks.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesMonth =
      monthFilter === 'All' || record.monthYear === monthFilter;

    const matchesMode =
      modeFilter === 'All' || record.paymentMode === modeFilter;

    return matchesSearch && matchesMonth && matchesMode;
  });

  const avgSavingsPerMember =
    members.length > 0 ? Math.round(stats.totalSavings / members.length) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Savings Ledger & Monthly Collections
          </h2>
          <p className="text-xs text-slate-500">
            Maintain pooled group deposits and digital member passbooks
          </p>
        </div>

        {canManageSavings && (
          <button
            onClick={() => {
              setFormData({
                memberId: members[0]?.id || '',
                amount: settings.defaultMonthlySavings || 500,
                date: new Date().toISOString().split('T')[0],
                paymentMode: 'Cash',
                remarks: 'Regular monthly savings',
              });
              setShowRecordModal(true);
            }}
            disabled={isSubmitting}
            className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Record Monthly Savings</span>
          </button>
        )}
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Group Corpus
          </span>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 font-mono">
            ₹{stats.totalSavings.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Pooled across all members
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Current Month (Oct 2026)
          </span>
          <div className="mt-2 text-2xl font-extrabold text-slate-800 font-mono">
            ₹{stats.currentMonthSavings.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Collection cycle ongoing
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Avg per Member
          </span>
          <div className="mt-2 text-2xl font-extrabold text-slate-800 font-mono">
            ₹{avgSavingsPerMember.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Per enrolled member
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Monthly Contribution Rate
          </span>
          <div className="mt-2 text-2xl font-extrabold text-blue-700 font-mono">
            ₹{settings.defaultMonthlySavings}
            <span className="text-xs font-normal text-slate-500"> /month</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Standard SHG mandate
          </p>
        </div>
      </div>

      {/* Member-wise Cumulative Savings Spotlight */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-800">
              Member-wise Savings Standings
            </h3>
            <p className="text-xs text-slate-400">
              Individual balances in the collective savings corpus
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {members.length} Active Accounts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {members.slice(0, 6).map((m) => {
            const maxMemberSavings = Math.max(...members.map((mem) => mem.totalSavings), 30000);
            const percent = Math.round((m.totalSavings / maxMemberSavings) * 100);
            return (
              <div
                key={m.id}
                className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800 truncate">
                    {m.fullName}
                  </span>
                  <span className="font-mono font-bold text-xs text-emerald-700">
                    ₹{m.totalSavings.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="mt-2 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>{m.memberCode}</span>
                  <span>{percent}% of peak</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Savings History Table with Search and Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search member, receipt, or remark..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </div>

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Payment Modes</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI / QR</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Receipt & Date</th>
                <th className="py-3 px-4">Member Name</th>
                <th className="py-3 px-3">Month Cycle</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3">Remarks</th>
                <th className="py-3 px-4 text-right">Deposit Amount</th>
                <th className="py-3 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSavings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <PiggyBank className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-semibold">No savings records found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try resetting filters or record a new deposit.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSavings.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono text-xs">
                      <div className="font-bold text-slate-800">{rec.receiptNo}</div>
                      <div className="text-slate-400 text-[11px]">{rec.date}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{rec.memberName}</div>
                      <div className="text-[10px] text-slate-400">
                        Recorded by: {rec.recordedBy}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-xs">
                        {rec.monthYear}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          rec.paymentMode === 'UPI'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : rec.paymentMode === 'Bank Transfer'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {rec.paymentMode}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 text-xs truncate max-w-xs">
                      {rec.remarks}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 text-sm">
                      ₹{rec.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedReceipt(rec)}
                        title="View & Print Official Receipt"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                      >
                        <Receipt className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD SAVINGS MODAL */}
      {showRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PiggyBank className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Record Monthly Savings Deposit</h3>
              </div>
              <button
                onClick={() => setShowRecordModal(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Select SHG Member <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.memberId}
                  onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode}) - Total: ₹{m.totalSavings.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Deposit Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="50"
                    step="50"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Deposit Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Cash', 'UPI', 'Bank Transfer'] as PaymentMode[]).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setFormData({ ...formData, paymentMode: mode })}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border transition ${
                        formData.paymentMode === mode
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Regular monthly contribution via UPI"
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-800 flex items-center justify-between">
                <span>Passbook Entry:</span>
                <span className="font-bold">
                  +{formData.amount} will be added to member total & ledger
                </span>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  Confirm & Save Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            {/* Header of Receipt */}
            <div className="border-b-2 border-dashed border-slate-200 pb-4 text-center">
              <div className="font-extrabold text-base text-slate-900">
                {settings.shgName}
              </div>
              <p className="text-[11px] text-slate-500">
                Gram Panchayat: {settings.gramPanchayat}, {settings.district}
              </p>
              <p className="text-[10px] text-slate-400 font-mono">
                Reg No: {settings.registrationNo}
              </p>
              <div className="mt-2 inline-block bg-emerald-100 text-emerald-800 text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider">
                Official Savings Deposit Receipt
              </div>
            </div>

            {/* Receipt Details */}
            <div className="py-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt No:</span>
                <span className="font-mono font-bold text-slate-800">
                  {selectedReceipt.receiptNo}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date of Deposit:</span>
                <span className="font-mono text-slate-800">
                  {selectedReceipt.date}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Member Name:</span>
                <span className="font-bold text-slate-900">
                  {selectedReceipt.memberName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contribution Cycle:</span>
                <span className="font-semibold text-slate-800">
                  {selectedReceipt.monthYear}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode:</span>
                <span className="font-semibold text-slate-800">
                  {selectedReceipt.paymentMode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Remarks:</span>
                <span className="text-slate-700 text-right truncate max-w-[200px]">
                  {selectedReceipt.remarks}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                <span className="font-bold text-slate-700">Amount Received:</span>
                <span className="text-xl font-extrabold text-emerald-700 font-mono">
                  ₹{selectedReceipt.amount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Signatures & Footer */}
            <div className="border-t-2 border-dashed border-slate-200 pt-4 mt-2">
              <div className="flex justify-between text-[10px] text-slate-400 pt-6">
                <div className="border-t border-slate-300 pt-1 text-center w-24">
                  Member Signature
                </div>
                <div className="border-t border-slate-300 pt-1 text-center w-28">
                  Treasurer / President
                </div>
              </div>
              <p className="text-[9px] text-center text-slate-400 mt-4">
                Digitally registered via e-SHG Samriddhi Portal
              </p>
            </div>

            {/* Modal Actions */}
            <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
