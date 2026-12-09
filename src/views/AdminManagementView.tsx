import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Users,
  UserPlus,
  KeyRound,
  Search,
  Lock,
  Unlock,
  Edit2,
  Mail,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  FileText,
  X,
  ShieldAlert,
  Building2,
  UserCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import {
  ADMIN_ROLE_OPTIONS,
  PERMISSION_METADATA,
  ROLE_LABELS,
  createPermissionMapForRole,
} from '../data/authAccounts';
import { AdminRole, PermissionKey, PermissionMap, UserAccount } from '../types';

export const AdminManagementView: React.FC = () => {
  const {
    currentUser,
    shgOrg,
    isSuperAdmin,
    managedUsers,
    members,
    auditLogs,
    createManagedAdmin,
    createManagedMemberAccount,
    toggleUserAccountStatus,
    updateManagedAdminRoleAndPermissions,
    updateManagedUserProfile,
    triggerUserPasswordReset,
  } = useSHG();

  const [activeSubTab, setActiveSubTab] = useState<'directory' | 'create-admin' | 'create-member' | 'audit'>('directory');

  // Directory filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'admin' | 'member'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Inactive'>('all');

  // Modals in directory
  const [editingProfileUser, setEditingProfileUser] = useState<UserAccount | null>(null);
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  const [editingRbacUser, setEditingRbacUser] = useState<UserAccount | null>(null);
  const [rbacRole, setRbacRole] = useState<Exclude<AdminRole, 'super_admin'>>('secretary');
  const [rbacPermissions, setRbacPermissions] = useState<PermissionMap>(
    createPermissionMapForRole('secretary')
  );
  const [resetPasswordUser, setResetPasswordUser] = useState<UserAccount | null>(null);
  const [resetTempPassword, setResetTempPassword] = useState('');
  const [showResetTempPass, setShowResetTempPass] = useState(false);
  const [resetModalError, setResetModalError] = useState('');
  const [modalSaving, setModalSaving] = useState(false);

  // Create Admin Form State
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    role: 'secretary' as Exclude<AdminRole, 'super_admin'>,
    tempPassword: '',
  });
  const [adminPerms, setAdminPerms] = useState<PermissionMap>(
    createPermissionMapForRole('secretary')
  );
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminFormError, setAdminFormError] = useState('');
  const [adminFormSuccess, setAdminFormSuccess] = useState('');

  // Create Member Login Form State
  const [memberMode, setMemberMode] = useState<'existing' | 'new'>('existing');
  const [selectedExistingMemberId, setSelectedExistingMemberId] = useState('');
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    memberCode: '',
    username: '',
    email: '',
    phone: '',
    tempPassword: '',
    age: 32,
    gender: 'Female' as 'Female' | 'Male' | 'Other',
    village: shgOrg?.village || '',
    address: '',
    occupation: '',
    emergencyContact: '',
  });
  const [showMemberPass, setShowMemberPass] = useState(false);
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [memberFormError, setMemberFormError] = useState('');
  const [memberFormSuccess, setMemberFormSuccess] = useState('');

  // Audit Log search
  const [auditSearch, setAuditSearch] = useState('');

  const unlinkedMembers = useMemo(
    () => members.filter((m) => !m.memberUid),
    [members]
  );

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return managedUsers.filter((u) => {
      const matchesType = typeFilter === 'all' || u.userType === typeFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
      const matchesSearch =
        !term ||
        u.fullName.toLowerCase().includes(term) ||
        u.username.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        (u.memberCode && u.memberCode.toLowerCase().includes(term));
      return matchesType && matchesStatus && matchesSearch;
    });
  }, [managedUsers, typeFilter, statusFilter, searchTerm]);

  const filteredLogs = useMemo(() => {
    const term = auditSearch.trim().toLowerCase();
    if (!term) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(term) ||
        log.actorName.toLowerCase().includes(term) ||
        log.details.toLowerCase().includes(term) ||
        log.targetType.toLowerCase().includes(term)
    );
  }, [auditLogs, auditSearch]);

  // Strict UI Guard for non-Super Admin
  if (!isSuperAdmin || !currentUser) {
    return (
      <div className="max-w-xl mx-auto mt-10 bg-white rounded-3xl p-8 border border-rose-200 shadow-sm text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">
          Super Admin Access Required
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Hierarchical account provisioning, administrator role delegation, and audit trail
          governance are strictly restricted to the designated SHG Super Admin.
        </p>
      </div>
    );
  }

  const handleSelectRoleTemplate = (nextRole: Exclude<AdminRole, 'super_admin'>) => {
    setAdminForm((prev) => ({ ...prev, role: nextRole }));
    const template = createPermissionMapForRole(nextRole);
    setAdminPerms({ ...template, manage_admins: false });
  };

  const handleToggleAdminPerm = (key: PermissionKey) => {
    if (key === 'manage_admins') return;
    setAdminPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFormError('');
    setAdminFormSuccess('');
    setAdminSubmitting(true);
    try {
      const res = await createManagedAdmin({
        fullName: adminForm.fullName,
        username: adminForm.username,
        email: adminForm.email,
        phone: adminForm.phone,
        role: adminForm.role,
        tempPassword: adminForm.tempPassword,
        permissions: { ...adminPerms, manage_admins: false },
      });
      if (!res.success) {
        setAdminFormError(res.error || 'Failed to provision admin account.');
      } else {
        setAdminFormSuccess(
          `Admin account created for ${adminForm.fullName} (@${adminForm.username.toLowerCase()}).`
        );
        setAdminForm({
          fullName: '',
          username: '',
          email: '',
          phone: '',
          role: 'secretary',
          tempPassword: '',
        });
        setAdminPerms(createPermissionMapForRole('secretary'));
      }
    } finally {
      setAdminSubmitting(false);
    }
  };

  const handleSelectExistingMember = (memberId: string) => {
    setSelectedExistingMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setMemberForm((prev) => ({
        ...prev,
        fullName: m.fullName,
        memberCode: m.memberCode,
        phone: m.phone,
        username: m.memberCode.toLowerCase().replace(/[^a-z0-9]/g, ''),
        village: m.village || shgOrg?.village || '',
        address: m.address || '',
        occupation: m.occupation || '',
        emergencyContact: m.emergencyContact || '',
      }));
    }
  };

  const handleCreateMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberFormError('');
    setMemberFormSuccess('');
    if (memberMode === 'existing' && !selectedExistingMemberId) {
      setMemberFormError('Please select an unlinked member from the SHG roster.');
      return;
    }

    setMemberSubmitting(true);
    try {
      const res = await createManagedMemberAccount({
        existingMemberId: memberMode === 'existing' ? selectedExistingMemberId : undefined,
        fullName: memberForm.fullName,
        memberCode: memberForm.memberCode,
        username: memberForm.username,
        email: memberForm.email,
        phone: memberForm.phone,
        tempPassword: memberForm.tempPassword,
        age: memberForm.age,
        gender: memberForm.gender,
        village: memberForm.village,
        address: memberForm.address,
        occupation: memberForm.occupation,
        emergencyContact: memberForm.emergencyContact,
      });

      if (!res.success) {
        setMemberFormError(res.error || 'Failed to provision member login.');
      } else {
        setMemberFormSuccess(
          `Member login provisioned for ${memberForm.fullName} (@${memberForm.username.toLowerCase()}).`
        );
        setSelectedExistingMemberId('');
        setMemberForm({
          fullName: '',
          memberCode: '',
          username: '',
          email: '',
          phone: '',
          tempPassword: '',
          age: 32,
          gender: 'Female',
          village: shgOrg?.village || '',
          address: '',
          occupation: '',
          emergencyContact: '',
        });
      }
    } finally {
      setMemberSubmitting(false);
    }
  };

  const openEditProfileModal = (u: UserAccount) => {
    setEditingProfileUser(u);
    setProfileFullName(u.fullName);
    setProfilePhone(u.phone || '');
  };

  const handleSaveEditedProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfileUser) return;
    setModalSaving(true);
    try {
      const res = await updateManagedUserProfile(editingProfileUser.uid, {
        fullName: profileFullName,
        phone: profilePhone,
      });
      if (res.success) {
        setEditingProfileUser(null);
      }
    } finally {
      setModalSaving(false);
    }
  };

  const openEditRbacModal = (u: UserAccount) => {
    if (u.userType !== 'admin' || u.role === 'super_admin') return;
    setEditingRbacUser(u);
    const role = (u.role as Exclude<AdminRole, 'super_admin'>) || 'secretary';
    setRbacRole(role);
    setRbacPermissions({
      ...createPermissionMapForRole(role),
      ...(u.permissions || {}),
      manage_admins: false,
    });
  };

  const handleSaveRbac = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRbacUser) return;
    setModalSaving(true);
    try {
      const res = await updateManagedAdminRoleAndPermissions(
        editingRbacUser.uid,
        rbacRole,
        { ...rbacPermissions, manage_admins: false }
      );
      if (res.success) {
        setEditingRbacUser(null);
      }
    } finally {
      setModalSaving(false);
    }
  };

  const openResetPasswordModal = (u: UserAccount) => {
    setResetPasswordUser(u);
    setResetTempPassword('');
    setShowResetTempPass(false);
    setResetModalError('');
  };

  const handleSaveResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser) return;
    setResetModalError('');
    setModalSaving(true);
    try {
      const res = await triggerUserPasswordReset(
        resetPasswordUser.uid,
        resetPasswordUser.fullName,
        resetTempPassword
      );
      if (!res.success) {
        setResetModalError(res.error || 'Could not reset password.');
      } else {
        setResetPasswordUser(null);
        setResetTempPassword('');
      }
    } finally {
      setModalSaving(false);
    }
  };

  const adminCount = managedUsers.filter((u) => u.userType === 'admin').length;
  const memberAccountCount = managedUsers.filter((u) => u.userType === 'member').length;
  const activeCount = managedUsers.filter((u) => u.status === 'Active').length;

  return (
    <div className="space-y-6">
      {/* Top Tenant Summary Header */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Super Admin Governance Console</span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Users, Roles & Access Control
          </h2>
          <p className="text-xs text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              {shgOrg?.shgName || currentUser.shgName}
            </span>
            <span className="font-mono text-[11px] bg-white/10 px-2 py-0.5 rounded">
              Tenant ID: {currentUser.shgId}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center shrink-0">
          <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10">
            <div className="text-lg font-extrabold text-white">{adminCount}</div>
            <div className="text-[10px] text-emerald-300 font-semibold uppercase">Admins</div>
          </div>
          <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10">
            <div className="text-lg font-extrabold text-white">{memberAccountCount}</div>
            <div className="text-[10px] text-teal-300 font-semibold uppercase">Members</div>
          </div>
          <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10">
            <div className="text-lg font-extrabold text-emerald-300">{activeCount}</div>
            <div className="text-[10px] text-slate-300 font-semibold uppercase">Active</div>
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-slate-200/80 shadow-xs flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSubTab('directory')}
          className={`flex-1 min-w-[150px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeSubTab === 'directory'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Accounts Directory ({managedUsers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('create-admin')}
          className={`flex-1 min-w-[150px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeSubTab === 'create-admin'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Provision Executive Admin</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('create-member')}
          className={`flex-1 min-w-[150px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeSubTab === 'create-member'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>Provision Member Login</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('audit')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeSubTab === 'audit'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Audit Logs ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: ACCOUNTS DIRECTORY */}
      {activeSubTab === 'directory' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, username, email, code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/60 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | 'admin' | 'member')}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium"
              >
                <option value="all">All Account Types</option>
                <option value="admin">Administrators Only</option>
                <option value="member">SHG Members Only</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Active' | 'Inactive')}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4">User & Username</th>
                    <th className="py-3 px-3">Email & Phone</th>
                    <th className="py-3 px-3">Role / Portal</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Governance Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                        No registered accounts match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSelf = u.uid === currentUser.uid;
                      const isTargetSuperAdmin = u.role === 'super_admin';
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{u.fullName}</span>
                              {isSelf && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2">
                              <span>@{u.username}</span>
                              {u.memberCode && (
                                <span className="bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200 text-slate-700 font-bold">
                                  {u.memberCode}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="text-xs font-medium text-slate-800">{u.email}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {u.phone || 'No phone on file'}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isTargetSuperAdmin
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                  : u.userType === 'admin'
                                  ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                  : 'bg-teal-50 text-teal-800 border border-teal-200'
                              }`}
                            >
                              {ROLE_LABELS[u.role] || u.roleLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                u.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => openEditProfileModal(u)}
                                title="Edit Name & Phone"
                                className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {u.userType === 'admin' && !isTargetSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => openEditRbacModal(u)}
                                  title="Edit Role & Module Permissions"
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 flex items-center gap-1 transition cursor-pointer"
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>Permissions</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openResetPasswordModal(u)}
                                title="Set Temporary Reset Password"
                                className="px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 flex items-center gap-1 transition cursor-pointer"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Reset Pass</span>
                              </button>

                              {!isSelf && !isTargetSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void toggleUserAccountStatus(
                                      u.uid,
                                      u.status === 'Active' ? 'Inactive' : 'Active'
                                    )
                                  }
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition cursor-pointer ${
                                    u.status === 'Active'
                                      ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'
                                      : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                  }`}
                                >
                                  {u.status === 'Active' ? (
                                    <>
                                      <Lock className="w-3 h-3" />
                                      <span>Deactivate</span>
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="w-3 h-3" />
                                      <span>Activate</span>
                                    </>
                                  )}
                                </button>
                              )}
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
        </div>
      )}

      {/* TAB 2: PROVISION EXECUTIVE ADMIN */}
      {activeSubTab === 'create-admin' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Create Secondary Executive Administrator</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Delegate Secretary, Treasurer, or Bank Sakhi access strictly within{' '}
                <strong>{shgOrg?.shgName}</strong>. Only one Super Admin exists per SHG.
              </p>
            </div>
          </div>

          {adminFormError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{adminFormError}</span>
            </div>
          )}

          {adminFormSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{adminFormSuccess}</span>
            </div>
          )}

          <form onSubmit={handleCreateAdminSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={adminForm.fullName}
                  onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                  placeholder="e.g. Manjula N."
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Unique Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={adminForm.username}
                  onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
                  placeholder="e.g. manjula_sec"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Registered Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  placeholder="admin@pragathishg.org"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  placeholder="+91 98450 11223"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Executive Role <span className="text-rose-500">*</span>
                </label>
                <select
                  value={adminForm.role}
                  onChange={(e) =>
                    handleSelectRoleTemplate(e.target.value as Exclude<AdminRole, 'super_admin'>)
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  {ADMIN_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.role} value={opt.role}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Temporary Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    required
                    value={adminForm.tempPassword}
                    onChange={(e) => setAdminForm({ ...adminForm, tempPassword: e.target.value })}
                    placeholder="Min 8 chars, letters + numbers"
                    className="w-full pl-3.5 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass(!showAdminPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Granular Permissions Checklist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Module Access Permissions
                </h4>
                <span className="text-[11px] text-slate-400">
                  Pre-populated from role template — customize as needed
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PERMISSION_METADATA.filter((p) => p.key !== 'manage_admins').map((perm) => (
                  <label
                    key={perm.key}
                    className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                      adminPerms[perm.key]
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={adminPerms[perm.key] === true}
                      onChange={() => handleToggleAdminPerm(perm.key)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-800">{perm.label}</div>
                      <div className="text-[11px] text-slate-500">{perm.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={adminSubmitting}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{adminSubmitting ? 'Provisioning Admin...' : 'Create Executive Admin Account'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: PROVISION MEMBER LOGIN */}
      {activeSubTab === 'create-member' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-600" />
                <span>Provision SHG Member Portal Account</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Link an existing SHG member roster entry to Firebase Auth or enroll & activate a new member simultaneously.
              </p>
            </div>

            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMemberMode('existing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  memberMode === 'existing' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Link Existing Member ({unlinkedMembers.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMemberMode('new');
                  setSelectedExistingMemberId('');
                  setMemberForm((prev) => ({
                    ...prev,
                    fullName: '',
                    memberCode: `SHG-${String(members.length + 1).padStart(3, '0')}`,
                    username: '',
                    phone: '',
                  }));
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  memberMode === 'new' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Enroll New Member + Login
              </button>
            </div>
          </div>

          {memberFormError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{memberFormError}</span>
            </div>
          )}

          {memberFormSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{memberFormSuccess}</span>
            </div>
          )}

          <form onSubmit={handleCreateMemberSubmit} className="space-y-5">
            {memberMode === 'existing' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Select Unlinked Member From Roster <span className="text-rose-500">*</span>
                </label>
                {unlinkedMembers.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                    All existing roster members already have linked portal accounts. Switch to &ldquo;Enroll New Member + Login&rdquo; to add a new member.
                  </div>
                ) : (
                  <select
                    required
                    value={selectedExistingMemberId}
                    onChange={(e) => handleSelectExistingMember(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500 font-semibold"
                  >
                    <option value="">-- Select Member --</option>
                    {unlinkedMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.memberCode} — {m.fullName} ({m.village})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Member Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={memberForm.fullName}
                  onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                  placeholder="Member Name"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Member Code {memberMode === 'existing' ? '(Linked)' : ''}
                </label>
                <input
                  type="text"
                  disabled={memberMode === 'existing'}
                  value={memberForm.memberCode}
                  onChange={(e) => setMemberForm({ ...memberForm, memberCode: e.target.value })}
                  placeholder="e.g. SHG-013"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Portal Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={memberForm.username}
                  onChange={(e) => setMemberForm({ ...memberForm, username: e.target.value })}
                  placeholder="e.g. lakshmi_shg01"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Registered Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={memberForm.email}
                  onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                  placeholder="member@email.com"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={memberForm.phone}
                  onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                  placeholder="+91 98450 00000"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Temporary Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showMemberPass ? 'text' : 'password'}
                    required
                    value={memberForm.tempPassword}
                    onChange={(e) => setMemberForm({ ...memberForm, tempPassword: e.target.value })}
                    placeholder="Min 8 chars, letters + numbers"
                    className="w-full pl-3.5 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMemberPass(!showMemberPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showMemberPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {memberMode === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Village
                  </label>
                  <input
                    type="text"
                    value={memberForm.village}
                    onChange={(e) => setMemberForm({ ...memberForm, village: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Occupation
                  </label>
                  <input
                    type="text"
                    value={memberForm.occupation}
                    onChange={(e) => setMemberForm({ ...memberForm, occupation: e.target.value })}
                    placeholder="e.g. Tailoring / Dairy"
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={90}
                    value={memberForm.age}
                    onChange={(e) => setMemberForm({ ...memberForm, age: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Emergency Nominee
                  </label>
                  <input
                    type="text"
                    value={memberForm.emergencyContact}
                    onChange={(e) => setMemberForm({ ...memberForm, emergencyContact: e.target.value })}
                    placeholder="Nominee name"
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={memberSubmitting || (memberMode === 'existing' && unlinkedMembers.length === 0)}
                className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <UserCheck className="w-4 h-4" />
                <span>{memberSubmitting ? 'Provisioning Member...' : 'Create Member Portal Login'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeSubTab === 'audit' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search security audit trail by actor, action, or details..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/60 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              Immutable tenant security ledger
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-3">Actor & Role</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800">{log.actorName}</div>
                          <div className="text-[10px] text-emerald-700 font-semibold">{log.actorRole}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-bold text-[11px]">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{log.details}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT PERMITTED PROFILE */}
      {editingProfileUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm">Edit User Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProfileUser(null)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedProfile} className="p-6 space-y-4">
              <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                Updating permitted profile details for <strong>@{editingProfileUser.username}</strong> ({editingProfileUser.email}).
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileFullName}
                  onChange={(e) => setProfileFullName(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProfileUser(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-60"
                >
                  {modalSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ADMIN ROLE & PERMISSIONS */}
      {editingRbacUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm">
                  Role & Permissions: {editingRbacUser.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRbacUser(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRbac} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assigned Executive Role
                </label>
                <select
                  value={rbacRole}
                  onChange={(e) => {
                    const next = e.target.value as Exclude<AdminRole, 'super_admin'>;
                    setRbacRole(next);
                    setRbacPermissions({
                      ...createPermissionMapForRole(next),
                      manage_admins: false,
                    });
                  }}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white font-semibold"
                >
                  {ADMIN_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.role} value={opt.role}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PERMISSION_METADATA.filter((p) => p.key !== 'manage_admins').map((perm) => (
                  <label
                    key={perm.key}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer ${
                      rbacPermissions[perm.key]
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={rbacPermissions[perm.key] === true}
                      onChange={() =>
                        setRbacPermissions((prev) => ({
                          ...prev,
                          [perm.key]: !prev[perm.key],
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300 text-emerald-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-800">{perm.label}</div>
                      <div className="text-[11px] text-slate-500">{perm.description}</div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingRbacUser(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-60"
                >
                  {modalSaving ? 'Updating...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Super Admin Set Temporary Password Modal */}
      {resetPasswordUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-amber-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-300" />
                <h3 className="font-bold text-sm">Reset Password — {resetPasswordUser.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setResetPasswordUser(null)}
                className="text-amber-300 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveResetPassword} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Assign a new temporary password for <strong>@{resetPasswordUser.username}</strong>. Share it privately with the user so they can log in and change it under Account Settings.
              </p>

              {resetModalError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resetModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Temporary Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showResetTempPass ? 'text' : 'password'}
                    required
                    value={resetTempPassword}
                    onChange={(e) => setResetTempPassword(e.target.value)}
                    placeholder="Min 8 chars (letters + number)"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetTempPass(!showResetTempPass)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showResetTempPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {modalSaving ? 'Updating...' : 'Set Temporary Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
