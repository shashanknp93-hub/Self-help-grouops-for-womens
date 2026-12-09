import React, { useState, useMemo } from 'react';
import {
  PiggyBank,
  HandCoins,
  CalendarCheck,
  Building2,
  User,
  LogOut,
  KeyRound,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Printer,
  Calendar,
  Phone,
  MapPin,
  Briefcase,
  ChevronRight,
  ShieldCheck,
  Send,
  Plus,
  ArrowRight,
  RefreshCw,
  X,
  CreditCard,
  IndianRupee,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { SavingsRecord } from '../types';
import { AccountSettingsView } from './AccountSettingsView';
import { computeLoanMetrics, roundCurrency } from '../lib/loanInterest';

function formatINR(amount: number): string {
  const rounded = roundCurrency(Number(amount) || 0);
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export const MemberDashboardView: React.FC = () => {
  const {
    currentUser,
    settings,
    logout,
    members,
    savings,
    loans,
    repayments,
    meetings,
    appointments,
    applyLoan,
    bookAppointment,
    cancelAppointment,
    showToast,
  } = useSHG();

  const [activeTab, setActiveTab] = useState<'passbook' | 'loans' | 'meetings' | 'appointments' | 'profile'>('passbook');
  const [selectedReceipt, setSelectedReceipt] = useState<SavingsRecord | null>(null);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [loanSubmitting, setLoanSubmitting] = useState(false);
  const [loanFormError, setLoanFormError] = useState('');

  // Member Loan Request Form State
  const [loanForm, setLoanForm] = useState({
    amount: 10000,
    purpose: '',
    repaymentPeriodMonths: 12,
    guarantorName: '',
    remarks: '',
  });

  // New Appointment Form State
  const [appointmentForm, setAppointmentForm] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '10:30 AM',
    serviceType: 'Passbook Verification & Stamp',
    notes: 'Requesting review of monthly savings entries with Bank Sakhi',
  });

  // Current member profile from members list
  const memberData = useMemo(() => {
    if (!currentUser || !currentUser.memberId) return null;
    return members.find((m) => m.id === currentUser.memberId) || null;
  }, [currentUser, members]);

  // Member's isolated personal records
  const mySavings = useMemo(() => {
    if (!currentUser?.memberId) return [];
    return savings
      .filter((s) => s.memberId === currentUser.memberId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [savings, currentUser]);

  const myLoans = useMemo(() => {
    if (!currentUser?.memberId) return [];
    return loans.filter((l) => l.memberId === currentUser.memberId);
  }, [loans, currentUser]);

  const myRepayments = useMemo(() => {
    if (!currentUser?.memberId) return [];
    return repayments
      .filter((r) => r.memberId === currentUser.memberId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [repayments, currentUser]);

  const myAppointments = useMemo(() => {
    if (!currentUser) return [];
    const memberCode = currentUser.memberCode?.toLowerCase();
    const phone = currentUser.phone?.replace(/[^0-9]/g, '');
    const name = currentUser.name.toLowerCase();

    return appointments
      .filter((a) => {
        if (memberCode && a.memberCode && a.memberCode.toLowerCase() === memberCode) return true;
        if (phone && a.phone && a.phone.replace(/[^0-9]/g, '').endsWith(phone.slice(-10))) return true;
        if (a.name.toLowerCase() === name) return true;
        return false;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [appointments, currentUser]);

  // Personal statistics
  const totalMySavings = mySavings.reduce((sum, s) => sum + s.amount, 0);
  const activeMyLoans = myLoans.filter((l) => l.status === 'Active');
  const totalMyOutstanding = roundCurrency(
    activeMyLoans.reduce((sum, l) => sum + (l.outstandingAmount || 0), 0)
  );
  const totalMyAccruedInterest = roundCurrency(
    activeMyLoans.reduce((sum, l) => sum + computeLoanMetrics(l, myRepayments).totalInterestDue, 0)
  );
  const totalMyDue = roundCurrency(totalMyOutstanding + totalMyAccruedInterest);
  const totalMyRepaid = roundCurrency(
    myLoans.reduce((sum, l) => sum + (l.amountRepaid || 0), 0)
  );
  const totalMyInterestPaid = roundCurrency(
    myRepayments.reduce((sum, r) => sum + (Number(r.interestAmount) || 0), 0)
  );

  // Meeting attendance calculation
  const totalMeetings = meetings.length;
  const attendedMeetings = meetings.filter((m) =>
    m.attendees?.some((a) => a.memberId === currentUser?.memberId && a.status === 'Present')
  ).length;
  const attendanceRate = totalMeetings > 0 ? Math.round((attendedMeetings / totalMeetings) * 100) : 100;

  const handleBookAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    await bookAppointment({
      name: currentUser.name,
      phone: currentUser.phone || '+91 98450 00000',
      email: currentUser.email,
      memberCode: currentUser.memberCode,
      date: appointmentForm.date,
      time: appointmentForm.time,
      serviceType: appointmentForm.serviceType,
      notes: appointmentForm.notes,
    });

    setShowBookingModal(false);
    showToast('Your appointment has been registered.', 'success');
  };

  const handleLoanRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setLoanFormError('');

    const amountNum = Number(loanForm.amount);
    if (!Number.isFinite(amountNum) || amountNum < 500) {
      setLoanFormError('Please enter a valid loan amount (minimum ₹500).');
      return;
    }
    if (!loanForm.purpose.trim()) {
      setLoanFormError('Please enter the purpose for your loan request.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const expDateObj = new Date(today);
    expDateObj.setMonth(expDateObj.getMonth() + Number(loanForm.repaymentPeriodMonths || 12));
    const expectedRepaymentDate = expDateObj.toISOString().split('T')[0];

    setLoanSubmitting(true);
    try {
      await applyLoan({
        memberId: currentUser.memberId || '',
        amount: amountNum,
        purpose: loanForm.purpose.trim(),
        interestRate: settings.defaultInterestRate || 12,
        loanDate: today,
        repaymentPeriodMonths: Number(loanForm.repaymentPeriodMonths || 12),
        expectedRepaymentDate,
        remarks: loanForm.remarks.trim() || 'Submitted via SHG Member Portal for Admin approval',
        guarantorName: loanForm.guarantorName.trim() || undefined,
      });

      setShowLoanModal(false);
      setLoanForm({
        amount: 10000,
        purpose: '',
        repaymentPeriodMonths: 12,
        guarantorName: '',
        remarks: '',
      });
    } catch (err) {
      setLoanFormError(err instanceof Error ? err.message : 'Could not submit loan request.');
    } finally {
      setLoanSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-800">
      {/* Top Navbar for Member */}
      <header className="bg-emerald-900 text-white shadow-md sticky top-0 z-30 border-b border-emerald-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-400 to-teal-200 text-emerald-950 flex items-center justify-center font-black shadow-md">
              <Building2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base tracking-tight text-white">
                  {settings.shgName || currentUser?.shgName || 'Self-Help Group Portal'}
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-800 text-emerald-200 border border-emerald-700">
                  Member Portal
                </span>
              </div>
              <p className="text-[11px] text-emerald-300">
                {settings.village || 'Registered Group'}{settings.district ? `, ${settings.district}` : ''} • Samriddhi Passbook
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Member Profile Badge */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-emerald-800/80 border border-emerald-700/60 text-right">
              <div className="w-8 h-8 rounded-full bg-emerald-600 border border-emerald-400/40 flex items-center justify-center text-white font-bold text-xs">
                {currentUser?.name.charAt(0) || 'M'}
              </div>
              <div>
                <div className="text-xs font-bold text-white leading-tight">
                  {currentUser?.name}
                </div>
                <div className="text-[10px] text-emerald-300 font-mono font-medium">
                  {currentUser?.memberCode || 'SHG-MEMBER'}
                </div>
              </div>
            </div>

            {/* Account & Password Security Button */}
            <button
              onClick={() => setActiveTab('profile')}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-emerald-800/60 hover:bg-emerald-800 border border-emerald-700 text-emerald-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              title="Account & Security Settings"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden sm:inline">Security</span>
            </button>

            {/* Logout Button */}
            <button
              onClick={() => void logout()}
              className="px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome Member Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white text-emerald-900 flex items-center justify-center font-extrabold text-2xl sm:text-3xl shadow-lg shrink-0 border-2 border-emerald-200">
                {currentUser?.name.charAt(0) || 'M'}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                    Namaskara, {currentUser?.name}!
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/30 text-emerald-200 border border-emerald-400/40">
                    {currentUser?.memberCode}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-200 mt-1">
                  Active Member since {memberData?.joiningDate || 'Jan 2024'} • {memberData?.occupation || 'SHG Micro-Entrepreneur'}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-emerald-100">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{memberData?.address || 'Sundaranagar, Bengaluru Rural'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{memberData?.phone || currentUser?.phone}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Nominee: {memberData?.emergencyContact || 'Family Nominee'}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-emerald-700/60 pt-4 sm:pt-0 sm:pl-6">
              <div className="text-left sm:text-right">
                <span className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold block">
                  Passbook Status
                </span>
                <span className="text-base sm:text-lg font-extrabold text-emerald-100 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>100% Up-to-date</span>
                </span>
              </div>
              <button
                onClick={() => setShowBookingModal(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book Bank Sakhi</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Financial Stat Cards (Personal to Member) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Personal Savings */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                My Total Savings
              </span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                ₹{totalMySavings.toLocaleString('en-IN')}
              </div>
              <span className="text-[11px] text-emerald-600 font-semibold mt-1 inline-block">
                {mySavings.length} monthly installments deposited
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <PiggyBank className="w-6 h-6" />
            </div>
          </div>

          {/* 2. Active Loans Outstanding & Accrued Interest */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Amount Due
              </span>
              <div className="text-2xl font-extrabold text-amber-700 mt-1 font-mono">
                {formatINR(totalMyDue)}
              </div>
              <span className="text-[11px] text-slate-500 font-semibold mt-1 inline-block">
                Principal {formatINR(totalMyOutstanding)} + Interest {formatINR(totalMyAccruedInterest)}
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <HandCoins className="w-6 h-6" />
            </div>
          </div>

          {/* 3. Total Repayments Made */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Principal Repaid
              </span>
              <div className="text-2xl font-extrabold text-teal-800 mt-1 font-mono">
                {formatINR(totalMyRepaid)}
              </div>
              <span className="text-[11px] text-teal-600 font-semibold mt-1 inline-block">
                Interest paid: {formatINR(totalMyInterestPaid)} ({myRepayments.length} receipts)
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          {/* 4. Meeting Attendance */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Meeting Attendance
              </span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {attendanceRate}%
              </div>
              <span className="text-[11px] text-emerald-600 font-semibold mt-1 inline-block">
                Attended {attendedMeetings} of {totalMeetings} meetings
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Member Navigation Tabs */}
        <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-slate-200 flex flex-wrap gap-1">
          <button
            onClick={() => setActiveTab('passbook')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'passbook'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <PiggyBank className="w-4 h-4" />
            <span>Savings Passbook</span>
          </button>

          <button
            onClick={() => setActiveTab('loans')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'loans'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <HandCoins className="w-4 h-4" />
            <span>My Loans & Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('meetings')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'meetings'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Meeting Attendance</span>
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Grama Seva Appointments</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile & Security</span>
          </button>
        </div>

        {/* Tab 1: Savings Passbook */}
        {activeTab === 'passbook' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-50/70 to-teal-50/40">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <PiggyBank className="w-5 h-5 text-emerald-600" />
                  <span>Personal Recurring Savings Passbook</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official digital record of all monthly deposits made to {settings.shgName || currentUser?.shgName} account
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 shadow-xs">
                  Accumulated Balance: ₹{totalMySavings.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {mySavings.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <PiggyBank className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold">No savings entries found yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Monthly savings will appear here once recorded during Samiti meetings.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Receipt No</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Month/Year</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Remarks</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mySavings.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                          {s.receiptNo}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {s.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {s.monthYear}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          ₹{s.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {s.paymentMode}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-xs max-w-xs truncate">
                          {s.remarks}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedReceipt(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>View Receipt</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: My Loans & Ledger */}
        {activeTab === 'loans' && (
          <div className="space-y-6">
            {/* Sanctioned Loans List */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-amber-50/70 to-orange-50/30">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <HandCoins className="w-5 h-5 text-amber-600" />
                    <span>My Micro-Enterprise Loans</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Subsidized micro-loans through {settings.shgName || currentUser?.shgName || 'your SHG'} internal fund
                  </p>
                </div>
                <button
                  onClick={() => {
                    setLoanFormError('');
                    setShowLoanModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Apply for Loan</span>
                </button>
              </div>

              {myLoans.length === 0 ? (
                <div className="p-10 text-center text-slate-500">
                  <HandCoins className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold">No active or past loans on record.</p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Submit a loan application directly to your SHG Admin for review and sanctioning.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoanFormError('');
                      setShowLoanModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Request a Loan Now</span>
                  </button>
                </div>
              ) : (
                <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {myLoans.map((l) => {
                    const metrics = computeLoanMetrics(l, myRepayments);
                    return (
                      <div
                        key={l.id}
                        className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-amber-300 hover:shadow-md transition space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700">
                            {l.loanCode}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              l.status === 'Pending'
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : l.status === 'Active'
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : l.status === 'Rejected'
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            }`}
                          >
                            {l.status === 'Pending' ? 'Pending Admin Approval' : l.status}
                          </span>
                        </div>

                        <div>
                          <div className="text-xs text-slate-500">Purpose</div>
                          <div className="font-bold text-slate-800 text-sm">{l.purpose}</div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-slate-200/70">
                          <div className="bg-white p-2 rounded-xl border border-slate-200/70">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">
                              Original Loan
                            </span>
                            <span className="font-mono font-bold text-slate-900">
                              {formatINR(l.amount)}
                            </span>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-slate-200/70">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">
                              Annual Rate
                            </span>
                            <span className="font-mono font-bold text-slate-900">
                              {l.interestRate}% p.a.
                            </span>
                          </div>
                          <div className="bg-rose-50/70 p-2 rounded-xl border border-rose-200/80">
                            <span className="text-[10px] text-rose-600 font-bold uppercase block">
                              Outst. Principal
                            </span>
                            <span className="font-mono font-bold text-rose-700">
                              {formatINR(l.outstandingAmount)}
                            </span>
                          </div>
                          <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-200/80">
                            <span className="text-[10px] text-amber-700 font-bold uppercase block">
                              Accrued Interest
                            </span>
                            <span className="font-mono font-bold text-amber-800">
                              {formatINR(metrics.totalInterestDue)}
                            </span>
                          </div>
                          <div className="bg-slate-900 text-white p-2 rounded-xl border border-slate-800">
                            <span className="text-[10px] text-slate-300 font-bold uppercase block">
                              Total Due
                            </span>
                            <span className="font-mono font-extrabold text-white">
                              {formatINR(metrics.totalAmountDue)}
                            </span>
                          </div>
                          <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-200/80">
                            <span className="text-[10px] text-emerald-700 font-bold uppercase block">
                              Principal Repaid
                            </span>
                            <span className="font-mono font-bold text-emerald-800">
                              {formatINR(l.amountRepaid)}
                            </span>
                          </div>
                          <div className="bg-teal-50/70 p-2 rounded-xl border border-teal-200/80">
                            <span className="text-[10px] text-teal-700 font-bold uppercase block">
                              Interest Paid
                            </span>
                            <span className="font-mono font-bold text-teal-800">
                              {formatINR(metrics.totalInterestPaid)}
                            </span>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-slate-200/70">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">
                              Next Calc Date
                            </span>
                            <span className="font-mono font-bold text-slate-800">
                              {metrics.nextInterestCalcDate}
                            </span>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span>
                            {l.status === 'Pending' ? 'Requested On' : 'Disbursed On'}:{' '}
                            <strong className="font-mono">{l.disbursementDate || l.loanDate}</strong>
                            {l.status === 'Active' && metrics.days > 0
                              ? ` • ${metrics.days}d accrued since ${metrics.fromDate}`
                              : ''}
                          </span>
                          {l.guarantorName && <span>Guarantor: {l.guarantorName}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Repayments History */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50">
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  Loan Installment Repayment Receipts
                </h4>
                <p className="text-xs text-slate-500">
                  Separate tracking of principal and automatically calculated interest installments
                </p>
              </div>

              {myRepayments.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No installment repayments logged yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Receipt No</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Interest Period</th>
                        <th className="py-3 px-4">Principal</th>
                        <th className="py-3 px-4">Interest</th>
                        <th className="py-3 px-4">Total Paid</th>
                        <th className="py-3 px-4">Bal. Principal</th>
                        <th className="py-3 px-4">Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myRepayments.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-mono font-bold text-teal-700">{r.receiptNo}</td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{r.date}</td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {r.interestFromDate && r.interestToDate
                              ? `${r.interestFromDate} → ${r.interestToDate} (${r.interestDays ?? 0}d)`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-slate-800">{formatINR(r.principalAmount)}</td>
                          <td className="py-3 px-4 font-mono text-amber-700 font-medium">{formatINR(r.interestAmount)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{formatINR(r.totalPaid)}</td>
                          <td className="py-3 px-4 font-mono font-semibold text-rose-700">
                            {typeof r.remainingPrincipalAfter === 'number'
                              ? formatINR(r.remainingPrincipalAfter)
                              : '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                              {r.paymentMode}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Meeting Attendance */}
        {activeTab === 'meetings' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-indigo-50/70 to-blue-50/30">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-indigo-600" />
                <span>Monthly Samiti Meeting Attendance</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Official attendance record and resolutions from group meetings
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {meetings.map((m) => {
                const myAttendance = m.attendees?.find((a) => a.memberId === currentUser?.memberId);
                const isPresent = myAttendance?.status === 'Present';

                return (
                  <div
                    key={m.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-xs transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          {m.meetingCode}
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{m.date} at {m.time}</span>
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{m.location}</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-800">{m.agenda}</h4>
                      {m.notes && <p className="text-xs text-slate-500 italic">{m.notes}</p>}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">
                          My Attendance
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                            isPresent
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}
                        >
                          {isPresent ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Present</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Absent</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: Grama Seva Appointments */}
        {activeTab === 'appointments' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-50/70 to-emerald-50/40">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600" />
                  <span>My Bank Sakhi & Grama Seva Appointments</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Book 1-on-1 consultations for passbook auditing, Canara Bank linkage, or subsidy applications
                </p>
              </div>
              <button
                onClick={() => setShowBookingModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Book New Appointment</span>
              </button>
            </div>

            {myAppointments.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold">No appointments scheduled.</p>
                <p className="text-xs text-slate-400 mt-1 mb-4">
                  Need help with your passbook, loan request, or bank document verification?
                </p>
                <button
                  onClick={() => setShowBookingModal(true)}
                  className="px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition"
                >
                  Book Appointment Now
                </button>
              </div>
            ) : (
              <div className="p-5 sm:p-6 space-y-3">
                {myAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{apt.serviceType}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            apt.status === 'Confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : apt.status === 'Cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {apt.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-teal-600" />
                          <span>{apt.date} at {apt.time}</span>
                        </span>
                        <span>Notes: {apt.notes || 'None'}</span>
                      </div>
                    </div>

                    {apt.status !== 'Cancelled' && (
                      <button
                        onClick={() => cancelAppointment(apt.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition self-end sm:self-center"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: My Member Profile & Account Security */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-600" />
                  <span>My Registered Membership Profile</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Official details filed with National Rural Livelihoods Mission (NRLM)
                </p>
              </div>

              <div className="p-5 sm:p-8 max-w-3xl space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Member Code</span>
                    <span className="text-base font-extrabold text-emerald-800 font-mono">
                      {memberData?.memberCode || currentUser?.memberCode}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Full Name</span>
                    <span className="text-base font-extrabold text-slate-900">
                      {memberData?.fullName || currentUser?.name}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Phone Number</span>
                    <span className="text-sm font-bold text-slate-900">
                      {memberData?.phone || currentUser?.phone}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Age & Gender</span>
                    <span className="text-sm font-bold text-slate-900">
                      {memberData?.age || 38} Years • {memberData?.gender || 'Female'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Occupation</span>
                    <span className="text-sm font-bold text-slate-900">
                      {memberData?.occupation || 'Micro-Enterprise'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Residential Address</span>
                    <span className="text-sm font-bold text-slate-900">
                      {memberData?.address || `${settings.village || 'Village'}, ${settings.district || 'District'}`}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 sm:col-span-2">
                    <span className="text-xs text-slate-400 block font-bold uppercase">Emergency Nominee</span>
                    <span className="text-sm font-bold text-slate-900">
                      {memberData?.emergencyContact || 'Nominee on file'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Integrated Firebase Account Settings & Security */}
            <AccountSettingsView />
          </div>
        )}
      </main>

      {/* View Printable Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="px-6 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PiggyBank className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Savings Deposit Receipt</h3>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-center border-b border-dashed border-slate-300 pb-4">
                <div className="font-bold text-slate-900 text-base">Pragathi Mahila Self-Help Group</div>
                <div className="text-xs text-slate-500">Sundaranagar, Bengaluru Rural, Karnataka</div>
                <div className="text-xs font-mono font-bold text-emerald-700 mt-1">
                  Receipt: {selectedReceipt.receiptNo}
                </div>
              </div>

              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Member Name:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.memberName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Deposit Date:</span>
                  <span className="font-medium text-slate-800">{selectedReceipt.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">For Month:</span>
                  <span className="font-semibold text-slate-800">{selectedReceipt.monthYear}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Mode:</span>
                  <span className="font-medium text-slate-800">{selectedReceipt.paymentMode}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                  <span className="font-bold text-slate-700">Amount Paid:</span>
                  <span className="font-extrabold text-emerald-700">₹{selectedReceipt.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Book Appointment Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="px-6 py-4 bg-teal-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-400" />
                <h3 className="font-bold text-base">Book Bank Sakhi Consultation</h3>
              </div>
              <button
                onClick={() => setShowBookingModal(false)}
                className="text-teal-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookAppointmentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Service / Purpose
                </label>
                <select
                  value={appointmentForm.serviceType}
                  onChange={(e) => setAppointmentForm({ ...appointmentForm, serviceType: e.target.value })}
                  className="w-full text-xs sm:text-sm p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Passbook Verification & Stamp">Passbook Verification & Stamp</option>
                  <option value="Micro-Loan Application Review">Micro-Loan Application Review</option>
                  <option value="Canara Bank Account Linkage">Canara Bank Account Linkage</option>
                  <option value="Government Scheme / Subsidy Inquiry">Government Scheme / Subsidy Inquiry</option>
                  <option value="Savings Balance Dispute Resolution">Savings Balance Dispute Resolution</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentForm.date}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })}
                    className="w-full text-xs sm:text-sm p-2.5 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Time Slot
                  </label>
                  <select
                    value={appointmentForm.time}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, time: e.target.value })}
                    className="w-full text-xs sm:text-sm p-2.5 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="02:30 PM">02:30 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Notes / Details
                </label>
                <textarea
                  rows={3}
                  value={appointmentForm.notes}
                  onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
                  className="w-full text-xs sm:text-sm p-2.5 border border-slate-300 rounded-xl"
                  placeholder="Explain what assistance you require..."
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Apply for Loan Request Modal */}
      {showLoanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="px-6 py-4 bg-amber-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HandCoins className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base">Apply for SHG Micro-Loan</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLoanModal(false)}
                className="text-amber-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLoanRequestSubmit} className="p-6 space-y-4">
              <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-bold flex items-center justify-between">
                  <span>{settings.shgName || currentUser?.shgName || 'SHG'} Loan Request</span>
                  <span className="font-mono text-amber-800">
                    {settings.defaultInterestRate || 12}% p.a.
                  </span>
                </div>
                <p className="text-[11px] text-amber-900/80">
                  Submit your application directly to the SHG Admin. Your request will appear as <strong>Pending Admin Approval</strong> until reviewed and sanctioned.
                </p>
              </div>

              {loanFormError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{loanFormError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Loan Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      required
                      min={500}
                      max={500000}
                      step={500}
                      value={loanForm.amount}
                      onChange={(e) => setLoanForm({ ...loanForm, amount: Number(e.target.value) })}
                      className="w-full pl-9 pr-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Repayment Tenure <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={loanForm.repaymentPeriodMonths}
                    onChange={(e) =>
                      setLoanForm({ ...loanForm, repaymentPeriodMonths: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                    <option value={10}>10 Months</option>
                    <option value={12}>12 Months</option>
                    <option value={18}>18 Months</option>
                    <option value={24}>24 Months</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Purpose of Loan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={loanForm.purpose}
                  onChange={(e) => setLoanForm({ ...loanForm, purpose: e.target.value })}
                  placeholder="e.g. Tailoring machine, Dairy cow, Kirana shop stock, Education"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Guarantor / Co-Member Name (Optional)
                </label>
                <input
                  type="text"
                  value={loanForm.guarantorName}
                  onChange={(e) => setLoanForm({ ...loanForm, guarantorName: e.target.value })}
                  placeholder="Enter a fellow SHG member name if available"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Additional Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={loanForm.remarks}
                  onChange={(e) => setLoanForm({ ...loanForm, remarks: e.target.value })}
                  placeholder="Any repayment notes or details for the SHG Admin..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLoanModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loanSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loanSubmitting ? 'Submitting...' : 'Submit Loan Request to Admin'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
