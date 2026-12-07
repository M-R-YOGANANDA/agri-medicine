import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { LanguageProvider } from './features/i18n/LanguageContext';
import { ApplicationLayout } from './layouts/ApplicationLayout';

// Public pages
import { HomePage } from './pages/HomePage';
import { RoleSelectionPage } from './pages/RoleSelectionPage';
import { FarmerLoginPage } from './pages/auth/FarmerLoginPage';
import { LabLoginPage } from './pages/auth/LabLoginPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { StaffLoginPage } from './pages/auth/StaffLoginPage';
import { ShopkeeperLoginPage } from './pages/auth/ShopkeeperLoginPage';
import { FarmerRegisterPage } from './pages/auth/FarmerRegisterPage';
import { TraceabilityMarketplacePage } from './pages/public/TraceabilityMarketplacePage';

// Dashboards
import { FarmerDashboard } from './pages/dashboards/FarmerDashboard';
import { LabDashboard } from './pages/dashboards/LabDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { StaffDashboard } from './pages/dashboards/StaffDashboard';
import { ShopkeeperDashboard } from './pages/dashboards/ShopkeeperDashboard';

// Farmer Views
import { FarmerFieldsView } from './features/farmer/FarmerFieldsView';
import { FarmerCropsView } from './features/farmer/FarmerCropsView';
import { FarmerAreaChangeView } from './features/farmer/FarmerAreaChangeView';
import { FarmerApplicationsView } from './features/farmer/FarmerApplicationsView';
import { FarmerPurchasesView } from './features/farmer/FarmerPurchasesView';
import { FarmerLabRequestsView } from './features/farmer/FarmerLabRequestsView';
import { FarmerHarvestView } from './features/farmer/FarmerHarvestView';
import { FarmerListingsView } from './features/farmer/FarmerListingsView';

// Lab Views
import { LabRequestsView } from './features/laboratory/LabRequestsView';
import { LabSamplesView } from './features/laboratory/LabSamplesView';
import { LabReportsView } from './features/laboratory/LabReportsView';

// Admin Views
import { AdminUsersView } from './features/admin/AdminUsersView';
import { AdminVerificationsView } from './features/admin/AdminVerificationsView';
import { AdminAreaApprovalsView } from './features/admin/AdminAreaApprovalsView';
import { AdminProductsView } from './features/admin/AdminProductsView';
import { AdminStandardsView } from './features/admin/AdminStandardsView';
import { AdminAuditLogsView } from './features/admin/AdminAuditLogsView';

// Staff Views
import { StaffInspectionsView } from './features/staff/StaffInspectionsView';
import { StaffFailureReviewsView } from './features/staff/StaffFailureReviewsView';
import { StaffAdviceView } from './features/staff/StaffAdviceView';

// Shopkeeper Views
import { ShopkeeperInventoryView } from './features/shopkeeper/ShopkeeperInventoryView';
import { ShopkeeperFarmerLookupView } from './features/shopkeeper/ShopkeeperFarmerLookupView';
import { ShopkeeperSalesView } from './features/shopkeeper/ShopkeeperSalesView';

export function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<RoleSelectionPage />} />
          <Route path="/login/farmer" element={<FarmerLoginPage />} />
          <Route path="/login/laboratory" element={<LabLoginPage />} />
          <Route path="/login/admin" element={<AdminLoginPage />} />
          <Route path="/login/staff" element={<StaffLoginPage />} />
          <Route path="/login/shopkeeper" element={<ShopkeeperLoginPage />} />
          <Route path="/register/farmer" element={<FarmerRegisterPage />} />
          <Route path="/traceability" element={<TraceabilityMarketplacePage />} />
          <Route path="/marketplace" element={<TraceabilityMarketplacePage />} />

          {/* Protected Application Workspace Layout */}
          <Route element={<ApplicationLayout />}>
            {/* Farmer Routes */}
            <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
            <Route path="/farmer/fields" element={<FarmerFieldsView />} />
            <Route path="/farmer/crops" element={<FarmerCropsView />} />
            <Route path="/farmer/area-change" element={<FarmerAreaChangeView />} />
            <Route path="/farmer/applications" element={<FarmerApplicationsView />} />
            <Route path="/farmer/purchases" element={<FarmerPurchasesView />} />
            <Route path="/farmer/lab-requests" element={<FarmerLabRequestsView />} />
            <Route path="/farmer/harvest" element={<FarmerHarvestView />} />
            <Route path="/farmer/listings" element={<FarmerListingsView />} />

            {/* Laboratory Routes */}
            <Route path="/laboratory/dashboard" element={<LabDashboard />} />
            <Route path="/laboratory/requests" element={<LabRequestsView />} />
            <Route path="/laboratory/samples" element={<LabSamplesView />} />
            <Route path="/laboratory/reports" element={<LabReportsView />} />

            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsersView />} />
            <Route path="/admin/verifications" element={<AdminVerificationsView />} />
            <Route path="/admin/area-approvals" element={<AdminAreaApprovalsView />} />
            <Route path="/admin/products" element={<AdminProductsView />} />
            <Route path="/admin/standards" element={<AdminStandardsView />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogsView />} />

            {/* Staff Routes */}
            <Route path="/staff/dashboard" element={<StaffDashboard />} />
            <Route path="/staff/inspections" element={<StaffInspectionsView />} />
            <Route path="/staff/failure-reviews" element={<StaffFailureReviewsView />} />
            <Route path="/staff/advice" element={<StaffAdviceView />} />

            {/* Shopkeeper Routes */}
            <Route path="/shopkeeper/dashboard" element={<ShopkeeperDashboard />} />
            <Route path="/shopkeeper/inventory" element={<ShopkeeperInventoryView />} />
            <Route path="/shopkeeper/farmer-lookup" element={<ShopkeeperFarmerLookupView />} />
            <Route path="/shopkeeper/sales" element={<ShopkeeperSalesView />} />
          </Route>

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </LanguageProvider>
  </BrowserRouter>
  );
}
export default App;

