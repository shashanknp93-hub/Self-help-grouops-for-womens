import React from 'react';
import {
  ShieldCheck,
  UserCheck,
  Building2,
  ArrowRight,
  Lock,
  Award,
  CheckCircle2,
  PlusCircle,
  Sparkles,
  CloudDownload,
  RefreshCw,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';

interface LoginSelectionViewProps {
  onSelectAdmin: () => void;
  onSelectMember: () => void;
  onSelectSetup: () => void;
}

export const LoginSelectionView: React.FC<LoginSelectionViewProps> = ({
  onSelectAdmin,
  onSelectMember,
  onSelectSetup,
}) => {
  const { hasAnyShg, cloudSyncStatus, restoreFromCloudBackup } = useSHG();
  const isRestoring = cloudSyncStatus === 'restoring';

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-teal-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 max-w-5xl mx-auto w-full text-center pt-2 pb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-200 text-emerald-950 shadow-2xl shadow-emerald-950/80 mb-3 ring-4 ring-emerald-500/20">
          <Building2 className="w-9 h-9 stroke-[2.2]" />
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          Digital Record-Keeping System
        </h1>
        <p className="text-sm sm:text-base text-emerald-200/90 font-medium mt-1">
          Self-Help Groups (SHGs) • e-Samriddhi Multi-SHG Platform
        </p>

        <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tenant-Isolated Cloud Security & Role-Based Access</span>
          </span>
        </div>

        <p className="max-w-2xl mx-auto text-xs sm:text-sm text-slate-300/80 mt-3">
          Select your registered portal below to sign in with your individual account credentials. Administrators and SHG members access strictly isolated views governed by your SHG Super Admin.
        </p>
      </header>

      {/* Portal Selection Cards */}
      <main className="relative z-10 max-w-4xl mx-auto w-full py-4 space-y-6">
        {hasAnyShg === false && (
          <div className="bg-amber-400/15 border-2 border-amber-300/60 backdrop-blur-md rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white shadow-xl">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-4 h-4" />
                <span>
                  {isRestoring ? 'Restoring Your Cloud Backup...' : 'Setup or Restore Required'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-amber-50/95 leading-relaxed">
                No SHG accounts are currently loaded on this server. If you previously connected Google Cloud Backup, click <strong>Restore Cloud Backup</strong> — otherwise initialize a new SHG to create your <strong>Super Admin username &amp; password</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => void restoreFromCloudBackup()}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm transition shadow-md disabled:opacity-60 cursor-pointer"
              >
                {isRestoring ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudDownload className="w-4 h-4 text-emerald-300" />
                )}
                <span>{isRestoring ? 'Restoring...' : 'Restore Cloud Backup'}</span>
              </button>
              <button
                type="button"
                onClick={onSelectSetup}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow-lg cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Initialize New SHG</span>
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {/* 1. Admin Login Card */}
          <div className="group relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/20 hover:border-emerald-400/60 transition-all duration-300 flex flex-col justify-between hover:shadow-emerald-900/30 hover:-translate-y-1">
            <div className="absolute top-5 right-5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                Executive Portal
              </span>
            </div>

            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-lg shadow-emerald-700/30 mb-5 group-hover:scale-105 transition">
                <ShieldCheck className="w-7 h-7" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                Admin & Office Bearer Login
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                For the authorized <strong>Super Admin (President)</strong>, <strong>Secretary</strong>, <strong>Treasurer</strong>, and <strong>Bank Sakhi</strong> to administer their assigned SHG group finances, loans, and member records.
              </p>

              <div className="space-y-2 mb-6 text-xs text-slate-700 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Hierarchical Super Admin & role-based permissions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Micro-loan sanctioning, savings deposits & cashbook audit</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Monthly meeting registers & appointment administration</span>
                </div>
              </div>
            </div>

            <button
              onClick={onSelectAdmin}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/30 group-hover:shadow-emerald-600/40 transition active:scale-[0.98] cursor-pointer"
            >
              <span>Admin / Executive Sign In</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </button>
          </div>

          {/* 2. SHG Member Login Card */}
          <div className="group relative bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/20 hover:border-teal-400/60 transition-all duration-300 flex flex-col justify-between hover:shadow-teal-900/30 hover:-translate-y-1">
            <div className="absolute top-5 right-5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-200">
                <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                Member Passbook
              </span>
            </div>

            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-lg shadow-teal-700/30 mb-5 group-hover:scale-105 transition">
                <UserCheck className="w-7 h-7" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                SHG Member Login
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                For individual <strong>SHG Members</strong> provisioned by their Group Super Admin to securely view their own savings passbook, active loan balances, and personal receipts.
              </p>

              <div className="space-y-2 mb-6 text-xs text-slate-700 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Personal digital savings passbook & deposit receipts</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Personal loan ledger, installments & remaining balance</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Meeting attendance history, appointments & password settings</span>
                </div>
              </div>
            </div>

            <button
              onClick={onSelectMember}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold rounded-2xl shadow-lg shadow-teal-600/30 group-hover:shadow-teal-600/40 transition active:scale-[0.98] cursor-pointer"
            >
              <span>SHG Member Sign In</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </button>
          </div>
        </div>

        {/* New SHG Organization Initialization Bar */}
        <div className="bg-emerald-900/50 backdrop-blur-md border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-white">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold flex items-center gap-2 text-emerald-200">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Setting up a new Self-Help Group?</span>
            </h3>
            <p className="text-xs text-slate-300">
              Initialize a new SHG workspace and register its designated Super Admin (President) account. Public self-registration for existing SHG admin roles is disabled.
            </p>
          </div>
          <button
            type="button"
            onClick={onSelectSetup}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-xs transition shadow-md cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Initialize New SHG</span>
          </button>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 max-w-4xl mx-auto w-full pt-6 pb-2 text-center">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Strict Role & Tenant Isolation</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            <span>NRLM Sanjeevini Aligned</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Bank Linkage Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
