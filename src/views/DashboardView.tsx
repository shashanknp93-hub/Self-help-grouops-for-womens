import React, { useState } from 'react';
import {
  Users,
  PiggyBank,
  HandCoins,
  Receipt,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Clock,
  MapPin,
  TrendingUp,
  UserPlus,
  PlusCircle,
  FileCheck2,
  CalendarPlus,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  Database,
  X,
  Edit2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { TabType } from '../components/Sidebar';
import { AppointmentBooking } from '../types';

interface DashboardViewProps {
  setActiveTab: (tab: TabType) => void;
  onOpenQuickModal: (type: 'member' | 'savings' | 'loan' | 'meeting') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActiveTab,
  onOpenQuickModal,
}) => {
  const {
    stats,
    members,
    loans,
    transactions,
    meetings,
    appointments,
    settings,
    bookAppointment,
    updateAppointment,
    cancelAppointment,
    refreshAppointments,
    showToast,
  } = useSHG();

  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentBooking | null>(null);
  const [isSavingAppointment, setIsSavingAppointment] = useState(false);
  const [isSyncingAppointments, setIsSyncingAppointments] = useState(false);
  const initialAppointmentForm = {
    name: '',
    phone: '',
    email: '',
    memberCode: '',
    date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    time: '11:00 AM',
    serviceType: 'Micro-Loan Counseling & Application Review',
    notes: '',
  };
  const [appointmentForm, setAppointmentForm] = useState(initialAppointmentForm);

  const handleAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAppointment(true);
    try {
      await bookAppointment(appointmentForm);
      setShowAppointmentModal(false);
      setAppointmentForm(initialAppointmentForm);
    } finally {
      setIsSavingAppointment(false);
    }
  };

  const handleEditAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;
    setIsSavingAppointment(true);
    try {
      await updateAppointment(editingAppointment.id, {
        name: editingAppointment.name,
        phone: editingAppointment.phone,
        email: editingAppointment.email,
        memberCode: editingAppointment.memberCode,
        date: editingAppointment.date,
        time: editingAppointment.time,
        serviceType: editingAppointment.serviceType,
        notes: editingAppointment.notes,
        status: editingAppointment.status,
      });
      setEditingAppointment(null);
    } finally {
      setIsSavingAppointment(false);
    }
  };

  const handleSyncDashboardBookings = async () => {
    setIsSyncingAppointments(true);
    try {
      await refreshAppointments();
      showToast('Bookings refreshed from Supabase database.', 'info', 'Synced');
    } finally {
      setIsSyncingAppointments(false);
    }
  };

  const handleSelectMemberForAppointment = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    if (member) {
      setAppointmentForm({
        ...appointmentForm,
        name: member.fullName,
        phone: member.phone,
        email: `${member.fullName.toLowerCase().replace(/[^a-z]/g, '')}.shg@pragathi.org`,
        memberCode: member.memberCode,
      });
    }
  };

  // Monthly savings trend data
  const monthlySavingsTrend = [
    { month: 'May', amount: 6000 },
    { month: 'Jun', amount: 6500 },
    { month: 'Jul', amount: 7000 },
    { month: 'Aug', amount: 7500 },
    { month: 'Sep', amount: 8000 },
    { month: 'Oct', amount: stats.currentMonthSavings || 3500 },
  ];
  const maxSavings = Math.max(...monthlySavingsTrend.map((m) => m.amount), 9000);

  // Loan breakdown
  const activeLoans = loans.filter((l) => l.status === 'Active');
  const completedLoans = loans.filter((l) => l.status === 'Completed');
  const pendingLoans = loans.filter((l) => l.status === 'Pending');

  // Next upcoming meeting
  const upcomingMeeting = stats.upcomingMeeting;

  // Recent transactions (last 6)
  const recentTransactions = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-950 rounded-2xl p-5 sm:p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="bg-emerald-500/30 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-emerald-400/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Verified Gramin SHG
              </span>
              <span className="bg-amber-400/20 text-amber-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-amber-300/30">
                Academic Demo Prototype • Sample Data
              </span>
              <span className="text-xs text-emerald-300">
                Reg: {settings.registrationNo}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Namaste! {settings.shgName}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl">
              Empowering {stats.totalMembers} rural women micro-entrepreneurs in{' '}
              {settings.village}, {settings.district} ({settings.state}). All records are digitally
              verified.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenQuickModal('savings')}
              className="bg-white text-emerald-950 hover:bg-emerald-50 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition active:scale-95 flex items-center gap-1.5"
            >
              <PiggyBank className="w-4 h-4 text-emerald-700" />
              <span>Record Savings</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('loan')}
              className="bg-emerald-700/80 hover:bg-emerald-700 text-white border border-emerald-500/50 px-3.5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition active:scale-95 flex items-center gap-1.5"
            >
              <HandCoins className="w-4 h-4" />
              <span>Issue Loan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Primary Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Members */}
        <div
          onClick={() => setActiveTab('members')}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Members
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">
              {stats.totalMembers}
            </span>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              100% Active
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Registered village members
          </p>
        </div>

        {/* Total Group Savings */}
        <div
          onClick={() => setActiveTab('savings')}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Savings
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition">
              <PiggyBank className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
              ₹{stats.totalSavings.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Cumulative pooled group corpus
          </p>
        </div>

        {/* Active Loans */}
        <div
          onClick={() => setActiveTab('loans')}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Active Loans
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition">
              <HandCoins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">
              {stats.activeLoansCount}
            </span>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              {completedLoans.length} Cleared
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Productive micro-enterprises
          </p>
        </div>

        {/* Outstanding Loan Amount */}
        <div
          onClick={() => setActiveTab('loans')}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Outstanding Amount
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-purple-700 font-mono">
              ₹{stats.outstandingLoansAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Principal remaining in circulation
          </p>
        </div>
      </div>

      {/* Quick Action Shortcuts Banner */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Quick Administrative Actions
          </span>
          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Database className="w-3 h-3 text-indigo-600" />
            Supabase Backend Connected
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <button
            onClick={() => onOpenQuickModal('member')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs text-left transition group"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Add Member</div>
              <div className="text-[10px] text-slate-400">Enrol new woman</div>
            </div>
          </button>

          <button
            onClick={() => onOpenQuickModal('savings')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-xs text-left transition group"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <PiggyBank className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Record Savings</div>
              <div className="text-[10px] text-slate-400">Monthly deposit</div>
            </div>
          </button>

          <button
            onClick={() => onOpenQuickModal('loan')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-amber-300 hover:shadow-xs text-left transition group"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <HandCoins className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Add Loan</div>
              <div className="text-[10px] text-slate-400">Micro-credit sanction</div>
            </div>
          </button>

          <button
            onClick={() => onOpenQuickModal('meeting')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 hover:border-purple-300 hover:shadow-xs text-left transition group"
          >
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <CalendarPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Schedule Meeting</div>
              <div className="text-[10px] text-slate-400">Plan monthly sabha</div>
            </div>
          </button>

          <button
            onClick={() => setShowAppointmentModal(true)}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 hover:shadow-xs text-left transition group col-span-2 sm:col-span-1"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Book Appointment</div>
              <div className="text-[10px] text-indigo-600 font-medium">Saves to Supabase</div>
            </div>
          </button>
        </div>
      </div>

      {/* Main Charts & Highlights Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Savings Collection Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800">
                Monthly Savings Collection
              </h3>
              <p className="text-xs text-slate-400">
                Monthly recurring deposit inflow across all members (₹)
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              Avg ₹7,200/mo
            </span>
          </div>

          {/* Pure Responsive SVG Chart */}
          <div className="h-56 w-full flex items-end gap-3 sm:gap-6 pt-6 pb-2 px-2 border-b border-slate-100">
            {monthlySavingsTrend.map((item, idx) => {
              const heightPercent = Math.round((item.amount / maxSavings) * 100);
              const isCurrent = idx === monthlySavingsTrend.length - 1;
              return (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded shadow-xs mb-1">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-100 rounded-t-xl relative overflow-hidden flex flex-col justify-end" style={{ height: '100%' }}>
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        isCurrent
                          ? 'bg-gradient-to-t from-teal-600 to-emerald-400 shadow-md'
                          : 'bg-gradient-to-t from-emerald-600 to-teal-500'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 group-hover:text-emerald-700">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 pt-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-emerald-600"></span>
              <span>Collected Monthly Inflow</span>
            </div>
            <button
              onClick={() => setActiveTab('savings')}
              className="text-emerald-700 hover:text-emerald-900 font-bold flex items-center gap-1"
            >
              <span>View Savings Ledger</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Loan Portfolio Status & Next Meeting Box */}
        <div className="space-y-6 flex flex-col justify-between">
          {/* Loan Status Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-slate-800">
                Loan Portfolio Status
              </h3>
              <button
                onClick={() => setActiveTab('loans')}
                className="text-xs text-emerald-700 font-semibold hover:underline"
              >
                View all
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    Active Loans ({activeLoans.length})
                  </span>
                  <span className="font-bold text-slate-800">
                    ₹{stats.outstandingLoansAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2.5 rounded-full"
                    style={{
                      width: `${Math.round(
                        (stats.outstandingLoansAmount /
                          (stats.totalDisbursedLoans || 1)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    Fully Repaid ({completedLoans.length})
                  </span>
                  <span className="font-bold text-slate-800">
                    ₹{stats.totalRepaidLoans.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-blue-500 h-2.5 rounded-full"
                    style={{
                      width: `${Math.round(
                        (stats.totalRepaidLoans /
                          (stats.totalDisbursedLoans || 1)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    Under Review ({pendingLoans.length})
                  </span>
                  <span className="font-bold text-slate-800">1 Application</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-amber-400 h-2.5 rounded-full w-1/4" />
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Repayment Recovery Rate:</span>
              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                98.4% On-Time
              </span>
            </div>
          </div>

          {/* Upcoming Meeting Alert Box */}
          <div className="bg-gradient-to-br from-purple-900 to-indigo-950 text-white rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200 bg-purple-800/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Upcoming Meeting
              </span>
              <span className="text-xs text-purple-300 font-mono">
                {upcomingMeeting?.meetingCode || 'MTG-OCT-01'}
              </span>
            </div>

            {upcomingMeeting ? (
              <div>
                <h4 className="font-bold text-base text-white mt-1">
                  Monthly Samiti Sabha
                </h4>
                <div className="mt-2 space-y-1.5 text-xs text-purple-200">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>{upcomingMeeting.date}</span>
                    <Clock className="w-3.5 h-3.5 text-purple-400 shrink-0 ml-2" />
                    <span>{upcomingMeeting.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">{upcomingMeeting.location}</span>
                  </div>
                </div>

                <div className="mt-3.5 pt-3 border-t border-purple-800/60 flex items-center justify-between">
                  <button
                    onClick={() => setActiveTab('meetings')}
                    className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <span>Open Attendance & Minutes</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-purple-300 py-3">
                No meetings currently scheduled.
                <button
                  onClick={() => onOpenQuickModal('meeting')}
                  className="mt-2 block font-bold text-white underline"
                >
                  Schedule Next Meeting
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-400">
              Latest savings collections, loan recoveries, and group expenses
            </p>
          </div>
          <button
            onClick={() => setActiveTab('transactions')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
          >
            <span>View Full Cash Book</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Member / Party</th>
                <th className="py-2.5 px-3">Payment Mode</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => {
                const isCredit = tx.isCredit;
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-3 font-mono text-slate-600 text-xs">
                      {tx.date}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          tx.type === 'Savings Deposit'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : tx.type === 'Loan Repayment'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : tx.type === 'Loan Disbursal'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : tx.type === 'Group Income'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3 text-rose-600" />
                        )}
                        <span>{tx.type}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {tx.memberName || 'General SHG Fund'}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-xs">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                        {tx.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-xs truncate max-w-xs">
                      {tx.description}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-bold text-sm ${
                        isCredit ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₹
                      {tx.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Appointment Bookings Admin Panel Section on Dashboard */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <span>Appointment Bookings Admin Panel</span>
                <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                  Supabase Connected
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                View, manage, edit, reschedule, or cancel member appointments directly from the dashboard
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSyncDashboardBookings}
              disabled={isSyncingAppointments}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${isSyncingAppointments ? 'animate-spin' : ''}`} />
              <span>{isSyncingAppointments ? 'Syncing...' : 'Sync DB'}</span>
            </button>

            <button
              onClick={() => setShowAppointmentModal(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Booking</span>
            </button>

            <button
              onClick={() => setActiveTab('appointments')}
              className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 ml-1"
            >
              <span>Open Full Admin Panel</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-2.5 px-3">Date & Time</th>
                <th className="py-2.5 px-3">Member / Visitor</th>
                <th className="py-2.5 px-3">Phone & Email</th>
                <th className="py-2.5 px-3">Consultation Type</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Manage Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <tr
                  key={apt.id}
                  className={`hover:bg-slate-50/80 transition ${
                    apt.status === 'Cancelled' ? 'opacity-60 bg-slate-50/40' : ''
                  }`}
                >
                  <td className="py-3 px-3 font-mono text-xs whitespace-nowrap">
                    <div className="font-bold text-slate-800">{apt.date}</div>
                    <div className="text-indigo-600 font-semibold">{apt.time}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-800">{apt.name}</div>
                    {apt.memberCode && (
                      <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
                        {apt.memberCode}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    <div>{apt.phone}</div>
                    <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                      {apt.email}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-800 text-xs">
                      {apt.serviceType}
                    </div>
                    {apt.notes && (
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">
                        {apt.notes}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        apt.status === 'Confirmed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : apt.status === 'Pending'
                          ? 'bg-amber-100 text-amber-800'
                          : apt.status === 'Completed'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {apt.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setEditingAppointment({ ...apt })}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      {apt.status !== 'Cancelled' && (
                        <button
                          onClick={() => cancelAppointment(apt.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT APPOINTMENT MODAL ON DASHBOARD */}
      {editingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-base">Edit / Manage Appointment</h3>
                  <p className="text-[11px] text-indigo-300">
                    Updates sync with Supabase Database
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingAppointment(null)}
                className="text-indigo-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditAppointmentSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingAppointment.name}
                    onChange={(e) =>
                      setEditingAppointment({ ...editingAppointment, name: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={editingAppointment.phone}
                    onChange={(e) =>
                      setEditingAppointment({ ...editingAppointment, phone: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editingAppointment.email}
                    onChange={(e) =>
                      setEditingAppointment({ ...editingAppointment, email: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editingAppointment.status}
                    onChange={(e) =>
                      setEditingAppointment({
                        ...editingAppointment,
                        status: e.target.value as AppointmentBooking['status'],
                      })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Appointment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editingAppointment.date}
                    onChange={(e) =>
                      setEditingAppointment({ ...editingAppointment, date: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Time Slot <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editingAppointment.time}
                    onChange={(e) =>
                      setEditingAppointment({ ...editingAppointment, time: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:00 PM">03:00 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                    <option value="04:30 PM">04:30 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Consultation / Service Type <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editingAppointment.serviceType}
                  onChange={(e) =>
                    setEditingAppointment({ ...editingAppointment, serviceType: e.target.value })
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={editingAppointment.notes}
                  onChange={(e) =>
                    setEditingAppointment({ ...editingAppointment, notes: e.target.value })
                  }
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAppointment(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAppointment}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  {isSavingAppointment ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* APPOINTMENT BOOKING MODAL (CONNECTED TO SUPABASE) */}
      {showAppointmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-base">Book SHG Consultation Appointment</h3>
                  <p className="text-[11px] text-indigo-300">
                    Automatically saved to Supabase Database (Project: dwxsrhdosxhszvtsarkx)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAppointmentModal(false)}
                className="text-indigo-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAppointmentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Quick Fill from Registered SHG Member (Optional)
                </label>
                <select
                  onChange={(e) => handleSelectMemberForAppointment(e.target.value)}
                  defaultValue=""
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Select Member or Enter Manually Below --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode}) - {m.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Radhamma K."
                    value={appointmentForm.name}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, name: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98450 12345"
                    value={appointmentForm.phone}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, phone: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="member@pragathi.org"
                    value={appointmentForm.email}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, email: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Member ID Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SHG-001"
                    value={appointmentForm.memberCode}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, memberCode: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Appointment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentForm.date}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Preferred Time <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={appointmentForm.time}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, time: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                    <option value="04:30 PM">04:30 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Consultation / Service Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={appointmentForm.serviceType}
                  onChange={(e) => setAppointmentForm({ ...appointmentForm, serviceType: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Micro-Loan Counseling & Application Review">
                    Micro-Loan Counseling & Application Review
                  </option>
                  <option value="Bank Sakhi Passbook & KYC Verification">
                    Bank Sakhi Passbook & KYC Verification
                  </option>
                  <option value="New Member Enrolment & SHG Orientation">
                    New Member Enrolment & SHG Orientation
                  </option>
                  <option value="NRLM Sanjeevini Enterprise Subsidy Guidance">
                    NRLM Sanjeevini Enterprise Subsidy Guidance
                  </option>
                  <option value="Loan Repayment Restructuring Consultation">
                    Loan Repayment Restructuring Consultation
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Notes / Purpose Details
                </label>
                <textarea
                  rows={2}
                  placeholder="Any documents being brought or specific questions..."
                  value={appointmentForm.notes}
                  onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAppointmentModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAppointment}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center gap-1.5"
                >
                  <Database className="w-4 h-4" />
                  <span>{isSavingAppointment ? 'Saving to Supabase...' : 'Confirm & Save to Supabase'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
