import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { PaymentMode, Transaction, TransactionType } from '../types';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    members,
    addTransaction,
    stats,
    settings,
    hasPermission,
  } = useSHG();

  const canManageTransactions = hasPermission('manage_transactions');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const initialForm = {
    type: 'Group Expense' as TransactionType,
    category: 'Meeting & Refreshments',
    memberId: '',
    amount: 350,
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash' as PaymentMode,
    description: '',
  };
  const [formData, setFormData] = useState(initialForm);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTransactions || formData.amount <= 0) return;

    const selectedMember = members.find((m) => m.id === formData.memberId);

    setIsSubmitting(true);
    try {
      await addTransaction({
        type: formData.type,
        category: formData.category,
        memberId: formData.memberId || undefined,
        memberName: selectedMember ? selectedMember.fullName : undefined,
        amount: Number(formData.amount),
        date: formData.date,
        paymentMethod: formData.paymentMethod,
        description: formData.description || `${formData.type} - ${formData.category}`,
      });

      setShowAddModal(false);
      setFormData(initialForm);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.transactionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.memberName && t.memberName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType =
      typeFilter === 'All' || t.type === typeFilter;

    const matchesMember =
      memberFilter === 'All' || t.memberId === memberFilter;

    return matchesSearch && matchesType && matchesMember;
  });

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Transaction No', 'Date', 'Type', 'Category', 'Member', 'Amount (INR)', 'Payment Mode', 'Flow', 'Description'];
    const rows = filteredTransactions.map((t) => [
      t.transactionNo,
      t.date,
      t.type,
      t.category,
      t.memberName || 'General SHG Fund',
      t.amount,
      t.paymentMethod,
      t.isCredit ? 'INFLOW (+)' : 'OUTFLOW (-)',
      `"${t.description.replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SHG_CashBook_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Cash Book & Financial Transactions
          </h2>
          <p className="text-xs text-slate-500">
            Single-entry transparent ledger of all group bank & cash movements
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportCSV}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow-xs transition flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>

          {canManageTransactions && (
            <button
              onClick={() => setShowAddModal(true)}
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Record Entry</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Inflows */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Inflows / Income
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
            +₹{stats.totalGroupIncome.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Savings, loan repayments, bank interest
          </p>
        </div>

        {/* Total Outflows */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Outflows / Expenses
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-rose-700 font-mono">
            -₹{stats.totalGroupExpenses.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Loan disbursals, stationery, meetings
          </p>
        </div>

        {/* Net Fund Balance */}
        <div className="bg-gradient-to-br from-emerald-800 to-teal-900 rounded-2xl p-5 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
              Net Group Balance
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-700/60 text-emerald-200 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-white font-mono">
            ₹{stats.netGroupBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-emerald-200/90 mt-1">
            Reconciled bank & cash box balance
          </p>
        </div>
      </div>

      {/* Transactions Table & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search txn ID, member, or description..."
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
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Types</option>
              <option value="Savings Deposit">Savings Deposit</option>
              <option value="Loan Repayment">Loan Repayment</option>
              <option value="Loan Disbursal">Loan Disbursal</option>
              <option value="Group Income">Group Income</option>
              <option value="Group Expense">Group Expense</option>
            </select>

            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500 max-w-[160px] truncate"
            >
              <option value="All">All Members</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Txn ID & Date</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Member / Party</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-3 text-center">Mode</th>
                <th className="py-3 px-4 text-right">Inflow / Outflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.isCredit;
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono text-xs">
                      <div className="font-bold text-slate-900">{tx.transactionNo}</div>
                      <div className="text-slate-400 text-[11px]">{tx.date}</div>
                    </td>

                    <td className="py-3.5 px-3">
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
                          <ArrowDownLeft className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3 text-rose-600 shrink-0" />
                        )}
                        <span>{tx.type}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-slate-600 text-xs">
                      {tx.category}
                    </td>

                    <td className="py-3.5 px-3 font-semibold text-slate-800 text-xs">
                      {tx.memberName || 'General SHG Account'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 text-xs max-w-xs truncate">
                      {tx.description}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                        {tx.paymentMethod}
                      </span>
                    </td>

                    <td
                      className={`py-3.5 px-4 text-right font-mono font-bold text-sm ${
                        isCredit ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD TRANSACTION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Record Cash Book Transaction</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Transaction Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => {
                      const newType = e.target.value as TransactionType;
                      setFormData({
                        ...formData,
                        type: newType,
                        category:
                          newType === 'Group Expense'
                            ? 'Meeting Refreshments'
                            : newType === 'Group Income'
                            ? 'Bank Interest'
                            : 'Other',
                      });
                    }}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Group Expense">Group Expense (Outflow)</option>
                    <option value="Group Income">Group Income (Inflow)</option>
                    <option value="Savings Deposit">Savings Deposit (Inflow)</option>
                    <option value="Loan Repayment">Loan Repayment (Inflow)</option>
                    <option value="Loan Disbursal">Loan Disbursal (Outflow)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. Stationery, Tea/Snacks, Bank Interest"
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Associated Member (Optional)
                </label>
                <select
                  value={formData.memberId}
                  onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="">-- General Group Account / No Specific Member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Cash', 'UPI', 'Bank Transfer', 'Cheque'] as PaymentMode[]).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setFormData({ ...formData, paymentMethod: mode })}
                      className={`py-1.5 px-2 text-xs font-bold rounded-lg border transition ${
                        formData.paymentMethod === mode
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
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
                  Description / Narration
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Purchased 2 new member attendance registers from market"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  Save Cash Book Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
