# Security Specification — Verified Gmail Owner Auth & Real Estate Masterplan

## 1. Data Invariants
1. **Single-Owner Verified Gmail Lock**: Developer Portal mutations and private inquiry reads require `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.token.email.lower() == 'rishikessavansabari@gmail.com'`. Unverified emails or any other Google account receive `PERMISSION_DENIED`.
2. **PII Isolation**: `/inquiries/{inquiryId}` accepts anonymous/public `create` with `status == 'new'` and server timestamps, while `get`, `list`, `update`, and `delete` are strictly locked to `isOwner()`.
3. **Catalog Integrity (`/plots/{plotId}`, `/config/estate`)**: Public visitors can read the published estate configuration and plot catalog (`get` / `list`). Only `isOwner()` can create, update, or delete plots or modify `/config/estate`.
4. **Schema & Volumetric Integrity**: Every create/update validates strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), types, numeric bounds, regex patterns, string lengths, and server timestamps (`request.time`).
5. **Path ID Poisoning Guard**: Every single-document target rule checks `isValidId(id)` (not `list` queries).

## 2. Red-Team Attack Checks (All Must Yield `PERMISSION_DENIED`)
1. Anonymous write to `/config/estate` or `/plots/{plotId}`.
2. Email Spoofing: Signed-in user with `email == 'rishikessavansabari@gmail.com'` but `email_verified == false`.
3. Wrong Google Account: Signed-in user with `email_verified == true` and any other Gmail address.
4. Shadow Field Injection on `/plots/{plotId}` or `/config/estate` (extra undeclared keys).
5. Value Poisoning on `/plots/{plotId}` (`sizeXFt: -10`, `description.size() > 400`, invalid `status`).
6. Unauthorized `get` or `list` on `/inquiries` by anonymous visitors or non-owner signed-in users.
7. Inquiry status tampering on `create` (`status: 'scheduled'` instead of `'new'`) or forged timestamps.
8. Inquiry immutable field modification during owner `update` (`email`, `phone`, `createdAt`).
9. Path ID poisoning on `/plots/` or `/inquiries/`.
