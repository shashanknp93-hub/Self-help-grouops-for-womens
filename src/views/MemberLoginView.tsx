import React, { useState } from 'react';
import {
  UserCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  X,
  PiggyBank,
  Mail,
  ShieldCheck,
  Building2,
  CloudDownload,
  RefreshCw,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';

interface MemberLoginViewProps {
  onBackToSelection: () => void;
  onSwitchToAdmin: () => void;
  onSelectSetup?: () => void;
}

export const MemberLoginView: React.FC<MemberLoginViewProps> = ({
  onBackToSelection,
  onSwitchToAdmin,
  onSelectSetup,
}) => {
  const {
    loginMember,
    sendPasswordReset,
    lastShgId,
    hasAnyShg,
    cloudSyncStatus,
    restoreFromCloudBackup,
  } = useSHG();
  const isRestoring = cloudSyncStatus === 'restoring';
  const [identifier, setIdentifier] = useState('');
  const [shgIdInput, setShgIdInput] = useState(lastShgId || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetShgId, setResetShgId] = useState(lastShgId || '');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your Member ID, username, or registered email.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginMember(
        identifier.trim(),
        password,
        shgIdInput.trim(),
        rememberMe
      );
      if (!res.success) {
        setError(res.error || 'Authentication failed. Please check your member credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');

    if (!resetIdentifier.trim()) {
      setResetError('Enter your registered email, username, or Member ID.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await sendPasswordReset(resetIdentifier.trim(), resetShgId.trim());
      if (!res.success) {
        setResetError(res.error || 'Unable to send reset instructions.');
      } else {
        setResetSuccess(
          res.message ||
            'Password reset request has been logged for your SHG Super Admin.'
        );
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-950 to-emerald-950 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-0 -left-28 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-28 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-lg relative z-10">
        {/* Navigation & Portal Switch */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onBackToSelection}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold text-teal-300 bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Portal Selection</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-200 bg-emerald-900/60 hover:bg-emerald-800/80 border border-emerald-500/30 px-3 py-1.5 rounded-full transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Switch to Admin Login</span>
          </button>
        </div>

        {/* Brand Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-400 to-cyan-200 text-teal-950 shadow-xl mb-2">
            <UserCheck className="w-8 h-8 stroke-[2.2]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            SHG Member Passbook Login
          </h1>
          <p className="text-xs sm:text-sm text-teal-200/90 font-medium mt-1">
            Personal Savings Ledger, Loan Balance & Meeting Attendance Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/95 backdrop-blur-xl py-6 px-5 sm:px-8 shadow-2xl rounded-3xl border border-white/20">
          <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Member Account Sign In
              </h2>
              <p className="text-xs text-slate-500">
                View only your own personal savings, loans, and receipts
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
              <PiggyBank className="w-3.5 h-3.5" />
              <span>Private Access</span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {hasAnyShg === false && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs space-y-2.5">
                <div>
                  <strong className="block text-amber-950">
                    No SHG accounts are currently loaded on this server.
                  </strong>
                  <span>
                    Restore your SHG from Google Cloud Backup or ask your SHG Admin to initialize the group.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => void restoreFromCloudBackup()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition disabled:opacity-60 cursor-pointer"
                  >
                    {isRestoring ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CloudDownload className="w-3.5 h-3.5" />
                    )}
                    <span>{isRestoring ? 'Restoring...' : 'Restore Cloud Backup'}</span>
                  </button>
                  {onSelectSetup && (
                    <button
                      type="button"
                      onClick={onSelectSetup}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      Initialize New SHG
                    </button>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">{error}</div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="text-rose-400 hover:text-rose-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Member ID / Username / Email */}
            <div>
              <label
                htmlFor="member-identifier"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Member ID / Username / Registered Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="member-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  className="block w-full pl-10 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-slate-900 bg-white placeholder-slate-400 transition"
                  placeholder="Enter Member ID (e.g. SHG-004), username, or email"
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Optional SHG Organization ID (needed when signing in by Member ID) */}
            <div>
              <label
                htmlFor="member-shg-id"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                SHG Organization ID{' '}
                <span className="text-[10px] font-normal normal-case text-slate-400">
                  (required only when using Member ID)
                </span>
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Building2 className="h-4 w-4" />
                </div>
                <input
                  id="member-shg-id"
                  type="text"
                  value={shgIdInput}
                  onChange={(e) => setShgIdInput(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-slate-900 bg-white placeholder-slate-400 transition"
                  placeholder="e.g. your SHG ID if signing in with SHG-XXX"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="member-password"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetIdentifier(identifier);
                    setResetShgId(shgIdInput);
                    setResetError('');
                    setResetSuccess('');
                    setShowForgotModal(true);
                  }}
                  className="text-[11px] font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="member-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  className="block w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-slate-900 bg-white placeholder-slate-400 transition"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  id="member-remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-slate-300 rounded cursor-pointer"
                />
                <span className="ml-2 text-xs font-medium text-slate-600">
                  Remember Me on this device
                </span>
              </label>
              <span className="text-[11px] text-slate-400">Personal Records Only</span>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-teal-500 transition disabled:opacity-70 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Member Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Need your login credentials or SHG ID? Please contact your SHG President or Secretary.
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-teal-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-teal-400" />
                <h3 className="font-bold text-sm sm:text-base">Member Password Recovery</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-teal-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleForgotSubmit} className="p-5 space-y-4 text-xs sm:text-sm text-slate-700">
              <p className="text-xs text-slate-600">
                Enter your registered email, username, or Member ID (along with your SHG ID) to receive a password reset link.
              </p>

              {resetError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Member ID, Username, or Registered Email
                </label>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="Enter Member ID, username, or email"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  SHG Organization ID (if using Member ID)
                </label>
                <input
                  type="text"
                  value={resetShgId}
                  onChange={(e) => setResetShgId(e.target.value)}
                  placeholder="SHG ID"
                  className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {resetLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
