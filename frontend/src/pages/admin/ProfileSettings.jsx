import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Lock, Save, Camera, LogOut, CheckCircle, 
  Shield, MonitorSmartphone, Clock, Server, Monitor, Trash2
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import toast from 'react-hot-toast';

const ProfileSettings = () => {
  const { user, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile Form State
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phoneNumber: ''
  });
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password Form State
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  // Platform Summary State
  const [platformSummary, setPlatformSummary] = useState({
    verifiedNgos: 0,
    pendingNgos: 0,
    registeredDonors: 0,
    activeDonations: 0,
    pendingReports: 0,
    mealsRescued: 0
  });

  const loginActivity = (user?.loginActivity || []).slice(0, 5);

  // Compute Member Since
  const memberSince = user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear();

  // Load initial user data & platform stats
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || ''
      });
      setImagePreview(user.profileImage || '');
    }

    const fetchStats = async () => {
      try {
        const res = await axios.get('/api/admin/dashboard');
        const metrics = res.data.metrics;
        setPlatformSummary({
          verifiedNgos: metrics.totalNGOs || 0, // Using totalNGOs for verified for this context
          pendingNgos: metrics.pendingNGOs || 0,
          registeredDonors: metrics.totalDonors || 0,
          activeDonations: metrics.activeDonations || 0,
          pendingReports: metrics.pendingReports || 0,
          mealsRescued: metrics.totalMealsRescued || 0
        });
      } catch (error) {
        console.error('Failed to load platform stats', error);
      }
    };
    fetchStats();
  }, [user]);

  // Handlers
  const handleProfileChange = (e) => setProfileData({ ...profileData, [e.target.name]: e.target.value });
  const handlePasswordChange = (e) => setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setProfileImage(null);
    setImagePreview('');
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsUpdatingProfile(true);
      const formData = new FormData();
      formData.append('name', profileData.name);
      formData.append('email', profileData.email);
      formData.append('phoneNumber', profileData.phoneNumber);
      if (profileImage) formData.append('profileImage', profileImage);
      // If they removed image and want to clear it on backend, we could add logic here.

      const res = await axios.put('/api/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUser(res.data);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return toast.error('New passwords do not match!');
    }
    try {
      setIsUpdatingPassword(true);
      await axios.put('/api/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      toast.success('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    try {
      setIsLoggingOutAll(true);
      await axios.post('/api/auth/logout-all');
      toast.success('Successfully logged out of all devices.');
      // Force current user logout
      logout(); 
    } catch (err) {
      toast.error('Failed to logout from all devices');
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  // Password Strength Logic
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: 'None', color: 'bg-slate-200 dark:bg-slate-700' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 25, label: 'Weak', color: 'bg-rose-500' };
    if (score === 2) return { score: 50, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 75, label: 'Good', color: 'bg-blue-500' };
    return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(passwordData.newPassword);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Profile & Settings</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your administrator profile, security and platform preferences.</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-4 py-2 rounded-xl">
          <Clock className="w-4 h-4 text-primary-500" />
          Last login: Today at 09:41 AM
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
        
        {/* Main Content Area (Tabs + Content) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-wrap sm:flex-nowrap gap-2">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'security', label: 'Security', icon: Shield }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-500/20'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            
            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-6">
                    <div className="relative group">
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white dark:border-slate-800 bg-slate-100 dark:bg-slate-800 overflow-hidden shadow-md">
                        {imagePreview ? (
                          <img src={imagePreview} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-4xl font-black text-slate-400">
                            {user?.name?.charAt(0).toUpperCase() || 'A'}
                          </div>
                        )}
                      </div>
                      <label className="absolute bottom-1 right-1 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-primary-600 transition-colors shadow-lg border-2 border-white dark:border-slate-900">
                        <Camera className="w-4 h-4" />
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                      </label>
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">{profileData.name || 'Super Admin'}</h3>
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{profileData.email}</p>
                      
                      <div className="flex items-center gap-3 mt-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                          <CheckCircle className="w-3 h-3" />
                          Active
                        </span>
                        <span className="text-xs font-semibold text-slate-400">Member since {memberSince}</span>
                      </div>
                    </div>
                  </div>
                  
                  {imagePreview && (
                    <button 
                      onClick={handleRemoveImage}
                      className="hidden sm:flex items-center gap-2 px-3 py-2 text-sm font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                  )}
                </div>

                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Full Name</label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={profileData.name}
                        onChange={handleProfileChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={profileData.email}
                        onChange={handleProfileChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Phone Number</label>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={profileData.phoneNumber}
                        onChange={handleProfileChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="submit"
                      disabled={isUpdatingProfile}
                      className="flex items-center gap-2 px-6 py-3 bg-primary-500 text-white hover:bg-primary-600 rounded-xl font-bold transition-all disabled:opacity-50 shadow-lg shadow-primary-500/20"
                    >
                      {isUpdatingProfile ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Save className="w-5 h-5" />}
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="p-6 sm:p-8 space-y-10">
                
                {/* Password Change */}
                <div>
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Password</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Update your password to keep your account secure.</p>
                  </div>
                  
                  <form onSubmit={handlePasswordSubmit} className="space-y-5 max-w-xl">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Current Password</label>
                      <input
                        type="password"
                        name="currentPassword"
                        required
                        value={passwordData.currentPassword}
                        onChange={handlePasswordChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                      />
                    </div>
                    
                    <div className="relative">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">New Password</label>
                      <input
                        type="password"
                        name="newPassword"
                        required
                        minLength="6"
                        value={passwordData.newPassword}
                        onChange={handlePasswordChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                      />
                      
                      {/* Strength Indicator */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-semibold text-slate-500">Password Strength</span>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{strength.label}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                          <div className={`h-full transition-all duration-300 ${strength.color}`} style={{ width: `${strength.score}%` }}></div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Confirm New Password</label>
                      <input
                        type="password"
                        name="confirmPassword"
                        required
                        minLength="6"
                        value={passwordData.confirmPassword}
                        onChange={handlePasswordChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">Last changed: 3 months ago</span>
                      <button
                        type="submit"
                        disabled={isUpdatingPassword}
                        className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-xl font-bold transition-all disabled:opacity-50"
                      >
                        {isUpdatingPassword ? <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div> : 'Update Password'}
                      </button>
                    </div>
                  </form>
                </div>

                <hr className="border-slate-100 dark:border-slate-800" />

                {/* Login Activity */}
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recent Login Activity</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Review where you've logged in from.</p>
                    </div>
                    <button 
                      onClick={handleLogoutAll}
                      disabled={isLoggingOutAll}
                      className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {isLoggingOutAll ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                      Logout all devices
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {loginActivity.map((activity, index) => (
                      <div key={activity._id || index} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                            {activity.device.toLowerCase().includes('iphone') || activity.device.toLowerCase().includes('android') ? <MonitorSmartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{activity.device} • {activity.browser}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">IP: {activity.ipAddress}</p>
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${index === 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          {index === 0 ? 'Current Session' : new Date(activity.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                    {loginActivity.length === 0 && (
                      <p className="text-sm text-slate-500 text-center py-4">No login history available.</p>
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Platform Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm sticky top-24">
            <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <Server className="w-5 h-5 text-primary-500" />
              <h3 className="font-black text-lg text-slate-900 dark:text-white">Platform Summary</h3>
            </div>
            
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Verified NGOs</span>
                <span className="text-sm font-black text-slate-900 dark:text-white">{platformSummary.verifiedNgos}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Pending Registrations</span>
                <span className="text-sm font-black text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded-md">{platformSummary.pendingNgos}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Registered Donors</span>
                <span className="text-sm font-black text-slate-900 dark:text-white">{platformSummary.registeredDonors}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Active Donations</span>
                <span className="text-sm font-black text-primary-500">{platformSummary.activeDonations}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Pending Reports</span>
                <span className="text-sm font-black text-rose-500 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded-md">{platformSummary.pendingReports}</span>
              </div>
              
              <div className="pt-5 mt-5 border-t border-slate-100 dark:border-slate-800">
                <div className="bg-gradient-to-br from-primary-500 to-orange-500 p-4 rounded-xl text-white shadow-lg shadow-primary-500/20">
                  <p className="text-xs font-bold opacity-90 mb-1">Total Meals Rescued</p>
                  <h4 className="text-2xl font-black">{platformSummary.mealsRescued.toLocaleString()}</h4>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ProfileSettings;
