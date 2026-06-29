import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import useAuth from './hooks/useAuth';
import { Toaster } from 'react-hot-toast';

import Home from './pages/Home';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import DonorDashboard from './pages/donor/DonorDashboard';
import SuperAdminLayout from './pages/admin/SuperAdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import NGOVerification from './pages/admin/NGOVerification';
import RegisteredNGOs from './pages/admin/RegisteredNGOs';
import RegisteredDonors from './pages/admin/RegisteredDonors';
import Reports from './pages/admin/Reports';
import DonationMonitoring from './pages/admin/DonationMonitoring';
import Analytics from './pages/admin/Analytics';
import ProfileSettings from './pages/admin/ProfileSettings';

// Dashboard Wrapper & Route Guard
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <div className="min-h-screen bg-slate-50">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />

              {/* Donor Routes */}
              <Route
                path="/donor/*"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonorDashboard />
                  </ProtectedRoute>
                }
              />

              {/* NGO Admin Routes */}
              <Route
                path="/ngo/*"
                element={
                  <ProtectedRoute allowedRoles={['ngo_admin']}>
                    <div className="p-8"><h2>NGO Admin Dashboard</h2></div>
                  </ProtectedRoute>
                }
              />

              {/* Volunteer Routes */}
              <Route
                path="/volunteer/*"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <div className="p-8"><h2>Volunteer Dashboard</h2></div>
                  </ProtectedRoute>
                }
              />

              {/* Super Admin Routes */}
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                    <SuperAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="ngo-verification" element={<NGOVerification />} />
                <Route path="registered-ngos" element={<RegisteredNGOs />} />
                <Route path="registered-donors" element={<RegisteredDonors />} />
                <Route path="reports" element={<Reports />} />
                <Route path="donation-monitoring" element={<DonationMonitoring />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="profile-settings" element={<ProfileSettings />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
