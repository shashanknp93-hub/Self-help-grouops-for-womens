import React from 'react';
import {
  LayoutDashboard,
  Users,
  PiggyBank,
  HandCoins,
  CalendarCheck,
  Receipt,
  FileBarChart2,
  Bell,
  Settings,
  GraduationCap,
  LogOut,
  Building2,
  X,
  UserCheck,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useSHG } from '../context/SHGContext';

export type TabType =
  | 'dashboard'
  | 'members'
  | 'savings'
  | 'loans'
  | 'meetings'
  | 'appointments'
  | 'transactions'
  | 'reports'
  | 'notifications'
  | 'access-control'
  | 'settings'
  | 'account'
  | 'about';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpenMobile,
  setIsOpenMobile,
}) => {
  const {
    stats,
    settings,
    currentUser,
    logout,
    appointments,
    isSuperAdmin,
    hasPermission,
    managedUsers,
  } = useSHG();

  const allNavItems: {
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeColor?: string;
    visible: boolean;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, visible: true },
    {
      id: 'members',
      label: 'Members',
      icon: Users,
      badge: stats.totalMembers,
      visible: hasPermission('manage_members') || hasPermission('view_reports'),
    },
    {
      id: 'savings',
      label: 'Savings',
      icon: PiggyBank,
      visible: hasPermission('manage_savings') || hasPermission('view_reports'),
    },
    {
      id: 'loans',
      label: 'Loans',
      icon: HandCoins,
      badge: stats.activeLoansCount,
      visible: hasPermission('manage_loans') || hasPermission('view_reports'),
    },
    {
      id: 'meetings',
      label: 'Meetings',
      icon: CalendarCheck,
      badge: stats.upcomingMeeting ? 'Next' : undefined,
      badgeColor: 'bg-emerald-100 text-emerald-700',
      visible: hasPermission('manage_meetings') || hasPermission('view_reports'),
    },
    {
      id: 'appointments',
      label: 'Bookings Admin',
      icon: UserCheck,
      badge: appointments.filter((a) => a.status !== 'Cancelled').length,
      badgeColor: 'bg-indigo-500 text-white',
      visible: hasPermission('manage_appointments') || hasPermission('view_reports'),
    },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: Receipt,
      visible: hasPermission('manage_transactions') || hasPermission('view_reports'),
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: FileBarChart2,
      visible: hasPermission('view_reports'),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: stats.unreadNotificationsCount > 0 ? stats.unreadNotificationsCount : undefined,
      badgeColor: 'bg-rose-500 text-white',
      visible: true,
    },
    {
      id: 'access-control',
      label: 'Super Admin & Users',
      icon: ShieldCheck,
      badge: managedUsers.length > 0 ? managedUsers.length : undefined,
      badgeColor: 'bg-amber-400 text-slate-950 font-bold',
      visible: isSuperAdmin,
    },
    {
      id: 'settings',
      label: 'SHG Settings',
      icon: Settings,
      visible: hasPermission('manage_shg_settings'),
    },
    {
      id: 'account',
      label: 'My Account & Security',
      icon: KeyRound,
      visible: true,
    },
    {
      id: 'about',
      label: 'About Project',
      icon: GraduationCap,
      visible: true,
    },
  ];

  const navItems = allNavItems.filter((item) => item.visible);

  const handleNavClick = (id: TabType) => {
    setActiveTab(id);
    setIsOpenMobile(false);
  };

  const regSuffix = settings.registrationNo
    ? settings.registrationNo.split('/').slice(-2).join('/')
    : currentUser?.shgId || 'Active';

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-40 w-72 bg-emerald-950 text-emerald-50 flex flex-col transition-transform duration-300 ease-in-out border-r border-emerald-900/60 no-print ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-emerald-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-300 flex items-center justify-center text-emerald-950 shadow-md">
              <Building2 className="w-5 h-5 text-emerald-950 stroke-[2.2]" />
            </div>
            <div>
              <div className="font-bold text-base text-white tracking-tight flex items-center gap-1.5">
                <span>e-SHG Samriddhi</span>
              </div>
              <p className="text-[11px] text-emerald-300/80 font-medium truncate max-w-[160px]">
                {settings.shgName || currentUser?.shgName}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpenMobile(false)}
            className="lg:hidden text-emerald-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Location / Village pill badge */}
        <div className="px-5 py-2.5 bg-emerald-900/40 text-[11px] text-emerald-300/90 flex items-center justify-between border-b border-emerald-900/40">
          <span className="flex items-center gap-1.5 truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            {settings.village || 'Registered SHG'}{settings.district ? `, ${settings.district}` : ''}
          </span>
          <span className="text-[10px] bg-emerald-800/80 px-2 py-0.5 rounded text-emerald-200 uppercase font-semibold tracking-wider">
            Active
          </span>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin">
          <div className="text-[10px] font-bold text-emerald-400/70 uppercase tracking-wider px-3 mb-2">
            Main Management
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/40 font-semibold'
                    : 'text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-emerald-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      item.badgeColor || (isActive ? 'bg-emerald-800 text-white' : 'bg-emerald-900/90 text-emerald-300')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-emerald-900/60 bg-emerald-950/80">
          <div className="bg-emerald-900/40 rounded-xl p-3 border border-emerald-800/40">
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => handleNavClick('account')}
                className="flex items-center gap-2.5 text-left hover:opacity-90 transition cursor-pointer"
                title="Open My Account & Security"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs border border-emerald-500/50">
                  {currentUser?.name ? currentUser.name[0].toUpperCase() : 'A'}
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-white truncate max-w-[120px]">
                    {currentUser?.name || 'Administrator'}
                  </div>
                  <div className="text-[10px] text-emerald-300/80 truncate max-w-[120px]">
                    {currentUser?.role || 'Executive'}
                  </div>
                </div>
              </button>
              <button
                onClick={() => void logout()}
                title="Log Out"
                className="text-emerald-300 hover:text-rose-300 hover:bg-emerald-800/60 p-1.5 rounded-lg transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-emerald-400/80 flex items-center justify-between pt-1 border-t border-emerald-800/40">
              <span>SHG Ref:</span>
              <span className="font-mono text-emerald-200 truncate max-w-[125px]">
                {regSuffix}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
