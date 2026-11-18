# Videep Firebase Shared Backend Integration Report

This document details the complete shared Firebase backend integration connecting `mobile-app/` with the existing production Firebase project `videep-solar`.

## 1. Single Project Architecture
- Project ID: `videep-solar`
- Auth Domain: `videep-solar.firebaseapp.com`
- Storage Bucket: `videep-solar.firebasestorage.app`
- Cloud Functions Region: `asia-south1` (Mumbai)
- Initialization File: `mobile-app/src/config/firebase.ts`

## 2. Shared Data Model & Document Lifecycle
Desktop and mobile interact seamlessly using identical document IDs across all collections:
- `leads`: Lead documents, technical assignments, and embedded site survey checklists.
- `quotations`: Sales quotes with 13.8% composite tax breakdown and administrative approval statuses.
- `products`: Product master catalog with shared stock balances.
- `users`: Single identity pool; technicians and administrators authenticate with their existing credentials.

## 3. Real-Time Synchronization
Real-time listeners (`onSnapshot`) are provided in:
- `assignmentService.subscribeToAssignments`: Live assignment delivery.
- `assignmentService.subscribeToLead`: Live survey and lead state updates.
- `approvalService.subscribeToPendingApprovals`: Live administrative approval stream.
- `approvalService.subscribeToTechnicianQuotations`: Live approval decision updates.
- `inventoryService.subscribeToInventory`: Live inventory visibility.

## 4. Test Verification
All 10 integration verification steps were automated and passed 100%:
```bash
npx tsx scripts/test-firebase-shared-backend-integration.ts
```
