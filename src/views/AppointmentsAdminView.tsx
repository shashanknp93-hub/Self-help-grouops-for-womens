import React, { useState } from 'react';
import {
  Database,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Clock,
  Phone,
  Mail,
  UserCheck,
  Edit2,
  XCircle,
  Trash2,
  CheckCircle2,
  Eye,
  Plus,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { AppointmentBooking } from '../types';

export const AppointmentsAdminView: React.FC = () => {
  const {
    appointments,
    members,
    bookAppointment,
    refreshAppointments,
    updateAppointment,
    cancelAppointment,
    deleteAppointment,
    showToast,
  } = useSHG();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modals
  const [showNewModal, setShowNewModal] = useState(false);
  const [viewingBooking, setViewingBooking] = useState<AppointmentBooking | null>(null);
  const [editingBooking, setEditingBooking] = useState<AppointmentBooking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<AppointmentBooking | null>(null);
  const [deletingBooking, setDeletingBooking] = useState<AppointmentBooking | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialNewForm = {
    name: '',
    phone: '',
    email: '',
    memberCode: '',
    date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    time: '11:00 AM',
    serviceType: 'Micro-Loan Counseling & Application Review',
    notes: '',
  };
  const [newForm, setNewForm] = useState(initialNewForm);

  const handleRefreshFromSupabase = async () => {
    setIsRefreshing(true);
    try {
      await refreshAppointments();
      showToast('Bookings synchronized with Supabase database.', 'info', 'Database Synced');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSelectMemberForNew = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    if (member) {
      setNewForm({
        ...newForm,
        name: member.fullName,
        phone: member.phone,
        email: `${member.fullName.toLowerCase().replace(/[^a-z]/g, '')}.shg@pragathi.org`,
        memberCode: member.memberCode,
      });
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await bookAppointment(newForm);
      setShowNewModal(false);
      setNewForm(initialNewForm);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setIsSubmitting(true);
    try {
      await updateAppointment(editingBooking.id, {
        name: editingBooking.name,
        phone: editingBooking.phone,
        email: editingBooking.email,
        memberCode: editingBooking.memberCode,
        date: editingBooking.date,
        time: editingBooking.time,
        serviceType: editingBooking.serviceType,
        notes: editingBooking.notes,
        status: editingBooking.status,
      });
      setEditingBooking(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setIsSubmitting(true);
    try {
      await cancelAppointment(cancellingBooking.id);
      setCancellingBooking(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBooking) return;
    setIsSubmitting(true);
    try {
      await deleteAppointment(deletingBooking.id);
      setDeletingBooking(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered appointments
  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch =
      apt.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (apt.memberCode && apt.memberCode.toLowerCase().includes(searchTerm.toLowerCase())) ||
      apt.serviceType.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || apt.status === statusFilter;
    const matchesDate = !dateFilter || apt.date === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  // Summary metrics
  const totalCount = appointments.length;
  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;
  const pendingCount = appointments.filter((a) => a.status === 'Pending').length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'Cancelled').length;

  const getStatusBadge = (status: AppointmentBooking['status']) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Completed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Cancelled':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Header Banner */}
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="bg-indigo-500/30 text-indigo-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-indigo-400/30 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-indigo-300" />
              Supabase Connected (dwxsrhdosxhszvtsarkx)
            </span>
            <span className="bg-emerald-500/20 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-emerald-400/30">
              Live Admin Panel
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Appointments & Bookings Admin Panel
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200/90 mt-1 max-w-2xl">
            Retrieve, view, edit, reschedule, or cancel member consultation bookings stored in your Supabase database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleRefreshFromSupabase}
            disabled={isRefreshing}
            className="bg-indigo-800/80 hover:bg-indigo-700 text-white border border-indigo-500/40 px-3.5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync from Supabase'}</span>
          </button>

          <button
            onClick={() => setShowNewModal(true)}
            className="bg-white text-indigo-950 hover:bg-indigo-50 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-indigo-700" />
            <span>New Appointment</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Bookings
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-800 font-mono">
            {totalCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">All database records</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
            Confirmed
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 font-mono">
            {confirmedCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Active scheduled slots</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
            Pending Review
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-700 font-mono">
            {pendingCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Awaiting confirmation</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
            Completed
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-blue-700 font-mono">
            {completedCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Consultations finished</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">
            Cancelled
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-rose-700 font-mono">
            {cancelledCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Cancelled appointments</p>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by member name, phone, email, ID code, or service..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-[10px] text-rose-600 font-bold ml-1 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Bookings Management Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-800">
              All Appointment Bookings ({filteredAppointments.length})
            </h3>
            <p className="text-xs text-slate-400">
              Click View, Edit, or Cancel to manage individual appointment records
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3.5 px-4">Appointment Date & Time</th>
                <th className="py-3.5 px-4">Member / Visitor</th>
                <th className="py-3.5 px-4">Contact Info</th>
                <th className="py-3.5 px-4">Consultation / Service Type</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                    No appointment bookings match your current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt) => (
                  <tr
                    key={apt.id}
                    className={`hover:bg-slate-50/80 transition ${
                      apt.status === 'Cancelled' ? 'opacity-65 bg-slate-50/40' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{apt.date}</span>
                      </div>
                      <div className="text-indigo-600 font-semibold flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{apt.time}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{apt.name}</div>
                      {apt.memberCode ? (
                        <span className="inline-block mt-0.5 text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">
                          {apt.memberCode}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">External / Visitor</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5 font-medium text-slate-700">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{apt.phone}</span>
                      </div>
                      {apt.email && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[160px]">{apt.email}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 text-xs sm:text-sm">
                        {apt.serviceType}
                      </div>
                      {apt.notes && (
                        <p className="text-xs text-slate-500 line-clamp-1 max-w-xs mt-0.5">
                          {apt.notes}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadge(
                          apt.status
                        )}`}
                      >
                        {apt.status === 'Confirmed' && <CheckCircle2 className="w-3 h-3" />}
                        {apt.status === 'Cancelled' && <XCircle className="w-3 h-3" />}
                        <span>{apt.status}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingBooking(apt)}
                          title="View Details"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200/80 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setEditingBooking({ ...apt })}
                          title="Edit / Reschedule Appointment"
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {apt.status !== 'Cancelled' && (
                          <button
                            onClick={() => setCancellingBooking(apt)}
                            title="Cancel Appointment"
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 transition flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}

                        <button
                          onClick={() => setDeletingBooking(apt)}
                          title="Delete Record"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200/60 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* VIEW APPOINTMENT DETAILS MODAL */}
      {viewingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base">Appointment Details</h3>
              </div>
              <button
                onClick={() => setViewingBooking(null)}
                className="text-indigo-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    Member / Visitor Name
                  </span>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {viewingBooking.name}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(
                    viewingBooking.status
                  )}`}
                >
                  {viewingBooking.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    Scheduled Date
                  </span>
                  <div className="font-mono font-bold text-slate-800 mt-0.5">
                    {viewingBooking.date}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    Time Slot
                  </span>
                  <div className="font-mono font-bold text-indigo-700 mt-0.5">
                    {viewingBooking.time}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    Phone Number
                  </span>
                  <div className="font-semibold text-slate-700 mt-0.5">
                    {viewingBooking.phone}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    Member Code
                  </span>
                  <div className="font-mono font-semibold text-slate-700 mt-0.5">
                    {viewingBooking.memberCode || 'N/A'}
                  </div>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase block">
                  Email Address
                </span>
                <div className="text-slate-700 mt-0.5">{viewingBooking.email || '—'}</div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase block">
                  Consultation / Service Type
                </span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {viewingBooking.serviceType}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase block">
                  Notes & Requirements
                </span>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 mt-1">
                  {viewingBooking.notes || 'No additional notes provided.'}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingBooking;
                    setViewingBooking(null);
                    setEditingBooking({ ...target });
                  }}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition"
                >
                  Edit Booking
                </button>
                <button
                  type="button"
                  onClick={() => setViewingBooking(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT / RESCHEDULE APPOINTMENT MODAL */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-base">Edit / Manage Appointment</h3>
                  <p className="text-[11px] text-indigo-300">
                    Changes automatically sync to Supabase Database
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingBooking(null)}
                className="text-indigo-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingBooking.name}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, name: e.target.value })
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
                    value={editingBooking.phone}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, phone: e.target.value })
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
                    value={editingBooking.email}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, email: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Booking Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editingBooking.status}
                    onChange={(e) =>
                      setEditingBooking({
                        ...editingBooking,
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
                    value={editingBooking.date}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, date: e.target.value })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Time Slot <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editingBooking.time}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, time: e.target.value })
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
                  value={editingBooking.serviceType}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, serviceType: e.target.value })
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
                  value={editingBooking.notes}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, notes: e.target.value })
                  }
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL APPOINTMENT CONFIRMATION MODAL */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-800">Cancel Appointment?</h3>
                <p className="text-xs text-slate-500">
                  This will mark the appointment for{' '}
                  <span className="font-bold text-slate-700">{cancellingBooking.name}</span> on{' '}
                  {cancellingBooking.date} as Cancelled.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Appointment
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {isSubmitting ? 'Updating...' : 'Yes, Cancel Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE APPOINTMENT CONFIRMATION MODAL */}
      {deletingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-800">Delete Booking Record?</h3>
                <p className="text-xs text-slate-500">
                  Are you sure you want to permanently delete the booking for{' '}
                  <span className="font-bold text-slate-700">{deletingBooking.name}</span> from the database?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBooking(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {isSubmitting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW APPOINTMENT MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-base">Book New SHG Appointment</h3>
                  <p className="text-[11px] text-indigo-300">
                    Automatically saved to Supabase Database
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-indigo-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Quick Fill from Registered SHG Member (Optional)
                </label>
                <select
                  onChange={(e) => handleSelectMemberForNew(e.target.value)}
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
                    value={newForm.name}
                    onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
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
                    value={newForm.phone}
                    onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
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
                    value={newForm.email}
                    onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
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
                    value={newForm.memberCode}
                    onChange={(e) => setNewForm({ ...newForm, memberCode: e.target.value })}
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
                    value={newForm.date}
                    onChange={(e) => setNewForm({ ...newForm, date: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Preferred Time <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newForm.time}
                    onChange={(e) => setNewForm({ ...newForm, time: e.target.value })}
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
                  value={newForm.serviceType}
                  onChange={(e) => setNewForm({ ...newForm, serviceType: e.target.value })}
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
                  value={newForm.notes}
                  onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center gap-1.5"
                >
                  <Database className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving...' : 'Confirm & Save to Supabase'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
