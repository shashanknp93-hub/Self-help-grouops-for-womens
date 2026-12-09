import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Eye,
  Edit2,
  Trash2,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  PiggyBank,
  HandCoins,
  CheckCircle2,
  X,
  AlertTriangle,
  Receipt,
  Clock,
  Shield,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { Member, Gender, MemberStatus } from '../types';

interface MembersViewProps {
  onNavigateToAccessControl?: () => void;
}

export const MembersView: React.FC<MembersViewProps> = ({ onNavigateToAccessControl }) => {
  const {
    members,
    savings,
    loans,
    repayments,
    meetings,
    transactions,
    addMember,
    updateMember,
    deleteMember,
    hasPermission,
    isSuperAdmin,
    settings,
  } = useSHG();

  const canManageMembers = hasPermission('manage_members');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [loanFilter, setLoanFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [viewingMember, setViewingMember] = useState<Member | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [detailTab, setDetailTab] = useState<'profile' | 'savings' | 'loans' | 'attendance' | 'transactions'>('profile');

  // Add Member Form State
  const initialFormState = {
    fullName: '',
    age: 30,
    gender: 'Female' as Gender,
    phone: '',
    address: '',
    village: settings.village || '',
    occupation: '',
    joiningDate: new Date().toISOString().split('T')[0],
    emergencyContact: '',
    aadhaarLast4: '',
    bankAccountNo: '',
    role: 'Member' as Member['role'],
    status: 'Active' as MemberStatus,
  };
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full Name is required.';
    if (!formData.phone.trim()) errors.phone = 'Phone number is required.';
    if (!formData.address.trim()) errors.address = 'Address is required.';
    if (!formData.occupation.trim()) errors.occupation = 'Occupation is required.';
    if (formData.age < 18 || formData.age > 90) errors.age = 'Age must be between 18 and 90.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMembers || !validateForm()) return;

    setIsSubmitting(true);
    try {
      await addMember({
        fullName: formData.fullName,
        age: Number(formData.age),
        gender: formData.gender,
        phone: formData.phone,
        address: formData.address,
        village: formData.village || settings.village || '',
        occupation: formData.occupation,
        joiningDate: formData.joiningDate,
        emergencyContact: formData.emergencyContact || 'Family member',
        aadhaarLast4: formData.aadhaarLast4,
        bankAccountNo: formData.bankAccountNo,
        role: formData.role,
        status: formData.status,
      });

      setFormData(initialFormState);
      setShowAddModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMembers || !editingMember) return;
    if (!editingMember.fullName.trim()) return;

    setIsSubmitting(true);
    try {
      await updateMember(editingMember.id, {
        fullName: editingMember.fullName,
        age: Number(editingMember.age),
        gender: editingMember.gender,
        phone: editingMember.phone,
        address: editingMember.address,
        village: editingMember.village,
        occupation: editingMember.occupation,
        emergencyContact: editingMember.emergencyContact,
        aadhaarLast4: editingMember.aadhaarLast4,
        bankAccountNo: editingMember.bankAccountNo,
        role: editingMember.role,
        status: editingMember.status,
      });

      setEditingMember(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered members list
  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.memberCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.phone.includes(searchTerm) ||
      member.village.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole =
      roleFilter === 'All' || member.role === roleFilter;

    const matchesLoan =
      loanFilter === 'All' ||
      (loanFilter === 'Has Loan' && (member.activeLoanCount || 0) > 0) ||
      (loanFilter === 'No Loan' && (member.activeLoanCount || 0) === 0);

    return matchesSearch && matchesRole && matchesLoan;
  });

  return (
    <div className="space-y-6">
      {/* Header controls & stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">SHG Member Directory</h2>
          <p className="text-xs text-slate-500">
            Total {members.length} registered members in group ledger
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isSuperAdmin && onNavigateToAccessControl && (
            <button
              onClick={onNavigateToAccessControl}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Provision Member Logins</span>
            </button>
          )}

          {canManageMembers && (
            <button
              onClick={() => {
                setFormData(initialFormState);
                setFormErrors({});
                setShowAddModal(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, ID, village, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50/50"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Roles</option>
            <option value="President">President</option>
            <option value="Secretary">Secretary</option>
            <option value="Treasurer">Treasurer</option>
            <option value="Member">Regular Member</option>
          </select>

          <select
            value={loanFilter}
            onChange={(e) => setLoanFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Loan Status</option>
            <option value="Has Loan">With Active Loan</option>
            <option value="No Loan">No Active Loan</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Member ID & Name</th>
                <th className="py-3 px-3">Age / Gender</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3">Village / Address</th>
                <th className="py-3 px-3">Joining Date</th>
                <th className="py-3 px-3 text-right">Total Savings</th>
                <th className="py-3 px-3 text-center">Loan Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-semibold">No members found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try adjusting your search criteria or register a new member.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const hasActiveLoan = (member.activeLoanCount || 0) > 0;
                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-slate-50/80 transition group"
                    >
                      {/* Name & ID */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0 border border-emerald-200">
                            {member.fullName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{member.fullName}</span>
                              {member.role && member.role !== 'Member' && (
                                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded font-semibold">
                                  {member.role}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-emerald-700">
                              {member.memberCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Age & Gender */}
                      <td className="py-3.5 px-3 text-slate-600">
                        {member.age} yrs • {member.gender}
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-3 text-slate-600 font-mono text-xs">
                        <div className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{member.phone}</span>
                        </div>
                      </td>

                      {/* Village / Address */}
                      <td className="py-3.5 px-3 text-slate-600 text-xs">
                        <div className="font-medium text-slate-800">
                          {member.village}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                          {member.occupation}
                        </div>
                      </td>

                      {/* Joining Date */}
                      <td className="py-3.5 px-3 text-slate-500 font-mono text-xs">
                        {member.joiningDate}
                      </td>

                      {/* Total Savings */}
                      <td className="py-3.5 px-3 text-right">
                        <span className="font-mono font-bold text-emerald-700">
                          ₹{member.totalSavings.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* Loan Status */}
                      <td className="py-3.5 px-3 text-center">
                        {hasActiveLoan ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            <HandCoins className="w-3 h-3 text-amber-600" />
                            <span>1 Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                            No Loan
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setViewingMember(member);
                              setDetailTab('profile');
                            }}
                            title="View Full Profile & Passbook"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canManageMembers && (
                            <>
                              <button
                                onClick={() => setEditingMember(member)}
                                title="Edit Member Details"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setMemberToDelete(member)}
                                title="Delete Member"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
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

      {/* ADD MEMBER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Enrol New SHG Member</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Shanti Devi Maurya"
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                  {formErrors.fullName && (
                    <p className="text-rose-600 text-xs mt-1">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Age <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="18"
                    max="90"
                    required
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Gender
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 00000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                  {formErrors.phone && (
                    <p className="text-rose-600 text-xs mt-1">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Occupation / Livelihood <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tailoring, Dairy, Kirana Store"
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Residential Address & Village <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="House No, Mohalla / Ward, Sundarnagar"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    SHG Samiti Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as Member['role'] })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Member">Regular Member</option>
                    <option value="President">President</option>
                    <option value="Secretary">Secretary</option>
                    <option value="Treasurer">Treasurer</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Emergency Contact (Name & Phone)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar (Husband) - 98765 44332"
                    value={formData.emergencyContact}
                    onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Aadhaar Last 4 Digits
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="e.g. 5839"
                    value={formData.aadhaarLast4}
                    onChange={(e) => setFormData({ ...formData, aadhaarLast4: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Bank Account / Passbook No.
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SBI-38910283"
                    value={formData.bankAccountNo}
                    onChange={(e) => setFormData({ ...formData, bankAccountNo: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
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
                  Register Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MEMBER MODAL */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Edit Member: {editingMember.fullName}</h3>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.fullName}
                    onChange={(e) => setEditingMember({ ...editingMember, fullName: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min="18"
                    max="90"
                    value={editingMember.age}
                    onChange={(e) => setEditingMember({ ...editingMember, age: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Phone
                  </label>
                  <input
                    type="tel"
                    value={editingMember.phone}
                    onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={editingMember.address}
                    onChange={(e) => setEditingMember({ ...editingMember, address: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Occupation
                  </label>
                  <input
                    type="text"
                    value={editingMember.occupation}
                    onChange={(e) => setEditingMember({ ...editingMember, occupation: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Samiti Role
                  </label>
                  <select
                    value={editingMember.role || 'Member'}
                    onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value as Member['role'] })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Member">Regular Member</option>
                    <option value="President">President</option>
                    <option value="Secretary">Secretary</option>
                    <option value="Treasurer">Treasurer</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    value={editingMember.emergencyContact}
                    onChange={(e) => setEditingMember({ ...editingMember, emergencyContact: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-4 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center">
              Delete Member Record?
            </h3>
            <p className="text-xs text-slate-500 text-center mt-2">
              Are you sure you want to remove <span className="font-bold text-slate-800">{memberToDelete.fullName}</span> ({memberToDelete.memberCode})?
              This will remove them from the active directory. Existing ledger records remain safely archived.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setMemberToDelete(null)}
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  void deleteMember(memberToDelete.id);
                  setMemberToDelete(null);
                }}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEMBER DETAILS MODAL (Tabs: Profile, Savings, Loans, Attendance, Transactions) */}
      {viewingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-900 to-teal-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-700 border-2 border-emerald-400 text-white font-bold text-sm flex items-center justify-center">
                  {viewingMember.fullName.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg flex items-center gap-2">
                    <span>{viewingMember.fullName}</span>
                    <span className="text-xs bg-emerald-600/80 px-2 py-0.5 rounded font-mono">
                      {viewingMember.memberCode}
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-200">
                    {viewingMember.role || 'Member'} • Joined {viewingMember.joiningDate}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingMember(null)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center border-b border-slate-200 px-6 bg-slate-50 gap-2 sm:gap-6 overflow-x-auto text-xs font-bold text-slate-500">
              <button
                onClick={() => setDetailTab('profile')}
                className={`py-3 border-b-2 transition whitespace-nowrap ${
                  detailTab === 'profile'
                    ? 'border-emerald-600 text-emerald-800 font-extrabold'
                    : 'border-transparent hover:text-slate-800'
                }`}
              >
                Personal Profile
              </button>
              <button
                onClick={() => setDetailTab('savings')}
                className={`py-3 border-b-2 transition whitespace-nowrap ${
                  detailTab === 'savings'
                    ? 'border-emerald-600 text-emerald-800 font-extrabold'
                    : 'border-transparent hover:text-slate-800'
                }`}
              >
                Savings Passbook (₹{viewingMember.totalSavings.toLocaleString('en-IN')})
              </button>
              <button
                onClick={() => setDetailTab('loans')}
                className={`py-3 border-b-2 transition whitespace-nowrap ${
                  detailTab === 'loans'
                    ? 'border-emerald-600 text-emerald-800 font-extrabold'
                    : 'border-transparent hover:text-slate-800'
                }`}
              >
                Loan History
              </button>
              <button
                onClick={() => setDetailTab('attendance')}
                className={`py-3 border-b-2 transition whitespace-nowrap ${
                  detailTab === 'attendance'
                    ? 'border-emerald-600 text-emerald-800 font-extrabold'
                    : 'border-transparent hover:text-slate-800'
                }`}
              >
                Meeting Attendance
              </button>
              <button
                onClick={() => setDetailTab('transactions')}
                className={`py-3 border-b-2 transition whitespace-nowrap ${
                  detailTab === 'transactions'
                    ? 'border-emerald-600 text-emerald-800 font-extrabold'
                    : 'border-transparent hover:text-slate-800'
                }`}
              >
                Transaction Log
              </button>
            </div>

            {/* Tab Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {/* TAB 1: Personal Profile */}
              {detailTab === 'profile' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Full Name
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        {viewingMember.fullName}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Member ID Code
                      </span>
                      <span className="font-semibold text-emerald-700 font-mono text-sm">
                        {viewingMember.memberCode}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Age & Gender
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        {viewingMember.age} Years • {viewingMember.gender}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Phone Number
                      </span>
                      <span className="font-semibold text-slate-800 font-mono text-sm">
                        {viewingMember.phone}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 sm:col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Village & Address
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        {viewingMember.address}, {viewingMember.village}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Occupation
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        {viewingMember.occupation}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Emergency Contact
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        {viewingMember.emergencyContact}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Aadhaar (Last 4 digits)
                      </span>
                      <span className="font-semibold text-slate-800 font-mono text-sm">
                        XXXX-XXXX-{viewingMember.aadhaarLast4 || '4821'}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Bank Passbook Linked
                      </span>
                      <span className="font-semibold text-slate-800 font-mono text-sm">
                        {viewingMember.bankAccountNo || 'SBI-82910482'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-emerald-900">
                        Total Accumulated Group Savings
                      </div>
                      <div className="text-xl font-extrabold text-emerald-800 font-mono">
                        ₹{viewingMember.totalSavings.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <span className="text-xs bg-emerald-600 text-white font-bold px-3 py-1 rounded-full">
                      Good Standing
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 2: Savings Passbook */}
              {detailTab === 'savings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-800">
                      Chronological Savings Ledger
                    </h4>
                    <span className="text-xs text-slate-500 font-mono">
                      Total: ₹{viewingMember.totalSavings.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Month</th>
                          <th className="py-2.5 px-3">Receipt No</th>
                          <th className="py-2.5 px-3">Mode</th>
                          <th className="py-2.5 px-3">Remarks</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {savings
                          .filter((s) => s.memberId === viewingMember.id)
                          .map((record) => (
                            <tr key={record.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono text-slate-600">
                                {record.date}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-800">
                                {record.monthYear}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-500">
                                {record.receiptNo}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                                  {record.paymentMode}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">
                                {record.remarks}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                                ₹{record.amount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: Loan History */}
              {detailTab === 'loans' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-slate-800">
                    Loans Taken & Repayment Progress
                  </h4>

                  {loans.filter((l) => l.memberId === viewingMember.id).length === 0 ? (
                    <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl">
                      <HandCoins className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-semibold">No loans issued to this member.</p>
                    </div>
                  ) : (
                    loans
                      .filter((l) => l.memberId === viewingMember.id)
                      .map((loan) => (
                        <div
                          key={loan.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-bold text-sm text-slate-800 font-mono">
                                {loan.loanCode}
                              </span>
                              <span className="ml-2 text-xs text-slate-500">
                                Sanctioned: {loan.loanDate}
                              </span>
                            </div>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                                loan.status === 'Completed'
                                  ? 'bg-blue-100 text-blue-800'
                                  : loan.status === 'Active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {loan.status}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600">
                            <strong>Purpose:</strong> {loan.purpose}
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                              <span className="text-[10px] text-slate-400 block">
                                Sanctioned Amount
                              </span>
                              <span className="font-bold text-slate-800 font-mono">
                                ₹{loan.amount.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                              <span className="text-[10px] text-slate-400 block">
                                Amount Repaid
                              </span>
                              <span className="font-bold text-emerald-700 font-mono">
                                ₹{loan.amountRepaid.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                              <span className="text-[10px] text-slate-400 block">
                                Outstanding
                              </span>
                              <span className="font-bold text-rose-700 font-mono">
                                ₹{loan.outstandingAmount.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>

                          {/* Repayment History for this loan */}
                          <div className="pt-2">
                            <div className="text-[11px] font-bold text-slate-500 mb-1">
                              Repayments Log:
                            </div>
                            <div className="space-y-1">
                              {repayments
                                .filter((r) => r.loanId === loan.id)
                                .map((rp) => (
                                  <div
                                    key={rp.id}
                                    className="flex justify-between text-xs py-1 px-2 bg-white rounded border border-slate-100 font-mono"
                                  >
                                    <span>{rp.date} ({rp.receiptNo})</span>
                                    <span>Principal: ₹{rp.principalAmount} + Int: ₹{rp.interestAmount} = <strong>₹{rp.totalPaid}</strong></span>
                                  </div>
                                ))}
                            </div>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}

              {/* TAB 4: Meeting Attendance */}
              {detailTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-800">
                      Attendance in SHG Samiti Sabhas
                    </h4>
                    {(() => {
                      const totalMeetings = meetings.filter((m) => m.status === 'Completed').length;
                      const attended = meetings
                        .filter((m) => m.status === 'Completed')
                        .filter((m) =>
                          m.attendees.some(
                            (a) => a.memberId === viewingMember.id && a.status === 'Present'
                          )
                        ).length;
                      const pct = totalMeetings > 0 ? Math.round((attended / totalMeetings) * 100) : 100;
                      return (
                        <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1 rounded-full border border-emerald-200">
                          {attended} / {totalMeetings} Meetings ({pct}%)
                        </span>
                      );
                    })()}
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="py-2.5 px-3">Meeting Date</th>
                          <th className="py-2.5 px-3">Code</th>
                          <th className="py-2.5 px-3">Location</th>
                          <th className="py-2.5 px-3">Agenda Highlights</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {meetings.map((meeting) => {
                          const att = meeting.attendees.find(
                            (a) => a.memberId === viewingMember.id
                          );
                          const isPresent = att?.status === 'Present';
                          return (
                            <tr key={meeting.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono text-slate-600">
                                {meeting.date}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-500">
                                {meeting.meetingCode}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 truncate max-w-xs">
                                {meeting.location}
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">
                                {meeting.agenda}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                    isPresent
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {isPresent ? 'Present' : 'Absent'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: Transaction History */}
              {detailTab === 'transactions' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-slate-800">
                    All Financial Inflows & Outflows for {viewingMember.fullName}
                  </h4>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Txn No</th>
                          <th className="py-2.5 px-3">Type</th>
                          <th className="py-2.5 px-3">Description</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {transactions
                          .filter((t) => t.memberId === viewingMember.id)
                          .map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono text-slate-600">
                                {tx.date}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-500">
                                {tx.transactionNo}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-700">
                                {tx.type}
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">
                                {tx.description}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-mono font-bold ${
                                  tx.isCredit ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {tx.isCredit ? '+' : '-'}₹
                                {tx.amount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>Member ID: {viewingMember.memberCode}</span>
              <button
                onClick={() => setViewingMember(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold transition"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
