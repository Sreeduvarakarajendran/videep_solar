# Videep Mobile Ecosystem — Phase 2: Permission & Security Matrix

**Document Reference:** `DOC-VIDEEP-MOB-P2-05`  
**System:** Role-Based Access Control (RBAC) & Mobile Permission Matrix  
**Target Mobile App Location:** `software/mobile-app/`  
**Security Standard:** Zero Trust, Multi-Tenant Boundary Enforcement, Firebase Auth Claims  
**Date:** November 2026  

---

## 1. Security Architecture & Identity Verification

The mobile application strictly enforces the existing security model implemented in [firestore.rules](file:///Users/suziesree/Documents/software/firestore.rules). No new roles, bypass tokens, or duplicate collections are created.

### 1.1 Identity Resolution Pipeline
1. **Firebase Auth Token**: The user logs in via email/password. The Firebase Auth SDK returns a signed JWT containing custom claims:
   - `orgId`: Tenant Organization ID (e.g., `org_videep`)
   - `role`: System Role (`ADMIN` | `TECHNICAL` | `SALES`)
   - `permissions`: Array of `PermissionKey` strings
2. **Profile Fallback**: If token custom claims have not yet propagated to the client, the mobile app falls back to reading `/users/{uid}`, where `role` and `active` are persisted.
3. **Session Invalidation**: If a user is deactivated (`active: false`) in Firestore by an administrator on the desktop software, the mobile app intercepts this state on the next token refresh, terminates the local session (`signOut()`), purges cached data, and redirects to `/(auth)/login`.

---

## 2. Complete Role-to-Feature Permission Matrix

| Mobile Feature / Screen | Action / Operation | Admin Role (`ADMIN`) | Technician Role (`TECHNICAL`) | Sales Rep (`SALES`) | Backend Security Rule Enforcement |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Executive Dashboard** | View global KPI stats & revenue | **Allowed** | Prohibited | Prohibited | `REPORT_VIEW` check in `firestore.rules` |
| **Assignments Monitor** | View all field technician locations & tasks | **Allowed** | Prohibited | Prohibited | Tenant-level `users` & `leads` read query |
| **My Jobs Queue** | View jobs assigned to current user | **Allowed** (All) | **Allowed** (Self only) | **Allowed** (Self only) | Query filtered by `technicalEngineerId == uid` |
| **Accept / Update Job** | Change assignment status (`IN_PROGRESS`) | **Allowed** | **Allowed** | Prohibited | `CRM_EDIT` permission check |
| **Customer Details** | View phone, address, site location | **Allowed** | **Allowed** | **Allowed** | `CRM_VIEW` permission check |
| **1-Tap Call / Navigation**| Launch native dialer & Google Maps | **Allowed** | **Allowed** | **Allowed** | Client-side OS Intent |
| **Phase 2 Sales Order Form**| View & edit Phase 2 requirements | **Allowed** | **Allowed** (Authorized) | **Allowed** | `CRM_EDIT` permission check |
| **Phase 3 Site Survey** | Fill measurements & structural checklist | **Allowed** | **Allowed** | Prohibited | `CRM_EDIT` permission check |
| **Site Photo Upload** | Upload camera photos to Cloud Storage | **Allowed** | **Allowed** | Prohibited | Path match `/organizations/{orgId}/surveys/...` |
| **Prepare Field Quotation**| Build solar BOM & calculate pricing | **Allowed** | **Allowed** | Prohibited | `QUOTATION_CREATE` permission check |
| **Submit Quote for Approval**| Transition quote to `PENDING_APPROVAL` | **Allowed** | **Allowed** | Prohibited | `QUOTATION_CREATE` permission check |
| **Quotation Approvals Desk**| Approve or reject field quotations | **Allowed** | Prohibited | Prohibited | `QUOTATION_APPROVE` permission check |
| **Quotation Status Tracker**| Track `APPROVED` or `CHANGES_REQUESTED` | **Allowed** | **Allowed** | Prohibited | `QUOTATION_VIEW` permission check |
| **Inventory Stock Viewer** | Inspect warehouse availability ($\text{Avail} = \text{Phys} - \text{Res}$) | **Allowed** | View-only (Limited) | View-only (Limited) | `INVENTORY_VIEW` permission check |
| **Stock Reservation** | Lock physical stock for Sales Order | **Allowed** | Prohibited | Prohibited | Restricted to `INVENTORY` & `ADMIN` |
| **Delete Records** | Hard deletion of leads or quotes | **Allowed** (Admin only)| **Prohibited** | **Prohibited** | `delete: if false` / `role == 'ADMIN'` in rules |

---

## 3. Client-Side Route Protection (`RoleGuard`)

Expo Router layout files implement strict navigational route guards preventing deep-link intrusion:

```typescript
// software/mobile-app/app/(admin)/_layout.tsx
export default function AdminLayout() {
  const { user, role, isLoading } = useAuthStore();

  if (isLoading) return <BrandedLoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (role !== 'ADMIN' && role !== 'MANAGER') {
    return <Redirect href="/(tech)/(tabs)/jobs" />;
  }

  return <Tabs ... />;
}

// software/mobile-app/app/(tech)/_layout.tsx
export default function TechLayout() {
  const { user, role, isLoading } = useAuthStore();

  if (isLoading) return <BrandedLoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (role !== 'TECHNICAL' && role !== 'ADMIN') {
    return <Redirect href="/(auth)/login" />;
  }

  return <Tabs ... />;
}
```

---

## 4. Hardware Permission Security & Privacy Compliance

| Device Hardware | Scope of Access | Mobile Security Guardrail |
| :--- | :--- | :--- |
| **Camera** | Site survey photos, serial barcodes | Photos are stored in app sandbox cache, never shared with third-party trackers. |
| **GPS Geolocation** | Survey site coordinate verification | Location is sampled only while the Site Survey screen is foregrounded. Mock/fake location flags (`loc.mocked`) are verified. |
| **Local File Storage**| Offline survey drafts & photo cache | Data stored in encrypted application sandbox (`AsyncStorage` / app documents directory). |
| **Push Notifications** | Job assignment and approval alerts | Notification tokens registered with tenant identifier to prevent cross-tenant notification leaks. |
