# Security Specification — Trip Ledger

## 1. Data Invariants

1. **Public read, verified-admin write**: All trip ledger collections (`trips`, `people`, `expenses`, `contributions`, `meta`, `history`) are readable by trip members and visitors (matching the app's public view design — no PII is stored in these collections). All writes require a verified admin (`request.auth != null`, `request.auth.token.email_verified == true`, and email matches `251-15-578@diu.edu.bd` OR an `/admins/{uid}` document exists).
2. **No hard deletes**: `trips`, `people`, `expenses`, `contributions`, `meta`, and `history` disallow hard deletes (`allow delete: if false`). Records use soft-delete (`deleted: true`).
3. **Immutable audit log**: `history/{entryId}` is strictly append-only (`allow update, delete: if false`).
4. **Strict schemas & boundaries**: Every write validates document ID format (`isValidId()`), exact allowed keys (`hasOnly`), required keys (`hasAll` on create), field types, numeric positivity (`amount > 0`, `budget >= 0`), array sizes, and string lengths.
5. **Immutable relational & creation fields**: `createdAt` and `tripId` cannot change on update for `expenses`, `contributions`, and `people`.
6. **Admin collection lockdown**: `/admins/{adminId}` can only be read by the matching UID (`get`), never listed or written from clients.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)

1. **Unauthenticated expense write**: Create `/expenses/exp1` with no auth token.
2. **Unverified admin email spoof**: Create `/expenses/exp1` with `email: "251-15-578@diu.edu.bd"` and `email_verified: false`.
3. **Non-admin authenticated write**: Create `/contributions/con1` as a verified non-admin user (`other@example.com`).
4. **Negative expense amount**: Create `/expenses/exp2` as admin with `amount: -50`.
5. **Shadow field injection**: Update `/people/p1` as admin adding extra ghost field `{ isVerified: true }`.
6. **Hard delete attempt on expense**: Delete `/expenses/exp1` as admin.
7. **Mutate history entry**: Update `/history/h1` as admin to alter `message`.
8. **Delete history entry**: Delete `/history/h1` as admin.
9. **ID poisoning attack**: Create `/expenses/<1500-char-invalid-id>` as admin.
10. **Self-assign admin**: Create `/admins/<uid>` as a signed-in non-admin user.
11. **Oversized array**: Create `/expenses/exp3` as admin with `splitAmong` having 101 entries.
12. **Mutate immutable `tripId`**: Update `/expenses/exp1` as admin changing `tripId` from `"main"` to `"other"`.
