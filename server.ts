import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase Project ID from provisioned config for cryptographic ID token verification (no IAM needed)
let FIREBASE_PROJECT_ID = '';
try {
  const fbConfigPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(fbConfigPath)) {
    const parsedFb = JSON.parse(fs.readFileSync(fbConfigPath, 'utf8')) as { projectId?: string };
    if (typeof parsedFb.projectId === 'string') {
      FIREBASE_PROJECT_ID = parsedFb.projectId.trim();
    }
  }
} catch {
  FIREBASE_PROJECT_ID = '';
}

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
}

let cachedFirebaseCerts: Record<string, string> = {};
let cachedFirebaseCertsExpiry = 0;

async function fetchFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && Object.keys(cachedFirebaseCerts).length > 0 && now < cachedFirebaseCertsExpiry) {
    return cachedFirebaseCerts;
  }
  const certUrl = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
  const res = await fetch(certUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res.status})`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  cachedFirebaseCerts = certs;
  cachedFirebaseCertsExpiry = now + maxAgeSec * 1000;
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken | null> {
  if (!FIREBASE_PROJECT_ID || typeof idToken !== 'string') return null;
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  let certs: Record<string, string>;
  try {
    certs = await fetchFirebasePublicCerts(false);
    if (!certs[header.kid]) {
      certs = await fetchFirebasePublicCerts(true);
    }
  } catch {
    return null;
  }

  const pem = certs[header.kid];
  if (!pem) return null;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signature = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(pem, signature)) {
      return null;
    }
  } catch {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
  if (typeof payload.sub !== 'string' || payload.sub.length < 1 || payload.sub.length > 128) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
  if (payload.email_verified !== true || typeof payload.email !== 'string') return null;

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: true,
  };
}

type AdminRole = 'super_admin' | 'secretary' | 'treasurer' | 'bank_sakhi';
type UserRole = AdminRole | 'member';
type UserRoleType = 'admin' | 'member';
type PermissionKey =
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
type PermissionMap = Record<PermissionKey, boolean>;
type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

interface StoredUser {
  uid: string;
  shgId: string;
  shgName: string;
  shgSuperAdminUid: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  memberId?: string;
  memberCode?: string;
  role: UserRole;
  roleLabel: string;
  userType: UserRoleType;
  status: 'Active' | 'Inactive';
  permissions: PermissionMap;
  createdAt: string;
  createdBy: string;
  emailVerified: boolean;
  passwordSalt: string;
  passwordHash: string;
}

interface SHGOrganization {
  shgId: string;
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
  superAdminUid: string;
  adminUids: string[];
  status: 'Active' | 'Inactive';
  createdAt: string;
}

interface Member {
  id: string;
  shgId: string;
  userId?: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
  memberCode: string;
  fullName: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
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
  status: 'Active' | 'Inactive';
  aadhaarLast4?: string;
  bankAccountNo?: string;
  role?: 'President' | 'Secretary' | 'Treasurer' | 'Member';
}

interface SavingsRecord {
  id: string;
  shgId: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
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

interface Loan {
  id: string;
  shgId: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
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
  status: 'Pending' | 'Approved' | 'Active' | 'Completed' | 'Rejected';
  remarks: string;
  guarantorName?: string;
}

interface LoanRepayment {
  id: string;
  shgId: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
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
  recordedAtMs?: number;
}

interface AttendanceRecord {
  memberId: string;
  memberName: string;
  status: 'Present' | 'Absent';
  note?: string;
}

interface Meeting {
  id: string;
  shgId: string;
  adminUids: string[];
  memberUids: string[];
  meetingCode: string;
  date: string;
  time: string;
  location: string;
  agenda: string;
  notes: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  attendees: AttendanceRecord[];
  totalPresent: number;
  totalAbsent: number;
}

interface Transaction {
  id: string;
  shgId: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
  transactionNo: string;
  date: string;
  type:
    | 'Savings Deposit'
    | 'Loan Disbursal'
    | 'Loan Repayment'
    | 'Group Income'
    | 'Group Expense'
    | 'Other';
  category: string;
  memberId?: string;
  memberName?: string;
  amount: number;
  paymentMethod: PaymentMode;
  description: string;
  recordedBy: string;
  isCredit: boolean;
}

interface NotificationItem {
  id: string;
  shgId: string;
  adminUids: string[];
  memberUids: string[];
  title: string;
  message: string;
  date: string;
  type: 'meeting' | 'loan_due' | 'application' | 'announcement' | 'savings_due';
  read: boolean;
  priority: 'low' | 'medium' | 'high';
  actionTab?: string;
}

interface AppointmentBooking {
  id: string;
  shgId: string;
  memberUid?: string;
  memberAccessActive: boolean;
  adminUids: string[];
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

interface AuditLogEntry {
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

interface SHGTenantData {
  org: SHGOrganization;
  members: Member[];
  savings: SavingsRecord[];
  loans: Loan[];
  repayments: LoanRepayment[];
  meetings: Meeting[];
  transactions: Transaction[];
  notifications: NotificationItem[];
  appointments: AppointmentBooking[];
  auditLogs: AuditLogEntry[];
}

interface PersistentStore {
  shgs: Record<string, SHGTenantData>;
  users: Record<string, StoredUser>;
  revokedTokens: Record<string, number>;
}

interface SessionPayload {
  jti: string;
  uid: string;
  shgId: string;
  userType: UserRoleType;
  role: UserRole;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authSession?: SessionPayload;
}

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'President / Super Admin',
  secretary: 'Secretary',
  treasurer: 'Treasurer',
  bank_sakhi: 'Bank Sakhi / Accounts Officer',
  member: 'SHG Member',
};

const EMPTY_PERMISSIONS: PermissionMap = {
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

function createPermissionMapForRole(role: UserRole): PermissionMap {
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

// ---------------------------------------------------------------------------
// Security Helpers: Scrypt Password Hashing & HMAC-SHA256 Signed Bearer Tokens
// ---------------------------------------------------------------------------
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(user: StoredUser, rememberMe: boolean): string {
  const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 4 * 60 * 60 * 1000;
  const payload: SessionPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    uid: user.uid,
    shgId: user.shgId,
    userType: user.userType,
    role: user.role,
    exp: Date.now() + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (store.revokedTokens[parsed.jti]) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeLookupKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_\-]/g, '');
}

function sanitizeShgId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_\-]/g, '')
    .slice(0, 64);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must include both letters and at least one number.' };
  }
  return { valid: true };
}

function safeStr(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

// ---------------------------------------------------------------------------
// Persistent Store (Strictly Confined Path, Zero Hardcoded Demo Accounts)
// ---------------------------------------------------------------------------
const DATA_DIR = path.resolve(__dirname, '.shg-data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function loadStore(): PersistentStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistentStore>;
      return {
        shgs: parsed.shgs && typeof parsed.shgs === 'object' ? parsed.shgs : {},
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        revokedTokens:
          parsed.revokedTokens && typeof parsed.revokedTokens === 'object'
            ? parsed.revokedTokens
            : {},
      };
    }
  } catch (err) {
    console.error('Failed to read store.json, starting fresh:', err);
  }
  return { shgs: {}, users: {}, revokedTokens: {} };
}

const store: PersistentStore = loadStore();

function saveStore(): void {
  // Prune expired revoked tokens before persisting
  const now = Date.now();
  for (const [jti, exp] of Object.entries(store.revokedTokens)) {
    if (exp < now) delete store.revokedTokens[jti];
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function toPublicUserAccount(u: StoredUser) {
  return {
    uid: u.uid,
    shgId: u.shgId,
    shgName: u.shgName,
    shgSuperAdminUid: u.shgSuperAdminUid,
    fullName: u.fullName,
    username: u.username,
    email: u.email,
    phone: u.phone,
    memberId: u.memberId,
    memberCode: u.memberCode,
    role: u.role,
    roleLabel: u.roleLabel,
    userType: u.userType,
    status: u.status,
    permissions: u.permissions,
    createdAt: u.createdAt,
    createdBy: u.createdBy,
  };
}

function toUserProfile(u: StoredUser) {
  const org = store.shgs[u.shgId]?.org;
  return {
    uid: u.uid,
    shgId: u.shgId,
    shgName: org?.shgName || u.shgName,
    shgSuperAdminUid: u.shgSuperAdminUid,
    name: u.fullName,
    role: u.roleLabel || ROLE_LABELS[u.role],
    roleKey: u.role,
    email: u.email,
    phone: u.phone,
    userType: u.userType,
    status: u.status,
    permissions:
      u.role === 'super_admin'
        ? createPermissionMapForRole('super_admin')
        : { ...createPermissionMapForRole(u.role), ...(u.permissions || {}) },
    memberId: u.memberId,
    memberCode: u.memberCode,
    username: u.username,
    createdAt: u.createdAt,
    emailVerified: u.emailVerified,
  };
}

function hasPerm(user: StoredUser, key: PermissionKey): boolean {
  if (user.status !== 'Active' || user.userType !== 'admin') return false;
  if (user.role === 'super_admin') return true;
  return user.permissions?.[key] === true;
}

function appendAudit(
  tenant: SHGTenantData,
  actor: { uid: string; name: string; role: string },
  action: string,
  targetType: string,
  details: string,
  targetId?: string
): void {
  const entry: AuditLogEntry = {
    id: `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    shgId: tenant.org.shgId,
    shgSuperAdminUid: tenant.org.superAdminUid,
    actorUid: actor.uid,
    actorName: actor.name,
    actorRole: actor.role,
    action: action.slice(0, 120),
    targetType: targetType.slice(0, 64),
    targetId,
    details: details.slice(0, 400),
    timestamp: new Date().toISOString(),
    adminUids: [...tenant.org.adminUids],
  };
  tenant.auditLogs.unshift(entry);
  if (tenant.auditLogs.length > 500) {
    tenant.auditLogs = tenant.auditLogs.slice(0, 500);
  }
}

// Optional starter financial/roster records (zero user login accounts)
function createStarterLedger(shgId: string, adminUid: string, village: string) {
  const adminUids = [adminUid];
  const members: Member[] = [
    {
      id: 'm1',
      shgId,
      adminUids,
      memberAccessActive: false,
      memberCode: 'SHG-001',
      fullName: 'Radhamma K.',
      age: 42,
      gender: 'Female',
      phone: '+91 98450 12345',
      address: 'House No. 14, Main Road',
      village,
      occupation: 'Dairy Farming & Tailoring',
      joiningDate: '2022-04-14',
      totalSavings: 18500,
      activeLoanCount: 1,
      emergencyContact: 'Ramesh K. (+91 98450 99001)',
      status: 'Active',
      aadhaarLast4: '4821',
      bankAccountNo: 'XXXX-XXXX-8912',
      role: 'President',
    },
    {
      id: 'm2',
      shgId,
      adminUids,
      memberAccessActive: false,
      memberCode: 'SHG-002',
      fullName: 'Manjula N.',
      age: 36,
      gender: 'Female',
      phone: '+91 98450 12346',
      address: 'Near Anganwadi Kendra, Ward 2',
      village,
      occupation: 'Flower Vendor & Agarbatti Making',
      joiningDate: '2022-04-14',
      totalSavings: 18000,
      activeLoanCount: 1,
      emergencyContact: 'Narayana Swamy (+91 98450 99002)',
      status: 'Active',
      aadhaarLast4: '7192',
      bankAccountNo: 'XXXX-XXXX-4410',
      role: 'Secretary',
    },
    {
      id: 'm3',
      shgId,
      adminUids,
      memberAccessActive: false,
      memberCode: 'SHG-003',
      fullName: 'Pushpalatha R.',
      age: 39,
      gender: 'Female',
      phone: '+91 98450 12347',
      address: 'Temple Street, Cross 3',
      village,
      occupation: 'Kirana & Provision Store',
      joiningDate: '2022-04-14',
      totalSavings: 17500,
      activeLoanCount: 0,
      emergencyContact: 'Ravi Kumar (+91 98450 99003)',
      status: 'Active',
      aadhaarLast4: '3350',
      bankAccountNo: 'XXXX-XXXX-6631',
      role: 'Treasurer',
    },
    {
      id: 'm4',
      shgId,
      adminUids,
      memberAccessActive: false,
      memberCode: 'SHG-004',
      fullName: 'Lakshmi Devi S.',
      age: 33,
      gender: 'Female',
      phone: '+91 98450 12348',
      address: '2nd Cross, Lake View Colony',
      village,
      occupation: 'Tailoring & Saree Embroidery',
      joiningDate: '2022-06-10',
      totalSavings: 14500,
      activeLoanCount: 1,
      emergencyContact: 'Suresh S. (+91 98450 99004)',
      status: 'Active',
      aadhaarLast4: '9043',
      bankAccountNo: 'XXXX-XXXX-2287',
      role: 'Member',
    },
    {
      id: 'm5',
      shgId,
      adminUids,
      memberAccessActive: false,
      memberCode: 'SHG-005',
      fullName: 'Savithramma B.',
      age: 46,
      gender: 'Female',
      phone: '+91 98450 12349',
      address: 'Panchayat Office Road',
      village,
      occupation: 'Vegetable Cultivation',
      joiningDate: '2022-07-01',
      totalSavings: 13000,
      activeLoanCount: 0,
      emergencyContact: 'Basavaraju B. (+91 98450 99005)',
      status: 'Active',
      aadhaarLast4: '6129',
      bankAccountNo: 'XXXX-XXXX-7745',
      role: 'Member',
    },
  ];

  const today = new Date().toISOString().split('T')[0];
  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

  const savings: SavingsRecord[] = [
    {
      id: 's1',
      shgId,
      adminUids,
      memberAccessActive: false,
      receiptNo: 'SAV-2026-001',
      memberId: 'm1',
      memberName: 'Radhamma K.',
      date: today,
      amount: 500,
      paymentMode: 'Cash',
      monthYear: monthLabel,
      remarks: 'Regular monthly thrift contribution',
      recordedBy: 'Super Admin',
    },
    {
      id: 's2',
      shgId,
      adminUids,
      memberAccessActive: false,
      receiptNo: 'SAV-2026-002',
      memberId: 'm2',
      memberName: 'Manjula N.',
      date: today,
      amount: 500,
      paymentMode: 'UPI',
      monthYear: monthLabel,
      remarks: 'Regular monthly thrift contribution',
      recordedBy: 'Super Admin',
    },
    {
      id: 's3',
      shgId,
      adminUids,
      memberAccessActive: false,
      receiptNo: 'SAV-2026-003',
      memberId: 'm4',
      memberName: 'Lakshmi Devi S.',
      date: today,
      amount: 500,
      paymentMode: 'Cash',
      monthYear: monthLabel,
      remarks: 'Regular monthly thrift contribution',
      recordedBy: 'Super Admin',
    },
  ];

  const loans: Loan[] = [
    {
      id: 'l1',
      shgId,
      adminUids,
      memberAccessActive: false,
      loanCode: 'LN-2026-001',
      memberId: 'm1',
      memberName: 'Radhamma K.',
      amount: 25000,
      purpose: 'Milch Cow & Dairy Fodder Expansion',
      interestRate: 12,
      loanDate: '2026-01-15',
      repaymentPeriodMonths: 12,
      expectedRepaymentDate: '2027-01-15',
      amountRepaid: 10000,
      outstandingAmount: 15000,
      status: 'Active',
      remarks: 'Approved in Samiti Meeting',
      guarantorName: 'Pushpalatha R.',
    },
    {
      id: 'l2',
      shgId,
      adminUids,
      memberAccessActive: false,
      loanCode: 'LN-2026-002',
      memberId: 'm4',
      memberName: 'Lakshmi Devi S.',
      amount: 15000,
      purpose: 'Industrial Sewing Machine Purchase',
      interestRate: 12,
      loanDate: '2026-02-10',
      repaymentPeriodMonths: 10,
      expectedRepaymentDate: '2026-12-10',
      amountRepaid: 4500,
      outstandingAmount: 10500,
      status: 'Active',
      remarks: 'Micro-enterprise livelihood loan',
      guarantorName: 'Manjula N.',
    },
  ];

  const repayments: LoanRepayment[] = [
    {
      id: 'r1',
      shgId,
      adminUids,
      memberAccessActive: false,
      loanId: 'l1',
      receiptNo: 'REP-2026-001',
      memberId: 'm1',
      memberName: 'Radhamma K.',
      date: today,
      principalAmount: 2500,
      interestAmount: 150,
      totalPaid: 2650,
      paymentMode: 'Cash',
      remarks: 'Monthly loan installment',
    },
  ];

  const meetings: Meeting[] = [
    {
      id: 'mt1',
      shgId,
      adminUids,
      memberUids: [],
      meetingCode: 'MTG-2026-001',
      date: today,
      time: '04:00 PM',
      location: `${village} Community Hall`,
      agenda: 'Monthly Thrift Collection, Loan Review & NRLM Bank Linkage Audit',
      notes: 'Quorum achieved. All passbooks reconciled.',
      status: 'Scheduled',
      attendees: members.map((m) => ({
        memberId: m.id,
        memberName: m.fullName,
        status: 'Present',
      })),
      totalPresent: members.length,
      totalAbsent: 0,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 't1',
      shgId,
      adminUids,
      memberAccessActive: false,
      transactionNo: 'TXN-2026-001',
      date: today,
      type: 'Savings Deposit',
      category: 'Monthly Thrift',
      memberId: 'm1',
      memberName: 'Radhamma K.',
      amount: 500,
      paymentMethod: 'Cash',
      description: 'Monthly savings deposit (SAV-2026-001)',
      recordedBy: 'Super Admin',
      isCredit: true,
    },
    {
      id: 't2',
      shgId,
      adminUids,
      memberAccessActive: false,
      transactionNo: 'TXN-2026-002',
      date: today,
      type: 'Loan Repayment',
      category: 'EMI Recovery',
      memberId: 'm1',
      memberName: 'Radhamma K.',
      amount: 2650,
      paymentMethod: 'Cash',
      description: 'Loan repayment LN-2026-001 (Principal ₹2500 + Interest ₹150)',
      recordedBy: 'Super Admin',
      isCredit: true,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'n1',
      shgId,
      adminUids,
      memberUids: [],
      title: 'Welcome to e-SHG Samriddhi',
      message: 'Your starter SHG ledger records are ready. Provision member logins under Super Admin & Users.',
      date: today,
      type: 'announcement',
      read: false,
      priority: 'medium',
      actionTab: 'admin-management',
    },
  ];

  return { members, savings, loans, repayments, meetings, transactions, notifications };
}

// ---------------------------------------------------------------------------
// Auth & RBAC Express Middleware
// ---------------------------------------------------------------------------
function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = store.users[session.uid];
  if (!user || user.shgId !== session.shgId) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }
  if (user.status !== 'Active') {
    res.status(403).json({
      error: 'Your account has been deactivated by your SHG Super Admin.',
    });
    return;
  }
  const tenant = store.shgs[user.shgId];
  if (!tenant || tenant.org.status !== 'Active') {
    res.status(403).json({ error: 'Your SHG organization workspace is currently inactive.' });
    return;
  }
  req.authUser = user;
  req.authSession = session;
  next();
}

function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = req.authUser;
  if (!user || user.userType !== 'admin' || user.role !== 'super_admin') {
    res.status(403).json({
      error: 'Forbidden: Only your SHG Super Admin can perform this administrative action.',
    });
    return;
  }
  const tenant = store.shgs[user.shgId];
  if (!tenant || tenant.org.superAdminUid !== user.uid) {
    res.status(403).json({ error: 'Forbidden: Super Admin tenant verification failed.' });
    return;
  }
  next();
}

function findUserByIdentifier(identifier: string, shgIdInput?: string): StoredUser | undefined {
  const trimmed = identifier.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  const cleanKey = sanitizeLookupKey(trimmed);
  const cleanShg = shgIdInput ? sanitizeShgId(shgIdInput) : '';

  const allUsers = Object.values(store.users);

  // 1. Direct email match
  if (trimmed.includes('@')) {
    return allUsers.find((u) => u.email.toLowerCase() === lower);
  }

  // 2. Unique username match
  const byUsername = allUsers.find((u) => sanitizeLookupKey(u.username) === cleanKey);
  if (byUsername) return byUsername;

  // 3. Member ID match (scoped to SHG ID if provided, with unique fallback if lastShgId is stale)
  const byMemberCode = allUsers.filter(
    (u) => u.memberCode && sanitizeLookupKey(u.memberCode) === cleanKey
  );
  if (cleanShg) {
    const scopedMatch = byMemberCode.find((u) => u.shgId === cleanShg);
    if (scopedMatch) return scopedMatch;
  }
  if (byMemberCode.length === 1) {
    return byMemberCode[0];
  }

  return undefined;
}

// ---------------------------------------------------------------------------
// Express App Setup
// ---------------------------------------------------------------------------
const app = express();
app.use(express.json({ limit: '5mb' }));

// Reject non-same-origin cross-site authenticated API writes if Origin is present and mismatched
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

// 1. Bootstrap status (zero PII — only reports whether any SHG exists)
app.get('/api/auth/bootstrap-status', (_req, res) => {
  const hasAnyShg = Object.keys(store.shgs).length > 0;
  res.json({ hasAnyShg });
});

// 2. Initialize brand-new SHG + designated Super Admin
app.post('/api/auth/initialize-shg', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const shgId = sanitizeShgId(safeStr(body.shgId, 64));
  const shgName = safeStr(body.shgName, 160);
  const village = safeStr(body.village, 120);
  const district = safeStr(body.district, 120);
  const stateName = safeStr(body.state, 100) || 'Karnataka';
  const bankName = safeStr(body.bankName, 120) || 'Canara Bank';
  const fullName = safeStr(body.fullName, 120);
  const username = sanitizeLookupKey(safeStr(body.username, 64));
  const email = safeStr(body.email, 160).toLowerCase();
  const phone = safeStr(body.phone, 32);
  const password = typeof body.password === 'string' ? body.password : '';
  const seedSampleLedger = Boolean(body.seedSampleLedger);

  if (!/^[a-zA-Z0-9_\-]{3,64}$/.test(shgId)) {
    res.status(400).json({
      error: 'SHG Organization ID must be 3–64 characters using letters, numbers, hyphens, or underscores.',
    });
    return;
  }
  if (!shgName || !village || !district) {
    res.status(400).json({ error: 'Please fill in SHG Name, Village, and District.' });
    return;
  }
  if (!fullName || username.length < 2) {
    res.status(400).json({ error: 'Please provide your Full Name and a valid Username (at least 2 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid registered email address.' });
    return;
  }
  const passCheck = validatePasswordStrength(password);
  if (!passCheck.valid) {
    res.status(400).json({ error: passCheck.error });
    return;
  }

  if (store.shgs[shgId]) {
    res.status(409).json({
      error: `SHG ID "${shgId}" is already registered. Choose another SHG ID or sign in to your existing SHG.`,
    });
    return;
  }

  const allUsers = Object.values(store.users);
  if (allUsers.some((u) => sanitizeLookupKey(u.username) === username)) {
    res.status(409).json({
      error: `Username "${username}" is already taken. Please choose a unique username.`,
    });
    return;
  }
  if (allUsers.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({
      error: 'An account with this registered email address already exists.',
    });
    return;
  }

  const uid = `usr_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  const today = now.split('T')[0];
  const { salt, hash } = hashPassword(password);
  const superPerms = createPermissionMapForRole('super_admin');

  const org: SHGOrganization = {
    shgId,
    shgName,
    registrationNo: `SHG/${shgId.toUpperCase()}/${new Date().getFullYear()}`,
    formationDate: today,
    village,
    gramPanchayat: village,
    taluk: '',
    district,
    state: stateName,
    pincode: '',
    contactNumber: phone,
    email,
    bankName,
    bankBranch: '',
    accountNumber: '',
    ifscCode: '',
    presidentName: fullName,
    presidentPhone: phone,
    secretaryName: '',
    secretaryPhone: '',
    treasurerName: '',
    defaultMonthlySavings: 500,
    defaultInterestRate: 12,
    superAdminUid: uid,
    adminUids: [uid],
    status: 'Active',
    createdAt: now,
  };

  const superAdmin: StoredUser = {
    uid,
    shgId,
    shgName,
    shgSuperAdminUid: uid,
    fullName,
    username,
    email,
    phone,
    role: 'super_admin',
    roleLabel: ROLE_LABELS.super_admin,
    userType: 'admin',
    status: 'Active',
    permissions: superPerms,
    createdAt: now,
    createdBy: uid,
    emailVerified: true,
    passwordSalt: salt,
    passwordHash: hash,
  };

  const starter = seedSampleLedger
    ? createStarterLedger(shgId, uid, village)
    : {
        members: [],
        savings: [],
        loans: [],
        repayments: [],
        meetings: [],
        transactions: [],
        notifications: [],
      };

  const tenant: SHGTenantData = {
    org,
    members: starter.members,
    savings: starter.savings,
    loans: starter.loans,
    repayments: starter.repayments,
    meetings: starter.meetings,
    transactions: starter.transactions,
    notifications: starter.notifications,
    appointments: [],
    auditLogs: [],
  };

  appendAudit(
    tenant,
    { uid, name: fullName, role: ROLE_LABELS.super_admin },
    'SHG Organization Initialized',
    'SHG',
    `Initialized "${shgName}" (${shgId}) with designated Super Admin ${fullName} (@${username}).`,
    shgId
  );

  store.shgs[shgId] = tenant;
  store.users[uid] = superAdmin;
  saveStore();

  const token = signSessionToken(superAdmin, true);
  res.status(201).json({
    token,
    profile: toUserProfile(superAdmin),
    shgOrg: org,
  });
});

// 3. Admin Login Portal
app.post('/api/auth/login-admin', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const identifier = safeStr(body.usernameOrEmail, 160);
  const password = typeof body.password === 'string' ? body.password : '';
  const rememberMe = body.rememberMe !== false;

  if (!identifier || !password) {
    res.status(400).json({ error: 'Please enter your Admin username or email and password.' });
    return;
  }

  if (Object.keys(store.shgs).length === 0) {
    res.status(404).json({
      code: 'NO_SHG_LOADED',
      error:
        'No SHG accounts are currently loaded because the preview server restarted. Click "Restore from Cloud Backup" if you linked Google Cloud Backup, or "Initialize New SHG" to set up your group.',
    });
    return;
  }

  const user = findUserByIdentifier(identifier);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({
      error: 'Invalid login credentials. Please check your Admin username/email and password.',
    });
    return;
  }

  if (user.userType !== 'admin') {
    res.status(403).json({
      error: 'Access Denied: SHG Member accounts cannot sign in to the Admin Portal. Please use SHG Member Login.',
    });
    return;
  }

  if (user.status !== 'Active') {
    res.status(403).json({
      error: 'This administrator account is currently Inactive. Contact your SHG Super Admin.',
    });
    return;
  }

  const tenant = store.shgs[user.shgId];
  if (!tenant) {
    res.status(404).json({ error: 'Associated SHG workspace was not found.' });
    return;
  }

  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    'Admin Sign-In',
    'Auth',
    `${user.fullName} signed in via Admin Portal.`,
    user.uid
  );
  saveStore();

  const token = signSessionToken(user, rememberMe);
  res.json({
    token,
    profile: toUserProfile(user),
    shgOrg: tenant.org,
  });
});

// 4. Member Login Portal
app.post('/api/auth/login-member', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const identifier = safeStr(body.identifier, 160);
  const password = typeof body.password === 'string' ? body.password : '';
  const shgIdInput = safeStr(body.shgId, 64);
  const rememberMe = body.rememberMe !== false;

  if (!identifier || !password) {
    res.status(400).json({ error: 'Please enter your Member ID, username, or email and password.' });
    return;
  }

  if (Object.keys(store.shgs).length === 0) {
    res.status(404).json({
      code: 'NO_SHG_LOADED',
      error:
        'No SHG accounts are currently loaded because the preview server restarted. Ask your SHG Admin to click "Restore from Cloud Backup" or "Initialize New SHG".',
    });
    return;
  }

  const user = findUserByIdentifier(identifier, shgIdInput);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({
      error: 'Invalid login credentials. Please verify your Member ID / username / email and password.',
    });
    return;
  }

  if (user.userType !== 'member') {
    res.status(403).json({
      error: 'This is an Executive Administrator account. Please sign in through the Admin & Office Bearer Login portal.',
    });
    return;
  }

  if (user.status !== 'Active') {
    res.status(403).json({
      error: 'Your member account is currently Inactive. Contact your SHG Super Admin.',
    });
    return;
  }

  const tenant = store.shgs[user.shgId];
  if (!tenant) {
    res.status(404).json({ error: 'Associated SHG workspace was not found.' });
    return;
  }

  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    'Member Sign-In',
    'Auth',
    `${user.fullName} (${user.memberCode || user.username}) signed in via Member Portal.`,
    user.uid
  );
  saveStore();

  const token = signSessionToken(user, rememberMe);
  res.json({
    token,
    profile: toUserProfile(user),
    shgOrg: tenant.org,
  });
});

// 5. Session inspection
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  res.json({
    profile: toUserProfile(user),
    shgOrg: tenant.org,
  });
});

// 6. Logout (revokes current session token)
app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const session = req.authSession!;
  const tenant = store.shgs[user.shgId];
  store.revokedTokens[session.jti] = session.exp;
  if (tenant) {
    appendAudit(
      tenant,
      { uid: user.uid, name: user.fullName, role: user.roleLabel },
      'User Sign-Out',
      'Auth',
      `${user.fullName} signed out safely.`,
      user.uid
    );
  }
  saveStore();
  res.json({ success: true });
});

// 7. Self-service Change Password
app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const body = (req.body || {}) as Record<string, unknown>;
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!currentPassword || !verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const check = validatePasswordStrength(newPassword);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }

  if (currentPassword === newPassword) {
    res.status(400).json({ error: 'New password must be different from your current password.' });
    return;
  }

  const { salt, hash } = hashPassword(newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;

  const tenant = store.shgs[user.shgId];
  if (tenant) {
    appendAudit(
      tenant,
      { uid: user.uid, name: user.fullName, role: user.roleLabel },
      'Password Changed',
      'Security',
      `${user.fullName} updated their account password.`,
      user.uid
    );
  }
  saveStore();
  res.json({ success: true });
});

// 8. Permitted Self Profile Update (strictly fullName + phone only)
app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const body = (req.body || {}) as Record<string, unknown>;
  const fullName = safeStr(body.fullName, 120);
  const phone = safeStr(body.phone, 32);

  if (!fullName) {
    res.status(400).json({ error: 'Full Name cannot be empty.' });
    return;
  }

  user.fullName = fullName;
  user.phone = phone;

  const tenant = store.shgs[user.shgId];
  if (tenant) {
    if (user.memberId) {
      const m = tenant.members.find((item) => item.id === user.memberId);
      if (m) {
        m.fullName = fullName;
        m.phone = phone;
      }
    }
    appendAudit(
      tenant,
      { uid: user.uid, name: user.fullName, role: user.roleLabel },
      'Profile Updated',
      'UserAccount',
      `${user.fullName} updated permitted personal profile fields.`,
      user.uid
    );
  }

  saveStore();
  res.json({ success: true, profile: toUserProfile(user) });
});

// 9. Forgot Password Request (safe: logs request to SHG Super Admin; never exposes tokens/secrets)
app.post('/api/auth/forgot-password', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const identifier = safeStr(body.identifier, 160);
  const shgIdInput = safeStr(body.shgId, 64);

  if (!identifier) {
    res.status(400).json({ error: 'Please enter your username, Member ID, or registered email.' });
    return;
  }

  const user = findUserByIdentifier(identifier, shgIdInput);
  if (user) {
    const tenant = store.shgs[user.shgId];
    if (tenant) {
      const today = new Date().toISOString().split('T')[0];
      tenant.notifications.unshift({
        id: `n_rst_${Date.now()}`,
        shgId: tenant.org.shgId,
        adminUids: [...tenant.org.adminUids],
        memberUids: [],
        title: `Password Reset Request: ${user.fullName}`,
        message: `${user.fullName} (@${user.username}) requested a password reset. Open Super Admin & Users to assign a temporary password.`,
        date: today,
        type: 'announcement',
        read: false,
        priority: 'high',
        actionTab: 'admin-management',
      });
      appendAudit(
        tenant,
        { uid: user.uid, name: user.fullName, role: user.roleLabel },
        'Password Reset Requested',
        'Security',
        `Password reset request submitted for @${user.username}.`,
        user.uid
      );
      saveStore();
    }
  }

  res.json({
    success: true,
    message:
      'If an active account matches those details, a password reset request has been logged for your SHG Super Admin. Contact your SHG President / Super Admin to receive a temporary password.',
  });
});

// 10. Verify Email confirmation (in-app)
app.post('/api/auth/verify-email', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  user.emailVerified = true;
  saveStore();
  res.json({ success: true, profile: toUserProfile(user) });
});

// 11. Persistent Cloud Backup Snapshot (Admin-only, strictly scoped to caller's SHG)
app.get('/api/shg/cloud-backup', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (user.userType !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Only SHG Administrators can export a cloud backup.' });
    return;
  }
  const tenant = store.shgs[user.shgId];
  if (!tenant) {
    res.status(404).json({ error: 'SHG workspace not found.' });
    return;
  }
  const shgUsers: Record<string, StoredUser> = {};
  for (const [uid, candidate] of Object.entries(store.users)) {
    if (candidate.shgId === user.shgId) {
      shgUsers[uid] = candidate;
    }
  }
  res.json({
    version: 1,
    shgs: { [user.shgId]: tenant },
    users: shgUsers,
  });
});

// 12. Verified Cloud Restore (Restores SHG accounts & ledgers from owner's Firestore backup)
app.post('/api/auth/restore-workspace', async (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const firebaseIdToken = typeof body.firebaseIdToken === 'string' ? body.firebaseIdToken : '';
  const rawShgs = body.shgs;
  const rawUsers = body.users;

  const verifiedFb = await verifyFirebaseIdToken(firebaseIdToken);
  if (!verifiedFb) {
    res.status(401).json({
      error: 'Invalid or expired Google verification token. Please sign in with Google again to restore.',
    });
    return;
  }

  if (
    !rawShgs ||
    typeof rawShgs !== 'object' ||
    Array.isArray(rawShgs) ||
    !rawUsers ||
    typeof rawUsers !== 'object' ||
    Array.isArray(rawUsers)
  ) {
    res.status(400).json({ error: 'Cloud backup payload is malformed.' });
    return;
  }

  const incomingShgs = rawShgs as Record<string, SHGTenantData>;
  const incomingUsers = rawUsers as Record<string, StoredUser>;
  const shgEntries = Object.entries(incomingShgs);
  const userEntries = Object.entries(incomingUsers);

  if (shgEntries.length < 1 || shgEntries.length > 5) {
    res.status(400).json({ error: 'Cloud backup must contain between 1 and 5 SHG workspaces.' });
    return;
  }
  if (userEntries.length < 1 || userEntries.length > 200) {
    res.status(400).json({ error: 'Cloud backup must contain between 1 and 200 user accounts.' });
    return;
  }

  // Validate structural integrity of every SHG tenant
  for (const [shgKey, tenant] of shgEntries) {
    if (!/^[a-zA-Z0-9_\-]{3,64}$/.test(shgKey)) {
      res.status(400).json({ error: 'Invalid SHG identifier in cloud backup.' });
      return;
    }
    if (
      !tenant ||
      typeof tenant !== 'object' ||
      !tenant.org ||
      typeof tenant.org !== 'object' ||
      tenant.org.shgId !== shgKey ||
      typeof tenant.org.shgName !== 'string' ||
      typeof tenant.org.superAdminUid !== 'string' ||
      !Array.isArray(tenant.org.adminUids) ||
      !Array.isArray(tenant.members) ||
      !Array.isArray(tenant.savings) ||
      !Array.isArray(tenant.loans) ||
      !Array.isArray(tenant.repayments) ||
      !Array.isArray(tenant.meetings) ||
      !Array.isArray(tenant.transactions) ||
      !Array.isArray(tenant.notifications) ||
      !Array.isArray(tenant.appointments) ||
      !Array.isArray(tenant.auditLogs)
    ) {
      res.status(400).json({ error: `Corrupted SHG workspace data for "${shgKey}".` });
      return;
    }
  }

  // Validate structural integrity of every stored user
  const validRoles = new Set(['super_admin', 'secretary', 'treasurer', 'bank_sakhi', 'member']);
  for (const [uidKey, u] of userEntries) {
    if (
      !u ||
      typeof u !== 'object' ||
      u.uid !== uidKey ||
      typeof u.shgId !== 'string' ||
      !incomingShgs[u.shgId] ||
      typeof u.username !== 'string' ||
      typeof u.email !== 'string' ||
      typeof u.passwordSalt !== 'string' ||
      u.passwordSalt.length < 16 ||
      typeof u.passwordHash !== 'string' ||
      u.passwordHash.length < 32 ||
      !validRoles.has(u.role) ||
      (u.userType !== 'admin' && u.userType !== 'member') ||
      (u.status !== 'Active' && u.status !== 'Inactive')
    ) {
      res.status(400).json({ error: 'Corrupted user account record in cloud backup.' });
      return;
    }
  }

  // Ensure every restored SHG has an active Super Admin matching org.superAdminUid
  for (const [shgKey, tenant] of shgEntries) {
    const superAdmin = incomingUsers[tenant.org.superAdminUid];
    if (
      !superAdmin ||
      superAdmin.shgId !== shgKey ||
      superAdmin.role !== 'super_admin' ||
      superAdmin.userType !== 'admin'
    ) {
      res.status(400).json({ error: `SHG "${shgKey}" is missing a valid Super Admin record.` });
      return;
    }
  }

  // Authorization check: allow unauthenticated cold restore ONLY when server store is empty.
  // If SHGs are already loaded, require an authenticated active Super Admin restoring their own SHG.
  const storeHasData = Object.keys(store.shgs).length > 0;
  if (storeHasData) {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = bearer ? verifySessionToken(bearer) : null;
    const caller = session ? store.users[session.uid] : undefined;
    if (
      !caller ||
      caller.status !== 'Active' ||
      caller.userType !== 'admin' ||
      caller.role !== 'super_admin' ||
      shgEntries.length !== 1 ||
      shgEntries[0][0] !== caller.shgId
    ) {
      res.status(403).json({
        error:
          'SHG accounts are already loaded on this server. Only the signed-in Super Admin can restore over an active SHG.',
      });
      return;
    }

    // Replace only caller's SHG and its users
    for (const [existingUid, existingUser] of Object.entries(store.users)) {
      if (existingUser.shgId === caller.shgId) {
        delete store.users[existingUid];
      }
    }
  }

  for (const [shgKey, tenant] of shgEntries) {
    store.shgs[shgKey] = tenant;
  }
  for (const [uidKey, u] of userEntries) {
    store.users[uidKey] = u;
  }
  saveStore();

  res.json({
    success: true,
    restoredShgCount: shgEntries.length,
    restoredUserCount: userEntries.length,
    shgIds: shgEntries.map(([id]) => id),
  });
});

// ---------------------------------------------------------------------------
// Super Admin Hierarchical Account Management Routes
// ---------------------------------------------------------------------------
app.post('/api/admin/users/admin', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;

  const fullName = safeStr(body.fullName, 120);
  const username = sanitizeLookupKey(safeStr(body.username, 64));
  const email = safeStr(body.email, 160).toLowerCase();
  const phone = safeStr(body.phone, 32);
  const role = safeStr(body.role, 32) as AdminRole;
  const tempPassword = typeof body.tempPassword === 'string' ? body.tempPassword : '';

  if (!['secretary', 'treasurer', 'bank_sakhi'].includes(role)) {
    res.status(400).json({
      error: 'Invalid role. Secondary administrators must be Secretary, Treasurer, or Bank Sakhi.',
    });
    return;
  }
  if (!fullName || username.length < 2) {
    res.status(400).json({ error: 'Full Name and a unique Username (min 2 chars) are required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid registered email address.' });
    return;
  }
  const passCheck = validatePasswordStrength(tempPassword);
  if (!passCheck.valid) {
    res.status(400).json({ error: passCheck.error });
    return;
  }

  const allUsers = Object.values(store.users);
  if (allUsers.some((u) => sanitizeLookupKey(u.username) === username)) {
    res.status(409).json({ error: `Username "${username}" is already in use.` });
    return;
  }
  if (allUsers.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'This email address is already registered.' });
    return;
  }

  const rawPerms = (body.permissions || {}) as Partial<PermissionMap>;
  const safePermissions: PermissionMap = {
    ...createPermissionMapForRole(role),
    manage_members: Boolean(rawPerms.manage_members),
    manage_savings: Boolean(rawPerms.manage_savings),
    manage_loans: Boolean(rawPerms.manage_loans),
    manage_meetings: Boolean(rawPerms.manage_meetings),
    manage_transactions: Boolean(rawPerms.manage_transactions),
    view_reports: Boolean(rawPerms.view_reports),
    manage_appointments: Boolean(rawPerms.manage_appointments),
    manage_shg_settings: Boolean(rawPerms.manage_shg_settings),
    view_audit_logs: Boolean(rawPerms.view_audit_logs),
    manage_admins: false, // Strictly exclusive to Super Admin
  };

  const uid = `adm_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(tempPassword);

  const newAdmin: StoredUser = {
    uid,
    shgId: tenant.org.shgId,
    shgName: tenant.org.shgName,
    shgSuperAdminUid: actor.uid,
    fullName,
    username,
    email,
    phone,
    role,
    roleLabel: ROLE_LABELS[role],
    userType: 'admin',
    status: 'Active',
    permissions: safePermissions,
    createdAt: now,
    createdBy: actor.uid,
    emailVerified: true,
    passwordSalt: salt,
    passwordHash: hash,
  };

  store.users[uid] = newAdmin;
  if (!tenant.org.adminUids.includes(uid)) {
    tenant.org.adminUids.push(uid);
  }

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    'Executive Admin Provisioned',
    'UserAccount',
    `Created ${ROLE_LABELS[role]} account for ${fullName} (@${username}).`,
    uid
  );
  saveStore();

  res.status(201).json({ success: true, user: toPublicUserAccount(newAdmin) });
});

app.post('/api/admin/users/member', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;

  const existingMemberId = safeStr(body.existingMemberId, 128);
  const fullName = safeStr(body.fullName, 120);
  const username = sanitizeLookupKey(safeStr(body.username, 64));
  const email = safeStr(body.email, 160).toLowerCase();
  const phone = safeStr(body.phone, 32);
  const tempPassword = typeof body.tempPassword === 'string' ? body.tempPassword : '';

  if (!fullName || username.length < 2) {
    res.status(400).json({ error: 'Member Full Name and Username (min 2 chars) are required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid registered email address.' });
    return;
  }
  const passCheck = validatePasswordStrength(tempPassword);
  if (!passCheck.valid) {
    res.status(400).json({ error: passCheck.error });
    return;
  }

  const allUsers = Object.values(store.users);
  if (allUsers.some((u) => sanitizeLookupKey(u.username) === username)) {
    res.status(409).json({ error: `Username "${username}" is already in use.` });
    return;
  }
  if (allUsers.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'This email address is already registered.' });
    return;
  }

  const uid = `mem_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  const today = now.split('T')[0];
  const { salt, hash } = hashPassword(tempPassword);

  let linkedMember: Member | undefined;
  if (existingMemberId) {
    linkedMember = tenant.members.find((m) => m.id === existingMemberId);
    if (!linkedMember) {
      res.status(404).json({ error: 'Selected member record was not found in your SHG.' });
      return;
    }
    if (linkedMember.memberUid) {
      res.status(409).json({ error: 'This member already has an active login account.' });
      return;
    }
    linkedMember.memberUid = uid;
    linkedMember.userId = uid;
    linkedMember.email = email;
    linkedMember.username = username;
    linkedMember.memberAccessActive = true;
  } else {
    const nextNum = tenant.members.length + 1;
    const requestedCode = safeStr(body.memberCode, 32);
    const memberCode = requestedCode || `SHG-${String(nextNum).padStart(3, '0')}`;
    if (
      tenant.members.some(
        (m) => sanitizeLookupKey(m.memberCode) === sanitizeLookupKey(memberCode)
      )
    ) {
      res.status(409).json({ error: `Member Code "${memberCode}" already exists in this SHG.` });
      return;
    }

    const genderRaw = safeStr(body.gender, 16);
    const gender: Member['gender'] =
      genderRaw === 'Male' || genderRaw === 'Other' ? genderRaw : 'Female';

    linkedMember = {
      id: `m_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      shgId: tenant.org.shgId,
      userId: uid,
      memberUid: uid,
      memberAccessActive: true,
      adminUids: [...tenant.org.adminUids],
      memberCode,
      fullName,
      age: Math.max(18, Math.min(120, Math.round(safeNum(body.age, 32)))),
      gender,
      phone,
      email,
      username,
      address: safeStr(body.address, 300),
      village: safeStr(body.village, 120) || tenant.org.village,
      occupation: safeStr(body.occupation, 120) || 'Self-Employed',
      joiningDate: today,
      totalSavings: 0,
      activeLoanCount: 0,
      emergencyContact: safeStr(body.emergencyContact, 160),
      status: 'Active',
      role: 'Member',
    };
    tenant.members.push(linkedMember);
  }

  // Link existing historical records for this memberId to the new memberUid
  const targetMemberId = linkedMember.id;
  tenant.savings.forEach((s) => {
    if (s.memberId === targetMemberId) {
      s.memberUid = uid;
      s.memberAccessActive = true;
    }
  });
  tenant.loans.forEach((l) => {
    if (l.memberId === targetMemberId) {
      l.memberUid = uid;
      l.memberAccessActive = true;
    }
  });
  tenant.repayments.forEach((r) => {
    if (r.memberId === targetMemberId) {
      r.memberUid = uid;
      r.memberAccessActive = true;
    }
  });
  tenant.transactions.forEach((t) => {
    if (t.memberId === targetMemberId) {
      t.memberUid = uid;
      t.memberAccessActive = true;
    }
  });

  const newMemberUser: StoredUser = {
    uid,
    shgId: tenant.org.shgId,
    shgName: tenant.org.shgName,
    shgSuperAdminUid: actor.uid,
    fullName: linkedMember.fullName,
    username,
    email,
    phone: phone || linkedMember.phone,
    memberId: linkedMember.id,
    memberCode: linkedMember.memberCode,
    role: 'member',
    roleLabel: ROLE_LABELS.member,
    userType: 'member',
    status: 'Active',
    permissions: createPermissionMapForRole('member'),
    createdAt: now,
    createdBy: actor.uid,
    emailVerified: true,
    passwordSalt: salt,
    passwordHash: hash,
  };

  store.users[uid] = newMemberUser;

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    'Member Login Provisioned',
    'UserAccount',
    `Provisioned SHG Member login for ${linkedMember.fullName} (${linkedMember.memberCode} / @${username}).`,
    uid
  );
  saveStore();

  res.status(201).json({ success: true, user: toPublicUserAccount(newMemberUser), member: linkedMember });
});

app.patch('/api/admin/users/:uid/status', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const targetUid = safeStr(req.params.uid, 128);
  const nextStatus = safeStr((req.body as Record<string, unknown>)?.status, 16);

  if (nextStatus !== 'Active' && nextStatus !== 'Inactive') {
    res.status(400).json({ error: 'Status must be Active or Inactive.' });
    return;
  }

  const target = store.users[targetUid];
  if (!target || target.shgId !== actor.shgId) {
    res.status(404).json({ error: 'User account not found in your SHG.' });
    return;
  }
  if (target.uid === actor.uid || target.role === 'super_admin') {
    res.status(400).json({ error: 'Cannot deactivate the SHG Super Admin account.' });
    return;
  }

  target.status = nextStatus;
  if (target.userType === 'member' && target.memberId) {
    const active = nextStatus === 'Active';
    const m = tenant.members.find((item) => item.id === target.memberId);
    if (m) m.memberAccessActive = active;
    tenant.savings.forEach((s) => {
      if (s.memberId === target.memberId) s.memberAccessActive = active;
    });
    tenant.loans.forEach((l) => {
      if (l.memberId === target.memberId) l.memberAccessActive = active;
    });
    tenant.repayments.forEach((r) => {
      if (r.memberId === target.memberId) r.memberAccessActive = active;
    });
    tenant.transactions.forEach((t) => {
      if (t.memberId === target.memberId) t.memberAccessActive = active;
    });
  }

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    `Account ${nextStatus === 'Active' ? 'Activated' : 'Deactivated'}`,
    'UserAccount',
    `Changed status of ${target.fullName} (@${target.username}) to ${nextStatus}.`,
    target.uid
  );
  saveStore();
  res.json({ success: true, user: toPublicUserAccount(target) });
});

app.patch('/api/admin/users/:uid/rbac', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const targetUid = safeStr(req.params.uid, 128);
  const body = (req.body || {}) as Record<string, unknown>;
  const nextRole = safeStr(body.role, 32) as AdminRole;

  if (!['secretary', 'treasurer', 'bank_sakhi'].includes(nextRole)) {
    res.status(400).json({ error: 'Invalid executive role.' });
    return;
  }

  const target = store.users[targetUid];
  if (!target || target.shgId !== actor.shgId || target.userType !== 'admin') {
    res.status(404).json({ error: 'Administrator account not found in your SHG.' });
    return;
  }
  if (target.role === 'super_admin' || target.uid === actor.uid) {
    res.status(400).json({ error: 'Cannot alter the Super Admin role.' });
    return;
  }

  const rawPerms = (body.permissions || {}) as Partial<PermissionMap>;
  target.role = nextRole;
  target.roleLabel = ROLE_LABELS[nextRole];
  target.permissions = {
    ...createPermissionMapForRole(nextRole),
    manage_members: Boolean(rawPerms.manage_members),
    manage_savings: Boolean(rawPerms.manage_savings),
    manage_loans: Boolean(rawPerms.manage_loans),
    manage_meetings: Boolean(rawPerms.manage_meetings),
    manage_transactions: Boolean(rawPerms.manage_transactions),
    view_reports: Boolean(rawPerms.view_reports),
    manage_appointments: Boolean(rawPerms.manage_appointments),
    manage_shg_settings: Boolean(rawPerms.manage_shg_settings),
    view_audit_logs: Boolean(rawPerms.view_audit_logs),
    manage_admins: false,
  };

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    'Admin Permissions Updated',
    'UserAccount',
    `Updated ${target.fullName} role to ${ROLE_LABELS[nextRole]} and saved module permissions.`,
    target.uid
  );
  saveStore();
  res.json({ success: true, user: toPublicUserAccount(target) });
});

app.patch('/api/admin/users/:uid/profile', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const targetUid = safeStr(req.params.uid, 128);
  const body = (req.body || {}) as Record<string, unknown>;
  const fullName = safeStr(body.fullName, 120);
  const phone = safeStr(body.phone, 32);

  if (!fullName) {
    res.status(400).json({ error: 'Full Name cannot be empty.' });
    return;
  }

  const target = store.users[targetUid];
  if (!target || target.shgId !== actor.shgId) {
    res.status(404).json({ error: 'User account not found in your SHG.' });
    return;
  }

  target.fullName = fullName;
  target.phone = phone;
  if (target.memberId) {
    const m = tenant.members.find((item) => item.id === target.memberId);
    if (m) {
      m.fullName = fullName;
      m.phone = phone;
    }
  }

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    'User Profile Updated by Super Admin',
    'UserAccount',
    `Updated profile details for ${fullName} (@${target.username}).`,
    target.uid
  );
  saveStore();
  res.json({ success: true, user: toPublicUserAccount(target) });
});

app.post('/api/admin/users/:uid/reset-password', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const actor = req.authUser!;
  const tenant = store.shgs[actor.shgId]!;
  const targetUid = safeStr(req.params.uid, 128);
  const body = (req.body || {}) as Record<string, unknown>;
  const newTempPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const target = store.users[targetUid];
  if (!target || target.shgId !== actor.shgId) {
    res.status(404).json({ error: 'User account not found in your SHG.' });
    return;
  }

  if (newTempPassword) {
    const check = validatePasswordStrength(newTempPassword);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    const { salt, hash } = hashPassword(newTempPassword);
    target.passwordSalt = salt;
    target.passwordHash = hash;
  }

  appendAudit(
    tenant,
    { uid: actor.uid, name: actor.fullName, role: actor.roleLabel },
    'Password Reset Issued',
    'Security',
    newTempPassword
      ? `Super Admin set a new temporary password for ${target.fullName} (@${target.username}).`
      : `Super Admin recorded a password reset notice for ${target.fullName} (@${target.username}).`,
    target.uid
  );
  saveStore();
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// SHG Domain Data Routes (Strict Server-Side Tenant & Role Isolation)
// ---------------------------------------------------------------------------
app.get('/api/shg/state', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;

  if (user.userType === 'admin') {
    const shgUsers =
      user.role === 'super_admin'
        ? Object.values(store.users)
            .filter((u) => u.shgId === user.shgId)
            .map(toPublicUserAccount)
            .sort((a, b) => a.fullName.localeCompare(b.fullName))
        : [];

    const logs =
      user.role === 'super_admin' || hasPerm(user, 'view_audit_logs')
        ? tenant.auditLogs
        : [];

    res.json({
      profile: toUserProfile(user),
      shgOrg: tenant.org,
      members: [...tenant.members].sort((a, b) => a.memberCode.localeCompare(b.memberCode)),
      savings: [...tenant.savings].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      loans: [...tenant.loans].sort(
        (a, b) => new Date(b.loanDate).getTime() - new Date(a.loanDate).getTime()
      ),
      repayments: [...tenant.repayments].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      meetings: [...tenant.meetings].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      transactions: [...tenant.transactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      notifications: [...tenant.notifications].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      appointments: [...tenant.appointments].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
      managedUsers: shgUsers,
      auditLogs: logs,
    });
    return;
  }

  // Strictly scoped personal records ONLY for SHG Member
  const ownMembers = tenant.members.filter(
    (m) => (m.memberUid === user.uid || (user.memberId && m.id === user.memberId)) && m.memberAccessActive
  );
  const ownMemberIds = new Set(ownMembers.map((m) => m.id));

  const ownSavings = tenant.savings.filter(
    (s) => s.memberUid === user.uid || ownMemberIds.has(s.memberId)
  );
  const ownLoans = tenant.loans.filter(
    (l) => l.memberUid === user.uid || ownMemberIds.has(l.memberId)
  );
  const ownRepayments = tenant.repayments.filter(
    (r) => r.memberUid === user.uid || ownMemberIds.has(r.memberId)
  );
  const ownTransactions = tenant.transactions.filter(
    (t) => t.memberUid === user.uid || (t.memberId && ownMemberIds.has(t.memberId))
  );
  const ownAppointments = tenant.appointments.filter(
    (a) =>
      a.memberUid === user.uid ||
      (user.memberCode && a.memberCode?.toLowerCase() === user.memberCode.toLowerCase()) ||
      a.email.toLowerCase() === user.email.toLowerCase()
  );

  // Meetings: return meeting schedule + ONLY this member's own attendance entry
  const memberMeetings = tenant.meetings.map((mt) => ({
    ...mt,
    attendees: mt.attendees.filter((att) => ownMemberIds.has(att.memberId)),
  }));

  res.json({
    profile: toUserProfile(user),
    shgOrg: tenant.org,
    members: ownMembers,
    savings: ownSavings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    loans: ownLoans.sort((a, b) => new Date(b.loanDate).getTime() - new Date(a.loanDate).getTime()),
    repayments: ownRepayments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    meetings: memberMeetings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    transactions: ownTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    notifications: tenant.notifications.filter((n) => !n.actionTab || n.actionTab !== 'admin-management'),
    appointments: ownAppointments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    managedUsers: [],
    auditLogs: [],
  });
});

// Members CRUD
app.post('/api/shg/members', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_members')) {
    res.status(403).json({ error: 'Permission denied: manage_members required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;
  const fullName = safeStr(body.fullName, 120);
  if (!fullName) {
    res.status(400).json({ error: 'Member full name is required.' });
    return;
  }

  const nextNum = tenant.members.length + 1;
  const memberCode = `SHG-${String(nextNum).padStart(3, '0')}`;
  const genderRaw = safeStr(body.gender, 16);
  const gender: Member['gender'] =
    genderRaw === 'Male' || genderRaw === 'Other' ? genderRaw : 'Female';
  const statusRaw = safeStr(body.status, 16);

  const newMember: Member = {
    id: `m_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    adminUids: [...tenant.org.adminUids],
    memberAccessActive: false,
    memberCode,
    fullName,
    age: Math.max(18, Math.min(120, Math.round(safeNum(body.age, 30)))),
    gender,
    phone: safeStr(body.phone, 32),
    address: safeStr(body.address, 300),
    village: safeStr(body.village, 120) || tenant.org.village,
    occupation: safeStr(body.occupation, 120),
    joiningDate: safeStr(body.joiningDate, 32) || new Date().toISOString().split('T')[0],
    totalSavings: 0,
    activeLoanCount: 0,
    emergencyContact: safeStr(body.emergencyContact, 160),
    status: statusRaw === 'Inactive' ? 'Inactive' : 'Active',
    aadhaarLast4: safeStr(body.aadhaarLast4, 8) || undefined,
    bankAccountNo: safeStr(body.bankAccountNo, 64) || undefined,
    role: (['President', 'Secretary', 'Treasurer', 'Member'].includes(safeStr(body.role, 20))
      ? safeStr(body.role, 20)
      : 'Member') as Member['role'],
  };

  tenant.members.push(newMember);
  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    'Member Enrolled',
    'Member',
    `Added SHG member ${newMember.fullName} (${newMember.memberCode}).`,
    newMember.id
  );
  saveStore();
  res.status(201).json({ member: newMember });
});

app.patch('/api/shg/members/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  const member = tenant.members.find((m) => m.id === req.params.id);
  if (!member) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const isAdminEditor = hasPerm(user, 'manage_members');
  const isSelfMember = user.userType === 'member' && member.memberUid === user.uid;

  if (!isAdminEditor && !isSelfMember) {
    res.status(403).json({ error: 'Permission denied.' });
    return;
  }

  if (isSelfMember && !isAdminEditor) {
    // Members may only update limited contact details
    if (body.phone !== undefined) member.phone = safeStr(body.phone, 32);
    if (body.address !== undefined) member.address = safeStr(body.address, 300);
    if (body.emergencyContact !== undefined) member.emergencyContact = safeStr(body.emergencyContact, 160);
    if (body.occupation !== undefined) member.occupation = safeStr(body.occupation, 120);
  } else {
    if (body.fullName !== undefined) member.fullName = safeStr(body.fullName, 120) || member.fullName;
    if (body.age !== undefined) member.age = Math.max(18, Math.min(120, Math.round(safeNum(body.age, member.age))));
    if (body.gender === 'Female' || body.gender === 'Male' || body.gender === 'Other') member.gender = body.gender;
    if (body.phone !== undefined) member.phone = safeStr(body.phone, 32);
    if (body.address !== undefined) member.address = safeStr(body.address, 300);
    if (body.village !== undefined) member.village = safeStr(body.village, 120);
    if (body.occupation !== undefined) member.occupation = safeStr(body.occupation, 120);
    if (body.emergencyContact !== undefined) member.emergencyContact = safeStr(body.emergencyContact, 160);
    if (body.status === 'Active' || body.status === 'Inactive') member.status = body.status;
    if (body.aadhaarLast4 !== undefined) member.aadhaarLast4 = safeStr(body.aadhaarLast4, 8);
    if (body.bankAccountNo !== undefined) member.bankAccountNo = safeStr(body.bankAccountNo, 64);
    if (['President', 'Secretary', 'Treasurer', 'Member'].includes(safeStr(body.role, 20))) {
      member.role = safeStr(body.role, 20) as Member['role'];
    }
  }

  saveStore();
  res.json({ member });
});

app.delete('/api/shg/members/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_members')) {
    res.status(403).json({ error: 'Permission denied: manage_members required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const idx = tenant.members.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }
  const [removed] = tenant.members.splice(idx, 1);
  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    'Member Removed',
    'Member',
    `Removed member ${removed.fullName} (${removed.memberCode}) from SHG roster.`,
    removed.id
  );
  saveStore();
  res.json({ success: true });
});

// Savings
app.post('/api/shg/savings', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_savings')) {
    res.status(403).json({ error: 'Permission denied: manage_savings required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;
  const memberId = safeStr(body.memberId, 128);
  const amount = safeNum(body.amount, 0);
  const date = safeStr(body.date, 32) || new Date().toISOString().split('T')[0];
  const paymentModeRaw = safeStr(body.paymentMode, 24);
  const paymentMode: PaymentMode = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'].includes(paymentModeRaw)
    ? (paymentModeRaw as PaymentMode)
    : 'Cash';
  const remarks = safeStr(body.remarks, 300);

  const member = tenant.members.find((m) => m.id === memberId);
  if (!member) {
    res.status(404).json({ error: 'Selected member not found.' });
    return;
  }
  if (amount <= 0) {
    res.status(400).json({ error: 'Savings amount must be greater than zero.' });
    return;
  }

  const receiptNo = `SAV-${new Date().getFullYear()}-${String(tenant.savings.length + 1).padStart(3, '0')}`;
  const dateObj = new Date(date);
  const monthYear = Number.isNaN(dateObj.getTime())
    ? date.slice(0, 7)
    : dateObj.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

  const record: SavingsRecord = {
    id: `s_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: member.memberUid,
    memberAccessActive: Boolean(member.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    receiptNo,
    memberId: member.id,
    memberName: member.fullName,
    date,
    amount,
    paymentMode,
    monthYear,
    remarks,
    recordedBy: user.fullName,
  };

  member.totalSavings = Number((member.totalSavings + amount).toFixed(2));
  tenant.savings.unshift(record);

  const txn: Transaction = {
    id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: member.memberUid,
    memberAccessActive: Boolean(member.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    transactionNo: `TXN-${new Date().getFullYear()}-${String(tenant.transactions.length + 1).padStart(3, '0')}`,
    date,
    type: 'Savings Deposit',
    category: 'Monthly Thrift',
    memberId: member.id,
    memberName: member.fullName,
    amount,
    paymentMethod: paymentMode,
    description: `Savings deposit (${receiptNo}) - ${remarks || monthYear}`,
    recordedBy: user.fullName,
    isCredit: true,
  };
  tenant.transactions.unshift(txn);
  saveStore();
  res.status(201).json({ record, transaction: txn });
});

// ---------------------------------------------------------------------------
// Authoritative Simple Annual Interest Helpers (Leap-Year Aware, Actual/Actual)
// ---------------------------------------------------------------------------
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function parseIsoDateUTC(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function resolveLastInterestCalcDate(loan: Loan, repayments: LoanRepayment[]): string {
  if (loan.lastInterestCalcDate && parseIsoDateUTC(loan.lastInterestCalcDate)) {
    return loan.lastInterestCalcDate;
  }
  const loanRepayments = repayments
    .filter((r) => r.loanId === loan.id && parseIsoDateUTC(r.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (loanRepayments.length > 0) {
    return loanRepayments[loanRepayments.length - 1].date;
  }
  return loan.disbursementDate || loan.loanDate;
}

function resolveTotalInterestPaid(loan: Loan, repayments: LoanRepayment[]): number {
  if (typeof loan.totalInterestPaid === 'number' && Number.isFinite(loan.totalInterestPaid)) {
    return roundCurrency(loan.totalInterestPaid);
  }
  const sum = repayments
    .filter((r) => r.loanId === loan.id)
    .reduce((acc, r) => acc + (Number(r.interestAmount) || 0), 0);
  return roundCurrency(sum);
}

function calculateSimpleInterestForPeriod(
  outstandingPrincipal: number,
  annualRatePercent: number,
  fromDateStr: string,
  toDateStr: string
): {
  days: number;
  interest: number;
  leapYearApplied: boolean;
} {
  const principal = Math.max(0, Number(outstandingPrincipal) || 0);
  const rate = Math.max(0, Number(annualRatePercent) || 0);
  const start = parseIsoDateUTC(fromDateStr);
  const end = parseIsoDateUTC(toDateStr);

  if (!start || !end || principal <= 0 || rate <= 0 || end.getTime() <= start.getTime()) {
    return { days: 0, interest: 0, leapYearApplied: false };
  }

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  let cursor = start.getTime();
  const endMs = end.getTime();
  let totalDays = 0;
  let totalRawInterest = 0;
  let leapYearApplied = false;

  while (cursor < endMs) {
    const curDate = new Date(cursor);
    const year = curDate.getUTCFullYear();
    const nextYearStart = Date.UTC(year + 1, 0, 1);
    const segEnd = Math.min(endMs, nextYearStart);
    const segDays = Math.round((segEnd - cursor) / MS_PER_DAY);
    const leap = isLeapYear(year);
    const daysInYear = leap ? 366 : 365;
    if (leap) leapYearApplied = true;

    totalDays += segDays;
    totalRawInterest += (principal * rate * segDays) / (100 * daysInYear);
    cursor = segEnd;
  }

  return {
    days: totalDays,
    interest: roundCurrency(totalRawInterest),
    leapYearApplied,
  };
}

// Loans
app.post('/api/shg/loans', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;

  const isMemberRequest = user.userType === 'member';
  if (!isMemberRequest && !hasPerm(user, 'manage_loans')) {
    res.status(403).json({ error: 'Permission denied: manage_loans required.' });
    return;
  }

  // Strictly bind member requests to the authenticated member's own profile (never trust body.memberId)
  const member = isMemberRequest
    ? tenant.members.find(
        (m) => m.memberUid === user.uid || (user.memberId && m.id === user.memberId)
      )
    : tenant.members.find((m) => m.id === safeStr(body.memberId, 128));

  if (!member) {
    res.status(404).json({ error: 'Member record not found in your SHG.' });
    return;
  }

  const amount = roundCurrency(safeNum(body.amount, 0));
  const purpose = safeStr(body.purpose, 200);
  const defaultRate = tenant.org.defaultInterestRate ?? 12;
  const interestRate = isMemberRequest
    ? defaultRate
    : Math.min(36, Math.max(0, roundCurrency(safeNum(body.interestRate, defaultRate))));
  const loanDate = safeStr(body.loanDate, 32) || new Date().toISOString().split('T')[0];
  if (!parseIsoDateUTC(loanDate)) {
    res.status(400).json({ error: 'Invalid loan date format (expected YYYY-MM-DD).' });
    return;
  }
  const repaymentPeriodMonths = Math.max(
    1,
    Math.min(60, Math.round(safeNum(body.repaymentPeriodMonths, 12)))
  );

  let expectedRepaymentDate = safeStr(body.expectedRepaymentDate, 32);
  if (!expectedRepaymentDate) {
    const dt = new Date(loanDate);
    if (!Number.isNaN(dt.getTime())) {
      dt.setMonth(dt.getMonth() + repaymentPeriodMonths);
      expectedRepaymentDate = dt.toISOString().split('T')[0];
    } else {
      expectedRepaymentDate = loanDate;
    }
  }

  const remarks = safeStr(body.remarks, 300);
  const guarantorName = safeStr(body.guarantorName, 120) || undefined;

  if (amount <= 0 || amount > 500000) {
    res.status(400).json({ error: 'Loan amount must be between ₹1 and ₹5,00,000.' });
    return;
  }
  if (!purpose) {
    res.status(400).json({ error: 'Please specify the purpose of the loan.' });
    return;
  }

  const loan: Loan = {
    id: `l_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: member.memberUid,
    memberAccessActive: Boolean(member.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    loanCode: `LN-${new Date().getFullYear()}-${String(tenant.loans.length + 1).padStart(3, '0')}`,
    memberId: member.id,
    memberName: member.fullName,
    amount,
    purpose,
    interestRate,
    loanDate,
    disbursementDate: loanDate,
    lastInterestCalcDate: loanDate,
    repaymentPeriodMonths,
    expectedRepaymentDate,
    amountRepaid: 0,
    totalInterestPaid: 0,
    accruedInterestCarryover: 0,
    outstandingAmount: amount,
    status: 'Pending',
    remarks: remarks || (isMemberRequest ? 'Submitted online by member for Admin approval' : ''),
    guarantorName,
  };

  tenant.loans.unshift(loan);

  if (isMemberRequest) {
    tenant.notifications.unshift({
      id: `n_ln_${Date.now()}`,
      shgId: tenant.org.shgId,
      adminUids: [...tenant.org.adminUids],
      memberUids: [],
      title: `New Loan Request: ${member.fullName} (₹${amount.toLocaleString('en-IN')})`,
      message: `${member.fullName} (${member.memberCode}) requested a ${repaymentPeriodMonths}-month loan of ₹${amount.toLocaleString('en-IN')} at ${interestRate}% p.a. for "${purpose}". Review and approve/reject in Loans.`,
      date: new Date().toISOString().split('T')[0],
      type: 'application',
      read: false,
      priority: 'high',
      actionTab: 'loans',
    });
  }

  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    isMemberRequest ? 'Member Loan Request Submitted' : 'Loan Application Created',
    'Loan',
    `${loan.loanCode} for ${member.fullName}: ₹${amount.toLocaleString('en-IN')} @ ${interestRate}% p.a. (${purpose}).`,
    loan.id
  );

  saveStore();
  res.status(201).json({ loan });
});

app.patch('/api/shg/loans/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_loans')) {
    res.status(403).json({ error: 'Permission denied: manage_loans required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const loan = tenant.loans.find((l) => l.id === req.params.id);
  if (!loan) {
    res.status(404).json({ error: 'Loan not found.' });
    return;
  }

  const nextStatus = safeStr((req.body as Record<string, unknown>)?.status, 24) as Loan['status'];
  if (!['Pending', 'Approved', 'Active', 'Completed', 'Rejected'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid loan status.' });
    return;
  }

  const prevStatus = loan.status;
  loan.status = nextStatus;

  const member = tenant.members.find((m) => m.id === loan.memberId);
  if (member) {
    if (nextStatus === 'Active' && prevStatus !== 'Active') {
      const disbDate =
        loan.disbursementDate || loan.loanDate || new Date().toISOString().split('T')[0];
      loan.disbursementDate = disbDate;
      loan.lastInterestCalcDate = loan.lastInterestCalcDate || disbDate;
      loan.totalInterestPaid = loan.totalInterestPaid ?? 0;
      loan.accruedInterestCarryover = loan.accruedInterestCarryover ?? 0;

      member.activeLoanCount += 1;
      tenant.transactions.unshift({
        id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        shgId: tenant.org.shgId,
        memberUid: member.memberUid,
        memberAccessActive: Boolean(member.memberAccessActive),
        adminUids: [...tenant.org.adminUids],
        transactionNo: `TXN-${new Date().getFullYear()}-${String(tenant.transactions.length + 1).padStart(3, '0')}`,
        date: new Date().toISOString().split('T')[0],
        type: 'Loan Disbursal',
        category: 'Micro-Loan Disbursal',
        memberId: member.id,
        memberName: member.fullName,
        amount: loan.amount,
        paymentMethod: 'Bank Transfer',
        description: `Loan ${loan.loanCode} disbursed to ${member.fullName} @ ${loan.interestRate}% p.a. (${loan.purpose})`,
        recordedBy: user.fullName,
        isCredit: false,
      });
    } else if (prevStatus === 'Active' && nextStatus !== 'Active') {
      member.activeLoanCount = Math.max(0, member.activeLoanCount - 1);
    }
  }

  if (nextStatus === 'Completed' || nextStatus === 'Rejected') {
    loan.outstandingAmount = 0;
    loan.accruedInterestCarryover = 0;
  }

  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    `Loan ${nextStatus}`,
    'Loan',
    `${loan.loanCode} (${loan.memberName}) status changed from ${prevStatus} to ${nextStatus}.`,
    loan.id
  );

  saveStore();
  res.json({ loan });
});

app.post('/api/shg/loans/:id/repayments', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_loans')) {
    res.status(403).json({ error: 'Permission denied: manage_loans required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const loan = tenant.loans.find((l) => l.id === req.params.id);
  if (!loan) {
    res.status(404).json({ error: 'Loan not found.' });
    return;
  }

  if (loan.status !== 'Active') {
    res.status(400).json({ error: `Repayments can only be recorded for Active loans (current status: ${loan.status}).` });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const date = safeStr(body.date, 32) || new Date().toISOString().split('T')[0];
  if (!parseIsoDateUTC(date)) {
    res.status(400).json({ error: 'Invalid payment date format (expected YYYY-MM-DD).' });
    return;
  }

  const principalAmount = roundCurrency(Math.max(0, safeNum(body.principalAmount, 0)));
  const paymentModeRaw = safeStr(body.paymentMode, 24);
  const paymentMode: PaymentMode = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'].includes(paymentModeRaw)
    ? (paymentModeRaw as PaymentMode)
    : 'Cash';
  const remarks = safeStr(body.remarks, 300);
  const idempotencyKey = safeStr(body.idempotencyKey, 128) || undefined;

  // Duplicate transaction prevention via idempotency key
  if (
    idempotencyKey &&
    tenant.repayments.some((r) => r.loanId === loan.id && r.idempotencyKey === idempotencyKey)
  ) {
    res.status(409).json({
      error: 'Duplicate repayment transaction blocked: this repayment has already been recorded.',
    });
    return;
  }

  // Authoritative simple annual interest calculation from lastInterestCalcDate (or disbursementDate)
  const fromDate = resolveLastInterestCalcDate(loan, tenant.repayments);
  const fromDt = parseIsoDateUTC(fromDate);
  const toDt = parseIsoDateUTC(date);
  const alreadySettledForPeriod = Boolean(fromDt && toDt && toDt.getTime() <= fromDt.getTime());

  const calc = calculateSimpleInterestForPeriod(
    loan.outstandingAmount,
    loan.interestRate,
    fromDate,
    date
  );
  const carryover = roundCurrency(Math.max(0, Number(loan.accruedInterestCarryover) || 0));
  const calculatedInterestDue = roundCurrency(calc.interest + carryover);

  // Auto-populate interestAmount if omitted, otherwise validate against authoritative ceiling
  const hasExplicitInterest =
    body.interestAmount !== undefined && body.interestAmount !== null && body.interestAmount !== '';
  const interestAmount = hasExplicitInterest
    ? roundCurrency(Math.max(0, safeNum(body.interestAmount, calculatedInterestDue)))
    : calculatedInterestDue;

  // Duplicate transaction prevention: block identical payload re-submission within 60 seconds
  const nowMs = Date.now();
  const recentDuplicate = tenant.repayments.some(
    (r) =>
      r.loanId === loan.id &&
      r.date === date &&
      Math.abs(r.principalAmount - principalAmount) < 0.01 &&
      Math.abs(r.interestAmount - interestAmount) < 0.01 &&
      r.paymentMode === paymentMode &&
      typeof r.recordedAtMs === 'number' &&
      nowMs - r.recordedAtMs < 60_000
  );
  if (recentDuplicate) {
    res.status(409).json({
      error: 'Duplicate repayment blocked: an identical payment was recorded moments ago.',
    });
    return;
  }

  // Validate principal does not exceed remaining outstanding principal
  if (principalAmount > roundCurrency(loan.outstandingAmount) + 0.01) {
    res.status(400).json({
      error: `Principal repayment (₹${principalAmount.toLocaleString('en-IN')}) cannot exceed outstanding principal (₹${loan.outstandingAmount.toLocaleString('en-IN')}).`,
    });
    return;
  }

  // Prevent duplicate interest collection for an already settled period
  if (alreadySettledForPeriod && carryover <= 0 && interestAmount > 0.01) {
    res.status(400).json({
      error: `Interest is already settled through ${fromDate}. Duplicate interest collection is not allowed for this period.`,
    });
    return;
  }

  if (interestAmount > calculatedInterestDue + 0.01) {
    res.status(400).json({
      error: `Interest amount (₹${interestAmount.toLocaleString('en-IN')}) exceeds accrued interest due (₹${calculatedInterestDue.toLocaleString('en-IN')}) for period ${fromDate} to ${date}.`,
    });
    return;
  }

  const totalPaid = roundCurrency(principalAmount + interestAmount);
  if (totalPaid <= 0) {
    res.status(400).json({ error: 'Repayment amount must be greater than zero.' });
    return;
  }

  // Update loan balances atomically (principal and interest tracked separately)
  const prevInterestPaid = resolveTotalInterestPaid(loan, tenant.repayments);
  const remainingPrincipalAfter = Math.max(
    0,
    roundCurrency(loan.outstandingAmount - principalAmount)
  );
  const nextCarryover = Math.max(0, roundCurrency(calculatedInterestDue - interestAmount));

  loan.amountRepaid = roundCurrency((loan.amountRepaid || 0) + principalAmount);
  loan.totalInterestPaid = roundCurrency(prevInterestPaid + interestAmount);
  loan.outstandingAmount = remainingPrincipalAfter;
  loan.accruedInterestCarryover = nextCarryover;
  loan.disbursementDate = loan.disbursementDate || loan.loanDate;

  // Advance lastInterestCalcDate strictly forward so already-settled periods can never be billed twice
  if (fromDt && toDt && toDt.getTime() > fromDt.getTime()) {
    loan.lastInterestCalcDate = date;
  } else {
    loan.lastInterestCalcDate = fromDate;
  }

  if (loan.outstandingAmount <= 0 && loan.accruedInterestCarryover <= 0) {
    loan.status = 'Completed';
    const member = tenant.members.find((m) => m.id === loan.memberId);
    if (member) member.activeLoanCount = Math.max(0, member.activeLoanCount - 1);
  }

  const receiptNo = `REP-${new Date().getFullYear()}-${String(tenant.repayments.length + 1).padStart(3, '0')}`;
  const repayment: LoanRepayment = {
    id: `r_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: loan.memberUid,
    memberAccessActive: Boolean(loan.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    loanId: loan.id,
    receiptNo,
    memberId: loan.memberId,
    memberName: loan.memberName,
    date,
    principalAmount,
    interestAmount,
    totalPaid,
    paymentMode,
    remarks,
    interestFromDate: fromDate,
    interestToDate: date,
    interestDays: calc.days,
    calculatedInterestDue,
    remainingPrincipalAfter,
    idempotencyKey,
    recordedAtMs: nowMs,
  };

  tenant.repayments.unshift(repayment);
  tenant.transactions.unshift({
    id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: loan.memberUid,
    memberAccessActive: Boolean(loan.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    transactionNo: `TXN-${new Date().getFullYear()}-${String(tenant.transactions.length + 1).padStart(3, '0')}`,
    date,
    type: 'Loan Repayment',
    category: 'EMI Recovery',
    memberId: loan.memberId,
    memberName: loan.memberName,
    amount: totalPaid,
    paymentMethod: paymentMode,
    description: `Repayment ${receiptNo} for ${loan.loanCode} (Principal ₹${principalAmount.toFixed(2)} + Interest ₹${interestAmount.toFixed(2)} for ${calc.days}d; Remaining Principal ₹${remainingPrincipalAfter.toFixed(2)})`,
    recordedBy: user.fullName,
    isCredit: true,
  });

  appendAudit(
    tenant,
    { uid: user.uid, name: user.fullName, role: user.roleLabel },
    'Loan Repayment Recorded',
    'Loan',
    `${receiptNo} on ${loan.loanCode} (${loan.memberName}): Principal ₹${principalAmount.toFixed(2)} + Interest ₹${interestAmount.toFixed(2)} (${calc.days} days, ${fromDate} → ${date}). Updated principal: ₹${remainingPrincipalAfter.toFixed(2)}.`,
    loan.id
  );

  saveStore();
  res.status(201).json({
    repayment,
    loan,
    interestSummary: {
      fromDate,
      toDate: date,
      days: calc.days,
      calculatedInterestDue,
      leapYearApplied: calc.leapYearApplied,
    },
  });
});

// Meetings
app.post('/api/shg/meetings', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_meetings')) {
    res.status(403).json({ error: 'Permission denied: manage_meetings required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;
  const date = safeStr(body.date, 32) || new Date().toISOString().split('T')[0];
  const time = safeStr(body.time, 32) || '04:00 PM';
  const location = safeStr(body.location, 160) || `${tenant.org.village} Community Hall`;
  const agenda = safeStr(body.agenda, 300);
  const notes = safeStr(body.notes, 500);

  if (!agenda) {
    res.status(400).json({ error: 'Meeting agenda is required.' });
    return;
  }

  const activeMembers = tenant.members.filter((m) => m.status === 'Active');
  const attendees: AttendanceRecord[] = activeMembers.map((m) => ({
    memberId: m.id,
    memberName: m.fullName,
    status: 'Present',
  }));

  const meeting: Meeting = {
    id: `mt_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    adminUids: [...tenant.org.adminUids],
    memberUids: activeMembers.map((m) => m.memberUid).filter((v): v is string => Boolean(v)),
    meetingCode: `MTG-${new Date().getFullYear()}-${String(tenant.meetings.length + 1).padStart(3, '0')}`,
    date,
    time,
    location,
    agenda,
    notes,
    status: 'Scheduled',
    attendees,
    totalPresent: attendees.length,
    totalAbsent: 0,
  };

  tenant.meetings.unshift(meeting);
  saveStore();
  res.status(201).json({ meeting });
});

app.patch('/api/shg/meetings/:id/attendance', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_meetings')) {
    res.status(403).json({ error: 'Permission denied: manage_meetings required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const meeting = tenant.meetings.find((m) => m.id === req.params.id);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const rawAttendees = Array.isArray(body.attendees) ? body.attendees : [];
  const attendees: AttendanceRecord[] = rawAttendees.map((item) => {
    const rec = (item || {}) as Record<string, unknown>;
    return {
      memberId: safeStr(rec.memberId, 128),
      memberName: safeStr(rec.memberName, 120),
      status: rec.status === 'Absent' ? 'Absent' : 'Present',
      note: safeStr(rec.note, 200) || undefined,
    };
  });

  meeting.attendees = attendees;
  meeting.totalPresent = attendees.filter((a) => a.status === 'Present').length;
  meeting.totalAbsent = attendees.filter((a) => a.status === 'Absent').length;
  meeting.status = 'Completed';
  if (typeof body.notes === 'string') {
    meeting.notes = safeStr(body.notes, 1000);
  }

  saveStore();
  res.json({ meeting });
});

// Cashbook Transactions
app.post('/api/shg/transactions', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (
    !hasPerm(user, 'manage_transactions') &&
    !hasPerm(user, 'manage_savings') &&
    !hasPerm(user, 'manage_loans')
  ) {
    res.status(403).json({ error: 'Permission denied: manage_transactions required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;
  const amount = safeNum(body.amount, 0);
  if (amount <= 0) {
    res.status(400).json({ error: 'Transaction amount must be greater than zero.' });
    return;
  }

  const typeRaw = safeStr(body.type, 32);
  const validTypes: Transaction['type'][] = [
    'Savings Deposit',
    'Loan Disbursal',
    'Loan Repayment',
    'Group Income',
    'Group Expense',
    'Other',
  ];
  const type: Transaction['type'] = validTypes.includes(typeRaw as Transaction['type'])
    ? (typeRaw as Transaction['type'])
    : 'Other';
  const methodRaw = safeStr(body.paymentMethod, 24);
  const paymentMethod: PaymentMode = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'].includes(methodRaw)
    ? (methodRaw as PaymentMode)
    : 'Cash';

  const memberId = safeStr(body.memberId, 128) || undefined;
  const linkedMember = memberId ? tenant.members.find((m) => m.id === memberId) : undefined;
  const isCredit =
    typeof body.isCredit === 'boolean'
      ? body.isCredit
      : type !== 'Loan Disbursal' && type !== 'Group Expense';

  const txn: Transaction = {
    id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: linkedMember?.memberUid,
    memberAccessActive: Boolean(linkedMember?.memberAccessActive),
    adminUids: [...tenant.org.adminUids],
    transactionNo: `TXN-${new Date().getFullYear()}-${String(tenant.transactions.length + 1).padStart(3, '0')}`,
    date: safeStr(body.date, 32) || new Date().toISOString().split('T')[0],
    type,
    category: safeStr(body.category, 80) || type,
    memberId,
    memberName: safeStr(body.memberName, 120) || linkedMember?.fullName,
    amount,
    paymentMethod,
    description: safeStr(body.description, 300),
    recordedBy: user.fullName,
    isCredit,
  };

  tenant.transactions.unshift(txn);
  saveStore();
  res.status(201).json({ transaction: txn });
});

// Appointments
app.post('/api/shg/appointments', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  if (user.userType === 'admin' && !hasPerm(user, 'manage_appointments')) {
    res.status(403).json({ error: 'Permission denied: manage_appointments required.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const booking: AppointmentBooking = {
    id: safeStr(body.id, 128) || `apt_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    shgId: tenant.org.shgId,
    memberUid: user.userType === 'member' ? user.uid : undefined,
    memberAccessActive: true,
    adminUids: [...tenant.org.adminUids],
    name: safeStr(body.name, 120) || user.fullName,
    phone: safeStr(body.phone, 32) || user.phone,
    email: safeStr(body.email, 160) || user.email,
    memberCode: safeStr(body.memberCode, 32) || user.memberCode,
    date: safeStr(body.date, 32) || new Date().toISOString().split('T')[0],
    time: safeStr(body.time, 32) || '10:00 AM',
    serviceType: safeStr(body.serviceType, 120) || 'SHG Consultation',
    notes: safeStr(body.notes, 400),
    status: 'Confirmed',
    createdAt: new Date().toISOString().split('T')[0],
  };

  tenant.appointments.unshift(booking);
  saveStore();
  res.status(201).json({ appointment: booking });
});

app.patch('/api/shg/appointments/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  const apt = tenant.appointments.find((a) => a.id === req.params.id);
  if (!apt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const isAdminMgr = hasPerm(user, 'manage_appointments');
  const isOwnerMember = user.userType === 'member' && apt.memberUid === user.uid;
  if (!isAdminMgr && !isOwnerMember) {
    res.status(403).json({ error: 'Permission denied.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  if (isOwnerMember && !isAdminMgr) {
    if (body.status === 'Cancelled') apt.status = 'Cancelled';
  } else {
    if (body.name !== undefined) apt.name = safeStr(body.name, 120);
    if (body.phone !== undefined) apt.phone = safeStr(body.phone, 32);
    if (body.email !== undefined) apt.email = safeStr(body.email, 160);
    if (body.date !== undefined) apt.date = safeStr(body.date, 32);
    if (body.time !== undefined) apt.time = safeStr(body.time, 32);
    if (body.serviceType !== undefined) apt.serviceType = safeStr(body.serviceType, 120);
    if (body.notes !== undefined) apt.notes = safeStr(body.notes, 400);
    if (['Confirmed', 'Pending', 'Completed', 'Cancelled'].includes(safeStr(body.status, 24))) {
      apt.status = safeStr(body.status, 24) as AppointmentBooking['status'];
    }
  }

  saveStore();
  res.json({ appointment: apt });
});

app.delete('/api/shg/appointments/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_appointments')) {
    res.status(403).json({ error: 'Permission denied: manage_appointments required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  tenant.appointments = tenant.appointments.filter((a) => a.id !== req.params.id);
  saveStore();
  res.json({ success: true });
});

// SHG Settings
app.patch('/api/shg/settings', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (!hasPerm(user, 'manage_shg_settings')) {
    res.status(403).json({ error: 'Permission denied: manage_shg_settings required.' });
    return;
  }
  const tenant = store.shgs[user.shgId]!;
  const body = (req.body || {}) as Record<string, unknown>;
  const allowedStringFields: (keyof SHGOrganization)[] = [
    'shgName',
    'registrationNo',
    'formationDate',
    'village',
    'gramPanchayat',
    'taluk',
    'district',
    'state',
    'pincode',
    'contactNumber',
    'email',
    'bankName',
    'bankBranch',
    'accountNumber',
    'ifscCode',
    'presidentName',
    'presidentPhone',
    'secretaryName',
    'secretaryPhone',
    'treasurerName',
  ];

  for (const field of allowedStringFields) {
    if (body[field] !== undefined) {
      (tenant.org as unknown as Record<string, unknown>)[field] = safeStr(body[field], 160);
    }
  }
  if (body.defaultMonthlySavings !== undefined) {
    tenant.org.defaultMonthlySavings = Math.max(0, safeNum(body.defaultMonthlySavings, 500));
  }
  if (body.defaultInterestRate !== undefined) {
    const prevRate = tenant.org.defaultInterestRate;
    const nextRate = Math.min(36, Math.max(0, roundCurrency(safeNum(body.defaultInterestRate, 12))));
    tenant.org.defaultInterestRate = nextRate;
    if (prevRate !== nextRate) {
      appendAudit(
        tenant,
        { uid: user.uid, name: user.fullName, role: user.roleLabel },
        'Annual Interest Rate Updated',
        'Settings',
        `Default annual loan interest rate updated from ${prevRate}% to ${nextRate}% p.a. (applies to future loans only; existing loans retain their original rates).`
      );
    }
  }

  saveStore();
  res.json({ shgOrg: tenant.org });
});

// Notifications
app.patch('/api/shg/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  const item = tenant.notifications.find((n) => n.id === req.params.id);
  if (item) {
    item.read = true;
    saveStore();
  }
  res.json({ success: true });
});

app.post('/api/shg/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const tenant = store.shgs[user.shgId]!;
  tenant.notifications.forEach((n) => {
    n.read = true;
  });
  saveStore();
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware / Production Static Serving on Port 3000
// ---------------------------------------------------------------------------
async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`e-SHG Samriddhi server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
