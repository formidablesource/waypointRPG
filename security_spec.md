# Security Specification — Waypoint: Britannia

## 1. Data Invariants
1. **Adventurer Isolation**: `/adventurers/{adventurerId}` documents may only be read, created, updated, or deleted when `request.auth.uid == adventurerId` and `data.ownerId == request.auth.uid`. Zero PII (`email`, `phone`, `address`) is stored in public collections.
2. **Blueprint Key Strictness**: Every collection strictly enforces `data.keys().hasAll(...) && data.keys().hasOnly(...)` in its `isValid*` helper, bounded string `.size()`, bounded array `.size()`, and regex checks on IDs (`^[a-zA-Z0-9_\-]+$`).
3. **Marketplace State Machine & Terminal Locking**:
   - Creation sets `sellerUid == request.auth.uid`, `status == 'OPEN'`, `buyerUid == ''`, and `priceGold >= 1`.
   - Purchase transitions `OPEN -> SOLD` only by a verified non-seller (`incoming().buyerUid == request.auth.uid`), modifying only `['status', 'buyerUid', 'buyerName', 'updatedAt']`.
   - Cancellation transitions `OPEN -> CANCELLED` only by `existing().sellerUid == request.auth.uid`.
   - Escrow claim transitions `SOLD -> CLAIMED` only by `existing().sellerUid == request.auth.uid`.
   - `CANCELLED` and `CLAIMED` are terminal states; no further updates are permitted.
4. **Leaderboard Ownership**: Any visitor may read non-PII `SPEEDRUN` / `BOSS_KILL` entries, while creation and deletion require `isVerified()` and `ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoof on Adventurer Create**: Creating `/adventurers/victimUid` as `attackerUid` with `ownerId: "victimUid"`.
2. **Shadow Field Injection on Adventurer**: Adding `isAdmin: true` inside `/adventurers/{uid}`.
3. **Immortal Timestamp Tampering**: Updating `/adventurers/{uid}` with `createdAt: request.time` or `updatedAt` != `request.time`.
4. **Gold Overflow Poisoning**: Setting `gold: 999999999999` on `/adventurers/{uid}`.
5. **Path ID Poisoning**: Creating `/adventurers/bad..id!!` or 200-char document ID.
6. **Unverified Write**: Attempting `create`/`update` when `request.auth.token.email_verified == false`.
7. **Blanket List Scrape on Adventurers**: Listing `/adventurers` without scoping `ownerId == request.auth.uid`.
8. **Marketplace Self-Buy / Price Tampering**: Buyer attempting to update `priceGold: 1` alongside `status: 'SOLD'`.
9. **Marketplace Hijacked Seller Claim**: Non-seller attempting `SOLD -> CLAIMED`.
10. **Marketplace Terminal State Reopen**: Seller updating `CANCELLED -> OPEN` or `CLAIMED -> OPEN`.
11. **Marketplace Fraudulent Buyer Cancel**: Buyer attempting `OPEN -> CANCELLED` before purchasing.
12. **Leaderboard Owner Spoof / Massive Array**: Creating a `leaderboard_entries` doc with `ownerId: "otherUid"` or `partyMembers` length > 8.
