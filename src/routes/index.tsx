import { createBrowserRouter, createHashRouter, Navigate, RouteObject } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { AccessDeniedPage } from '@/features/auth/AccessDeniedPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { PrivacyPolicyPage } from '@/features/legal/PrivacyPolicyPage';
import { DeleteAccountPage } from '@/features/legal/DeleteAccountPage';
import { TermsOfServicePage } from '@/features/legal/TermsOfServicePage';

// IAM & User Management Pages
import { UserProfilePage } from '@/features/users/UserProfilePage';
import { UserManagementPage } from '@/features/users/UserManagementPage';
import { RoleManagementPage } from '@/features/roles/RoleManagementPage';
import { PermissionMatrixPage } from '@/features/roles/PermissionMatrixPage';

// Domain Feature Pages
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LeadsPage } from '@/features/crm/LeadsPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { SalesOrdersPage } from '@/features/sales-orders/SalesOrdersPage';
import { InventoryPage } from '@/features/inventory/InventoryPage';
import { DispatchPage } from '@/features/dispatch/DispatchPage';
import { InvoicesPage } from '@/features/billing/InvoicesPage';
import { PaymentsPage } from '@/features/billing/PaymentsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { AuditLogsPage } from '@/features/audit/AuditLogsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/unauthorized',
    element: <AccessDeniedPage />,
  },
  {
    path: '/privacy-policy',
    element: <PrivacyPolicyPage />,
  },
  {
    path: '/privacy',
    element: <Navigate to="/privacy-policy" replace />,
  },
  {
    path: '/delete-account',
    element: <DeleteAccountPage />,
  },
  {
    path: '/account-deletion',
    element: <Navigate to="/delete-account" replace />,
  },
  {
    path: '/terms-of-service',
    element: <TermsOfServicePage />,
  },
  {
    path: '/terms',
    element: <Navigate to="/terms-of-service" replace />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },
      {
        path: 'profile',
        element: <UserProfilePage />,
      },
      {
        path: 'users',
        element: (
          <ProtectedRoute requiredPermission="USER_MANAGE">
            <UserManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'roles',
        element: (
          <ProtectedRoute requiredPermission="SETTINGS_MANAGE">
            <RoleManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'permissions',
        element: (
          <ProtectedRoute requiredPermission="SETTINGS_MANAGE">
            <PermissionMatrixPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'crm/leads',
        element: (
          <ProtectedRoute requiredPermission="CRM_VIEW">
            <LeadsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'quotations',
        element: (
          <ProtectedRoute requiredPermission="QUOTATION_VIEW">
            <QuotationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'sales-orders',
        element: (
          <ProtectedRoute requiredPermission="SALES_ORDER_VIEW">
            <SalesOrdersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'inventory',
        element: (
          <ProtectedRoute requiredPermission="INVENTORY_VIEW">
            <InventoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dispatch',
        element: (
          <ProtectedRoute requiredPermission="INVENTORY_TRANSFER">
            <DispatchPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'billing/invoices',
        element: (
          <ProtectedRoute requiredPermission="BILLING_VIEW">
            <InvoicesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'billing/payments',
        element: (
          <ProtectedRoute requiredPermission="PAYMENT_VIEW">
            <PaymentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'reports',
        element: (
          <ProtectedRoute requiredPermission="REPORT_VIEW">
            <ReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'audit-logs',
        element: (
          <ProtectedRoute requiredPermission="AUDIT_LOG_VIEW">
            <AuditLogsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: (
          <ProtectedRoute requiredPermission="SETTINGS_MANAGE">
            <SettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '*',
        element: <Navigate to="/dashboard" replace />,
      },
    ],
  },
];

const isElectronOrFile = typeof window !== 'undefined' && (
  window.location.protocol === 'file:' ||
  Boolean((window as any).electron) ||
  navigator.userAgent.includes('Electron')
);

export const router = isElectronOrFile
  ? createHashRouter(routes, {
      future: {
        v7_relativeSplatPath: true,
      },
    })
  : createBrowserRouter(routes, {
      future: {
        v7_relativeSplatPath: true,
      },
    });
