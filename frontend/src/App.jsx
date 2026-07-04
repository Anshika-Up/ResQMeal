import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import useAuth from './hooks/useAuth';
import { Toaster } from 'react-hot-toast';

import Home from './pages/Home';
import HowItWorks from './pages/public/HowItWorks';
import ImpactPage from './pages/public/ImpactPage';
import AboutPage from './pages/public/AboutPage';
import JoinPage from './pages/public/JoinPage';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import DonorDashboard from './pages/donor/DonorDashboard';
import NGODashboard from './pages/ngo/NGODashboard';
import SuperAdminLayout from './pages/admin/SuperAdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import NGOVerification from './pages/admin/NGOVerification';
import RegisteredNGOs from './pages/admin/RegisteredNGOs';
import RegisteredDonors from './pages/admin/RegisteredDonors';
import Reports from './pages/admin/Reports';
import DonationMonitoring from './pages/admin/DonationMonitoring';
import Analytics from './pages/admin/Analytics';
import ProfileSettings from './pages/admin/ProfileSettings';
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard';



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

// Scroll to top on route change helper
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <div className="min-h-screen bg-slate-50">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/impact" element={<ImpactPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/join" element={<JoinPage />} />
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
                    <NGODashboard />
                  </ProtectedRoute>
                }
              />

              {/* Volunteer Routes */}
              <Route
                path="/volunteer/*"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerDashboard />
                  </ProtectedRoute>
                }
              >
              </Route>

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
