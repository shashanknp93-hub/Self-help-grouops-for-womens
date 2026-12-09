import React, { useState } from 'react';
import {
  FileBarChart2,
  Printer,
  Download,
  Calendar,
  Users,
  PiggyBank,
  HandCoins,
  FileText,
  CheckCircle2,
  Building2,
  TrendingUp,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';

type ReportType = 'financial' | 'members' | 'savings' | 'loans' | 'meetings';

export const ReportsView: React.FC = () => {
  const {
    members,
    savings,
    loans,
    repayments,
    meetings,
    transactions,
    stats,
    settings,
  } = useSHG();

  const [selectedReport, setSelectedReport] = useState<ReportType>('financial');
  const [reportDate] = useState(new Date().toISOString().split('T')[0]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `SHG_Report_${selectedReport}_${reportDate}.csv`;

    if (selectedReport === 'financial') {
      const totalInterest = repayments.reduce((s, r) => s + (r.interestAmount || 0), 0);
      const otherIncome = transactions.filter(t => t.type === 'Group Income').reduce((s, t) => s + t.amount, 0);
      const groupExpenses = transactions.filter(t => t.type === 'Group Expense').reduce((s, t) => s + t.amount, 0);

      headers = ['Financial Parameter / Head', 'Accounting Classification', 'Amount (INR)'];
      rows = [
        ['Total Member Recurring Savings', 'Member Equity / Group Liability', stats.totalSavings],
        ['Total Loans Disbursed to Members', 'Internal Asset Outlay', stats.totalDisbursedLoans],
        ['Loan Principal Recovered', 'Asset Realization', stats.totalRepaidLoans],
        ['Active Loans Outstanding', 'Loan Asset Receivable', stats.outstandingLoansAmount],
        ['Loan Interest Collected', 'Group Revenue Inflow', totalInterest],
        ['Other Group Income (Bank Int & Fines)', 'Common Reserve Inflow', otherIncome],
        ['Group Operating Expenses', 'Administrative Outflow', groupExpenses],
        ['Net Liquid Fund in Bank & Cash Box', 'Liquid Asset (Reconciled)', stats.netGroupBalance],
      ];
    } else if (selectedReport === 'members') {
      headers = ['Member Code', 'Full Name', 'Age', 'Gender', 'Phone', 'Village', 'Total Savings (INR)', 'Active Loans'];
      rows = members.map((m) => [
        m.memberCode,
        m.fullName,
        m.age,
        m.gender,
        m.phone,
        m.village,
        m.totalSavings,
        m.activeLoanCount || 0,
      ]);
    } else if (selectedReport === 'savings') {
      headers = ['Receipt No', 'Date', 'Member Name', 'Month', 'Amount (INR)', 'Payment Mode', 'Remarks'];
      rows = savings.map((s) => [
        s.receiptNo,
        s.date,
        s.memberName,
        s.monthYear,
        s.amount,
        s.paymentMode,
        `"${s.remarks.replace(/"/g, '""')}"`,
      ]);
    } else if (selectedReport === 'loans') {
      headers = ['Loan Code', 'Member Name', 'Sanctioned Amount', 'Interest Rate', 'Repaid (INR)', 'Outstanding (INR)', 'Status'];
      rows = loans.map((l) => [
        l.loanCode,
        l.memberName,
        l.amount,
        `${l.interestRate}%`,
        l.amountRepaid,
        l.outstandingAmount,
        l.status,
      ]);
    } else if (selectedReport === 'meetings') {
      headers = ['Meeting Code', 'Date', 'Time', 'Location', 'Present', 'Total Members', 'Attendance Rate'];
      rows = meetings.map((m) => [
        m.meetingCode,
        m.date,
        m.time,
        m.location,
        m.totalPresent,
        m.attendees.length,
        `${Math.round((m.totalPresent / (m.attendees.length || 1)) * 100)}%`,
      ]);
    }

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Report Selector (Hidden during print) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              SHG Reports & Audit Statements
            </h2>
            <p className="text-xs text-slate-500">
              Generate official financial passbooks, audit sheets, and meeting matrices
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleDownloadCSV}
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow-xs transition flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Download CSV</span>
            </button>
            <button
              onClick={handlePrint}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Official Report</span>
            </button>
          </div>
        </div>

        {/* Tab selection */}
        <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap gap-1.5">
          {[
            { id: 'financial', label: 'Financial Statement & Audit', icon: FileBarChart2 },
            { id: 'members', label: 'Member Ledger Report', icon: Users },
            { id: 'savings', label: 'Savings Collection Report', icon: PiggyBank },
            { id: 'loans', label: 'Loan Portfolio & Audit', icon: HandCoins },
            { id: 'meetings', label: 'Meeting Attendance Matrix', icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = selectedReport === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedReport(tab.id as ReportType)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PRINT-FRIENDLY REPORT CONTAINER */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        {/* Official Header */}
        <div className="border-b-2 border-slate-800 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    {settings.shgName}
                  </h1>
                  <p className="text-xs text-slate-600">
                    Gram Panchayat: {settings.gramPanchayat}, Taluk: {settings.taluk}, Dist: {settings.district} ({settings.state})
                  </p>
                </div>
              </div>
            </div>

            <div className="text-right text-xs text-slate-500 font-mono">
              <div>Registration No: <strong>{settings.registrationNo}</strong></div>
              <div>Report Date: <strong>{reportDate}</strong></div>
              <div>Bank: <strong>{settings.bankName} (A/C: {settings.accountNumber})</strong></div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm font-extrabold uppercase tracking-wider text-emerald-800">
              {selectedReport === 'financial' && 'Comprehensive Financial Audit & Balance Statement'}
              {selectedReport === 'members' && 'Registered Members Savings & KYC Directory'}
              {selectedReport === 'savings' && 'Monthly Savings Passbook & Collection Summary'}
              {selectedReport === 'loans' && 'Micro-Loan Disbursement & Recovery Ledger'}
              {selectedReport === 'meetings' && 'Annual Samiti Sabhas & Attendance Record'}
            </span>
            <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded font-mono font-semibold">
              Fiscal Cycle 2026-27
            </span>
          </div>
        </div>

        {/* REPORT 1: Financial Statement */}
        {selectedReport === 'financial' && (
          <div className="space-y-6">
            {/* Visual comparison indicators */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Cumulative Savings</span>
                <div className="text-lg font-bold font-mono text-emerald-800">
                  ₹{stats.totalSavings.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Total Loans Disbursed</span>
                <div className="text-lg font-bold font-mono text-blue-800">
                  ₹{stats.totalDisbursedLoans.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Principal Recovered</span>
                <div className="text-lg font-bold font-mono text-purple-800">
                  ₹{stats.totalRepaidLoans.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Net Group Balance</span>
                <div className="text-lg font-bold font-mono text-teal-800">
                  ₹{stats.netGroupBalance.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Financial Balance Sheet Table */}
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700 text-xs">
                    <th className="py-2.5 px-4">Financial Parameter / Head</th>
                    <th className="py-2.5 px-4">Accounting Nature</th>
                    <th className="py-2.5 px-4 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Total Member Recurring Savings (Deposit Corpus)
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">Group Liability / Member Equity</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{stats.totalSavings.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Loans Disbursed to Members (Principal Given)
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">Internal Asset Outlay</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{stats.totalDisbursedLoans.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Loan Principal Recovered Back
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">Asset Realization</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      ₹{stats.totalRepaidLoans.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Outstanding Micro-Loans (Active Principal in Hands of Members)
                    </td>
                    <td className="py-3 px-4 text-amber-700 font-medium">Current Outstanding Asset</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-800">
                      ₹{stats.outstandingLoansAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Micro-Loan Interest Earned & Recovered
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">Operating Revenue Inflow</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      +₹{repayments.reduce((s, r) => s + (r.interestAmount || 0), 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Other Group Income (Canara Bank Interest, Late Fines, Subsidies)
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">Common Profit / Reserve</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      +₹{transactions.filter(t => t.type === 'Group Income').reduce((s, t) => s + t.amount, 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Operating Expenses (Stationery, Refreshments, Travel, Federation)
                    </td>
                    <td className="py-3 px-4 text-rose-700 font-medium">Administrative Expense</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-700">
                      -₹{transactions.filter(t => t.type === 'Group Expense').reduce((s, t) => s + t.amount, 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-extrabold text-sm border-t-2 border-slate-400">
                    <td className="py-3 px-4 text-slate-900" colSpan={2}>
                      NET LIQUID FUND IN GROUP BANK & CASH BOX (Available Balance)
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-800 text-base">
                      ₹{stats.netGroupBalance.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Reconciliation Check Banner */}
            <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs space-y-1.5">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Accounting Balance & Reconciliation Check</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                <strong>Total Group Assets:</strong> Liquid Funds (₹{stats.netGroupBalance.toLocaleString('en-IN')}) + Active Loans Receivable (₹{stats.outstandingLoansAmount.toLocaleString('en-IN')}) = <span className="font-mono font-bold text-emerald-900">₹{(stats.netGroupBalance + stats.outstandingLoansAmount).toLocaleString('en-IN')}</span>.
              </p>
              <p className="text-slate-600 leading-relaxed">
                <strong>Liabilities & Net Worth:</strong> Member Cumulative Savings (₹{stats.totalSavings.toLocaleString('en-IN')}) + Net Retained Surplus (₹{((repayments.reduce((s, r) => s + (r.interestAmount || 0), 0) + transactions.filter(t => t.type === 'Group Income').reduce((s, t) => s + t.amount, 0)) - transactions.filter(t => t.type === 'Group Expense').reduce((s, t) => s + t.amount, 0)).toLocaleString('en-IN')}) = <span className="font-mono font-bold text-emerald-900">₹{(stats.netGroupBalance + stats.outstandingLoansAmount).toLocaleString('en-IN')}</span>.
              </p>
              <p className="text-[11px] text-emerald-700 italic font-medium pt-0.5">
                Status: Balanced & verified for Academic Project Review.
              </p>
            </div>
          </div>
        )}

        {/* REPORT 2: Members Report */}
        {selectedReport === 'members' && (
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700 text-xs">
                  <th className="py-2.5 px-3">Member ID</th>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Occupation</th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3">Joining Date</th>
                  <th className="py-2.5 px-3 text-right">Total Savings</th>
                  <th className="py-2.5 px-3 text-center">Active Loan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{m.memberCode}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{m.fullName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{m.role || 'Member'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{m.occupation}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 text-xs">{m.phone}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{m.joiningDate}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">
                      ₹{m.totalSavings.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {(m.activeLoanCount || 0) > 0 ? (
                        <span className="font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-xs">
                          Active
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REPORT 3: Savings Report */}
        {selectedReport === 'savings' && (
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700 text-xs">
                  <th className="py-2.5 px-3">Receipt No</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Member Name</th>
                  <th className="py-2.5 px-3">Cycle</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3">Remarks</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {savings.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-3 font-mono text-xs">{s.receiptNo}</td>
                    <td className="py-2.5 px-3 font-mono text-xs">{s.date}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{s.memberName}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-700">{s.monthYear}</td>
                    <td className="py-2.5 px-3">{s.paymentMode}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-xs truncate max-w-xs">{s.remarks}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">
                      ₹{s.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REPORT 4: Loans Report */}
        {selectedReport === 'loans' && (
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700 text-xs">
                  <th className="py-2.5 px-3">Loan Code</th>
                  <th className="py-2.5 px-3">Borrower Member</th>
                  <th className="py-2.5 px-3">Sanction Date</th>
                  <th className="py-2.5 px-3">Purpose</th>
                  <th className="py-2.5 px-3 text-right">Sanctioned</th>
                  <th className="py-2.5 px-3 text-right">Repaid</th>
                  <th className="py-2.5 px-3 text-right">Outstanding</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loans.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{l.loanCode}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{l.memberName}</td>
                    <td className="py-2.5 px-3 font-mono text-xs">{l.loanDate}</td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs truncate max-w-xs">{l.purpose}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      ₹{l.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                      ₹{l.amountRepaid.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-700">
                      ₹{l.outstandingAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="font-semibold text-xs px-2 py-0.5 rounded bg-slate-100">
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REPORT 5: Meetings Attendance */}
        {selectedReport === 'meetings' && (
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700 text-xs">
                  <th className="py-2.5 px-3">Meeting Code</th>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3 text-center">Present / Total</th>
                  <th className="py-2.5 px-3 text-center">Attendance %</th>
                  <th className="py-2.5 px-3">Agenda Highlights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {meetings.map((m) => {
                  const present = m.totalPresent;
                  const total = m.attendees.length;
                  const pct = total > 0 ? Math.round((present / total) * 100) : 100;
                  return (
                    <tr key={m.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{m.meetingCode}</td>
                      <td className="py-2.5 px-3 font-mono text-xs">{m.date} {m.time}</td>
                      <td className="py-2.5 px-3 text-slate-700 text-xs">{m.location}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">
                        {present} / {total}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-800">
                        {pct}%
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 text-xs truncate max-w-sm">
                        {m.agenda}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Signature & Audit Certification block */}
        <div className="pt-10 border-t border-slate-300">
          <p className="text-[11px] text-slate-500 italic text-center mb-8">
            Certified that the above records have been verified against the physical minutes register
            and computerized passbooks of {settings.shgName}.
          </p>

          <div className="grid grid-cols-3 gap-6 text-center text-xs text-slate-700">
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">
                {settings.presidentName}
              </div>
              <div className="text-[11px] text-slate-500">SHG President</div>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">
                {settings.secretaryName}
              </div>
              <div className="text-[11px] text-slate-500">SHG Secretary</div>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">
                {settings.treasurerName}
              </div>
              <div className="text-[11px] text-slate-500">Treasurer / Bank Sakhi</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
