# City Computer Security Spec

## Data Invariants
1. Public catalog (`categories`, `brands`, `products`, `settings/store`) is readable by anyone; writes require a verified admin (`isAdmin()`).
2. Checkout orders (`orders/{orderId}`) may be created by public shoppers without login, strictly forcing `status == 'New'`, `paymentStatus == 'Pending'`, validated Indian PIN code, phone, email, bounded item arrays (`1..25`), positive totals, and server `request.time`.
3. Customer PII inside `orders`, `orders/{orderId}/items`, `orders/{orderId}/history`, `customers`, and `inventoryLogs` is strictly readable, updatable, and deletable by verified admins only.
4. During checkout, unauthenticated shoppers may ONLY decrement `stock` (and increment `soldCount` by the exact same delta, max 20 units per product) on an enabled product via a transaction; price, name, SKU, and metadata cannot be altered.
5. Admin email authorization mandates `request.auth.token.email_verified == true`.
6. Document IDs match `^[a-zA-Z0-9_-]{1,128}$` to prevent path poisoning.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/list on `/orders` -> PERMISSION_DENIED.
2. Unauthenticated order creation with `status: "Delivered"` or `paymentStatus: "Paid"` -> PERMISSION_DENIED.
3. Unauthenticated order creation with extra shadow field `isAdminApproved: true` -> PERMISSION_DENIED.
4. Unauthenticated order creation with negative `total: -500` -> PERMISSION_DENIED.
5. Unauthenticated order creation with forged `createdAt` timestamp != `request.time` -> PERMISSION_DENIED.
6. Unauthenticated update on `/products/{id}` changing `price` from `75000` to `1` -> PERMISSION_DENIED.
7. Unauthenticated update on `/products/{id}` increasing `stock` from `5` to `500` -> PERMISSION_DENIED.
8. Non-admin authenticated user writing to `/admins/{uid}` to self-escalate -> PERMISSION_DENIED.
9. Email-spoofed token matching owner email with `email_verified: false` reading `/orders` -> PERMISSION_DENIED.
10. Document ID injection with 200-char random string on `/products/{badId}` -> PERMISSION_DENIED.
11. Unauthenticated read/list on `/customers` or `/inventoryLogs` -> PERMISSION_DENIED.
12. Creating `/orders/{orderId}/items/{itemId}` with orphaned `orderId` that does not exist after the batch -> PERMISSION_DENIED.
