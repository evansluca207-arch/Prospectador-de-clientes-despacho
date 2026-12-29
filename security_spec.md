# Security Specification — LG Consultoría Jurídica & Administrativa Radar Fiscal Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied for read and write.
2. **PII Isolation**: Prospect documents contain contact PII (`telefono`, `correo`) and are strictly isolated under `/users/{userId}/radar_prospects/{prospectId}`, readable and writable exclusively by the owning verified user (`request.auth.uid == userId`) or a verified admin (`evansluca207@gmail.com` or document in `/admins/{uid}`).
3. **Identity & Immutability**: `ownerId` must always equal `userId` and `request.auth.uid` on create; `ownerId`, `id`, and `createdAt` are strictly immutable on update.
4. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` (serverTimestamp) on create, and `updatedAt == request.time` on update.
5. **Strict Schema & Bounds**: Every string field has strict `.size()` bounds and enum/regex checks matching `firebase-blueprint.json`. No shadow fields are permitted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
6. **Admin Protection**: `/admins/{adminId}` cannot be created, updated, or deleted from client SDKs (prevents privilege escalation).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid1/radar_prospects/p1` with `auth == null`.
2. **Cross-User PII Snooping**: `GET /users/uid1/radar_prospects/p1` as verified user `uid2` (non-admin).
3. **Unverified Email Spoof**: `GET /users/uid1/radar_prospects/p1` as `evansluca207@gmail.com` with `email_verified: false`.
4. **Shadow Field Injection on Create**: Create prospect with extra ghost field `isAdmin: true` or `verified: true`.
5. **Owner Spoofing on Create**: User `uid2` creates under `/users/uid2/radar_prospects/p1` with `ownerId: "uid1"`.
6. **Path ID Poisoning**: Create prospect at `/users/uid1/radar_prospects/invalid$id!with*spaces` or 200-char ID.
7. **Resource Exhaustion (1MB String)**: Create prospect with `detalle` string > 500 characters.
8. **Client-Spoofed Timestamp**: Create prospect with `createdAt: "2020-01-01"` instead of `request.time`.
9. **Immutable Field Tampering**: Update prospect modifying `ownerId` or `createdAt`.
10. **Invalid Enum Injection**: Update `estado` to `"Hackeado"` or `plaza` to `"CDMX"`.
11. **Privilege Escalation**: User writes `/admins/{ownUid}` with `{ role: "admin" }`.
12. **Unrestricted List Scraping**: `LIST /users/uid1/radar_prospects` by `uid2` without owning `resource.data.ownerId`.
