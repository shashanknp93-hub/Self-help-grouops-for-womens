import React, { useState } from 'react';
import {
  Menu,
  Bell,
  Search,
  PlusCircle,
  PiggyBank,
  UserPlus,
  HandCoins,
  CalendarPlus,
  CheckCheck,
  ExternalLink,
  LogOut,
  User,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';
import { TabType } from './Sidebar';

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  setIsOpenMobile: (open: boolean) => void;
  onOpenQuickModal: (type: 'member' | 'savings' | 'loan' | 'meeting') => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  setIsOpenMobile,
  onOpenQuickModal,
}) => {
  const {
    stats,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    settings,
    currentUser,
    hasPermission,
    logout,
  } = useSHG();
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showQuickMenu, setShowQuickMenu] = useState(false);

  const canRecordSavings = hasPermission('manage_savings');
  const canManageMembers = hasPermission('manage_members');
  const canManageLoans = hasPermission('manage_loans');
  const canManageMeetings = hasPermission('manage_meetings');
  const hasAnyQuickAction =
    canRecordSavings || canManageMembers || canManageLoans || canManageMeetings;

  const getPageTitle = (tab: TabType) => {
    switch (tab) {
      case 'dashboard':
        return {
          title: 'SHG Executive Dashboard',
          subtitle: `Overview for ${settings.shgName} (${settings.village}, ${settings.district}, ${settings.state})`,
        };
      case 'members':
        return {
          title: 'Member Directory & Profiles',
          subtitle: 'Manage member enrolment, KYC details, and individual passbooks',
        };
      case 'savings':
        return {
          title: 'Monthly Savings Management',
          subtitle: 'Track recurring deposits, member contributions & collection receipts',
        };
      case 'loans':
        return {
          title: 'Micro-Loan Portfolio',
          subtitle: 'Sanction loans, track monthly installments, and monitor outstanding dues',
        };
      case 'meetings':
        return {
          title: 'SHG Meetings & Attendance',
          subtitle: 'Schedule monthly samiti sabhas, record attendance, and document minutes',
        };
      case 'appointments':
        return {
          title: 'Bookings & Appointments Admin Panel',
          subtitle: 'View, manage, edit, or cancel appointment bookings stored in Supabase',
        };
      case 'transactions':
        return {
          title: 'Financial Cash Book & Ledger',
          subtitle: 'Complete chronological record of all group inflows and expenditures',
        };
      case 'reports':
        return {
          title: 'Reports & Statements',
          subtitle: 'Audit-ready financial statements, passbook summaries, and print sheets',
        };
      case 'notifications':
        return {
          title: 'Alerts & Notifications',
          subtitle: 'Meeting alerts, loan repayment reminders, and group announcements',
        };
      case 'access-control':
        return {
          title: 'Super Admin Users, Roles & Access Control',
          subtitle: 'Provision SHG administrators and members, assign permissions, and review audit logs',
        };
      case 'settings':
        return {
          title: 'Self-Help Group Profile & Settings',
          subtitle: 'Official registration numbers, bank accounts, and samiti office bearers',
        };
      case 'account':
        return {
          title: 'My Account & Security',
          subtitle: 'Manage your permitted profile fields, email verification, and password',
        };
      case 'about':
        return {
          title: 'About the Project',
          subtitle: 'Academic background, community problem statement, and digital impact',
        };
      default:
        return {
          title: 'SHG Digital Portal',
          subtitle: 'Empowering women micro-enterprises and community savings',
        };
    }
  };

  const { title, subtitle } = getPageTitle(activeTab);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3.5 transition-all no-print">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger & Titles */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOpenMobile(true)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 leading-tight">
              {title}
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block truncate max-w-lg">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Fund Balance Pill */}
          <div className="hidden md:flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-full text-xs font-medium text-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Group Fund Balance:</span>
            <span className="font-bold text-emerald-950 font-mono text-sm">
              ₹{stats.netGroupBalance.toLocaleString('en-IN')}
            </span>
          </div>

          {/* Quick Action Button with dropdown */}
          {hasAnyQuickAction && (
            <div className="relative">
              <button
                onClick={() => {
                  setShowQuickMenu(!showQuickMenu);
                  setShowNotifMenu(false);
                }}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs sm:text-sm font-semibold px-3 py-2 rounded-lg shadow-sm shadow-emerald-700/20 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Quick Action</span>
              </button>

              {showQuickMenu && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowQuickMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 animate-in fade-in-50 duration-150">
                    <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Add New Record
                    </div>
                    {canRecordSavings && (
                      <button
                        onClick={() => {
                          onOpenQuickModal('savings');
                          setShowQuickMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 font-medium"
                      >
                        <PiggyBank className="w-4 h-4 text-emerald-600" />
                        Record Savings Deposit
                      </button>
                    )}
                    {canManageMembers && (
                      <button
                        onClick={() => {
                          onOpenQuickModal('member');
                          setShowQuickMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 font-medium"
                      >
                        <UserPlus className="w-4 h-4 text-blue-600" />
                        Register New Member
                      </button>
                    )}
                    {canManageLoans && (
                      <button
                        onClick={() => {
                          onOpenQuickModal('loan');
                          setShowQuickMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 font-medium"
                      >
                        <HandCoins className="w-4 h-4 text-amber-600" />
                        Apply / Issue Loan
                      </button>
                    )}
                    {canManageMeetings && (
                      <button
                        onClick={() => {
                          onOpenQuickModal('meeting');
                          setShowQuickMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 font-medium"
                      >
                        <CalendarPlus className="w-4 h-4 text-purple-600" />
                        Schedule Meeting
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Notification Button */}
          <div className="relative">
            <button
              onClick={() => {
                setShowNotifMenu(!showNotifMenu);
                setShowQuickMenu(false);
              }}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 relative transition"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {stats.unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white"></span>
              )}
            </button>

            {showNotifMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowNotifMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-40 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-800">Alerts & Notices</span>
                      {stats.unreadNotificationsCount > 0 && (
                        <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {stats.unreadNotificationsCount} new
                        </span>
                      )}
                    </div>
                    {stats.unreadNotificationsCount > 0 && (
                      <button
                        onClick={() => void markAllNotificationsRead()}
                        className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications right now
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-3.5 hover:bg-slate-50 transition cursor-pointer text-left ${
                            !notif.read ? 'bg-emerald-50/40' : ''
                          }`}
                          onClick={() => {
                            void markNotificationRead(notif.id);
                            if (notif.actionTab) {
                              setActiveTab(notif.actionTab as TabType);
                              setShowNotifMenu(false);
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4
                              className={`text-xs ${
                                !notif.read
                                  ? 'font-bold text-slate-900'
                                  : 'font-semibold text-slate-700'
                              }`}
                            >
                              {notif.title}
                            </h4>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {notif.date}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                    <button
                      onClick={() => {
                        setActiveTab('notifications');
                        setShowNotifMenu(false);
                      }}
                      className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold flex items-center justify-center gap-1 w-full py-1"
                    >
                      <span>View all notifications</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User profile & Logout */}
          {currentUser && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                title="My Account & Security"
                className="hidden lg:flex flex-col text-right hover:bg-slate-50 px-2 py-1 rounded-lg transition cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-800 leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold">
                  {currentUser.role}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                title="Account & Password Settings"
                className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 transition cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => void logout()}
                title="Sign out of portal"
                className="flex items-center gap-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-500" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
