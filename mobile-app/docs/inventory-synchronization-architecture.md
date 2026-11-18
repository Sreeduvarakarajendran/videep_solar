# Videep Inventory Synchronization: Stock Reservation and Reversal Engine Architecture

This document describes the unified inventory synchronization architecture shared between the Videep Solar Systems desktop application and the Expo mobile application.

## 1. Single Source of Truth
The mobile application **never** calculates or stores independent inventory balances.
All inventory queries, quotation pre-checks, order reservations, and reversals operate on the single canonical Firestore schema:
- `products`: Product master with global physical, reserved, and available stock aggregates.
- `locations`: Warehouse and branch directory (Central Warehouse, Regional Depot, Project Site).
- `locationStock`: Partitioned stock balances scoped to `${organizationId}_${productId}_${locationId}`.
- `stockReservations`: Document records (`RES-XXXX`) with status `ACTIVE`, `RELEASED`, `FULFILLED`, `CANCELLED`.
- `stockMovements`: Append-only transactional ledger with before/after quantities, user IDs, and timestamps.

## 2. Invariant Equation
$$\text{Available Stock} = \text{Physical Stock} - \text{Reserved Stock}$$
$$\text{Available Stock} \ge 0 \quad \text{at all times}$$

## 3. The 12 Canonical Test Scenarios
All 12 required test cases are implemented and automated in `scripts/test-inventory-sync-and-reversal-engine.ts`:
1. Two orders requesting the same limited stock (Concurrency Contention & Shortage Rejection).
2. Partial stock availability detection.
3. Full reservation on order confirmation.
4. Order cancellation (reversal movement logged, original movement preserved).
5. Partial order cancellation (proportional release).
6. Confirmed order quantity increase (additional reservation with shortage guard).
7. Confirmed order quantity decrease (excess stock release).
8. Duplicate request with idempotency key (no double reservation).
9. Network interruption & retry resilience.
10. Multi-warehouse isolation & inter-warehouse transfer.
11. Dispatch execution (physical and reserved stock deduction).
12. Return from dispatch (physical stock restoration).

Run all tests via:
```bash
npm test
# or specifically:
npx tsx scripts/test-inventory-sync-and-reversal-engine.ts
```
