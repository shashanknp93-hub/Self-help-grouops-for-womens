import React, { useState, useEffect } from 'react';
import {
  User,
  ShieldCheck,
  KeyRound,
  Mail,
  Phone,
  Building2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Save,
  LogOut,
  RefreshCw,
  Send,
  BadgeCheck,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { PERMISSION_METADATA, ROLE_LABELS } from '../data/authAccounts';

export const AccountSettingsView: React.FC = () => {
  const {
    currentUser,
    shgOrg,
    updateOwnProfile,
    changeMyPassword,
    sendPasswordReset,
    sendMyVerificationEmail,
    logout,
  } = useSHG();

  // Permitted Profile Edit State
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passSaving, setPassSaving] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Reset / Verification Email State
  const [sendingReset, setSendingReset] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [emailActionNote, setEmailActionNote] = useState('');

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.name || '');
      setPhone(currentUser.phone || '');
    }
  }, [currentUser?.name, currentUser?.phone]);

  if (!currentUser) return null;

  const grantedPermissions = PERMISSION_METADATA.filter(
    (p) => currentUser.permissions?.[p.key] === true
  );

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!fullName.trim()) {
      setProfileError('Full Name cannot be empty.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await updateOwnProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
      });
      if (!res.success) {
        setProfileError(res.error || 'Failed to update profile.');
      } else {
        setProfileSuccess('Your profile information has been saved.');
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (!currentPassword) {
      setPassError('Please enter your current password to verify your identity.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('New password and confirmation do not match.');
      return;
    }

    setPassSaving(true);
    try {
      const res = await changeMyPassword(currentPassword, newPassword);
      if (!res.success) {
        setPassError(res.error || 'Password update failed.');
      } else {
        setPassSuccess('Your password has been changed securely.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setPassSaving(false);
    }
  };

  const handleSendResetEmail = async () => {
    setEmailActionNote('');
    setSendingReset(true);
    try {
      const res = await sendPasswordReset(currentUser.email, currentUser.shgId);
      if (res.success) {
        setEmailActionNote(`Password reset instructions sent to ${currentUser.email}.`);
      } else {
        setPassError(res.error || 'Could not send reset email.');
      }
    } finally {
      setSendingReset(false);
    }
  };

  const handleSendVerification = async () => {
    setEmailActionNote('');
    setSendingVerification(true);
    try {
      const res = await sendMyVerificationEmail();
      if (res.success) {
        setEmailActionNote(`Verification email dispatched to ${currentUser.email}.`);
      } else {
        setProfileError(res.error || 'Could not send verification email.');
      }
    } finally {
      setSendingVerification(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl font-extrabold text-white shrink-0">
            {currentUser.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                {currentUser.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                {ROLE_LABELS[currentUser.roleKey] || currentUser.role}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  currentUser.status === 'Active'
                    ? 'bg-teal-400/20 text-teal-200 border border-teal-400/30'
                    : 'bg-rose-500/30 text-rose-200 border border-rose-400/30'
                }`}
              >
                {currentUser.status}
              </span>
            </div>
            <p className="text-xs text-emerald-200/90 mt-1 flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                {shgOrg?.shgName || currentUser.shgName}
              </span>
              <span className="font-mono text-[11px] bg-black/25 px-2 py-0.5 rounded border border-white/10">
                SHG ID: {currentUser.shgId}
              </span>
              {currentUser.memberCode && (
                <span className="font-mono text-[11px] bg-black/25 px-2 py-0.5 rounded border border-white/10">
                  Member Code: {currentUser.memberCode}
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="px-4 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-center shadow-xs cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Safely</span>
        </button>
      </div>

      {/* Account Identity Summary */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Account Identity & Verification Status
              </h3>
              <p className="text-xs text-slate-400">
                Verified credentials managed within your Self-Help Group tenant
              </p>
            </div>
          </div>

          {currentUser.emailVerified ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Email Verified
            </span>
          ) : (
            <button
              type="button"
              disabled={sendingVerification}
              onClick={handleSendVerification}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3 h-3" />
              <span>{sendingVerification ? 'Sending...' : 'Verify Email'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Username
            </span>
            <span className="font-mono font-bold text-slate-800 mt-0.5 block">
              @{currentUser.username || 'N/A'}
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Registered Email
            </span>
            <span className="font-semibold text-slate-800 mt-0.5 block truncate" title={currentUser.email}>
              {currentUser.email}
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Assigned Portal Role
            </span>
            <span className="font-bold text-emerald-700 mt-0.5 block">
              {ROLE_LABELS[currentUser.roleKey] || currentUser.role}
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              {currentUser.memberCode ? 'Member ID' : 'SHG Tenant ID'}
            </span>
            <span className="font-mono font-bold text-slate-800 mt-0.5 block">
              {currentUser.memberCode || currentUser.shgId}
            </span>
          </div>
        </div>

        {emailActionNote && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{emailActionNote}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Permitted Profile Editing */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Profile Details
              </h3>
              <p className="text-xs text-slate-400">
                Update your permitted display name and contact phone number
              </p>
            </div>
          </div>

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{profileError}</span>
            </div>
          )}

          {profileSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono text-slate-800"
                />
              </div>
            </div>

            {/* Locked Governance Fields */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>Role & Tenant Access (Locked)</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Assigned role (<strong className="text-slate-700">{ROLE_LABELS[currentUser.roleKey]}</strong>),
                SHG ID (<code className="font-mono text-slate-700">{currentUser.shgId}</code>), and
                module permissions are protected and can only be modified by your SHG Super Admin.
              </p>
              {currentUser.userType === 'admin' && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {grantedPermissions.map((p) => (
                    <span
                      key={p.key}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200"
                    >
                      {p.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{profileSaving ? 'Saving Profile...' : 'Save Permitted Profile Changes'}</span>
            </button>
          </form>
        </div>

        {/* Card 2: Security & Password Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <KeyRound className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Password & Authentication Security
              </h3>
              <p className="text-xs text-slate-400">
                Change your password after verifying your current credentials
              </p>
            </div>
          </div>

          {passError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{passError}</span>
            </div>
          )}

          {passSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{passSuccess}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Current Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showCurrentPass ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, include letters & numbers"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showConfirmPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={passSaving}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{passSaving ? 'Updating Password...' : 'Update Account Password'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Need an administrator-assisted reset? Log a password reset request for <strong className="text-slate-700">{currentUser.email}</strong> with your SHG Super Admin.
            </div>
            <button
              type="button"
              disabled={sendingReset}
              onClick={handleSendResetEmail}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer disabled:opacity-60"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{sendingReset ? 'Sending...' : 'Send Reset Email'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
