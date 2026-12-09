import { AdminRole, PermissionKey, PermissionMap, UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'President / Super Admin',
  secretary: 'Secretary',
  treasurer: 'Treasurer',
  bank_sakhi: 'Bank Sakhi / Accounts Officer',
  member: 'SHG Member',
};

export interface PermissionMeta {
  key: PermissionKey;
  label: string;
  description: string;
}

export const PERMISSION_METADATA: PermissionMeta[] = [
  {
    key: 'manage_members',
    label: 'Member Roster Management',
    description: 'Enroll, edit, and maintain SHG member directory records',
  },
  {
    key: 'manage_savings',
    label: 'Savings Collection',
    description: 'Record monthly member savings deposits and receipts',
  },
  {
    key: 'manage_loans',
    label: 'Micro-Loan Operations',
    description: 'Create loan applications, sanction active loans, and log repayments',
  },
  {
    key: 'manage_meetings',
    label: 'Meetings & Attendance',
    description: 'Schedule Samiti meetings, mark attendance, and save resolutions',
  },
  {
    key: 'manage_transactions',
    label: 'Cash Book & Ledger',
    description: 'Record group income, operating expenses, and cashbook entries',
  },
  {
    key: 'view_reports',
    label: 'Financial Reports & Audits',
    description: 'Access aggregate reports, export CSV/print statements',
  },
  {
    key: 'manage_appointments',
    label: 'Appointments & Bookings Admin',
    description: 'View, schedule, edit, or cancel consultation bookings',
  },
  {
    key: 'manage_shg_settings',
    label: 'SHG Profile & Parameters',
    description: 'Edit bank linkage info, village jurisdiction, and interest rules',
  },
  {
    key: 'view_audit_logs',
    label: 'Security Audit Trail',
    description: 'Inspect account activity and governance audit logs',
  },
  {
    key: 'manage_admins',
    label: 'User & Role Administration (Super Admin)',
    description: 'Create admins/members, assign permissions, activate/deactivate accounts',
  },
];

export const ADMIN_ROLE_OPTIONS: {
  role: AdminRole;
  label: string;
  description: string;
}[] = [
  {
    role: 'secretary',
    label: 'Secretary',
    description: 'Member directory, Samiti meetings, attendance sheets, and notices',
  },
  {
    role: 'treasurer',
    label: 'Treasurer',
    description: 'Savings deposits, loan sanctions, repayments, cash book, and reports',
  },
  {
    role: 'bank_sakhi',
    label: 'Bank Sakhi / Accounts Officer',
    description: 'Consultation bookings, passbook audits, and financial reporting',
  },
];

export const EMPTY_PERMISSIONS: PermissionMap = {
  manage_admins: false,
  manage_members: false,
  manage_savings: false,
  manage_loans: false,
  manage_meetings: false,
  manage_transactions: false,
  view_reports: false,
  manage_appointments: false,
  manage_shg_settings: false,
  view_audit_logs: false,
};

export function createPermissionMapForRole(role: UserRole): PermissionMap {
  switch (role) {
    case 'super_admin':
      return {
        manage_admins: true,
        manage_members: true,
        manage_savings: true,
        manage_loans: true,
        manage_meetings: true,
        manage_transactions: true,
        view_reports: true,
        manage_appointments: true,
        manage_shg_settings: true,
        view_audit_logs: true,
      };
    case 'secretary':
      return {
        ...EMPTY_PERMISSIONS,
        manage_members: true,
        manage_meetings: true,
        manage_loans: true,
        manage_appointments: true,
        view_reports: true,
      };
    case 'treasurer':
      return {
        ...EMPTY_PERMISSIONS,
        manage_savings: true,
        manage_loans: true,
        manage_transactions: true,
        view_reports: true,
      };
    case 'bank_sakhi':
      return {
        ...EMPTY_PERMISSIONS,
        manage_appointments: true,
        manage_savings: true,
        view_reports: true,
      };
    case 'member':
    default:
      return { ...EMPTY_PERMISSIONS };
  }
}
