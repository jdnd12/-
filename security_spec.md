# Security Specification (`lostItems`)

## 1. Data Invariants
1. Every document in `/lostItems/{itemId}` belongs strictly to a verified authenticated user (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. Newly created lost items must always start in `status == "보관중"` and must not include `returnedAt`.
3. `createdAt` and `updatedAt` on creation, and `updatedAt` / `returnedAt` on update, must equal `request.time`.
4. `ownerId` and `createdAt` are immutable after creation.
5. Only one state transition is allowed: `"보관중"` -> `"반환 완료"`. Once `status == "반환 완료"`, the document is terminally locked against further updates.
6. All string fields are strictly bounded (`itemName <= 100`, `category <= 50`, `foundLocation <= 120`, `ownerId <= 128`, `itemId <= 128` matching `^[a-zA-Z0-9_\-]+$`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated Create**: `{ itemName: "우산", category: "생활용품", foundLocation: "로비", status: "보관중", ownerId: "anon" }` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Verified=false token attempting create -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: Authenticated user A writes `ownerId: "user-B"` -> `PERMISSION_DENIED`.
4. **Initial Status Bypass**: Creating item directly with `status: "반환 완료"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Adding `isAdmin: true` or `verified: true` on create/update -> `PERMISSION_DENIED` (`hasOnly` check).
6. **Client Timestamp Forgery**: Providing `createdAt` in the past or future instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **Oversized String Exhaustion**: `itemName` of 1000+ chars -> `PERMISSION_DENIED` (`size() <= 100`).
8. **ID Poisoning**: Path `/lostItems/` with 500-char or special-char ID -> `PERMISSION_DENIED` (`isValidId`).
9. **Cross-User Read / List**: User B listing `/lostItems` without `where("ownerId", "==", userB.uid)` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Updating `itemName` or `ownerId` during return action -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(['status', 'updatedAt', 'returnedAt'])`).
11. **Terminal State Reversal**: Attempting to revert `"반환 완료"` back to `"보관중"` -> `PERMISSION_DENIED` (`existing().status == '보관중'`).
12. **Type Poisoning**: Sending `itemName: 12345` or `status: true` -> `PERMISSION_DENIED`.
