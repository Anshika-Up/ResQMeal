import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  LayoutDashboard, 
  MapPin, 
  FolderHeart, 
  Users, 
  UserCheck, 
  History, 
  Activity, 
  User, 
  Settings, 
  LogOut, 
  Search, 
  Bell, 
  Sun, 
  Moon, 
  Menu,
  XCircle,
  Truck,
  Navigation
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';

// Fix Leaflet icon paths for Vite bundler
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Pulsing blue volunteer dot icon
const volunteerDotIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#3b82f6;border:3px solid white;
    box-shadow:0 0 0 5px rgba(59,130,246,0.3),0 2px 8px rgba(59,130,246,0.5);
    animation: none;"
  ></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// Custom colored SVG markers for pickup (red) and destination (green)
const makeIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="width:28px;height:40px;position:relative">
    <svg viewBox="0 0 24 34" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 22 12 22s12-13 12-22C24 5.373 18.627 0 12 0z"
        fill="${color}" stroke="white" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="5" fill="white" opacity="0.9"/>
    </svg>
  </div>`,
  iconSize: [28, 40],
  iconAnchor: [14, 40],
  popupAnchor: [0, -40],
});

const DONOR_ICON = makeIcon('#ef4444');     // red
const NGO_ICON   = makeIcon('#22c55e');     // green

import DashboardOverview from './components/DashboardOverview';
import NearbyDonations from './components/NearbyDonations';
import ActiveDonations from './components/ActiveDonations';
import Beneficiaries from './components/Beneficiaries';
import Volunteers from './components/Volunteers';
import DonationHistory from './components/DonationHistory';
import Analytics from './components/Analytics';
import ProfileSettings from './components/ProfileSettings';

const NGODashboard = () => {
  const { user, logout, setUser } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  // Dashboard state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef(null);

  // Stats state
  const [analytics, setAnalytics] = useState({
    totalAssigned: 0,
    totalCompleted: 0,
    activeDeliveries: 0,
    activeVolunteersCount: 0,
    registeredBeneficiariesCount: 0,
    monthlyDonations: [],
    monthlyDeliveries: []
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Donations state
  const [donations, setDonations] = useState([]);
  const [loadingDonations, setLoadingDonations] = useState(true);

  // Live volunteer positions: { [donationId]: { lat, lng, timestamp, donationId, foodName, volunteerName } }
  const [volunteerLocations, setVolunteerLocations] = useState({});

  // Close search dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch Analytics
  const fetchAnalytics = async () => {
    setLoadingStats(true);
    try {
      const res = await axios.get('/api/ngos/analytics');
      setAnalytics(res.data);
    } catch (error) {
      console.error('Failed to fetch NGO analytics:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchDonations = async () => {
    setLoadingDonations(true);
    try {
      const res = await axios.get('/api/donations');
      setDonations(res.data);
    } catch (error) {
      console.error('Failed to fetch NGO donations:', error);
    } finally {
      setLoadingDonations(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  // Socket listener for real-time updates
  useEffect(() => {
    if (socket && user?._id) {
      socket.emit('joinRoom', `ngo_room_${user._id}`);
      
      const handleNewDonation = (data) => {
        setNotifications(prev => [{ id: Date.now(), message: data.message, type: 'info', read: false }, ...prev]);
        fetchAnalytics();
        fetchDonations();
      };
      
      const handleStatusUpdate = (data) => {
        setNotifications(prev => [{ id: Date.now(), message: data.message, type: 'info', read: false }, ...prev]);
        fetchAnalytics();
        fetchDonations();
      };

      // Live tracking: update volunteer position on map in real-time
      const handleVolunteerLocation = (payload) => {
        setVolunteerLocations(prev => ({
          ...prev,
          [payload.donationId]: {
            lat: parseFloat(payload.latitude),
            lng: parseFloat(payload.longitude),
            timestamp: payload.timestamp,
            donationId: payload.donationId,
            volunteerId: payload.volunteerId,
          }
        }));
      };

      socket.on('NEW_DONATION_ALERT', handleNewDonation);
      socket.on('DONATION_STATUS_UPDATED', handleStatusUpdate);
      socket.on('TRACKING_STARTED', handleStatusUpdate);
      socket.on('DONATION_COMPLETED', handleStatusUpdate);
      socket.on('VOLUNTEER_LOCATION_UPDATED', handleVolunteerLocation);

      return () => {
        socket.off('NEW_DONATION_ALERT', handleNewDonation);
        socket.off('DONATION_STATUS_UPDATED', handleStatusUpdate);
        socket.off('TRACKING_STARTED', handleStatusUpdate);
        socket.off('DONATION_COMPLETED', handleStatusUpdate);
        socket.off('VOLUNTEER_LOCATION_UPDATED', handleVolunteerLocation);
      };
    }
  }, [socket, user]);

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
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
            <span className="font-black text-xl text-slate-900 dark:text-white tracking-tight group-hover:text-primary-500 transition-colors">ResQMeal <span className="text-primary-500">NGO</span></span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-hide">
          <button onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'dashboard' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <LayoutDashboard className="w-5 h-5 shrink-0" />
            Dashboard
          </button>
          <button onClick={() => { setActiveTab('nearby'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'nearby' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <MapPin className="w-5 h-5 shrink-0" />
            Nearby Donations
          </button>
          <button onClick={() => { setActiveTab('active'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'active' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <FolderHeart className="w-5 h-5 shrink-0" />
            Active Donations
          </button>
          <button onClick={() => { setActiveTab('beneficiaries'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'beneficiaries' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <Users className="w-5 h-5 shrink-0" />
            Beneficiaries
          </button>
          <button onClick={() => { setActiveTab('volunteers'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'volunteers' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <UserCheck className="w-5 h-5 shrink-0" />
            Volunteers
          </button>
          <button onClick={() => { setActiveTab('history'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'history' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <History className="w-5 h-5 shrink-0" />
            Donation History
          </button>
          <button onClick={() => { setActiveTab('analytics'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'analytics' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <Activity className="w-5 h-5 shrink-0" />
            Analytics
          </button>
          <button onClick={() => { setActiveTab('livemap'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'livemap' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
            <Navigation className="w-5 h-5 shrink-0" />
            <span className="flex-1 text-left">Live Map</span>
            {Object.keys(volunteerLocations).length > 0 && (
              <span className="ml-auto w-5 h-5 rounded-full bg-emerald-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                {Object.keys(volunteerLocations).length}
              </span>
            )}
          </button>

          <div className="border-t border-slate-100 dark:border-slate-800 my-2 pt-2 space-y-1">
            <button onClick={() => { setActiveTab('profile'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'profile' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
              <Settings className="w-5 h-5 shrink-0" />
              Profile & Settings
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-sm font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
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
            <h1 className="text-lg font-black text-slate-900 dark:text-white hidden sm:block">NGO Portal</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-5">
            {/* Global Search Mockup */}
            <div ref={searchRef} className="hidden md:block w-64 lg:w-80 relative">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary-500 transition-all">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-200 outline-none px-2 font-medium"
                />
              </div>
            </div>

            <button 
              onClick={() => {
                setTheme(theme === 'light' ? 'dark' : 'light');
                if (theme === 'light') document.documentElement.classList.add('dark');
                else document.documentElement.classList.remove('dark');
              }}
              className="p-2 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Toggle Theme"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors relative"
              >
                <Bell className="w-5 h-5" />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 border-2 border-white dark:border-slate-900"></span>
                )}
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden flex flex-col max-h-[80vh]">
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                      <h3 className="font-bold text-slate-900 dark:text-white">Notifications</h3>
                      <button onClick={markAllNotificationsRead} className="text-xs font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400">Clear markers</button>
                    </div>
                    <div className="overflow-y-auto scrollbar-hide flex-1 p-2 space-y-2">
                      {notifications.length > 0 ? (
                        notifications.map(n => (
                          <div key={n.id} className={`p-3 rounded-xl border text-xs leading-relaxed ${n.read ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400' : 'bg-primary-50/50 dark:bg-primary-500/5 border-primary-100/30 dark:border-primary-500/20 text-slate-700 dark:text-slate-300 font-semibold'}`}>
                            {n.message}
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400 flex flex-col items-center">
                          <Bell className="w-8 h-8 mb-3 opacity-20" />
                          <p className="text-sm font-semibold">No notifications yet</p>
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
                <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name || 'NGO Admin'}</p>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">Operation Center</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-700 shadow-sm flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold overflow-hidden">
                 {user?.profileImage ? (
                   <img src={user.profileImage} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   user?.name?.charAt(0).toUpperCase() || 'N'
                 )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {activeTab === 'dashboard' && <DashboardOverview analytics={analytics} loading={loadingStats} />}
          {activeTab === 'nearby' && <NearbyDonations donations={donations} loading={loadingDonations} fetchDonations={fetchDonations} />}
          
          {/* Render other tabs here as they are developed */}
          {activeTab === 'active' && <ActiveDonations donations={donations} loading={loadingDonations} fetchDonations={fetchDonations} setActiveTab={setActiveTab} />}
          {activeTab === 'beneficiaries' && <Beneficiaries />}
          {activeTab === 'volunteers' && <Volunteers />}
          {activeTab === 'history' && <DonationHistory />}
          {activeTab === 'analytics' && <Analytics analytics={analytics} loading={loadingStats} />}
          {activeTab === 'profile' && <ProfileSettings />}
          {activeTab === 'livemap' && (
            <LiveMapTab
              volunteerLocations={volunteerLocations}
              donations={donations}
            />
          )}
        </main>
      </div>
    </div>
  );
};

// Helper: fit map bounds to show all active markers for all tracked deliveries
const RouteBoundsFitter = ({ activeDonations, volunteerLocations }) => {
  const map = useMap();
  useEffect(() => {
    const points = [];
    activeDonations.forEach(donation => {
      // Add donor pickup point
      const dCoords = donation.pickupLocation?.coordinates;
      if (dCoords && dCoords[0] !== 0 && dCoords[1] !== 0) {
        points.push([dCoords[1], dCoords[0]]);
      }

      // Add beneficiary/NGO destination point
      let destCoords = donation.assignedBeneficiary?.location?.coordinates;
      if (!destCoords || destCoords[0] === 0 || destCoords[1] === 0) {
        destCoords = donation.assignedNGO?.location?.coordinates;
      }
      if (destCoords && destCoords[0] !== 0 && destCoords[1] !== 0) {
        points.push([destCoords[1], destCoords[0]]);
      }

      // Add volunteer point if live
      const vLoc = volunteerLocations[donation._id];
      if (vLoc && vLoc.lat && vLoc.lng) {
        points.push([vLoc.lat, vLoc.lng]);
      }
    });

    const validPoints = points.filter(p => Array.isArray(p) && p.length === 2 && !isNaN(p[0]) && !isNaN(p[1]));
    if (validPoints.length >= 2) {
      const bounds = L.latLngBounds(validPoints);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (validPoints.length === 1) {
      map.setView(validPoints[0], 14);
    }
  }, [activeDonations, volunteerLocations, map]);
  return null;
};

// ─── NGO LIVE MAP TAB ──────────────────────────────────────────────────────────
const LiveMapTab = ({ volunteerLocations, donations }) => {
  // Filter active donations that are currently in progress/assigned
  const activeDonations = useMemo(() => {
    return donations.filter(d =>
      ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP'].includes(d.status)
    );
  }, [donations]);

  const activeCount = activeDonations.length;

  // Center on first active donation pickup or India center fallback
  const mapCenter = useMemo(() => {
    if (activeDonations.length > 0) {
      const dCoords = activeDonations[0].pickupLocation?.coordinates;
      if (dCoords && dCoords[0] !== 0 && dCoords[1] !== 0) {
        return [dCoords[1], dCoords[0]];
      }
    }
    return [20.5937, 78.9629]; // India center
  }, [activeDonations]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Live Delivery Map</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Real-time volunteer positions for all active deliveries</p>
        </div>
        <div className="flex items-center gap-3">
          {activeCount > 0 ? (
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200 dark:border-emerald-500/20">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                {activeCount} active mission{activeCount !== 1 ? 's' : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-2xl">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500">No active missions</span>
            </div>
          )}
        </div>
      </div>

      {/* Map + sidebar layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5" style={{ height: 'calc(100vh - 13rem)' }}>

        {/* ── Volunteer List Sidebar ─── */}
        <div className="lg:col-span-1 flex flex-col gap-3 overflow-y-auto">
          {activeCount === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 gap-3 p-6 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
              <Truck className="w-10 h-10 text-slate-200 dark:text-slate-700" />
              <p className="text-xs font-bold text-slate-400">No active delivery assignments found.</p>
              <p className="text-[10px] text-slate-400">Assign a volunteer to a donation to view route details.</p>
            </div>
          ) : (
            activeDonations.map((donation) => {
              const isLive = !!volunteerLocations[donation._id];
              return (
                <div
                  key={donation._id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 shadow-md shadow-slate-100/50 dark:shadow-none space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isLive ? 'bg-blue-50 dark:bg-blue-500/10' : 'bg-slate-100 dark:bg-slate-800'}`}>
                        <Truck className={`w-4.5 h-4.5 ${isLive ? 'text-blue-500' : 'text-slate-400'}`} />
                      </div>
                      {isLive && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
                      )}
                    </div>
                    <div className="min-w-0">
                       <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase flex items-center gap-1 bg-emerald-500 text-white">
                          {isLive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />}
                          LIVE
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate mt-0.5">
                        {donation.foodName || 'Food Delivery'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <p className="truncate">📍 <span className="text-slate-400">From:</span> {donation.pickupLocation?.address}</p>
                    <p className="truncate">🏁 <span className="text-slate-400">To:</span> {donation.assignedBeneficiary?.address || donation.assignedNGO?.address}</p>
                    {donation.assignedVolunteer?.name && (
                      <p>🚴 <span className="text-slate-400">Rider:</span> {donation.assignedVolunteer.name}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Leaflet Map ─── */}
        <div className="lg:col-span-3 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-2xl relative">
          {activeCount === 0 && (
            <div className="absolute inset-0 bg-slate-50/70 dark:bg-slate-955/70 backdrop-blur-[3px] z-[500] flex flex-col items-center justify-center gap-3 pointer-events-none">
              <Navigation className="w-12 h-12 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-extrabold text-slate-500 dark:text-slate-400">No Active Missions</p>
              <p className="text-xs text-slate-400">Map activates when there is a locked/assigned food delivery</p>
            </div>
          )}

          <MapContainer
            center={mapCenter}
            zoom={activeCount > 0 ? 13 : 5}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            {/* Auto-pan and fit bounds to show all markers dynamically */}
            {activeCount > 0 && <RouteBoundsFitter activeDonations={activeDonations} volunteerLocations={volunteerLocations} />}

            {activeDonations.map((donation) => {
              // Parse donor pickup coordinates [lng, lat] → Leaflet [lat, lng]
              const donorCoords = donation.pickupLocation?.coordinates && donation.pickupLocation.coordinates[0] !== 0 && donation.pickupLocation.coordinates[1] !== 0
                ? [donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0]]
                : null;

              // Parse beneficiary dropoff coordinates [lng, lat] → Leaflet [lat, lng]
              let destCoords = donation.assignedBeneficiary?.location?.coordinates && donation.assignedBeneficiary.location.coordinates[0] !== 0 && donation.assignedBeneficiary.location.coordinates[1] !== 0
                ? [donation.assignedBeneficiary.location.coordinates[1], donation.assignedBeneficiary.location.coordinates[0]]
                : null;

              if (!destCoords && donation.assignedNGO?.location?.coordinates && donation.assignedNGO.location.coordinates[0] !== 0 && donation.assignedNGO.location.coordinates[1] !== 0) {
                destCoords = [donation.assignedNGO.location.coordinates[1], donation.assignedNGO.location.coordinates[0]];
              }

              const vLoc = volunteerLocations[donation._id];
              const isLive = !!vLoc;

              // Create polyline route points
              const linePoints = [];
              if (donorCoords) linePoints.push(donorCoords);
              if (isLive) linePoints.push([vLoc.lat, vLoc.lng]);
              if (destCoords) linePoints.push(destCoords);

              return (
                <React.Fragment key={donation._id}>
                  {/* Volunteer Position — pulsing blue circle */}
                  {isLive && (
                    <Marker position={[vLoc.lat, vLoc.lng]} icon={volunteerDotIcon}>
                      <Popup>
                        <div className="text-xs font-bold" style={{ minWidth: '180px' }}>
                          <p className="text-blue-600 uppercase tracking-wide mb-1">🔵 Volunteer Live</p>
                          <p className="text-sm font-black mb-1">{donation.foodName}</p>
                          <p className="text-slate-500 font-semibold mb-0.5">Status: {donation.status?.replace(/_/g, ' ')}</p>
                          {donation.assignedVolunteer?.name && (
                            <p className="text-slate-500 font-semibold">Volunteer: {donation.assignedVolunteer.name}</p>
                          )}
                          <p className="text-slate-400 font-semibold mt-1">
                            {vLoc.lat.toFixed(5)}, {vLoc.lng.toFixed(5)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  )}

                  {/* Donor pickup marker (red) */}
                  {donorCoords && (
                    <Marker position={donorCoords} icon={DONOR_ICON}>
                      <Popup>
                        <div className="text-xs font-bold">
                          <p className="text-rose-600 uppercase tracking-wide mb-1">📍 Pickup Location</p>
                          <p>{donation.pickupLocation?.address || 'Donor Address'}</p>
                          {donation.donor?.name && <p className="text-slate-500 mt-1">{donation.donor.name}</p>}
                        </div>
                      </Popup>
                    </Marker>
                  )}

                  {/* Beneficiary dropoff marker (green) */}
                  {destCoords && (
                    <Marker position={destCoords} icon={NGO_ICON}>
                      <Popup>
                        <div className="text-xs font-bold">
                          <p className="text-emerald-600 uppercase tracking-wide mb-1">🏁 Destination Location</p>
                          <p>{donation.assignedBeneficiary?.address || donation.assignedNGO?.address || 'NGO / Beneficiary Address'}</p>
                          <p className="text-slate-500 mt-1">
                            {donation.assignedBeneficiary?.name || donation.assignedNGO?.name || 'NGO Partner'}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  )}

                  {/* Connecting polyline route */}
                  {linePoints.length >= 2 && (
                    <Polyline
                      positions={linePoints}
                      pathOptions={{ color: '#3b82f6', weight: 3, opacity: 0.6, dashArray: '8 6' }}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </MapContainer>


        </div>
      </div>
    </div>
  );
};

export default NGODashboard;
