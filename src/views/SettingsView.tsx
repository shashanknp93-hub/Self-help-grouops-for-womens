import React, { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Save,
  Landmark,
  Shield,
  Download,
  Cloud,
  CloudUpload,
  CheckCircle2,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { SHGSettings } from '../types';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    hasPermission,
    members,
    savings,
    loans,
    meetings,
    transactions,
    cloudBackupAccount,
    cloudSyncStatus,
    lastSyncedAt,
    connectCloudBackup,
    disconnectCloudBackup,
    syncCloudBackupNow,
  } = useSHG();

  const canManageSettings = hasPermission('manage_shg_settings');
  const [form, setForm] = useState<SHGSettings>({ ...settings });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSettings) return;
    setIsSaving(true);
    try {
      await updateSettings(form);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportBackup = () => {
    const backupData = {
      exportedAt: new Date().toISOString(),
      settings: form,
      members,
      savings,
      loans,
      meetings,
      transactions,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `SHG_Backup_${form.village}_${new Date().toISOString().split('T')[0]}.json`);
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
            SHG Configuration & Office Bearers
          </h2>
          <p className="text-xs text-slate-500">
            Update Self-Help Group registration details, village jurisdiction, and bank accounts
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportBackup}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Permanent Cloud Backup Card */}
      <div className="bg-white rounded-2xl p-5 border border-emerald-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm text-slate-900">
                Permanent Cloud Backup (Accounts &amp; Financial Ledgers)
              </h3>
              {cloudBackupAccount ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Connected</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  <span>Not Connected</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
              {cloudBackupAccount ? (
                <>
                  Auto-syncing your Admin &amp; Member logins, savings, loans, and repayments to private Firestore cloud storage under <strong>{cloudBackupAccount.email}</strong>.
                  {lastSyncedAt && (
                    <span className="text-slate-500">
                      {' '}
                      Last synced: {new Date(lastSyncedAt).toLocaleString('en-IN')}.
                    </span>
                  )}
                </>
              ) : (
                'Link your Google account once so your Admin & Member credentials and all SHG records are automatically saved to permanent Firestore cloud storage and restored seamlessly if the server restarts.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {cloudBackupAccount ? (
            <>
              <button
                type="button"
                disabled={cloudSyncStatus === 'syncing'}
                onClick={() => void syncCloudBackupNow(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>{cloudSyncStatus === 'syncing' ? 'Syncing...' : 'Sync Now'}</span>
              </button>
              <button
                type="button"
                onClick={() => void disconnectCloudBackup()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void connectCloudBackup()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Connect Google Cloud Backup</span>
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: SHG Information */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Self-Help Group (SHG) Organization Details
              </h3>
              <p className="text-xs text-slate-400">
                Official records registered under National Rural Livelihoods Mission (NRLM)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                SHG Name / Bachat Gat Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.shgName}
                onChange={(e) => setForm({ ...form, shgName: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Registration / NRLM Code
              </label>
              <input
                type="text"
                value={form.registrationNo}
                onChange={(e) => setForm({ ...form, registrationNo: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Formation Date
              </label>
              <input
                type="date"
                value={form.formationDate}
                onChange={(e) => setForm({ ...form, formationDate: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Village / Habitation <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Gram Panchayat
              </label>
              <input
                type="text"
                value={form.gramPanchayat}
                onChange={(e) => setForm({ ...form, gramPanchayat: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Taluk / Block
              </label>
              <input
                type="text"
                value={form.taluk}
                onChange={(e) => setForm({ ...form, taluk: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                District <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                State
              </label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Pincode
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Official Contact Phone
              </label>
              <input
                type="tel"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Bank Linkage Details */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Landmark className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Bank Linkage Account Details
              </h3>
              <p className="text-xs text-slate-400">
                Official savings account where group deposits are safely parked
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Bank Name
              </label>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Branch Name
              </label>
              <input
                type="text"
                value={form.bankBranch}
                onChange={(e) => setForm({ ...form, bankBranch: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Account Number
              </label>
              <input
                type="text"
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                IFSC Code
              </label>
              <input
                type="text"
                value={form.ifscCode}
                onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: Admin & Office Bearers */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User className="w-5 h-5 text-purple-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Current Office Bearers & Admin Profile
              </h3>
              <p className="text-xs text-slate-400">
                President, Secretary, and Treasurer elected by SHG resolution
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                President Name
              </label>
              <input
                type="text"
                value={form.presidentName}
                onChange={(e) => setForm({ ...form, presidentName: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Secretary Name
              </label>
              <input
                type="text"
                value={form.secretaryName}
                onChange={(e) => setForm({ ...form, secretaryName: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Treasurer Name
              </label>
              <input
                type="text"
                value={form.treasurerName}
                onChange={(e) => setForm({ ...form, treasurerName: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Policy & Financial Rules */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Shield className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Default Financial Parameters
              </h3>
              <p className="text-xs text-slate-400">
                Preset parameters applied to savings deposits and micro-loan sanctions
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Default Monthly Savings Contribution (₹)
              </label>
              <input
                type="number"
                min="50"
                step="50"
                value={form.defaultMonthlySavings}
                onChange={(e) => setForm({ ...form, defaultMonthlySavings: Number(e.target.value) })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Standard Loan Interest Rate (% per annum)
              </label>
              <input
                type="number"
                min="0"
                max="36"
                step="0.25"
                value={form.defaultInterestRate}
                onChange={(e) => setForm({ ...form, defaultInterestRate: Number(e.target.value) })}
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Applies automatically to <strong>new &amp; future loans only</strong>. Existing loans retain their original contracted interest rates and historical calculations.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-emerald-900">
            <div className="font-bold text-emerald-950 mb-0.5">
              Automatic Annual Simple Interest Method
            </div>
            <p className="text-emerald-800 font-mono text-[11px]">
              Interest = (Outstanding Principal × Annual Rate × Days) / (100 × 365 or 366 in leap years)
            </p>
            <p className="text-[11px] text-emerald-700 mt-1">
              Calculated proportionately on the remaining outstanding principal from disbursal or last interest calculation date, preventing duplicate interest on settled periods.
            </p>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-end pt-2">
          {canManageSettings && (
            <button
              type="submit"
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 active:scale-95 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving Settings...' : 'Save All Settings'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
