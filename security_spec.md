# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Tenant Isolation**: Every document inside `/shgs/{shgId}/...` belongs strictly to `{shgId}` and MUST match `resource.data.shgId == shgId`. Users from one SHG can never read, list, create, update, or delete records belonging to another SHG.
2. **Hierarchy & Super Admin Exclusivity**:
   - Only a creator initializing a brand-new SHG (`/shgs/{shgId}` does not exist) can become `super_admin` of that SHG (`superAdminUid == request.auth.uid`).
   - Nobody can self-register as an admin or `super_admin` of an already-existing SHG.
   - Only the active `super_admin` of `{shgId}` can create, activate/deactivate, or update roles/permissions in `/admins/{uid}` and `/users/{uid}` for `{shgId}`.
   - Ordinary admins (`secretary`, `treasurer`, `bank_sakhi`) cannot create or modify `super_admin` accounts or escalate their own `role`, `shgId`, or `permissions`.
3. **Member Privacy & Role Isolation**:
   - SHG Members (`role == 'member'`) can ONLY read their own `/users/{uid}` profile and their own records (`savings`, `loans`, `repayments`, `attendance`, `transactions`, `appointments`) where `memberUid == request.auth.uid && memberAccessActive == true`.
   - Members can NEVER list all members, view other members' PII, modify financial ledgers, or access admin-only collections (`/admins`, `/auditLogs`).
4. **Immutable Audit & Ownership Integrity**:
   - `auditLogs` are append-only (`allow update, delete: if false;`), and `actorUid` must equal `request.auth.uid`.
   - Active status is enforced on every single operation: deactivated users (`status == 'Inactive'`) lose all read/write permissions.
5. **No Blanket Reads / No Shadow Fields**:
   - Every `create` validates exact required and allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, and `isValidId()` regex checks (`^[a-zA-Z0-9_\-]+$`).
   - Every `update` validates `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)` per action/tier.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion to Super Admin on Existing SHG**: Unprivileged user attempts `setDoc(/users/{uid}, { role: 'super_admin', shgId: 'existing-shg' })` -> **PERMISSION_DENIED**.
2. **Cross-Tenant Read**: Admin of `shg-a` attempts `getDoc(/shgs/shg-b/members/m1)` -> **PERMISSION_DENIED**.
3. **Cross-Tenant Write**: Admin of `shg-a` attempts `setDoc(/shgs/shg-b/savings/s1, ...)` -> **PERMISSION_DENIED**.
4. **Member Escalation on Own Profile**: Member attempts `updateDoc(/users/{uid}, { role: 'treasurer', permissions: { manage_loans: true } })` -> **PERMISSION_DENIED**.
5. **Blanket List Scraping by Member**: Member runs unfiltered `getDocs(collection(db, 'shgs/shg-a/savings'))` without `where('memberUid', '==', uid)` -> **PERMISSION_DENIED**.
6. **Shadow Field Injection**: User includes `isVerifiedAdmin: true` in a member or user update payload -> **PERMISSION_DENIED** (`hasOnly` check rejects ghost field).
7. **ID Poisoning Attack**: Attacker creates `/shgs/../../etc/passwd` or 1.5KB junk ID string -> **PERMISSION_DENIED** (`isValidId` rejects invalid characters and length > 128).
8. **Value Poisoning / Resource Exhaustion**: Attacker sends a 1MB string in `purpose` or `fullName` during update -> **PERMISSION_DENIED** (`isValid[Entity]` checks `.size()`).
9. **Deactivated Account Access**: User with `status: 'Inactive'` attempts to read or write savings/loans -> **PERMISSION_DENIED**.
10. **Ordinary Admin Creating Another Admin**: `treasurer` attempts `setDoc(/admins/{newUid}, { role: 'super_admin' })` -> **PERMISSION_DENIED** (`isSuperAdminOf` required).
11. **Audit Log Tampering**: Even a `super_admin` attempts `updateDoc` or `deleteDoc` on `/shgs/{shgId}/auditLogs/{logId}` -> **PERMISSION_DENIED**.
12. **Terminal Loan State Modification by Non-Admin**: Non-admin or member attempts to modify a `Completed` loan -> **PERMISSION_DENIED**.
