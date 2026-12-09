import React, { useState } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  FileText,
  X,
  Search,
  CheckCheck,
  Percent,
  Database,
  Phone,
  Mail,
  UserCheck,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { AttendanceRecord, Meeting } from '../types';

export const MeetingsView: React.FC = () => {
  const {
    meetings,
    appointments,
    members,
    scheduleMeeting,
    bookAppointment,
    updateMeetingAttendance,
    settings,
    hasPermission,
  } = useSHG();

  const canManageMeetings = hasPermission('manage_meetings');
  const canManageAppointments = hasPermission('manage_appointments');

  // Modals
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [isSavingAppointment, setIsSavingAppointment] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  // Schedule Form
  const initialScheduleForm = {
    date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    time: '03:30 PM',
    location: 'Sundaranagar Grama Panchayat Hall, Bengaluru Rural',
    agenda: 'Monthly savings collection, review of micro-loan applications, Dasara cooperative sales planning',
    notes: 'Please bring your member passbooks and loan installment cash/UPI confirmation.',
  };
  const [scheduleForm, setScheduleForm] = useState(initialScheduleForm);

  // Appointment Booking Form (Connected to Supabase)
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

  // Attendance Sheet state (for the currently opened meeting)
  const [currentAttendees, setCurrentAttendees] = useState<AttendanceRecord[]>([]);
  const [currentNotes, setCurrentNotes] = useState('');

  const handleOpenAttendance = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    // Ensure all current members exist in attendees list
    const attendeeMap = new Map(meeting.attendees.map((a) => [a.memberId, a]));
    const fullAttendees: AttendanceRecord[] = members.map((m) => {
      const existing = attendeeMap.get(m.id);
      return (
        existing || {
          memberId: m.id,
          memberName: m.fullName,
          status: 'Present',
        }
      );
    });
    setCurrentAttendees(fullAttendees);
    setCurrentNotes(meeting.notes || '');
  };

  const toggleAttendanceStatus = (memberId: string) => {
    setCurrentAttendees((prev) =>
      prev.map((a) =>
        a.memberId === memberId
          ? { ...a, status: a.status === 'Present' ? 'Absent' : 'Present' }
          : a
      )
    );
  };

  const markAll = (status: 'Present' | 'Absent') => {
    setCurrentAttendees((prev) =>
      prev.map((a) => ({ ...a, status }))
    );
  };

  const handleSaveAttendance = async () => {
    if (!canManageMeetings || !selectedMeeting) return;
    await updateMeetingAttendance(selectedMeeting.id, currentAttendees, currentNotes);
    setSelectedMeeting(null);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMeetings) return;
    await scheduleMeeting(scheduleForm);
    setShowScheduleModal(false);
    setScheduleForm(initialScheduleForm);
  };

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

  // Metrics
  const completedMeetings = meetings.filter((m) => m.status === 'Completed');
  const avgAttendancePct =
    completedMeetings.length > 0
      ? Math.round(
          (completedMeetings.reduce((sum, m) => sum + (m.totalPresent / (members.length || 1)), 0) /
            completedMeetings.length) *
            100
        )
      : 95;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            SHG Meetings, Sabhas & Appointment Bookings
          </h2>
          <p className="text-xs text-slate-500">
            Schedule community meetings, record attendance, and book member consultations synced with Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {canManageAppointments && (
            <button
              onClick={() => setShowAppointmentModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>Book SHG Appointment</span>
            </button>
          )}

          {canManageMeetings && (
            <button
              onClick={() => setShowScheduleModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Schedule New Meeting</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Meetings Documented
          </span>
          <div className="mt-2 text-2xl font-extrabold text-slate-800 font-mono">
            {meetings.length} Sabhas
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {completedMeetings.length} completed, {meetings.length - completedMeetings.length} scheduled
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Average Member Attendance
          </span>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 flex items-center gap-1.5">
            <span>{avgAttendancePct}%</span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              High Participation
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Across active group membership
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Next Scheduled Sabha
          </span>
          <div className="mt-2 text-lg font-bold text-purple-900 truncate">
            {meetings.find((m) => m.status === 'Scheduled')?.date || 'None'}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            {meetings.find((m) => m.status === 'Scheduled')?.location || 'At Gram Panchayat'}
          </p>
        </div>
      </div>

      {/* Meetings Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">
            Meeting Records & Attendance Registers
          </h3>
          <span className="text-xs text-slate-400">
            Click &apos;Open Attendance&apos; to mark present/absent
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Meeting Date & Code</th>
                <th className="py-3 px-4">Location & Time</th>
                <th className="py-3 px-3">Members Present</th>
                <th className="py-3 px-4">Agenda Highlights</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meetings.map((meeting) => {
                const presentCount =
                  meeting.totalPresent ||
                  meeting.attendees.filter((a) => a.status === 'Present').length;
                const totalMembersInMeeting = meeting.attendees.length || members.length;
                const attendancePct =
                  totalMembersInMeeting > 0
                    ? Math.round((presentCount / totalMembersInMeeting) * 100)
                    : 100;

                return (
                  <tr key={meeting.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono text-xs">
                      <div className="font-bold text-slate-900 text-sm">
                        {meeting.date}
                      </div>
                      <div className="text-emerald-700 font-semibold">
                        {meeting.meetingCode}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 text-xs flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{meeting.location}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{meeting.time}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="font-mono font-bold text-slate-800">
                          {presentCount} / {totalMembersInMeeting}
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          {attendancePct}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="text-xs text-slate-700 line-clamp-2 max-w-sm">
                        {meeting.agenda}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          meeting.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {meeting.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenAttendance(meeting)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 mx-auto"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        <span>Attendance & Notes</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Attendance Overview Matrix */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm sm:text-base text-slate-800">
            Member Attendance Rate Breakdown
          </h3>
          <span className="text-xs text-slate-400">
            Attendance compliance across all meetings
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {members.map((m) => {
            const completed = meetings.filter((mt) => mt.status === 'Completed');
            const attendedCount = completed.filter((mt) =>
              mt.attendees.some((a) => a.memberId === m.id && a.status === 'Present')
            ).length;
            const pct = completed.length > 0 ? Math.round((attendedCount / completed.length) * 100) : 100;
            return (
              <div
                key={m.id}
                className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between"
              >
                <div className="truncate mr-2">
                  <div className="text-xs font-bold text-slate-800 truncate">
                    {m.fullName}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {attendedCount} of {completed.length} sabhas
                  </div>
                </div>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    pct >= 90
                      ? 'bg-emerald-100 text-emerald-800'
                      : pct >= 75
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Booked Appointments Section (Synced with Supabase) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-indigo-50/40">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                SHG Office & Bank Sakhi Appointment Bookings
              </h3>
              <p className="text-[11px] text-slate-500">
                Appointments submitted via the booking form are automatically saved to the connected Supabase database (Project: dwxsrhdosxhszvtsarkx)
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAppointmentModal(true)}
            className="text-xs font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 px-3 py-1.5 rounded-lg transition self-start sm:self-auto"
          >
            + New Appointment Booking
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Member / Visitor</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">Service / Consultation Type</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <tr key={apt.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-mono text-xs">
                    <div className="font-bold text-slate-900">{apt.date}</div>
                    <div className="text-indigo-600 font-semibold">{apt.time}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-800">{apt.name}</div>
                    {apt.memberCode && (
                      <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
                        {apt.memberCode}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{apt.phone}</span>
                    </div>
                    {apt.email && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>{apt.email}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 text-xs">
                    {apt.serviceType}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                    {apt.notes || '—'}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {apt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
                    Automatically synced to Supabase Database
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

      {/* SCHEDULE MEETING MODAL */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Schedule SHG Samiti Sabha</h3>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Meeting Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduleForm.date}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, date: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Meeting Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 03:30 PM"
                    value={scheduleForm.time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, time: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Location / Venue <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Panchayat Bhavan Hall / Anganwadi Center"
                  value={scheduleForm.location}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, location: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Meeting Agenda Items <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe items for discussion (savings collection, loans, banking)..."
                  value={scheduleForm.agenda}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, agenda: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Special Notes / Notice
                </label>
                <input
                  type="text"
                  placeholder="e.g. Please bring monthly passbooks and Aadhaar photocopy"
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
                  className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition"
                >
                  Schedule Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ATTENDANCE & MINUTES SHEET MODAL */}
      {selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in-50 zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <span>Mark Attendance & Minutes</span>
                  <span className="text-xs bg-emerald-800 text-emerald-200 px-2 py-0.5 rounded font-mono">
                    {selectedMeeting.meetingCode}
                  </span>
                </h3>
                <p className="text-xs text-emerald-300 mt-0.5">
                  {selectedMeeting.date} at {selectedMeeting.time} • {selectedMeeting.location}
                </p>
              </div>
              <button
                onClick={() => setSelectedMeeting(null)}
                className="text-emerald-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Quick Actions for Attendance */}
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-xs font-semibold text-slate-700">
                  Total Present:{' '}
                  <span className="font-extrabold text-emerald-700 font-mono text-sm">
                    {currentAttendees.filter((a) => a.status === 'Present').length}
                  </span>{' '}
                  / {currentAttendees.length} (
                  {Math.round(
                    (currentAttendees.filter((a) => a.status === 'Present').length /
                      (currentAttendees.length || 1)) *
                      100
                  )}
                  %)
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => markAll('Present')}
                    className="px-2.5 py-1 text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded-lg transition"
                  >
                    Mark All Present
                  </button>
                  <button
                    type="button"
                    onClick={() => markAll('Absent')}
                    className="px-2.5 py-1 text-xs bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-lg transition"
                  >
                    Mark All Absent
                  </button>
                </div>
              </div>

              {/* Members Attendance Roster */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Member Roster (Tap to toggle Present / Absent)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {currentAttendees.map((att) => {
                    const isPresent = att.status === 'Present';
                    return (
                      <div
                        key={att.memberId}
                        onClick={() => toggleAttendanceStatus(att.memberId)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer select-none transition ${
                          isPresent
                            ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                            : 'bg-rose-50/60 border-rose-200 text-rose-950'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {isPresent ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500" />
                          )}
                          <span className="text-xs font-bold truncate max-w-[150px]">
                            {att.memberName}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            isPresent
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {att.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Meeting Minutes & Resolution Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Minutes of Meeting & Resolutions Passed
                </label>
                <textarea
                  rows={3}
                  value={currentNotes}
                  onChange={(e) => setCurrentNotes(e.target.value)}
                  placeholder="Record summary of decisions, loan approvals, bank visits, or community action discussed..."
                  className="w-full text-xs sm:text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedMeeting(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAttendance}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                Save Attendance & Minutes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
