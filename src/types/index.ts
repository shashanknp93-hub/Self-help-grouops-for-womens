export type Gender = 'Female' | 'Male' | 'Other';
export type MemberStatus = 'Active' | 'Inactive';

export type AdminRole = 'super_admin' | 'secretary' | 'treasurer' | 'bank_sakhi';
export type UserRole = AdminRole | 'member';
export type UserRoleType = 'admin' | 'member';

export type PermissionKey =
  | 'manage_admins'
  | 'manage_members'
  | 'manage_savings'
  | 'manage_loans'
  | 'manage_meetings'
  | 'manage_transactions'
  | 'view_reports'
  | 'manage_appointments'
  | 'manage_shg_settings'
  | 'view_audit_logs';

export type PermissionMap = Record<PermissionKey, boolean>;

export interface Member {
  id: string;
  shgId?: string;
  userId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  memberCode: string; // e.g. SHG-001
  fullName: string;
  age: number;
  gender: Gender;
  phone: string;
  email?: string;
  username?: string;
  address: string;
  village: string;
  occupation: string;
  joiningDate: string;
  totalSavings: number;
  activeLoanCount: number;
  emergencyContact: string;
  status: MemberStatus;
  aadhaarLast4?: string;
  bankAccountNo?: string;
  role?: 'President' | 'Secretary' | 'Treasurer' | 'Member';
}

export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export interface SavingsRecord {
  id: string;
  shgId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  receiptNo: string;
  memberId: string;
  memberName: string;
  date: string;
  amount: number;
  paymentMode: PaymentMode;
  monthYear: string;
  remarks: string;
  recordedBy: string;
}

export type LoanStatus = 'Pending' | 'Approved' | 'Active' | 'Completed' | 'Rejected';

export interface Loan {
  id: string;
  shgId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  loanCode: string;
  memberId: string;
  memberName: string;
  amount: number;
  purpose: string;
  interestRate: number;
  loanDate: string;
  disbursementDate?: string;
  lastInterestCalcDate?: string;
  repaymentPeriodMonths: number;
  expectedRepaymentDate: string;
  amountRepaid: number;
  totalInterestPaid?: number;
  accruedInterestCarryover?: number;
  outstandingAmount: number;
  status: LoanStatus;
  remarks: string;
  guarantorName?: string;
}

export interface LoanRepayment {
  id: string;
  shgId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  loanId: string;
  receiptNo: string;
  memberId: string;
  memberName: string;
  date: string;
  principalAmount: number;
  interestAmount: number;
  totalPaid: number;
  paymentMode: PaymentMode;
  remarks: string;
  interestFromDate?: string;
  interestToDate?: string;
  interestDays?: number;
  calculatedInterestDue?: number;
  remainingPrincipalAfter?: number;
  idempotencyKey?: string;
}

export type AttendanceStatus = 'Present' | 'Absent';

export interface AttendanceRecord {
  memberId: string;
  memberName: string;
  status: AttendanceStatus;
  note?: string;
}

export type MeetingStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export interface Meeting {
  id: string;
  shgId?: string;
  adminUids?: string[];
  memberUids?: string[];
  meetingCode: string;
  date: string;
  time: string;
  location: string;
  agenda: string;
  notes: string;
  status: MeetingStatus;
  attendees: AttendanceRecord[];
  totalPresent: number;
  totalAbsent: number;
}

export type TransactionType =
  | 'Savings Deposit'
  | 'Loan Disbursal'
  | 'Loan Repayment'
  | 'Group Income'
  | 'Group Expense'
  | 'Other';

export interface Transaction {
  id: string;
  shgId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  transactionNo: string;
  date: string;
  type: TransactionType;
  category: string;
  memberId?: string;
  memberName?: string;
  amount: number;
  paymentMethod: PaymentMode;
  description: string;
  recordedBy: string;
  isCredit: boolean;
}

export interface SHGSettings {
  shgName: string;
  registrationNo: string;
  formationDate: string;
  village: string;
  gramPanchayat: string;
  taluk: string;
  district: string;
  state: string;
  pincode: string;
  contactNumber: string;
  email: string;
  bankName: string;
  bankBranch: string;
  accountNumber: string;
  ifscCode: string;
  presidentName: string;
  presidentPhone: string;
  secretaryName: string;
  secretaryPhone: string;
  treasurerName: string;
  defaultMonthlySavings: number;
  defaultInterestRate: number;
}

export interface SHGOrganization extends SHGSettings {
  shgId: string;
  superAdminUid: string;
  adminUids: string[];
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface SHGRegistryEntry {
  shgId: string;
  shgName: string;
  village?: string;
  district?: string;
  state?: string;
  superAdminUid: string;
  status: 'Active' | 'Inactive';
}

export interface NotificationItem {
  id: string;
  shgId?: string;
  adminUids?: string[];
  memberUids?: string[];
  title: string;
  message: string;
  date: string;
  type: 'meeting' | 'loan_due' | 'application' | 'announcement' | 'savings_due';
  read: boolean;
  priority: 'low' | 'medium' | 'high';
  actionTab?: string;
}

export interface UserAccount {
  uid: string;
  shgId: string;
  shgName?: string;
  shgSuperAdminUid: string;
  fullName: string;
  username: string;
  email: string;
  phone?: string;
  memberId?: string;
  memberCode?: string;
  role: UserRole;
  roleLabel?: string;
  userType: UserRoleType;
  status: 'Active' | 'Inactive';
  permissions: PermissionMap;
  createdAt: string;
  createdBy?: string;
}

export interface AdminRecord {
  uid: string;
  shgId: string;
  shgSuperAdminUid: string;
  role: AdminRole;
  status: 'Active' | 'Inactive';
  permissions: PermissionMap;
  createdAt: string;
  createdBy?: string;
}

export interface UserProfile {
  uid: string;
  shgId: string;
  shgName: string;
  shgSuperAdminUid: string;
  name: string;
  role: string;
  roleKey: UserRole;
  email: string;
  phone: string;
  userType: UserRoleType;
  status: 'Active' | 'Inactive';
  permissions: PermissionMap;
  memberId?: string;
  memberCode?: string;
  username?: string;
  createdAt?: string;
  emailVerified?: boolean;
}

export interface AppointmentBooking {
  id: string;
  shgId?: string;
  memberUid?: string;
  memberAccessActive?: boolean;
  adminUids?: string[];
  name: string;
  phone: string;
  email: string;
  memberCode?: string;
  date: string;
  time: string;
  serviceType: string;
  notes: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  shgId: string;
  shgSuperAdminUid: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
  timestamp: string;
  adminUids: string[];
}
