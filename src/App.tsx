import React, { useState, useEffect } from 'react';
import { ShieldAlert, Building2, CloudUpload, X } from 'lucide-react';
import { SHGProvider, useSHG } from './context/SHGContext';
import { Sidebar, TabType } from './components/Sidebar';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { MembersView } from './views/MembersView';
import { SavingsView } from './views/SavingsView';
import { LoansView } from './views/LoansView';
import { MeetingsView } from './views/MeetingsView';
import { AppointmentsAdminView } from './views/AppointmentsAdminView';
import { TransactionsView } from './views/TransactionsView';
import { ReportsView } from './views/ReportsView';
import { NotificationsView } from './views/NotificationsView';
import { SettingsView } from './views/SettingsView';
import { AboutProjectView } from './views/AboutProjectView';
import { MemberDashboardView } from './views/MemberDashboardView';
import { AdminManagementView } from './views/AdminManagementView';
import { AccountSettingsView } from './views/AccountSettingsView';

const MainApp: React.FC = () => {
  const {
    authLoading,
    currentUser,
    isSuperAdmin,
    hasPermission,
    cloudBackupAccount,
    connectCloudBackup,
  } = useSHG();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [backupBannerDismissed, setBackupBannerDismissed] = useState(false);

  // Reset default landing tab whenever session changes
  useEffect(() => {
    setActiveTab('dashboard');
  }, [currentUser?.uid]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-700">
        <div className="w-14 h-14 rounded-2xl bg-emerald-900 text-emerald-300 flex items-center justify-center shadow-lg mb-4 animate-pulse">
          <Building2 className="w-7 h-7" />
        </div>
        <div className="text-sm font-bold text-slate-800">e-SHG Samriddhi Portal</div>
        <div className="text-xs text-slate-500 mt-1">Verifying secure session...</div>
      </div>
    );
  }

  // If not logged in, show Login Selection / Portal
  if (!currentUser) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  // If logged in as an individual SHG Member, show Member Portal (strict data isolation)
  if (currentUser.userType === 'member') {
    return (
      <>
        <MemberDashboardView />
        <ToastContainer />
      </>
    );
  }

  const canAccessTab = (tab: TabType): boolean => {
    switch (tab) {
      case 'dashboard':
      case 'notifications':
      case 'account':
      case 'about':
        return true;
      case 'members':
        return hasPermission('manage_members') || hasPermission('view_reports');
      case 'savings':
        return hasPermission('manage_savings') || hasPermission('view_reports');
      case 'loans':
        return hasPermission('manage_loans') || hasPermission('view_reports');
      case 'meetings':
        return hasPermission('manage_meetings') || hasPermission('view_reports');
      case 'appointments':
        return hasPermission('manage_appointments') || hasPermission('view_reports');
      case 'transactions':
        return hasPermission('manage_transactions') || hasPermission('view_reports');
      case 'reports':
        return hasPermission('view_reports');
      case 'access-control':
        return isSuperAdmin;
      case 'settings':
        return hasPermission('manage_shg_settings');
      default:
        return false;
    }
  };

  const handleOpenQuickModal = (type: 'member' | 'savings' | 'loan' | 'meeting') => {
    switch (type) {
      case 'member':
        if (canAccessTab('members')) setActiveTab('members');
        break;
      case 'savings':
        if (canAccessTab('savings')) setActiveTab('savings');
        break;
      case 'loan':
        if (canAccessTab('loans')) setActiveTab('loans');
        break;
      case 'meeting':
        if (canAccessTab('meetings')) setActiveTab('meetings');
        break;
    }
  };

  const renderRestrictedNotice = () => (
    <div className="max-w-lg mx-auto mt-10 bg-white rounded-3xl p-8 border border-rose-200 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-extrabold text-slate-900">Module Access Restricted</h2>
      <p className="text-xs text-slate-600 leading-relaxed">
        Your assigned administrative role (<strong>{currentUser.role}</strong>) does not have permission to open this module. Contact your SHG Super Admin if you require access.
      </p>
      <button
        type="button"
        onClick={() => setActiveTab('dashboard')}
        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
      >
        Return to Dashboard
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-slate-800 antialiased font-sans">
      {/* Sidebar (Desktop permanent, Mobile off-canvas drawer) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpenMobile={isOpenMobile}
        setIsOpenMobile={setIsOpenMobile}
      />

      {/* Main Body */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setIsOpenMobile={setIsOpenMobile}
          onOpenQuickModal={handleOpenQuickModal}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!cloudBackupAccount && !backupBannerDismissed && (
            <div className="mb-5 bg-amber-50 border border-amber-200/90 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-950">
                <CloudUpload className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong>Keep your Admin &amp; Member logins permanent:</strong> Connect Google Cloud Backup once so your accounts and SHG records survive server restarts automatically.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void connectCloudBackup()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Connect Cloud Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBackupBannerDismissed(true)}
                  aria-label="Dismiss cloud backup reminder"
                  className="p-1.5 text-amber-700 hover:text-amber-950 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {!canAccessTab(activeTab) ? (
            renderRestrictedNotice()
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  setActiveTab={setActiveTab}
                  onOpenQuickModal={handleOpenQuickModal}
                />
              )}

              {activeTab === 'members' && (
                <MembersView
                  onNavigateToAccessControl={() => setActiveTab('access-control')}
                />
              )}

              {activeTab === 'savings' && <SavingsView />}

              {activeTab === 'loans' && <LoansView />}

              {activeTab === 'meetings' && <MeetingsView />}

              {activeTab === 'appointments' && <AppointmentsAdminView />}

              {activeTab === 'transactions' && <TransactionsView />}

              {activeTab === 'reports' && <ReportsView />}

              {activeTab === 'notifications' && (
                <NotificationsView setActiveTab={setActiveTab} />
              )}

              {activeTab === 'access-control' && <AdminManagementView />}

              {activeTab === 'settings' && <SettingsView />}

              {activeTab === 'account' && <AccountSettingsView />}

              {activeTab === 'about' && <AboutProjectView />}
            </>
          )}
        </main>
      </div>

      {/* Toast notifications container */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <SHGProvider>
      <MainApp />
    </SHGProvider>
  );
}
