import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  Member,
  SavingsRecord,
  Loan,
  LoanRepayment,
  Meeting,
  Transaction,
  SHGSettings,
  SHGOrganization,
  NotificationItem,
  UserProfile,
  UserAccount,
  AttendanceRecord,
  AppointmentBooking,
  AuditLogEntry,
  AdminRole,
  PermissionKey,
  PermissionMap,
} from '../types';
import {
  fetchAppointmentsFromSupabase,
  saveAppointmentToSupabase,
  updateAppointmentInSupabase,
  deleteAppointmentFromSupabase,
} from '../lib/supabase';
import { sanitizeShgId } from '../lib/security';
import { computeLoanMetrics, roundCurrency } from '../lib/loanInterest';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, testFirestoreConnection } from '../lib/firebase';
import {
  connectGoogleCloudBackup,
  disconnectGoogleCloudBackup,
  loadWorkspaceBackupFromFirestore,
  saveWorkspaceBackupToFirestore,
} from '../lib/cloudSync';

export type CloudSyncStatus = 'disconnected' | 'syncing' | 'synced' | 'restoring' | 'error';

export interface CloudBackupAccount {
  uid: string;
  email: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message: string;
}

export interface InitializeSHGPayload {
  shgId: string;
  shgName: string;
  village: string;
  district: string;
  state: string;
  bankName: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  seedSampleLedger: boolean;
}

export interface CreateAdminPayload {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  role: Exclude<AdminRole, 'super_admin'>;
  tempPassword: string;
  permissions: PermissionMap;
}

export interface CreateMemberAccountPayload {
  existingMemberId?: string;
  fullName: string;
  memberCode?: string;
  username: string;
  email: string;
  phone: string;
  tempPassword: string;
  age?: number;
  gender?: Member['gender'];
  village?: string;
  address?: string;
  occupation?: string;
  emergencyContact?: string;
}

interface SHGContextType {
  // Auth & Tenant State
  authLoading: boolean;
  hasAnyShg: boolean | null;
  currentUser: UserProfile | null;
  shgOrg: SHGOrganization | null;
  lastShgId: string;
  isSuperAdmin: boolean;
  hasPermission: (key: PermissionKey) => boolean;

  // Persistent Cloud Backup (Firebase Firestore)
  cloudBackupAccount: CloudBackupAccount | null;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  connectCloudBackup: () => Promise<{ success: boolean; error?: string }>;
  disconnectCloudBackup: () => Promise<void>;
  syncCloudBackupNow: (silent?: boolean) => Promise<{ success: boolean; error?: string }>;
  restoreFromCloudBackup: () => Promise<{ success: boolean; error?: string }>;

  // Domain State (strictly scoped to current SHG)
  members: Member[];
  savings: SavingsRecord[];
  loans: Loan[];
  repayments: LoanRepayment[];
  meetings: Meeting[];
  appointments: AppointmentBooking[];
  transactions: Transaction[];
  settings: SHGSettings;
  notifications: NotificationItem[];
  managedUsers: UserAccount[];
  auditLogs: AuditLogEntry[];
  toasts: ToastMessage[];

  // Auth Actions
  initializeSHGAndSuperAdmin: (
    payload: InitializeSHGPayload
  ) => Promise<{ success: boolean; error?: string }>;
  loginAdmin: (
    usernameOrEmail: string,
    passwordInput: string,
    rememberMe?: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  loginMember: (
    memberIdOrUsernameOrEmail: string,
    passwordInput: string,
    shgIdInput?: string,
    rememberMe?: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (
    identifierOrEmail: string,
    shgIdInput?: string
  ) => Promise<{ success: boolean; error?: string; resolvedEmail?: string; message?: string }>;
  changeMyPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;
  sendMyVerificationEmail: () => Promise<{ success: boolean; error?: string }>;
  updateOwnProfile: (updates: {
    fullName: string;
    phone: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;

  // Super Admin Hierarchical Account & Role Management
  createManagedAdmin: (
    payload: CreateAdminPayload
  ) => Promise<{ success: boolean; error?: string }>;
  createManagedMemberAccount: (
    payload: CreateMemberAccountPayload
  ) => Promise<{ success: boolean; error?: string }>;
  toggleUserAccountStatus: (
    targetUid: string,
    nextStatus: 'Active' | 'Inactive'
  ) => Promise<{ success: boolean; error?: string }>;
  updateManagedAdminRoleAndPermissions: (
    targetUid: string,
    nextRole: Exclude<AdminRole, 'super_admin'>,
    nextPermissions: PermissionMap
  ) => Promise<{ success: boolean; error?: string }>;
  updateManagedUserProfile: (
    targetUid: string,
    updates: { fullName: string; phone: string }
  ) => Promise<{ success: boolean; error?: string }>;
  triggerUserPasswordReset: (
    targetUidOrEmail: string,
    targetName: string,
    newTempPassword?: string
  ) => Promise<{ success: boolean; error?: string }>;

  // Toast Actions
  showToast: (
    message: string,
    type?: ToastMessage['type'],
    title?: string
  ) => void;
  dismissToast: (id: string) => void;

  // Member Management
  addMember: (
    member: Omit<Member, 'id' | 'memberCode' | 'totalSavings' | 'activeLoanCount'>
  ) => Promise<Member>;
  updateMember: (id: string, member: Partial<Member>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;

  // Savings Management
  recordSavings: (data: {
    memberId: string;
    amount: number;
    date: string;
    paymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    remarks: string;
  }) => Promise<SavingsRecord>;

  // Loan Management
  applyLoan: (data: {
    memberId: string;
    amount: number;
    purpose: string;
    interestRate: number;
    loanDate: string;
    repaymentPeriodMonths: number;
    expectedRepaymentDate: string;
    remarks: string;
    guarantorName?: string;
  }) => Promise<Loan>;
  updateLoanStatus: (loanId: string, status: Loan['status']) => Promise<void>;
  recordLoanRepayment: (data: {
    loanId: string;
    principalAmount: number;
    interestAmount: number;
    date: string;
    paymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    remarks: string;
    idempotencyKey?: string;
  }) => Promise<LoanRepayment>;

  // Meeting & Appointment Management
  scheduleMeeting: (data: {
    date: string;
    time: string;
    location: string;
    agenda: string;
    notes?: string;
  }) => Promise<Meeting>;
  bookAppointment: (data: {
    name: string;
    phone: string;
    email: string;
    memberCode?: string;
    date: string;
    time: string;
    serviceType: string;
    notes: string;
  }) => Promise<AppointmentBooking>;
  refreshAppointments: () => Promise<void>;
  updateAppointment: (
    id: string,
    updates: Partial<Omit<AppointmentBooking, 'id' | 'createdAt'>>
  ) => Promise<void>;
  cancelAppointment: (id: string) => Promise<void>;
  deleteAppointment: (id: string) => Promise<void>;
  updateMeetingAttendance: (
    meetingId: string,
    attendees: AttendanceRecord[],
    notes?: string
  ) => Promise<void>;

  // Transactions Management
  addTransaction: (data: {
    type: Transaction['type'];
    category: string;
    amount: number;
    paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    description: string;
    memberId?: string;
    memberName?: string;
    date?: string;
    isCredit?: boolean;
  }) => Promise<Transaction>;

  // Settings & Notifications
  updateSettings: (newSettings: Partial<SHGSettings>) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Computed Metrics
  stats: {
    totalMembers: number;
    totalSavings: number;
    activeLoansCount: number;
    outstandingLoansAmount: number;
    totalAccruedInterest: number;
    totalLoansDue: number;
    totalDisbursedLoans: number;
    totalRepaidLoans: number;
    currentMonthSavings: number;
    totalGroupIncome: number;
    totalGroupExpenses: number;
    netGroupBalance: number;
    unreadNotificationsCount: number;
    upcomingMeeting: Meeting | null;
  };
}

const SHGContext = createContext<SHGContextType | undefined>(undefined);

const LAST_SHG_KEY = 'shg_last_org_id_v1';

const EMPTY_SETTINGS: SHGSettings = {
  shgName: 'Self-Help Group Portal',
  registrationNo: '',
  formationDate: new Date().toISOString().split('T')[0],
  village: '',
  gramPanchayat: '',
  taluk: '',
  district: '',
  state: '',
  pincode: '',
  contactNumber: '',
  email: '',
  bankName: '',
  bankBranch: '',
  accountNumber: '',
  ifscCode: '',
  presidentName: '',
  presidentPhone: '',
  secretaryName: '',
  secretaryPhone: '',
  treasurerName: '',
  defaultMonthlySavings: 500,
  defaultInterestRate: 12,
};

function orgToSettings(org: SHGOrganization): SHGSettings {
  return {
    shgName: org.shgName || 'Self-Help Group',
    registrationNo: org.registrationNo || '',
    formationDate: org.formationDate || '',
    village: org.village || '',
    gramPanchayat: org.gramPanchayat || '',
    taluk: org.taluk || '',
    district: org.district || '',
    state: org.state || '',
    pincode: org.pincode || '',
    contactNumber: org.contactNumber || '',
    email: org.email || '',
    bankName: org.bankName || '',
    bankBranch: org.bankBranch || '',
    accountNumber: org.accountNumber || '',
    ifscCode: org.ifscCode || '',
    presidentName: org.presidentName || '',
    presidentPhone: org.presidentPhone || '',
    secretaryName: org.secretaryName || '',
    secretaryPhone: org.secretaryPhone || '',
    treasurerName: org.treasurerName || '',
    defaultMonthlySavings: org.defaultMonthlySavings ?? 500,
    defaultInterestRate: org.defaultInterestRate ?? 12,
  };
}

export const SHGProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Signed Bearer token kept strictly in JS memory (never localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [hasAnyShg, setHasAnyShg] = useState<boolean | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [shgOrg, setShgOrg] = useState<SHGOrganization | null>(null);
  const [lastShgId, setLastShgId] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_SHG_KEY) || '';
    } catch {
      return '';
    }
  });

  const [members, setMembers] = useState<Member[]>([]);
  const [savings, setSavings] = useState<SavingsRecord[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [repayments, setRepayments] = useState<LoanRepayment[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [serverAppointments, setServerAppointments] = useState<AppointmentBooking[]>([]);
  const [supabaseAppointments, setSupabaseAppointments] = useState<AppointmentBooking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<SHGSettings>(EMPTY_SETTINGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [managedUsers, setManagedUsers] = useState<UserAccount[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persistent Firebase Firestore Cloud Backup state
  const firebaseUserRef = useRef<FirebaseUser | null>(null);
  const currentUserRef = useRef<UserProfile | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoRestoreAttemptedRef = useRef<boolean>(false);
  const [cloudBackupAccount, setCloudBackupAccount] = useState<CloudBackupAccount | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('disconnected');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success', title?: string) => {
      const id = 'toast_' + Date.now() + Math.random().toString(36).substring(2, 6);
      setToasts((prev) => [...prev, { id, message, type, title }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const persistLastShgId = useCallback((id: string) => {
    const clean = sanitizeShgId(id);
    if (!clean) return;
    setLastShgId(clean);
    try {
      localStorage.setItem(LAST_SHG_KEY, clean);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const clearDomainState = useCallback(() => {
    tokenRef.current = null;
    setCurrentUser(null);
    setShgOrg(null);
    setMembers([]);
    setSavings([]);
    setLoans([]);
    setRepayments([]);
    setMeetings([]);
    setServerAppointments([]);
    setSupabaseAppointments([]);
    setTransactions([]);
    setSettings(EMPTY_SETTINGS);
    setNotifications([]);
    setManagedUsers([]);
    setAuditLogs([]);
  }, []);

  const apiRequest = useCallback(
    async <T,>(
      url: string,
      options: { method?: string; body?: unknown; authRequired?: boolean } = {}
    ): Promise<{ ok: boolean; status: number; data?: T; error?: string }> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (options.authRequired !== false && tokenRef.current) {
        headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      try {
        const res = await fetch(url, {
          method: options.method || 'GET',
          headers,
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
        const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (!res.ok) {
          if (res.status === 401 && options.authRequired !== false && tokenRef.current) {
            clearDomainState();
          }
          return {
            ok: false,
            status: res.status,
            error:
              typeof json.error === 'string'
                ? json.error
                : `Request failed (HTTP ${res.status}).`,
          };
        }
        return { ok: true, status: res.status, data: json as T };
      } catch {
        return {
          ok: false,
          status: 0,
          error: 'Unable to reach the SHG server. Please refresh and try again.',
        };
      }
    },
    [clearDomainState]
  );

  const syncCloudBackupNow = useCallback(
    async (silent = false): Promise<{ success: boolean; error?: string }> => {
      const fbUser = firebaseUserRef.current;
      const activeUser = currentUserRef.current;
      if (!fbUser || !fbUser.email || !tokenRef.current || activeUser?.userType !== 'admin') {
        return {
          success: false,
          error: 'Sign in as an SHG Admin and connect Google Cloud Backup first.',
        };
      }

      setCloudSyncStatus('syncing');
      try {
        const res = await apiRequest<{
          version: number;
          shgs: Record<string, unknown>;
          users: Record<string, unknown>;
        }>('/api/shg/cloud-backup');

        if (!res.ok || !res.data) {
          setCloudSyncStatus('error');
          const errMsg = res.error || 'Could not export SHG cloud backup.';
          if (!silent) showToast(errMsg, 'error', 'Cloud Backup Error');
          return { success: false, error: errMsg };
        }

        await saveWorkspaceBackupToFirestore(
          fbUser.uid,
          fbUser.email,
          res.data.shgs,
          res.data.users
        );

        const nowIso = new Date().toISOString();
        setLastSyncedAt(nowIso);
        setCloudSyncStatus('synced');
        if (!silent) {
          showToast(
            'SHG accounts and financial records synced to permanent Firestore Cloud Backup.',
            'success',
            'Cloud Backup Saved'
          );
        }
        return { success: true };
      } catch (err) {
        setCloudSyncStatus('error');
        const msg =
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'Could not write backup to Firestore. Please reconnect Google Cloud Backup.';
        if (!silent) showToast(msg, 'error', 'Cloud Backup Failed');
        return { success: false, error: msg };
      }
    },
    [apiRequest, showToast]
  );

  const scheduleCloudBackupSync = useCallback(() => {
    if (!firebaseUserRef.current || !tokenRef.current) return;
    if (currentUserRef.current?.userType !== 'admin') return;
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      void syncCloudBackupNow(true);
    }, 1200);
  }, [syncCloudBackupNow]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const fetchSHGState = useCallback(
    async (triggerCloudBackup = true) => {
      if (!tokenRef.current) return;
      const res = await apiRequest<{
        profile: UserProfile;
        shgOrg: SHGOrganization;
        members: Member[];
        savings: SavingsRecord[];
        loans: Loan[];
        repayments: LoanRepayment[];
        meetings: Meeting[];
        transactions: Transaction[];
        notifications: NotificationItem[];
        appointments: AppointmentBooking[];
        managedUsers: UserAccount[];
        auditLogs: AuditLogEntry[];
      }>('/api/shg/state');

      if (res.ok && res.data) {
        currentUserRef.current = res.data.profile;
        setCurrentUser(res.data.profile);
        setShgOrg(res.data.shgOrg);
        setSettings(orgToSettings(res.data.shgOrg));
        setMembers(res.data.members || []);
        setSavings(res.data.savings || []);
        setLoans(res.data.loans || []);
        setRepayments(res.data.repayments || []);
        setMeetings(res.data.meetings || []);
        setTransactions(res.data.transactions || []);
        setNotifications(res.data.notifications || []);
        setServerAppointments(res.data.appointments || []);
        setManagedUsers(res.data.managedUsers || []);
        setAuditLogs(res.data.auditLogs || []);
        persistLastShgId(res.data.shgOrg.shgId);
        if (triggerCloudBackup && res.data.profile.userType === 'admin') {
          scheduleCloudBackupSync();
        }
      }
    },
    [apiRequest, persistLastShgId, scheduleCloudBackupSync]
  );

  const restoreWorkspaceUsingFirebaseUser = useCallback(
    async (fbUser: FirebaseUser, silent: boolean): Promise<{ success: boolean; error?: string }> => {
      setCloudSyncStatus('restoring');
      try {
        const snapshot = await loadWorkspaceBackupFromFirestore(fbUser.uid);
        if (!snapshot) {
          setCloudSyncStatus('synced');
          const msg =
            'No Cloud Backup was found under this Google account yet. Initialize your SHG first, then connect Cloud Backup.';
          if (!silent) showToast(msg, 'warning', 'No Cloud Backup Found');
          return { success: false, error: msg };
        }

        const firebaseIdToken = await fbUser.getIdToken();
        const restoreRes = await apiRequest<{
          success: boolean;
          restoredShgCount: number;
          restoredUserCount: number;
          shgIds: string[];
        }>('/api/auth/restore-workspace', {
          method: 'POST',
          body: {
            firebaseIdToken,
            shgs: snapshot.shgs,
            users: snapshot.users,
          },
          authRequired: Boolean(tokenRef.current),
        });

        if (!restoreRes.ok || !restoreRes.data?.success) {
          setCloudSyncStatus('error');
          const errMsg = restoreRes.error || 'Could not restore SHG workspace from Cloud Backup.';
          if (!silent) showToast(errMsg, 'error', 'Cloud Restore Failed');
          return { success: false, error: errMsg };
        }

        setHasAnyShg(true);
        if (snapshot.updatedAt) setLastSyncedAt(snapshot.updatedAt);
        if (restoreRes.data.shgIds?.[0]) {
          persistLastShgId(restoreRes.data.shgIds[0]);
        }
        setCloudSyncStatus('synced');
        if (tokenRef.current) {
          await fetchSHGState(false);
        }
        showToast(
          `Restored ${restoreRes.data.restoredUserCount} account(s) from Cloud Backup. You can now sign in with your Admin or Member credentials.`,
          'success',
          'Cloud Backup Restored'
        );
        return { success: true };
      } catch (err) {
        setCloudSyncStatus('error');
        const msg =
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'Unable to read Cloud Backup from Firestore. Please try again.';
        if (!silent) showToast(msg, 'error', 'Cloud Restore Error');
        return { success: false, error: msg };
      }
    },
    [apiRequest, fetchSHGState, persistLastShgId, showToast]
  );

  const connectCloudBackup = useCallback(async (): Promise<{
    success: boolean;
    error?: string;
  }> => {
    try {
      const fbUser = await connectGoogleCloudBackup();
      firebaseUserRef.current = fbUser;
      setCloudBackupAccount({ uid: fbUser.uid, email: fbUser.email || '' });
      setCloudSyncStatus('synced');

      if (tokenRef.current && currentUserRef.current?.userType === 'admin') {
        const syncRes = await syncCloudBackupNow(false);
        return syncRes;
      }

      showToast(
        `Connected Google Cloud Backup (${fbUser.email || 'Verified Account'}).`,
        'success',
        'Cloud Backup Connected'
      );
      return { success: true };
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before completing.'
          : 'Could not connect Google Cloud Backup. Please allow popups and try again.';
      showToast(msg, 'error', 'Cloud Connection Cancelled');
      return { success: false, error: msg };
    }
  }, [showToast, syncCloudBackupNow]);

  const disconnectCloudBackup = useCallback(async (): Promise<void> => {
    try {
      await disconnectGoogleCloudBackup();
    } finally {
      firebaseUserRef.current = null;
      setCloudBackupAccount(null);
      setCloudSyncStatus('disconnected');
      showToast('Disconnected Google Cloud Backup from this browser.', 'info', 'Cloud Disconnected');
    }
  }, [showToast]);

  const restoreFromCloudBackup = useCallback(async (): Promise<{
    success: boolean;
    error?: string;
  }> => {
    try {
      let fbUser = firebaseUserRef.current;
      if (!fbUser) {
        fbUser = await connectGoogleCloudBackup();
        firebaseUserRef.current = fbUser;
        setCloudBackupAccount({ uid: fbUser.uid, email: fbUser.email || '' });
      }
      return await restoreWorkspaceUsingFirebaseUser(fbUser, false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before completing.'
          : 'Could not sign in with Google to restore Cloud Backup.';
      showToast(msg, 'error', 'Cloud Restore Cancelled');
      return { success: false, error: msg };
    }
  }, [restoreWorkspaceUsingFirebaseUser, showToast]);

  const checkBootstrapStatus = useCallback(async () => {
    const res = await apiRequest<{ hasAnyShg: boolean }>('/api/auth/bootstrap-status', {
      authRequired: false,
    });
    if (res.ok && res.data) {
      setHasAnyShg(Boolean(res.data.hasAnyShg));
    }
    setAuthLoading(false);
  }, [apiRequest]);

  useEffect(() => {
    void testFirestoreConnection();
    void checkBootstrapStatus();
  }, [checkBootstrapStatus]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      firebaseUserRef.current = fbUser;
      if (fbUser && fbUser.email) {
        setCloudBackupAccount({ uid: fbUser.uid, email: fbUser.email });
        setCloudSyncStatus((prev) => (prev === 'disconnected' ? 'synced' : prev));
      } else {
        setCloudBackupAccount(null);
        setCloudSyncStatus('disconnected');
      }
    });
    return () => unsubscribe();
  }, []);

  // Automatic seamless restore after a server restart if Google Cloud Backup is already connected in this browser
  useEffect(() => {
    if (
      hasAnyShg === false &&
      cloudBackupAccount &&
      firebaseUserRef.current &&
      !autoRestoreAttemptedRef.current
    ) {
      autoRestoreAttemptedRef.current = true;
      void restoreWorkspaceUsingFirebaseUser(firebaseUserRef.current, true);
    }
  }, [hasAnyShg, cloudBackupAccount, restoreWorkspaceUsingFirebaseUser]);

  // Preserve Supabase appointments sync when authenticated
  const refreshAppointments = useCallback(async () => {
    if (!currentUser || currentUser.status !== 'Active') return;
    const dbAppointments = await fetchAppointmentsFromSupabase();
    if (dbAppointments && dbAppointments.length > 0) {
      setSupabaseAppointments(dbAppointments);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && currentUser.status === 'Active') {
      void refreshAppointments();
    }
  }, [currentUser?.uid, refreshAppointments]);

  const appointments: AppointmentBooking[] = useMemo(() => {
    const serverIds = new Set(serverAppointments.map((a) => a.id));
    let external = supabaseAppointments.filter((a) => !serverIds.has(a.id));

    if (currentUser?.userType === 'member') {
      const mCode = currentUser.memberCode?.toLowerCase();
      const email = currentUser.email.toLowerCase();
      external = external.filter(
        (a) =>
          (mCode && a.memberCode?.toLowerCase() === mCode) ||
          (email && a.email?.toLowerCase() === email)
      );
    }
    return [...serverAppointments, ...external].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [serverAppointments, supabaseAppointments, currentUser]);

  const isSuperAdmin = currentUser?.roleKey === 'super_admin';

  const hasPermission = useCallback(
    (key: PermissionKey): boolean => {
      if (!currentUser || currentUser.status !== 'Active') return false;
      if (currentUser.userType !== 'admin') return false;
      if (currentUser.roleKey === 'super_admin') return true;
      return currentUser.permissions?.[key] === true;
    },
    [currentUser]
  );

  // -------------------------------------------------------------------------
  // Auth Actions
  // -------------------------------------------------------------------------
  const initializeSHGAndSuperAdmin = async (
    payload: InitializeSHGPayload
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{
      token: string;
      profile: UserProfile;
      shgOrg: SHGOrganization;
    }>('/api/auth/initialize-shg', {
      method: 'POST',
      body: payload,
      authRequired: false,
    });

    if (!res.ok || !res.data) {
      return { success: false, error: res.error || 'Could not initialize SHG.' };
    }

    tokenRef.current = res.data.token;
    setHasAnyShg(true);
    setCurrentUser(res.data.profile);
    setShgOrg(res.data.shgOrg);
    setSettings(orgToSettings(res.data.shgOrg));
    persistLastShgId(res.data.shgOrg.shgId);
    await fetchSHGState();

    showToast(
      `${res.data.shgOrg.shgName} initialized! Signed in as Super Admin.`,
      'success',
      'SHG Created'
    );
    return { success: true };
  };

  const loginAdmin = async (
    usernameOrEmail: string,
    passwordInput: string,
    rememberMe = true
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{
      token: string;
      profile: UserProfile;
      shgOrg: SHGOrganization;
    }>('/api/auth/login-admin', {
      method: 'POST',
      body: { usernameOrEmail, password: passwordInput, rememberMe },
      authRequired: false,
    });

    if (!res.ok || !res.data) {
      return { success: false, error: res.error || 'Admin sign-in failed.' };
    }

    tokenRef.current = res.data.token;
    setCurrentUser(res.data.profile);
    setShgOrg(res.data.shgOrg);
    setSettings(orgToSettings(res.data.shgOrg));
    persistLastShgId(res.data.shgOrg.shgId);
    await fetchSHGState();

    showToast(
      `Welcome back, ${res.data.profile.name}! Signed in as ${res.data.profile.role}.`,
      'success',
      'Admin Login Successful'
    );
    return { success: true };
  };

  const loginMember = async (
    memberIdOrUsernameOrEmail: string,
    passwordInput: string,
    shgIdInput?: string,
    rememberMe = true
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{
      token: string;
      profile: UserProfile;
      shgOrg: SHGOrganization;
    }>('/api/auth/login-member', {
      method: 'POST',
      body: {
        identifier: memberIdOrUsernameOrEmail,
        password: passwordInput,
        shgId: shgIdInput || lastShgId,
        rememberMe,
      },
      authRequired: false,
    });

    if (!res.ok || !res.data) {
      return { success: false, error: res.error || 'Member sign-in failed.' };
    }

    tokenRef.current = res.data.token;
    setCurrentUser(res.data.profile);
    setShgOrg(res.data.shgOrg);
    setSettings(orgToSettings(res.data.shgOrg));
    persistLastShgId(res.data.shgOrg.shgId);
    await fetchSHGState();

    showToast(
      `Welcome, ${res.data.profile.name}! Your personal passbook is ready.`,
      'success',
      'Member Login Successful'
    );
    return { success: true };
  };

  const sendPasswordReset = async (
    identifierOrEmail: string,
    shgIdInput?: string
  ): Promise<{ success: boolean; error?: string; resolvedEmail?: string; message?: string }> => {
    const res = await apiRequest<{ success: boolean; message?: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: { identifier: identifierOrEmail, shgId: shgIdInput || lastShgId },
        authRequired: false,
      }
    );
    if (!res.ok) {
      return { success: false, error: res.error || 'Unable to submit password reset request.' };
    }
    return {
      success: true,
      resolvedEmail: identifierOrEmail,
      message:
        res.data?.message ||
        'Password reset request submitted to your SHG Super Admin.',
    };
  };

  const changeMyPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    if (!res.ok) {
      return { success: false, error: res.error || 'Could not update password.' };
    }
    showToast('Your password has been updated securely.', 'success', 'Password Updated');
    await fetchSHGState();
    return { success: true };
  };

  const sendMyVerificationEmail = async (): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean; profile?: UserProfile }>(
      '/api/auth/verify-email',
      { method: 'POST' }
    );
    if (!res.ok) {
      return { success: false, error: res.error || 'Verification failed.' };
    }
    if (res.data?.profile) setCurrentUser(res.data.profile);
    showToast('Email verification confirmed for your SHG account.', 'success', 'Email Verified');
    return { success: true };
  };

  const updateOwnProfile = async (updates: {
    fullName: string;
    phone: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean; profile?: UserProfile }>(
      '/api/auth/profile',
      { method: 'PATCH', body: updates }
    );
    if (!res.ok) {
      return { success: false, error: res.error || 'Could not update profile.' };
    }
    if (res.data?.profile) setCurrentUser(res.data.profile);
    await fetchSHGState();
    showToast('Personal profile details saved.', 'success', 'Profile Updated');
    return { success: true };
  };

  const logout = async (): Promise<void> => {
    if (tokenRef.current) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
    clearDomainState();
    showToast('Signed out safely.', 'info', 'Session Closed');
  };

  // -------------------------------------------------------------------------
  // Super Admin Account Management Actions
  // -------------------------------------------------------------------------
  const createManagedAdmin = async (
    payload: CreateAdminPayload
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>('/api/admin/users/admin', {
      method: 'POST',
      body: payload,
    });
    if (!res.ok) {
      return { success: false, error: res.error || 'Failed to create executive admin.' };
    }
    await fetchSHGState();
    showToast(
      `Admin account created for ${payload.fullName} (@${payload.username}).`,
      'success',
      'Executive Provisioned'
    );
    return { success: true };
  };

  const createManagedMemberAccount = async (
    payload: CreateMemberAccountPayload
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>('/api/admin/users/member', {
      method: 'POST',
      body: payload,
    });
    if (!res.ok) {
      return { success: false, error: res.error || 'Failed to provision member account.' };
    }
    await fetchSHGState();
    showToast(
      `SHG Member login provisioned for ${payload.fullName} (@${payload.username}).`,
      'success',
      'Member Login Created'
    );
    return { success: true };
  };

  const toggleUserAccountStatus = async (
    targetUid: string,
    nextStatus: 'Active' | 'Inactive'
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>(
      `/api/admin/users/${encodeURIComponent(targetUid)}/status`,
      { method: 'PATCH', body: { status: nextStatus } }
    );
    if (!res.ok) {
      showToast(res.error || 'Could not update status.', 'error', 'Action Denied');
      return { success: false, error: res.error };
    }
    await fetchSHGState();
    showToast(`Account marked as ${nextStatus}.`, 'success', 'Status Updated');
    return { success: true };
  };

  const updateManagedAdminRoleAndPermissions = async (
    targetUid: string,
    nextRole: Exclude<AdminRole, 'super_admin'>,
    nextPermissions: PermissionMap
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>(
      `/api/admin/users/${encodeURIComponent(targetUid)}/rbac`,
      { method: 'PATCH', body: { role: nextRole, permissions: nextPermissions } }
    );
    if (!res.ok) {
      showToast(res.error || 'Could not update role & permissions.', 'error', 'RBAC Error');
      return { success: false, error: res.error };
    }
    await fetchSHGState();
    showToast('Administrator role and permissions updated.', 'success', 'Permissions Saved');
    return { success: true };
  };

  const updateManagedUserProfile = async (
    targetUid: string,
    updates: { fullName: string; phone: string }
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await apiRequest<{ success: boolean }>(
      `/api/admin/users/${encodeURIComponent(targetUid)}/profile`,
      { method: 'PATCH', body: updates }
    );
    if (!res.ok) {
      showToast(res.error || 'Could not update user profile.', 'error', 'Update Failed');
      return { success: false, error: res.error };
    }
    await fetchSHGState();
    showToast('User profile details updated.', 'success', 'Profile Saved');
    return { success: true };
  };

  const triggerUserPasswordReset = async (
    targetUidOrEmail: string,
    targetName: string,
    newTempPassword?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const matched = managedUsers.find(
      (u) => u.uid === targetUidOrEmail || u.email.toLowerCase() === targetUidOrEmail.toLowerCase()
    );
    const targetUid = matched?.uid || targetUidOrEmail;
    const res = await apiRequest<{ success: boolean }>(
      `/api/admin/users/${encodeURIComponent(targetUid)}/reset-password`,
      { method: 'POST', body: { newPassword: newTempPassword || '' } }
    );
    if (!res.ok) {
      showToast(res.error || 'Password reset failed.', 'error', 'Reset Failed');
      return { success: false, error: res.error };
    }
    await fetchSHGState();
    showToast(
      newTempPassword
        ? `Temporary password updated for ${targetName}.`
        : `Password reset logged for ${targetName}.`,
      'success',
      'Password Reset'
    );
    return { success: true };
  };

  // -------------------------------------------------------------------------
  // SHG Domain Mutations
  // -------------------------------------------------------------------------
  const addMember = async (
    member: Omit<Member, 'id' | 'memberCode' | 'totalSavings' | 'activeLoanCount'>
  ): Promise<Member> => {
    const res = await apiRequest<{ member: Member }>('/api/shg/members', {
      method: 'POST',
      body: member,
    });
    if (!res.ok || !res.data?.member) {
      showToast(res.error || 'Could not enroll member.', 'error', 'Enrollment Failed');
      throw new Error(res.error || 'Could not enroll member.');
    }
    await fetchSHGState();
    showToast(
      `${res.data.member.fullName} (${res.data.member.memberCode}) added to SHG roster.`,
      'success',
      'Member Added'
    );
    return res.data.member;
  };

  const updateMember = async (id: string, member: Partial<Member>): Promise<void> => {
    const res = await apiRequest<{ member: Member }>(
      `/api/shg/members/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: member }
    );
    if (!res.ok) {
      showToast(res.error || 'Could not update member.', 'error', 'Update Failed');
      throw new Error(res.error || 'Could not update member.');
    }
    await fetchSHGState();
    showToast('Member details updated.', 'success', 'Member Updated');
  };

  const deleteMember = async (id: string): Promise<void> => {
    const res = await apiRequest(`/api/shg/members/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast(res.error || 'Could not delete member.', 'error', 'Delete Failed');
      throw new Error(res.error || 'Could not delete member.');
    }
    await fetchSHGState();
    showToast('Member removed from roster.', 'info', 'Member Removed');
  };

  const recordSavings = async (data: {
    memberId: string;
    amount: number;
    date: string;
    paymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    remarks: string;
  }): Promise<SavingsRecord> => {
    const res = await apiRequest<{ record: SavingsRecord }>('/api/shg/savings', {
      method: 'POST',
      body: data,
    });
    if (!res.ok || !res.data?.record) {
      showToast(res.error || 'Could not record savings.', 'error', 'Savings Error');
      throw new Error(res.error || 'Could not record savings.');
    }
    await fetchSHGState();
    showToast(
      `Receipt ${res.data.record.receiptNo} recorded for ₹${data.amount.toLocaleString('en-IN')}.`,
      'success',
      'Savings Recorded'
    );
    return res.data.record;
  };

  const applyLoan = async (data: {
    memberId: string;
    amount: number;
    purpose: string;
    interestRate: number;
    loanDate: string;
    repaymentPeriodMonths: number;
    expectedRepaymentDate: string;
    remarks: string;
    guarantorName?: string;
  }): Promise<Loan> => {
    const res = await apiRequest<{ loan: Loan }>('/api/shg/loans', {
      method: 'POST',
      body: data,
    });
    if (!res.ok || !res.data?.loan) {
      showToast(res.error || 'Could not submit loan application.', 'error', 'Loan Error');
      throw new Error(res.error || 'Could not submit loan application.');
    }
    await fetchSHGState();
    showToast(`Loan ${res.data.loan.loanCode} submitted for approval.`, 'success', 'Loan Created');
    return res.data.loan;
  };

  const updateLoanStatus = async (loanId: string, status: Loan['status']): Promise<void> => {
    const res = await apiRequest(`/api/shg/loans/${encodeURIComponent(loanId)}/status`, {
      method: 'PATCH',
      body: { status },
    });
    if (!res.ok) {
      showToast(res.error || 'Could not update loan status.', 'error', 'Loan Error');
      throw new Error(res.error || 'Could not update loan status.');
    }
    await fetchSHGState();
    showToast(`Loan status changed to ${status}.`, 'success', 'Loan Updated');
  };

  const recordLoanRepayment = async (data: {
    loanId: string;
    principalAmount: number;
    interestAmount: number;
    date: string;
    paymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    remarks: string;
    idempotencyKey?: string;
  }): Promise<LoanRepayment> => {
    const res = await apiRequest<{ repayment: LoanRepayment }>(
      `/api/shg/loans/${encodeURIComponent(data.loanId)}/repayments`,
      { method: 'POST', body: data }
    );
    if (!res.ok || !res.data?.repayment) {
      showToast(res.error || 'Could not record repayment.', 'error', 'Repayment Error');
      throw new Error(res.error || 'Could not record repayment.');
    }
    await fetchSHGState();
    showToast(
      `Repayment ${res.data.repayment.receiptNo} recorded (₹${res.data.repayment.totalPaid.toLocaleString('en-IN')}).`,
      'success',
      'Repayment Logged'
    );
    return res.data.repayment;
  };

  const scheduleMeeting = async (data: {
    date: string;
    time: string;
    location: string;
    agenda: string;
    notes?: string;
  }): Promise<Meeting> => {
    const res = await apiRequest<{ meeting: Meeting }>('/api/shg/meetings', {
      method: 'POST',
      body: data,
    });
    if (!res.ok || !res.data?.meeting) {
      showToast(res.error || 'Could not schedule meeting.', 'error', 'Meeting Error');
      throw new Error(res.error || 'Could not schedule meeting.');
    }
    await fetchSHGState();
    showToast(`Samiti meeting ${res.data.meeting.meetingCode} scheduled.`, 'success', 'Meeting Scheduled');
    return res.data.meeting;
  };

  const updateMeetingAttendance = async (
    meetingId: string,
    attendees: AttendanceRecord[],
    notes?: string
  ): Promise<void> => {
    const res = await apiRequest(`/api/shg/meetings/${encodeURIComponent(meetingId)}/attendance`, {
      method: 'PATCH',
      body: { attendees, notes },
    });
    if (!res.ok) {
      showToast(res.error || 'Could not update attendance.', 'error', 'Attendance Error');
      throw new Error(res.error || 'Could not update attendance.');
    }
    await fetchSHGState();
    showToast('Meeting attendance & minutes saved.', 'success', 'Attendance Saved');
  };

  const bookAppointment = async (data: {
    name: string;
    phone: string;
    email: string;
    memberCode?: string;
    date: string;
    time: string;
    serviceType: string;
    notes: string;
  }): Promise<AppointmentBooking> => {
    // Also persist to user's Supabase appointments table if reachable
    const sbResult = await saveAppointmentToSupabase(data);
    const res = await apiRequest<{ appointment: AppointmentBooking }>('/api/shg/appointments', {
      method: 'POST',
      body: { ...data, id: sbResult.insertedId },
    });
    if (!res.ok || !res.data?.appointment) {
      showToast(res.error || 'Could not book appointment.', 'error', 'Booking Error');
      throw new Error(res.error || 'Could not book appointment.');
    }
    await fetchSHGState();
    void refreshAppointments();
    showToast(
      sbResult.success
        ? 'Appointment confirmed and synced to Supabase.'
        : 'Appointment booked in your SHG schedule.',
      'success',
      'Appointment Booked'
    );
    return res.data.appointment;
  };

  const updateAppointment = async (
    id: string,
    updates: Partial<Omit<AppointmentBooking, 'id' | 'createdAt'>>
  ): Promise<void> => {
    void updateAppointmentInSupabase(id, updates);
    const res = await apiRequest(`/api/shg/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    if (!res.ok) {
      // May exist solely in Supabase
      setSupabaseAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
      );
    } else {
      await fetchSHGState();
    }
    showToast('Appointment updated.', 'success', 'Booking Updated');
  };

  const cancelAppointment = async (id: string): Promise<void> => {
    await updateAppointment(id, { status: 'Cancelled' });
  };

  const deleteAppointment = async (id: string): Promise<void> => {
    void deleteAppointmentFromSupabase(id);
    await apiRequest(`/api/shg/appointments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setSupabaseAppointments((prev) => prev.filter((a) => a.id !== id));
    await fetchSHGState();
    showToast('Appointment deleted.', 'info', 'Booking Removed');
  };

  const addTransaction = async (data: {
    type: Transaction['type'];
    category: string;
    amount: number;
    paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
    description: string;
    memberId?: string;
    memberName?: string;
    date?: string;
    isCredit?: boolean;
  }): Promise<Transaction> => {
    const res = await apiRequest<{ transaction: Transaction }>('/api/shg/transactions', {
      method: 'POST',
      body: data,
    });
    if (!res.ok || !res.data?.transaction) {
      showToast(res.error || 'Could not save cashbook entry.', 'error', 'Ledger Error');
      throw new Error(res.error || 'Could not save cashbook entry.');
    }
    await fetchSHGState();
    showToast(
      `Cashbook entry ${res.data.transaction.transactionNo} recorded.`,
      'success',
      'Transaction Saved'
    );
    return res.data.transaction;
  };

  const updateSettings = async (newSettings: Partial<SHGSettings>): Promise<void> => {
    const res = await apiRequest<{ shgOrg: SHGOrganization }>('/api/shg/settings', {
      method: 'PATCH',
      body: newSettings,
    });
    if (!res.ok || !res.data?.shgOrg) {
      showToast(res.error || 'Could not update SHG settings.', 'error', 'Settings Error');
      throw new Error(res.error || 'Could not update SHG settings.');
    }
    setShgOrg(res.data.shgOrg);
    setSettings(orgToSettings(res.data.shgOrg));
    scheduleCloudBackupSync();
    showToast('SHG group profile & settings saved.', 'success', 'Settings Updated');
  };

  const markNotificationRead = async (id: string): Promise<void> => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await apiRequest(`/api/shg/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  };

  const markAllNotificationsRead = async (): Promise<void> => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await apiRequest('/api/shg/notifications/read-all', { method: 'POST' });
  };

  // Computed metrics
  const stats = useMemo(() => {
    const activeMembers = members.filter((m) => m.status === 'Active');
    const totalMembers = activeMembers.length;
    const totalSavings = members.reduce((sum, m) => sum + (m.totalSavings || 0), 0);
    const activeLoans = loans.filter((l) => l.status === 'Active');
    const activeLoansCount = activeLoans.length;
    const outstandingLoansAmount = roundCurrency(
      activeLoans.reduce((sum, l) => sum + (l.outstandingAmount || 0), 0)
    );
    const totalAccruedInterest = roundCurrency(
      activeLoans.reduce((sum, l) => sum + computeLoanMetrics(l, repayments).totalInterestDue, 0)
    );
    const totalLoansDue = roundCurrency(outstandingLoansAmount + totalAccruedInterest);
    const totalDisbursedLoans = loans
      .filter((l) => l.status === 'Active' || l.status === 'Completed' || l.status === 'Approved')
      .reduce((sum, l) => sum + (l.amount || 0), 0);
    const totalRepaidLoans = repayments.reduce((sum, r) => sum + (r.totalPaid || 0), 0);

    const nowMonth = new Date().toISOString().slice(0, 7);
    const currentMonthSavings = savings
      .filter((s) => s.date.startsWith(nowMonth))
      .reduce((sum, s) => sum + (s.amount || 0), 0);

    const totalGroupIncome = transactions
      .filter((t) => t.isCredit)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    const totalGroupExpenses = transactions
      .filter((t) => !t.isCredit)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    const netGroupBalance = totalGroupIncome - totalGroupExpenses;

    const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
    const today = new Date().toISOString().split('T')[0];
    const upcomingMeeting =
      meetings
        .filter((m) => m.status === 'Scheduled' && m.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))[0] || null;

    return {
      totalMembers,
      totalSavings,
      activeLoansCount,
      outstandingLoansAmount,
      totalAccruedInterest,
      totalLoansDue,
      totalDisbursedLoans,
      totalRepaidLoans,
      currentMonthSavings,
      totalGroupIncome,
      totalGroupExpenses,
      netGroupBalance,
      unreadNotificationsCount,
      upcomingMeeting,
    };
  }, [members, loans, repayments, savings, transactions, notifications, meetings]);

  return (
    <SHGContext.Provider
      value={{
        authLoading,
        hasAnyShg,
        currentUser,
        shgOrg,
        lastShgId,
        isSuperAdmin,
        hasPermission,
        cloudBackupAccount,
        cloudSyncStatus,
        lastSyncedAt,
        connectCloudBackup,
        disconnectCloudBackup,
        syncCloudBackupNow,
        restoreFromCloudBackup,
        members,
        savings,
        loans,
        repayments,
        meetings,
        appointments,
        transactions,
        settings,
        notifications,
        managedUsers,
        auditLogs,
        toasts,
        initializeSHGAndSuperAdmin,
        loginAdmin,
        loginMember,
        sendPasswordReset,
        changeMyPassword,
        sendMyVerificationEmail,
        updateOwnProfile,
        logout,
        createManagedAdmin,
        createManagedMemberAccount,
        toggleUserAccountStatus,
        updateManagedAdminRoleAndPermissions,
        updateManagedUserProfile,
        triggerUserPasswordReset,
        showToast,
        dismissToast,
        addMember,
        updateMember,
        deleteMember,
        recordSavings,
        applyLoan,
        updateLoanStatus,
        recordLoanRepayment,
        scheduleMeeting,
        bookAppointment,
        refreshAppointments,
        updateAppointment,
        cancelAppointment,
        deleteAppointment,
        updateMeetingAttendance,
        addTransaction,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
        stats,
      }}
    >
      {children}
    </SHGContext.Provider>
  );
};

export const useSHG = (): SHGContextType => {
  const ctx = useContext(SHGContext);
  if (!ctx) {
    throw new Error('useSHG must be used within a SHGProvider');
  }
  return ctx;
};
