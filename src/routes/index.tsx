import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';

// Feature Pages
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

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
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
        path: 'crm/leads',
        element: (
          <ProtectedRoute requiredPermission="CRM_LEADS_VIEW">
            <LeadsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'quotations',
        element: (
          <ProtectedRoute requiredPermission="QUOTE_CREATE">
            <QuotationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'sales-orders',
        element: (
          <ProtectedRoute requiredPermission="ORDER_CONFIRM">
            <SalesOrdersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'inventory',
        element: (
          <ProtectedRoute requiredPermission="INV_STOCK_VIEW">
            <InventoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dispatch',
        element: (
          <ProtectedRoute requiredPermission="DISPATCH_CREATE">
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
          <ProtectedRoute requiredPermission="PAYMENT_RECORD">
            <PaymentsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'reports',
        element: (
          <ProtectedRoute requiredPermission="REPORTS_EXPORT">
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
]);
