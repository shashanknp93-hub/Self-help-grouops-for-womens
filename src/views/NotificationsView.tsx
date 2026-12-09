import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Calendar,
  AlertTriangle,
  FileCheck2,
  Megaphone,
  Check,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { TabType } from '../components/Sidebar';

interface NotificationsViewProps {
  setActiveTab: (tab: TabType) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ setActiveTab }) => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    stats,
  } = useSHG();

  const [filterType, setFilterType] = useState('All');

  const filtered = notifications.filter((notif) => {
    if (filterType === 'All') return true;
    if (filterType === 'Unread') return !notif.read;
    return notif.type === filterType;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Notifications & System Alerts
          </h2>
          <p className="text-xs text-slate-500">
            Upcoming deadlines, meeting notices, and loan recovery alerts
          </p>
        </div>

        {stats.unreadNotificationsCount > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className="bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-300 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-xs transition flex items-center gap-1.5 self-start sm:self-auto"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'All', label: 'All Alerts' },
          { id: 'Unread', label: `Unread (${stats.unreadNotificationsCount})` },
          { id: 'meeting', label: 'Meetings' },
          { id: 'loan_due', label: 'Loan Repayments' },
          { id: 'application', label: 'Loan Applications' },
          { id: 'announcement', label: 'Announcements' },
        ].map((btn) => (
          <button
            key={btn.id}
            onClick={() => setFilterType(btn.id)}
            className={`text-xs px-3.5 py-2 rounded-xl font-bold transition ${
              filterType === btn.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Notification Cards List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-200/80">
            <Bell className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <h3 className="font-bold text-slate-700 text-sm">No notifications here</h3>
            <p className="text-xs text-slate-400 mt-1">
              You are all caught up with your group alerts.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            let icon = <Megaphone className="w-5 h-5 text-blue-600" />;
            let badgeBg = 'bg-blue-50 text-blue-800 border-blue-200';

            if (item.type === 'meeting') {
              icon = <Calendar className="w-5 h-5 text-purple-600" />;
              badgeBg = 'bg-purple-50 text-purple-800 border-purple-200';
            } else if (item.type === 'loan_due') {
              icon = <AlertTriangle className="w-5 h-5 text-amber-600" />;
              badgeBg = 'bg-amber-50 text-amber-800 border-amber-200';
            } else if (item.type === 'application') {
              icon = <FileCheck2 className="w-5 h-5 text-teal-600" />;
              badgeBg = 'bg-teal-50 text-teal-800 border-teal-200';
            }

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs ${
                  !item.read
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`text-sm ${
                          !item.read
                            ? 'font-extrabold text-slate-900'
                            : 'font-semibold text-slate-700'
                        }`}
                      >
                        {item.title}
                      </h4>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      )}
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${badgeBg}`}>
                        {item.type.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl">
                      {item.message}
                    </p>
                    <div className="text-[11px] text-slate-400 mt-1.5 font-mono">
                      Received on: {item.date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {!item.read && (
                    <button
                      onClick={() => markNotificationRead(item.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                    >
                      Mark read
                    </button>
                  )}
                  {item.actionTab && (
                    <button
                      onClick={() => {
                        markNotificationRead(item.id);
                        setActiveTab(item.actionTab as TabType);
                      }}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1"
                    >
                      <span>Open Tab</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
