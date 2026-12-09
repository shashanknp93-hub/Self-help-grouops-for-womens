import React, { useState, useMemo } from 'react';
import {
  HandCoins,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
  CreditCard,
  Printer,
  Receipt,
  Percent,
  Calculator,
  CalendarClock,
  Info,
  Save,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { Loan, PaymentMode } from '../types';
import {
  computeLoanMetrics,
  getTodayIsoDate,
  roundCurrency,
} from '../lib/loanInterest';

function formatINR(amount: number): string {
  const rounded = roundCurrency(Number(amount) || 0);
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export const LoansView: React.FC = () => {
  const {
    members,
    loans,
    repayments,
    applyLoan,
    recordLoanRepayment,
    updateLoanStatus,
    updateSettings,
    stats,
    settings,
    hasPermission,
  } = useSHG();

  const canManageLoans = hasPermission('manage_loans');
  const canManageSettings = hasPermission('manage_shg_settings');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals & Rate Config
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showRateEditor, setShowRateEditor] = useState(false);
  const [rateDraft, setRateDraft] = useState<number>(settings.defaultInterestRate ?? 12);
  const [savingRate, setSavingRate] = useState(false);
  const [repayingLoan, setRepayingLoan] = useState<Loan | null>(null);
  const [viewingLoan, setViewingLoan] = useState<Loan | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [repayError, setRepayError] = useState('');

  // Apply Form State
  const makeInitialApplyForm = () => {
    const today = getTodayIsoDate();
    const d = new Date(today);
    d.setMonth(d.getMonth() + 12);
    return {
      memberId: members[0]?.id || '',
      amount: 10000,
      purpose: 'Dairy livestock purchase / fodder stock',
      interestRate: settings.defaultInterestRate ?? 12,
      loanDate: today,
      repaymentPeriodMonths: 12,
      expectedRepaymentDate: d.toISOString().split('T')[0],
      remarks: 'Approved in monthly group meeting',
      guarantorName: members[1]?.fullName || settings.presidentName || '',
    };
  };
  const [applyForm, setApplyForm] = useState(makeInitialApplyForm);

  // Auto calculate expected repayment date when tenure changes
  const calculateExpectedDate = (startDate: string, months: number) => {
    const d = new Date(startDate);
    if (Number.isNaN(d.getTime())) return startDate;
    d.setMonth(d.getMonth() + Number(months));
    return d.toISOString().split('T')[0];
  };

  // Repayment Form State (with idempotency key per modal session)
  const [repayForm, setRepayForm] = useState({
    principalAmount: 0,
    interestAmount: 0,
    date: getTodayIsoDate(),
    paymentMode: 'Cash' as PaymentMode,
    remarks: '',
    idempotencyKey: '',
  });

  // Live interest metrics per loan (memoized as of today)
  const loanMetricsMap = useMemo(() => {
    const today = getTodayIsoDate();
    const map = new Map<string, ReturnType<typeof computeLoanMetrics>>();
    for (const loan of loans) {
      map.set(loan.id, computeLoanMetrics(loan, repayments, today));
    }
    return map;
  }, [loans, repayments]);

  // Live authoritative preview for currently open Repayment Modal
  const repayCalc = useMemo(() => {
    if (!repayingLoan) return null;
    return computeLoanMetrics(repayingLoan, repayments, repayForm.date);
  }, [repayingLoan, repayments, repayForm.date]);

  const openRepayModal = (loan: Loan) => {
    const today = getTodayIsoDate();
    const metrics = computeLoanMetrics(loan, repayments, today);
    const suggestedPrincipal = roundCurrency(
      Math.min(
        loan.outstandingAmount,
        Math.round(loan.amount / (loan.repaymentPeriodMonths || 12))
      )
    );
    setRepayError('');
    setRepayingLoan(loan);
    setRepayForm({
      principalAmount: suggestedPrincipal,
      interestAmount: metrics.totalInterestDue,
      date: today,
      paymentMode: 'Cash',
      remarks: `Installment payment for ${loan.loanCode}`,
      idempotencyKey: `rep_${loan.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    });
  };

  const handleRepayDateChange = (nextDate: string) => {
    if (!repayingLoan) return;
    const nextCalc = computeLoanMetrics(repayingLoan, repayments, nextDate);
    setRepayError('');
    setRepayForm((prev) => ({
      ...prev,
      date: nextDate,
      interestAmount: nextCalc.totalInterestDue,
    }));
  };

  const handleSaveDefaultRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSettings) return;
    const cleanRate = roundCurrency(Math.min(36, Math.max(0, Number(rateDraft) || 0)));
    setSavingRate(true);
    try {
      await updateSettings({ defaultInterestRate: cleanRate });
      setShowRateEditor(false);
    } finally {
      setSavingRate(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLoans || !applyForm.memberId) return;

    const expDate =
      applyForm.expectedRepaymentDate ||
      calculateExpectedDate(applyForm.loanDate, applyForm.repaymentPeriodMonths);

    setIsSubmitting(true);
    try {
      await applyLoan({
        memberId: applyForm.memberId,
        amount: Number(applyForm.amount),
        purpose: applyForm.purpose,
        interestRate: Number(applyForm.interestRate),
        loanDate: applyForm.loanDate,
        repaymentPeriodMonths: Number(applyForm.repaymentPeriodMonths),
        expectedRepaymentDate: expDate,
        remarks: applyForm.remarks,
        guarantorName: applyForm.guarantorName,
      });

      setShowApplyModal(false);
      setApplyForm(makeInitialApplyForm());
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRepaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLoans || !repayingLoan || !repayCalc || isSubmitting) return;
    setRepayError('');

    const principalVal = roundCurrency(Math.max(0, Number(repayForm.principalAmount) || 0));
    const interestVal = roundCurrency(Math.max(0, Number(repayForm.interestAmount) || 0));

    if (principalVal > roundCurrency(repayingLoan.outstandingAmount) + 0.01) {
      setRepayError(
        `Principal repayment cannot exceed outstanding principal (${formatINR(repayingLoan.outstandingAmount)}).`
      );
      return;
    }

    if (repayCalc.alreadySettledForPeriod && repayCalc.carryoverInterest <= 0 && interestVal > 0.01) {
      setRepayError(
        `Interest is already settled through ${repayCalc.fromDate}. Duplicate interest cannot be collected for this period.`
      );
      return;
    }

    if (interestVal > repayCalc.totalInterestDue + 0.01) {
      setRepayError(
        `Interest amount cannot exceed calculated interest due (${formatINR(repayCalc.totalInterestDue)}).`
      );
      return;
    }

    if (principalVal + interestVal <= 0) {
      setRepayError('Total repayment amount must be greater than ₹0.');
      return;
    }

    setIsSubmitting(true);
    try {
      await recordLoanRepayment({
        loanId: repayingLoan.id,
        principalAmount: principalVal,
        interestAmount: interestVal,
        date: repayForm.date,
        paymentMode: repayForm.paymentMode,
        remarks: repayForm.remarks,
        idempotencyKey: repayForm.idempotencyKey,
      });

      setRepayingLoan(null);
      setRepayError('');
    } catch (err) {
      setRepayError(err instanceof Error ? err.message : 'Could not record repayment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Loans
  const filteredLoans = loans.filter((loan) => {
    const matchesSearch =
      loan.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.loanCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.purpose.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || loan.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const completedLoansCount = loans.filter((l) => l.status === 'Completed').length;
  const activeLoansCount = loans.filter((l) => l.status === 'Active').length;
  const totalInterestCollected = roundCurrency(
    repayments.reduce((sum, r) => sum + (Number(r.interestAmount) || 0), 0)
  );

  // Live calculations for Repayment Modal summary
  const modalPrincipal = roundCurrency(Math.max(0, Number(repayForm.principalAmount) || 0));
  const modalInterest = roundCurrency(Math.max(0, Number(repayForm.interestAmount) || 0));
  const modalTotalRepayment = roundCurrency(modalPrincipal + modalInterest);
  const modalUpdatedPrincipal = repayingLoan
    ? Math.max(0, roundCurrency(repayingLoan.outstandingAmount - modalPrincipal))
    : 0;
  const modalRemainingCarryover = repayCalc
    ? Math.max(0, roundCurrency(repayCalc.totalInterestDue - modalInterest))
    : 0;
  const willFullySettle =
    Boolean(repayingLoan) && modalUpdatedPrincipal <= 0 && modalRemainingCarryover <= 0;

  // Viewing loan details & repayments history
  const viewingMetrics = viewingLoan ? loanMetricsMap.get(viewingLoan.id) || computeLoanMetrics(viewingLoan, repayments) : null;
  const viewingRepayments = useMemo(() => {
    if (!viewingLoan) return [];
    return repayments
      .filter((r) => r.loanId === viewingLoan.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [viewingLoan, repayments]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Micro-Loan Portfolio &amp; Automatic Annual Interest
          </h2>
          <p className="text-xs text-slate-500">
            Simple interest on outstanding principal • Actual day count with leap-year accuracy
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* Configurable Annual Interest Rate Badge / Quick Editor */}
          <div className="flex items-center gap-2 bg-white border border-slate-200/90 rounded-xl px-3 py-2 shadow-xs">
            <Percent className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="text-xs">
              <span className="text-slate-500 font-medium">Annual Rate: </span>
              <span className="font-mono font-extrabold text-slate-900">
                {settings.defaultInterestRate ?? 12}% p.a.
              </span>
            </div>
            {canManageSettings && (
              <button
                type="button"
                onClick={() => {
                  setRateDraft(settings.defaultInterestRate ?? 12);
                  setShowRateEditor((prev) => !prev);
                }}
                className="ml-1 px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition cursor-pointer"
              >
                {showRateEditor ? 'Close' : 'Configure'}
              </button>
            )}
          </div>

          {canManageLoans && (
            <button
              onClick={() => {
                setApplyForm(makeInitialApplyForm());
                setShowApplyModal(true);
              }}
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Apply / Issue New Loan</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Configurable Annual Interest Rate Panel (Future Loans Only) */}
      {showRateEditor && canManageSettings && (
        <form
          onSubmit={handleSaveDefaultRate}
          className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-emerald-700" />
              <span>Configure SHG Standard Annual Interest Rate (% per annum)</span>
            </div>
            <p className="text-[11px] text-emerald-800">
              Updates apply to <strong>future loans only</strong>. All existing loans keep their original contracted interest rate and historical interest calculations untouched.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              min="0"
              max="36"
              step="0.25"
              required
              value={rateDraft}
              onChange={(e) => setRateDraft(Number(e.target.value))}
              className="w-24 px-3 py-2 text-sm font-mono font-bold bg-white border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500 text-slate-900"
            />
            <span className="text-xs font-bold text-emerald-900">% p.a.</span>
            <button
              type="submit"
              disabled={savingRate}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingRate ? 'Saving...' : 'Save Rate'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Disbursed Capital
          </span>
          <div className="mt-2 text-2xl font-extrabold text-slate-800 font-mono">
            {formatINR(stats.totalDisbursedLoans)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {activeLoansCount} active • {completedLoansCount} completed
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Outstanding Principal
          </span>
          <div className="mt-2 text-2xl font-extrabold text-rose-700 font-mono">
            {formatINR(stats.outstandingLoansAmount)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Interest accrues strictly on this balance
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Accrued Interest Due
          </span>
          <div className="mt-2 text-2xl font-extrabold text-amber-700 font-mono">
            {formatINR(stats.totalAccruedInterest)}
          </div>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">
            Interest collected to date: {formatINR(totalInterestCollected)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Amount Due Today
          </span>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 font-mono">
            {formatINR(stats.totalLoansDue)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Principal + live accrued interest</span>
          </p>
        </div>
      </div>

      {/* Loans Table & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search member, loan code, or purpose..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Status:</span>
            </div>

            {(['All', 'Active', 'Completed', 'Pending'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`text-xs px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  statusFilter === st
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Loan &amp; Member</th>
                <th className="py-3 px-3 text-right">Original Loan &amp; Rate</th>
                <th className="py-3 px-3 text-right">Principal Repaid / Outst.</th>
                <th className="py-3 px-3 text-right">Accrued / Paid Interest</th>
                <th className="py-3 px-3 text-right">Total Amount Due</th>
                <th className="py-3 px-3 text-center">Next Calc Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <HandCoins className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-semibold">No loans match this filter</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Check search terms or apply for a new loan.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => {
                  const metrics =
                    loanMetricsMap.get(loan.id) || computeLoanMetrics(loan, repayments);
                  const percentPaid = Math.min(
                    100,
                    Math.round(((loan.amountRepaid || 0) / (loan.amount || 1)) * 100)
                  );
                  return (
                    <tr key={loan.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 text-xs sm:text-sm">
                          {loan.memberName}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[11px] text-emerald-700 font-semibold">
                            {loan.loanCode}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            • {loan.disbursementDate || loan.loanDate}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1 max-w-[200px] mt-0.5">
                          {loan.purpose}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-800 text-xs sm:text-sm">
                          {formatINR(loan.amount)}
                        </div>
                        <span className="inline-block mt-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {loan.interestRate}% p.a.
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div
                          className={`font-mono font-bold text-xs sm:text-sm ${
                            loan.outstandingAmount > 0 ? 'text-rose-700' : 'text-slate-400'
                          }`}
                        >
                          {formatINR(loan.outstandingAmount)}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-mono font-semibold mt-0.5">
                          Repaid: {formatINR(loan.amountRepaid)} ({percentPaid}%)
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div
                          className={`font-mono font-bold text-xs sm:text-sm ${
                            metrics.totalInterestDue > 0 ? 'text-amber-700' : 'text-slate-400'
                          }`}
                        >
                          {formatINR(metrics.totalInterestDue)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          Paid: {formatINR(metrics.totalInterestPaid)}
                        </div>
                        {loan.status === 'Active' && metrics.days > 0 && (
                          <div className="text-[10px] text-slate-400">
                            {metrics.days}d since {metrics.fromDate}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="font-mono font-extrabold text-slate-900 text-xs sm:text-sm">
                          {formatINR(metrics.totalAmountDue)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Principal + Interest
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                          <CalendarClock className="w-3 h-3 text-slate-500" />
                          <span>{metrics.nextInterestCalcDate}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            loan.status === 'Completed'
                              ? 'bg-blue-100 text-blue-800'
                              : loan.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : loan.status === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {loan.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {canManageLoans && loan.status === 'Active' && (
                            <button
                              onClick={() => openRepayModal(loan)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center gap-1 cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Repay</span>
                            </button>
                          )}

                          {canManageLoans && loan.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => void updateLoanStatus(loan.id, 'Active')}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => void updateLoanStatus(loan.id, 'Rejected')}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          <button
                            onClick={() => setViewingLoan(loan)}
                            title="View Full Loan Ledger & History"
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* APPLY / ISSUE LOAN MODAL */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HandCoins className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Sanction / Apply Micro-Loan</h3>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Applicant Member <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={applyForm.memberId}
                  onChange={(e) => setApplyForm({ ...applyForm, memberId: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode}) - Savings: ₹{m.totalSavings.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Loan Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    required
                    value={applyForm.amount}
                    onChange={(e) => setApplyForm({ ...applyForm, amount: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Annual Interest Rate (% p.a.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="36"
                    step="0.25"
                    required
                    value={applyForm.interestRate}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, interestRate: Number(e.target.value) })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Locked for this loan • SHG default: {settings.defaultInterestRate ?? 12}% p.a.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Purpose / Income Generating Activity <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dairy cow purchase, Tailoring cloth stock, Kirana expansion"
                  value={applyForm.purpose}
                  onChange={(e) => setApplyForm({ ...applyForm, purpose: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Disbursal Date
                  </label>
                  <input
                    type="date"
                    required
                    value={applyForm.loanDate}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      const exp = calculateExpectedDate(newDate, applyForm.repaymentPeriodMonths);
                      setApplyForm({
                        ...applyForm,
                        loanDate: newDate,
                        expectedRepaymentDate: exp,
                      });
                    }}
                    className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tenure (Months)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    required
                    value={applyForm.repaymentPeriodMonths}
                    onChange={(e) => {
                      const newMonths = Number(e.target.value);
                      const exp = calculateExpectedDate(applyForm.loanDate, newMonths);
                      setApplyForm({
                        ...applyForm,
                        repaymentPeriodMonths: newMonths,
                        expectedRepaymentDate: exp,
                      });
                    }}
                    className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={applyForm.expectedRepaymentDate}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, expectedRepaymentDate: e.target.value })
                    }
                    className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Guarantor (Co-Member)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sunita Devi (President)"
                  value={applyForm.guarantorName}
                  onChange={(e) => setApplyForm({ ...applyForm, guarantorName: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Remarks / Meeting Resolution Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. Resolution #4 passed unanimously in monthly sabha"
                  value={applyForm.remarks}
                  onChange={(e) => setApplyForm({ ...applyForm, remarks: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800">
                <strong>Simple Interest Policy:</strong> Interest accrues automatically on the
                remaining outstanding principal at <strong>{applyForm.interestRate}% p.a.</strong>{' '}
                starting from the disbursal date (actual days / 365, or 366 in leap years).
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition disabled:opacity-60"
                >
                  {isSubmitting ? 'Creating...' : 'Create Loan Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD REPAYMENT MODAL (Automatic Annual Interest Calculation) */}
      {repayingLoan && repayCalc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">Record Loan Repayment</h3>
                <p className="text-xs text-emerald-200">
                  {repayingLoan.loanCode} • {repayingLoan.memberName} • {repayingLoan.interestRate}% p.a.
                </p>
              </div>
              <button
                onClick={() => setRepayingLoan(null)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRepaySubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Loan Position Strip */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Original Loan</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {formatINR(repayingLoan.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Principal Repaid</span>
                  <span className="font-bold text-emerald-700 font-mono">
                    {formatINR(repayingLoan.amountRepaid)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Outstanding Principal</span>
                  <span className="font-bold text-rose-700 font-mono">
                    {formatINR(repayingLoan.outstandingAmount)}
                  </span>
                </div>
              </div>

              {/* Automatic Simple Interest Calculation Breakdown */}
              <div className="p-3.5 bg-amber-50/70 border border-amber-200/90 rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-950 flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-amber-700" />
                    <span>Auto-Calculated Interest Due</span>
                  </span>
                  <span className="font-mono font-extrabold text-amber-900 text-sm">
                    {formatINR(repayCalc.totalInterestDue)}
                  </span>
                </div>
                <div className="text-[11px] text-amber-800 flex flex-wrap items-center justify-between gap-1">
                  <span>
                    Period: <strong className="font-mono">{repayCalc.fromDate}</strong> →{' '}
                    <strong className="font-mono">{repayForm.date}</strong> ({repayCalc.days} days)
                  </span>
                  {repayCalc.leapYearApplied && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[10px]">
                      Leap-year 366d applied
                    </span>
                  )}
                </div>
                {repayCalc.carryoverInterest > 0 && (
                  <div className="text-[11px] text-amber-800">
                    Includes {formatINR(repayCalc.newlyAccruedInterest)} new +{' '}
                    {formatINR(repayCalc.carryoverInterest)} unpaid prior interest
                  </div>
                )}
                {repayCalc.alreadySettledForPeriod && repayCalc.carryoverInterest <= 0 && (
                  <div className="mt-1 pt-1.5 border-t border-amber-200/80 text-[11px] text-amber-900 font-medium flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <span>
                      Interest already settled through {repayCalc.fromDate} (₹0 due). Duplicate
                      interest collection is prevented for this period.
                    </span>
                  </div>
                )}
              </div>

              {repayError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{repayError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Principal (₹) <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setRepayForm((prev) => ({
                          ...prev,
                          principalAmount: repayingLoan.outstandingAmount,
                        }))
                      }
                      className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Full ({formatINR(repayingLoan.outstandingAmount)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={repayingLoan.outstandingAmount}
                    step="0.01"
                    required
                    value={repayForm.principalAmount}
                    onChange={(e) => {
                      setRepayError('');
                      setRepayForm({ ...repayForm, principalAmount: Number(e.target.value) });
                    }}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Interest (₹)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setRepayForm((prev) => ({
                          ...prev,
                          interestAmount: repayCalc.totalInterestDue,
                        }))
                      }
                      className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                    >
                      Auto ({formatINR(repayCalc.totalInterestDue)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={repayCalc.totalInterestDue}
                    step="0.01"
                    value={repayForm.interestAmount}
                    disabled={repayCalc.totalInterestDue <= 0}
                    onChange={(e) => {
                      setRepayError('');
                      setRepayForm({ ...repayForm, interestAmount: Number(e.target.value) });
                    }}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={repayForm.date}
                    onChange={(e) => handleRepayDateChange(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={repayForm.paymentMode}
                    onChange={(e) =>
                      setRepayForm({ ...repayForm, paymentMode: e.target.value as PaymentMode })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Remarks / Receipt Note
                </label>
                <input
                  type="text"
                  value={repayForm.remarks}
                  onChange={(e) => setRepayForm({ ...repayForm, remarks: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Live Totals & Updated Principal Summary */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">
                    Total Repayment Amount (Principal + Interest):
                  </span>
                  <span className="font-extrabold text-emerald-800 font-mono text-base">
                    {formatINR(modalTotalRepayment)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-emerald-200/80">
                  <span className="text-slate-600 font-semibold">
                    Updated Outstanding Principal After Repayment:
                  </span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    {formatINR(modalUpdatedPrincipal)}
                  </span>
                </div>
                {modalRemainingCarryover > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-amber-800">
                    <span>Remaining Interest Carried Forward:</span>
                    <span className="font-mono font-bold">{formatINR(modalRemainingCarryover)}</span>
                  </div>
                )}
                {willFullySettle && (
                  <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 pt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Full settlement — this loan will be marked Completed automatically.</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRepayingLoan(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || modalTotalRepayment <= 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? 'Recording...' : 'Submit Repayment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW LOAN LEDGER CARD & COMPLETE REPAYMENT HISTORY MODAL */}
      {viewingLoan && viewingMetrics && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150 max-h-[88vh] flex flex-col">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3 shrink-0">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  SHG Micro-Loan Ledger Card
                </h3>
                <p className="text-xs text-slate-500">
                  {settings.shgName} ({settings.village}) • {viewingLoan.loanCode}
                </p>
              </div>
              <button
                onClick={() => setViewingLoan(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs overflow-y-auto flex-1">
              {/* Borrower Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Borrower
                  </span>
                  <span className="font-bold text-slate-900">{viewingLoan.memberName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Disbursal Date
                  </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {viewingLoan.disbursementDate || viewingLoan.loanDate}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Last Interest Calc
                  </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {viewingMetrics.fromDate}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Purpose
                  </span>
                  <span className="font-medium text-slate-800">{viewingLoan.purpose}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Guarantor
                  </span>
                  <span className="font-semibold text-slate-800">
                    {viewingLoan.guarantorName || 'None'}
                  </span>
                </div>
              </div>

              {/* All 8 Required Loan Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Original Loan
                  </span>
                  <span className="font-mono font-extrabold text-slate-900 text-sm">
                    {formatINR(viewingLoan.amount)}
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Annual Rate
                  </span>
                  <span className="font-mono font-extrabold text-slate-900 text-sm">
                    {viewingLoan.interestRate}% p.a.
                  </span>
                </div>
                <div className="bg-rose-50/70 p-2.5 rounded-xl border border-rose-200">
                  <span className="text-[10px] text-rose-600 font-bold uppercase block">
                    Outstanding Principal
                  </span>
                  <span className="font-mono font-extrabold text-rose-700 text-sm">
                    {formatINR(viewingLoan.outstandingAmount)}
                  </span>
                </div>
                <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200">
                  <span className="text-[10px] text-amber-700 font-bold uppercase block">
                    Accrued Interest
                  </span>
                  <span className="font-mono font-extrabold text-amber-800 text-sm">
                    {formatINR(viewingMetrics.totalInterestDue)}
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 text-white">
                  <span className="text-[10px] text-slate-300 font-bold uppercase block">
                    Total Amount Due
                  </span>
                  <span className="font-mono font-extrabold text-white text-sm">
                    {formatINR(viewingMetrics.totalAmountDue)}
                  </span>
                </div>
                <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200">
                  <span className="text-[10px] text-emerald-700 font-bold uppercase block">
                    Total Principal Repaid
                  </span>
                  <span className="font-mono font-extrabold text-emerald-800 text-sm">
                    {formatINR(viewingLoan.amountRepaid)}
                  </span>
                </div>
                <div className="bg-teal-50/70 p-2.5 rounded-xl border border-teal-200">
                  <span className="text-[10px] text-teal-700 font-bold uppercase block">
                    Total Interest Paid
                  </span>
                  <span className="font-mono font-extrabold text-teal-800 text-sm">
                    {formatINR(viewingMetrics.totalInterestPaid)}
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Next Interest Calc Date
                  </span>
                  <span className="font-mono font-extrabold text-slate-800 text-sm">
                    {viewingMetrics.nextInterestCalcDate}
                  </span>
                </div>
              </div>

              {/* Repayment Transaction History */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Repayment Transaction History ({viewingRepayments.length})
                </h4>
                {viewingRepayments.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                    No repayments recorded yet for this loan.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">Receipt &amp; Date</th>
                          <th className="py-2 px-2">Interest Period</th>
                          <th className="py-2 px-2 text-right">Principal</th>
                          <th className="py-2 px-2 text-right">Interest</th>
                          <th className="py-2 px-2 text-right">Total Paid</th>
                          <th className="py-2 px-3 text-right">Bal. Principal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {viewingRepayments.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2 px-3">
                              <div className="font-mono font-bold text-emerald-700">
                                {r.receiptNo}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {r.date} • {r.paymentMode}
                              </div>
                            </td>
                            <td className="py-2 px-2 font-mono text-[10px] text-slate-600">
                              {r.interestFromDate && r.interestToDate
                                ? `${r.interestFromDate} → ${r.interestToDate} (${r.interestDays ?? 0}d)`
                                : '—'}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-semibold text-slate-800">
                              {formatINR(r.principalAmount)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-semibold text-amber-700">
                              {formatINR(r.interestAmount)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">
                              {formatINR(r.totalPaid)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-rose-700">
                              {typeof r.remainingPrincipalAfter === 'number'
                                ? formatINR(r.remainingPrincipalAfter)
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => setViewingLoan(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Loan Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

