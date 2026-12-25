import NotificationsPage from "./pages/content/NotificationsPage";
import PeoplePage from "./pages/content/PeoplePage";
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';
import { ToastProvider } from './components/ui/ToastContext';

import MediaPage from "./pages/content/MediaPage";
import LoginPage from './pages/auth/LoginPage';
import ProgramsPage from './pages/content/ProgramsPage';
import LiteraturePage from './pages/content/LiteraturePage';
import BannerPage from './pages/content/BannerPage';
import Overview from './pages/Overview';
import DashboardPage from './pages/kids-events/DashboardPage';
import EventsPage from './pages/kids-events/EventsPage';
import RegistrationsPage from './pages/kids-events/RegistrationsPage';
import PaymentsPage from './pages/kids-events/PaymentsPage';
import CheckInPage from './pages/kids-events/CheckInPage';
import ReportsPage from './pages/kids-events/ReportsPage';
import AuditLogsPage from './pages/kids-events/AuditLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<Navigate to="/login" replace />} />

            {/* Protected Admin Panel Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Overview />} />
              <Route path="banners" element={<BannerPage />} />
              <Route path="literature" element={<LiteraturePage key="literature" />} />
              <Route path="bhajans" element={<LiteraturePage key="bhajans" legacy />} />
              <Route path="online-satsang" element={<ProgramsPage key="online-satsang" mode="satsang" />} />
              <Route path="offline-satsang" element={<ProgramsPage key="offline-satsang" mode="offline" />} />
              <Route path="meditation" element={<ProgramsPage key="meditation" mode="meditation" />} />
              <Route path="programs" element={<ProgramsPage key="programs" mode="events" />} />
              <Route path="gallery" element={<MediaPage key="gallery" mode="gallery" />} />
              <Route path="about-us" element={<MediaPage key="about-us" mode="about" />} />
              <Route path="users" element={<PeoplePage key="users" mode="users" />} />
              <Route path="reflections" element={<PeoplePage key="reflections" mode="reflections" />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="youtube" element={<MediaPage key="youtube" mode="youtube" />} />
              <Route path="kids-dashboard" element={<DashboardPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="registrations" element={<RegistrationsPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="check-in" element={<CheckInPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="audit-logs" element={<AuditLogsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
