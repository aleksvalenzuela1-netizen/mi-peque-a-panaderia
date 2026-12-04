# Security Specification — Miga Mía Cloud Saves

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path outside `/users/{userId}` and `/bakerySaves/{userId}` is strictly denied (`allow read, write: if false`).
2. **Strict Owner Isolation & PII Protection**: `/users/{userId}` contains PII (`email`) and `/bakerySaves/{userId}` contains private player progress. Only the authenticated owner (`request.auth.uid == userId`) can `get`, `create`, or `update` their own document. No other user can read or write it.
3. **No Collection Listing**: `allow list: if false` on both `/users` and `/bakerySaves` prevents scraping or client-delegated filtering.
4. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Path Variable Hardening**: Every single-doc operation validates `isValidId(userId)` (`size() <= 128` and `matches('^[a-zA-Z0-9_\\-]+$')`).
6. **Anti-Update-Gap & Strict Schema**: Both `create` and `update` invoke `isValidUserProfile(incoming())` / `isValidBakerySave(incoming())` enforcing `hasAll` + `hasOnly` keys, exact types, bounded string lengths, bounded numeric ranges, and native Map `saveState` (max 100 keys).
7. **Immutability & Temporal Integrity**: `uid` / `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create and update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read** of `/bakerySaves/user_a` (`auth == null`).
2. **Cross-user read (PII leak)** of `/users/user_b` while signed in as `user_a`.
3. **Cross-user write** to `/bakerySaves/user_b` while signed in as `user_a`.
4. **Collection list scraping** on `/users` or `/bakerySaves` while signed in as `user_a`.
5. **Unverified email write** (`email_verified == false`) to `/bakerySaves/user_a`.
6. **Identity spoofing**: creating `/bakerySaves/user_a` with `ownerId: "user_b"`.
7. **Shadow field injection**: updating `/bakerySaves/user_a` with an unlisted ghost field `isAdmin: true`.
8. **Immutable `createdAt` tampering**: changing `createdAt` during an update of `/bakerySaves/user_a`.
9. **Client-forged timestamp**: creating/updating `/bakerySaves/user_a` with a backdated client timestamp instead of `request.time`.
10. **Resource poisoning (oversized string)**: setting `bakeryName` to a 200-character string (`> 64` maxLength).
11. **Value poisoning (wrong type)**: setting `saveState` to a string (`JSON.stringify`) instead of a native Map, or setting `level` to `-5`.
12. **ID poisoning**: targeting `/bakerySaves/invalid..id!@#` or a >128-character document ID.
