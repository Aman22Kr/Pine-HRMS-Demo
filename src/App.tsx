import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { HRMSProvider, useHRMS } from './context/HRMSContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { MyDashboardPage } from './pages/MyDashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { EmployeeDetailPage } from './pages/EmployeeDetailPage';
import { AttendancePage } from './pages/AttendancePage';
import { LeavePage } from './pages/LeavePage';
import { PayrollPage } from './pages/PayrollPage';
import { AssetsPage } from './pages/AssetsPage';
import { VehiclesPage } from './pages/VehiclesPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { session } = useHRMS();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { session } = useHRMS();

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/" element={<Navigate to={session ? '/dashboard' : '/login'} replace />} />
      <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
      <Route path="/my-dashboard" element={<ProtectedShell><MyDashboardPage /></ProtectedShell>} />
      <Route path="/employees" element={<ProtectedShell><EmployeesPage /></ProtectedShell>} />
      <Route path="/employees/:id" element={<ProtectedShell><EmployeeDetailPage /></ProtectedShell>} />
      <Route path="/attendance" element={<ProtectedShell><AttendancePage /></ProtectedShell>} />
      <Route path="/leave" element={<ProtectedShell><LeavePage /></ProtectedShell>} />
      <Route path="/payroll" element={<ProtectedShell><PayrollPage /></ProtectedShell>} />
      <Route path="/assets" element={<ProtectedShell><AssetsPage /></ProtectedShell>} />
      <Route path="/vehicles" element={<ProtectedShell><VehiclesPage /></ProtectedShell>} />
      <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />
      <Route path="*" element={<ProtectedShell><NotFoundPage /></ProtectedShell>} />
    </Routes>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HRMSProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </HRMSProvider>
    </MotionConfig>
  );
}
