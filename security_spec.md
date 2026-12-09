# Wayfarer Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the authenticated user whose `request.auth.uid == userId`. Listing `/users` is strictly forbidden to protect PII (`email`).
2. A `SavedTrip` document at `/users/{userId}/savedTrips/{tripId}` cannot exist unless the parent `/users/{userId}` profile document exists, and `ownerId` must equal `userId` and `request.auth.uid`.
3. `uid`, `ownerId`, `id`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time` from the server.
4. All string fields, path IDs, and list lengths (`cities <= 15`, `flights <= 25`, `intercityTransit <= 20`, `groundingSources <= 20`) are strictly bounded against resource-exhaustion payloads.
5. No shadow/ghost fields (such as `isAdmin`, `role`, `isVerified`) may be injected on create or update (`hasOnly` and `affectedKeys().hasOnly()`).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read/write**: Read or write `/users/u1` or `/users/u1/savedTrips/t1` with `request.auth == null`.
2. **Cross-user profile read**: Authenticated as `u2`, attempt `get` on `/users/u1` (PII leak).
3. **Collection-wide user scrape**: Authenticated as `u1`, attempt `list` on `/users`.
4. **UID spoofing on profile create**: Authenticated as `u1`, create `/users/u1` with `{ uid: "u2", ... }`.
5. **Privilege escalation / shadow field**: Authenticated as `u1`, create `/users/u1` with extra key `isAdmin: true` or `role: "admin"`.
6. **Fake client timestamp**: Authenticated as `u1`, create `/users/u1/savedTrips/t1` with `createdAt` set to a past client timestamp instead of `request.time`.
7. **Immutable field tampering**: Authenticated as `u1`, update `/users/u1/savedTrips/t1` changing `ownerId` or `createdAt`.
8. **Orphaned trip write**: Authenticated as `u1` without a `/users/u1` document, attempt to create `/users/u1/savedTrips/t1`.
9. **Path ID poisoning**: Authenticated as `u1`, create `/users/u1/savedTrips/bad$id` or a 1.5KB document ID string.
10. **Array flooding (DoS / Denial of Wallet)**: Authenticated as `u1`, create `/users/u1/savedTrips/t1` with 50 items in `cities` (`> 15`).
11. **Invalid array element type**: Authenticated as `u1`, create `/users/u1/savedTrips/t1` with `cities: ["not-a-map"]`.
12. **Cross-user trip list / delete**: Authenticated as `u2`, attempt `list` or `delete` on `/users/u1/savedTrips`.
