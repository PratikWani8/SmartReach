import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';

// Public
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage, HowItWorksPage, FeaturesPage, ContactPage } from './pages/public/InfoPages';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { PublicTraceabilityPage } from './pages/public/PublicTraceabilityPage';

// Shared
import { NotificationsPage, ProfilePage, SettingsPage } from './pages/shared/SharedWorkspacePages';

// Farmer
import {
  FarmerOverviewPage,
  FarmerInventoryPage,
  AddProducePage,
  FarmerOrdersPage,
} from './pages/farmer/FarmerPages';
import {
  FarmerMarketIntelligencePage,
  FarmerAIForecastsPage,
  FarmerSpoilageMonitorPage,
  FarmerAnalyticsPage,
} from './pages/farmer/FarmerIntelligencePages';
import {
  FarmerTransportationPage,
  FarmerSharedLogisticsPage,
  FarmerShipmentsPage,
} from './pages/farmer/FarmerLogisticsPages';

// Retailer
import {
  RetailerOverviewPage,
  RetailerBrowsePage,
  RetailerOrdersPage,
  RetailerShipmentsPage,
  RetailerTraceabilityPage,
} from './pages/retailer/RetailerPages';

// Transporter
import {
  TransporterOverviewPage,
  TransporterAvailablePage,
  TransporterAssignedPage,
  TransporterRouteOptimizerPage,
  TransporterSharedLoadsPage,
  TransporterVehiclesPage,
} from './pages/transporter/TransporterPages';

// Admin
import {
  AdminOverviewPage,
  AdminUsersPage,
  AdminMonitorPage,
  AdminReportsPage,
} from './pages/admin/AdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/traceability/:publicId" element={<PublicTraceabilityPage />} />

          {/* Farmer Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['farmer']} />}>
            <Route path="/dashboard/farmer" element={<DashboardLayout />}>
              <Route index element={<FarmerOverviewPage />} />
              <Route path="inventory" element={<FarmerInventoryPage />} />
              <Route path="add-produce" element={<AddProducePage />} />
              <Route path="market-intelligence" element={<FarmerMarketIntelligencePage />} />
              <Route path="ai-forecasts" element={<FarmerAIForecastsPage />} />
              <Route path="spoilage" element={<FarmerSpoilageMonitorPage />} />
              <Route path="orders" element={<FarmerOrdersPage />} />
              <Route path="transportation" element={<FarmerTransportationPage />} />
              <Route path="shared-logistics" element={<FarmerSharedLogisticsPage />} />
              <Route path="shipments" element={<FarmerShipmentsPage />} />
              <Route path="analytics" element={<FarmerAnalyticsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Retailer Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['retailer']} />}>
            <Route path="/dashboard/retailer" element={<DashboardLayout />}>
              <Route index element={<RetailerOverviewPage />} />
              <Route path="browse" element={<RetailerBrowsePage />} />
              <Route path="orders" element={<RetailerOrdersPage />} />
              <Route path="shipments" element={<RetailerShipmentsPage />} />
              <Route path="traceability" element={<RetailerTraceabilityPage />} />
              <Route path="analytics" element={<RetailerOverviewPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Transporter Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['transporter']} />}>
            <Route path="/dashboard/transporter" element={<DashboardLayout />}>
              <Route index element={<TransporterOverviewPage />} />
              <Route path="available" element={<TransporterAvailablePage />} />
              <Route path="assigned" element={<TransporterAssignedPage />} />
              <Route path="route-optimizer" element={<TransporterRouteOptimizerPage />} />
              <Route path="shared-loads" element={<TransporterSharedLoadsPage />} />
              <Route path="vehicles" element={<TransporterVehiclesPage />} />
              <Route path="history" element={<TransporterAssignedPage historyOnly />} />
              <Route path="analytics" element={<TransporterOverviewPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Admin Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/dashboard/admin" element={<DashboardLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="farmers" element={<AdminUsersPage roleFilter="farmer" title="Registered Farmers" />} />
              <Route path="retailers" element={<AdminUsersPage roleFilter="retailer" title="Registered Retailers" />} />
              <Route path="transporters" element={<AdminUsersPage roleFilter="transporter" title="Registered Transporters" />} />
              <Route path="inventory" element={<AdminMonitorPage mode="inventory" />} />
              <Route path="orders" element={<AdminMonitorPage mode="orders" />} />
              <Route path="shipments" element={<AdminMonitorPage mode="shipments" />} />
              <Route path="ai-analytics" element={<AdminReportsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
