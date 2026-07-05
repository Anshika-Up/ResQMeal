import React, { useState, useEffect } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  BadgeCheck,
  Building2,
  Users,
  UtensilsCrossed,
  Eye,
  FileBarChart,
  LineChart,
  User,
  Settings,
  Menu,
  X,
  Bell,
  LogOut,
  Moon,
  Sun,
  Check,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';
import axios from 'axios';
import toast from 'react-hot-toast';

const SuperAdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  const { user, logout } = useAuth();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const socket = useSocket();

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (socket) {
      const handleNewNotification = (data) => {
        toast((t) => (
          <div className="flex flex-col gap-0.5">
            <p className="font-bold text-xs text-slate-800 dark:text-slate-200">{data.title}</p>
            <p className="text-[10px] text-slate-500 font-semibold">{data.message}</p>
          </div>
        ), { icon: '🔔', duration: 4000 });
        
        fetchNotifications();
      };

      const handleMutation = () => {
        fetchNotifications();
      };

      socket.on('NEW_NOTIFICATION_ALERT', handleNewNotification);
      socket.on('DATABASE_MUTATION', handleMutation);

      return () => {
        socket.off('NEW_NOTIFICATION_ALERT', handleNewNotification);
        socket.off('DATABASE_MUTATION', handleMutation);
      };
    }
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/admin/notifications');
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`/api/admin/notifications/${id}/read`);
      setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put('/api/admin/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      console.error(err);
    }
  };

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true },
    { label: 'NGO Verification', path: '/admin/ngo-verification', icon: BadgeCheck },
    { label: 'Registered NGOs', path: '/admin/registered-ngos', icon: Building2 },
    { label: 'Registered Donors', path: '/admin/registered-donors', icon: Users },
    { label: 'Reports', path: '/admin/reports', icon: FileBarChart },
    { label: 'Donation Monitoring', path: '/admin/donation-monitoring', icon: UtensilsCrossed },
    { label: 'Analytics', path: '/admin/analytics', icon: LineChart },
    { label: 'Profile & Settings', path: '/admin/profile-settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors duration-300">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform">
              R
            </div>
            <span className="font-black text-xl text-slate-900 dark:text-white tracking-tight group-hover:text-primary-500 transition-colors">ResQMeal <span className="text-primary-500">Admin</span></span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-hide">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.exact}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200
                ${isActive 
                  ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}
              `}
            >
              <item.icon className={`w-5 h-5 ${
                 /* Need to handle active state icon color if desired, but default inherited color works */ ''
              }`} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-sm font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen transition-all duration-300">
        
        {/* Top Navbar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 transition-colors duration-300">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-black text-slate-900 dark:text-white hidden sm:block">Admin Portal</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-5">
            <button 
              onClick={() => setIsDark(!isDark)}
              className="p-2 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 border-2 border-white dark:border-slate-900 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {isNotificationsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)}></div>
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden flex flex-col max-h-[80vh]">
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                      <h3 className="font-bold text-slate-900 dark:text-white">Notifications</h3>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleMarkAllAsRead}
                          className="text-xs font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Mark all read
                        </button>
                      )}
                    </div>
                    
                    <div className="overflow-y-auto scrollbar-hide flex-1">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400 flex flex-col items-center">
                          <Bell className="w-8 h-8 mb-3 opacity-20" />
                          <p className="text-sm font-semibold">No notifications yet</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                          {notifications.map(notification => (
                            <div 
                              key={notification._id}
                              onClick={() => {
                                if (!notification.isRead) handleMarkAsRead(notification._id);
                              }}
                              className={`p-4 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 flex gap-3 ${notification.isRead ? 'opacity-70' : 'bg-primary-50/50 dark:bg-primary-500/5'}`}
                            >
                              <div className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                notification.type === 'REPORT' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20' :
                                notification.type === 'NGO_REGISTRATION' ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20' :
                                'bg-primary-100 text-primary-600 dark:bg-primary-500/20'
                              }`}>
                                {notification.type === 'REPORT' ? <AlertCircle className="w-4 h-4" /> : 
                                 notification.type === 'NGO_REGISTRATION' ? <BadgeCheck className="w-4 h-4" /> : 
                                 <CheckCircle2 className="w-4 h-4" />}
                              </div>
                              <div className="flex-1">
                                <p className={`text-sm ${notification.isRead ? 'font-medium text-slate-600 dark:text-slate-300' : 'font-bold text-slate-900 dark:text-white'}`}>
                                  {notification.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                  {notification.message}
                                </p>
                                <p className="text-[10px] font-semibold text-slate-400 mt-2">
                                  {new Date(notification.createdAt).toLocaleString()}
                                </p>
                              </div>
                              {!notification.isRead && (
                                <div className="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-1"></div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block"></div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name || 'Super Admin'}</p>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">{user?.email || 'admin@resqmeal.com'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-700 shadow-sm flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold overflow-hidden">
                 {user?.profileImage ? (
                   <img src={user.profileImage} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   user?.name?.charAt(0).toUpperCase() || 'A'
                 )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
