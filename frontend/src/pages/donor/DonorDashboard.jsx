import React, { useState, useEffect, useContext, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  LayoutDashboard, 
  PlusCircle, 
  FolderHeart, 
  MapPin, 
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
  X, 
  ChevronRight, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  TrendingUp,
  Leaf,
  Navigation,
  Compass,
  ArrowRight,
  XCircle
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';
import DonorOverview from './components/DonorOverview';
import DonateFoodForm from './components/DonateFoodForm';
import MyDonations from './components/MyDonations';
import TrackDelivery from './components/TrackDelivery';
import DonationHistory from './components/DonationHistory';
import MyImpact from './components/MyImpact';
import DonorProfile from './components/DonorProfile';
import DonorSettings from './components/DonorSettings';

const DonorDashboard = () => {
  const { user, logout, setUser } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  // Dashboard state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState(() => document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  // Notification states
  const [notifications, setNotifications] = useState([
    { id: 1, message: 'Welcome to ResQMeal! Start by posting surplus food.', type: 'info', read: false },
    { id: 2, message: 'Seeded verified NGO "Hope Feeding Foundation" is ready.', type: 'success', read: false }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // New Donation form states
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryTime, setExpiryTime] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('12.9716');
  const [longitude, setLongitude] = useState('77.5946');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [detectingLocation, setDetectingLocation] = useState(false);

  // Map Tracking states
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [telemetry, setTelemetry] = useState({
    coords: [12.9716, 77.5946],
    speed: 0,
    distanceLeft: 0,
    progress: 0
  });
  const trackingInterval = useRef(null);

  // Stats calculation
  const stats = {
    totalMeals: donations
      .filter(d => ['DELIVERED', 'COMPLETED'].includes(d.status))
      .reduce((acc, curr) => {
        // Extract number from quantity string if possible (e.g. "Serves 50" -> 50)
        const num = parseInt(curr.quantity.replace(/\D/g, ''));
        return acc + (isNaN(num) ? 10 : num);
      }, 0),
    activeDeliveries: donations.filter(d => 
      ['REQUESTED', 'LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'IN_TRANSIT'].includes(d.status)
    ).length,
    carbonSaved: (donations.filter(d => d.status === 'DELIVERED' || d.status === 'COMPLETED').length * 2.5).toFixed(1)
  };

  // Fetch Donor's Donations
  const fetchDonations = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/donations');
      const processed = res.data.map(d => {
        const isExpired = !['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(d.status) && new Date(d.expiryTime) < new Date();
        return isExpired ? { ...d, status: 'EXPIRED' } : d;
      });
      setDonations(processed);
    } catch (err) {
      console.error('Error fetching donations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  // Socket listener for real-time status changes
  useEffect(() => {
    if (socket) {
      socket.on('DONATION_STATUS_UPDATED', (data) => {
        // Add status notification
        const newNotif = {
          id: Date.now(),
          message: `Donation "${data.foodName}" status updated to ${data.status}`,
          type: 'info',
          read: false
        };
        setNotifications(prev => [newNotif, ...prev]);

        // Refresh list
        fetchDonations();

        // If the updated donation is active on map, update it
        if (selectedDonation && selectedDonation._id === data.donationId) {
          setSelectedDonation(prev => ({ ...prev, status: data.status }));
        }
      });

      return () => {
        socket.off('DONATION_STATUS_UPDATED');
      };
    }
  }, [socket, selectedDonation]);

  // Simulate GPS coordinates updates for live tracking visualization
  useEffect(() => {
    if (selectedDonation && ['IN_TRANSIT', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'LIVE_TRACKING_STARTED'].includes(selectedDonation.status)) {
      // Start moving along coordinate path from donor to mock NGO
      let progress = 0;
      const donorLat = selectedDonation.pickupLocation?.coordinates[1] || 12.9716;
      const donorLng = selectedDonation.pickupLocation?.coordinates[0] || 77.5946;
      const ngoLat = donorLat + 0.025; // mock offset for destination
      const ngoLng = donorLng + 0.035;

      setTelemetry({
        coords: [donorLat, donorLng],
        speed: 35,
        distanceLeft: 4.8,
        progress: 0
      });

      trackingInterval.current = setInterval(() => {
        progress += 5;
        if (progress > 100) progress = 0; // loop motion for tracking demo

        const currentLat = donorLat + (ngoLat - donorLat) * (progress / 100);
        const currentLng = donorLng + (ngoLng - donorLng) * (progress / 100);
        const dist = (4.8 * (1 - progress / 100)).toFixed(1);

        setTelemetry({
          coords: [currentLat, currentLng],
          speed: progress === 100 ? 0 : Math.floor(Math.random() * 15) + 25,
          distanceLeft: dist,
          progress: progress
        });
      }, 2000);
    } else {
      if (trackingInterval.current) {
        clearInterval(trackingInterval.current);
      }
      setTelemetry({
        coords: [12.9716, 77.5946],
        speed: 0,
        distanceLeft: 0,
        progress: 0
      });
    }

    return () => {
      if (trackingInterval.current) clearInterval(trackingInterval.current);
    };
  }, [selectedDonation]);

  // Detect Geolocation Coordinates
  const detectCoordinates = () => {
    setDetectingLocation(true);
    setFormError('');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude.toFixed(6));
          setLongitude(position.coords.longitude.toFixed(6));
          setAddress(`Detected Coordinates, Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`);
          setDetectingLocation(false);
        },
        (error) => {
          console.error(error);
          // Fallback to Bangalore center mock coords
          setLatitude('12.9716');
          setLongitude('77.5946');
          setAddress('Silicon Valley Square, Bangalore Central');
          setDetectingLocation(false);
          setError('Permission denied or timing out. Mock coordinates populated.');
        },
        { timeout: 8000 }
      );
    } else {
      setFormError('Geolocation is not supported by your browser.');
      setDetectingLocation(false);
    }
  };

  // Create Donation Submission
  const handleCreateDonation = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    if (!foodName || !quantity || !expiryTime || !address || !latitude || !longitude) {
      setFormError('Please fill in all details.');
      setFormLoading(false);
      return;
    }

    try {
      // Build form data since multer parses multipart on route endpoint
      const payload = {
        foodName,
        quantity,
        expiryTime: new Date(expiryTime).toISOString(),
        address,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude)
      };

      const res = await axios.post('/api/donations', payload);
      setFormSuccess('Donation created successfully! NGOs within 10km service radius have been alerted.');
      setFoodName('');
      setQuantity('');
      setExpiryTime('');
      setAddress('');
      
      // Update list
      fetchDonations();

      // Automatically redirect to Active Donations tab after brief delay
      setTimeout(() => {
        setActiveTab('my_donations');
        setFormSuccess('');
      }, 1800);

    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Failed to submit donation. Try again.');
    } finally {
      setFormLoading(false);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'REQUESTED':
      case 'LOCKED':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'VOLUNTEER_ASSIGNED':
      case 'LIVE_TRACKING_STARTED':
      case 'IN_TRANSIT':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'DELIVERED':
      case 'COMPLETED':
        return 'bg-slate-50 text-slate-500 border-slate-100';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  // Filter donations based on search query
  const filteredDonations = donations.filter(d => 
    d.foodName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.status.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.assignedNGO && d.assignedNGO.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
            <span className="font-black text-xl text-slate-900 dark:text-white tracking-tight group-hover:text-primary-500 transition-colors">ResQMeal <span className="text-primary-500">Donor</span></span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-hide">
          <button 
            onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'dashboard' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 shrink-0" />
            Dashboard
          </button>
          <button 
            onClick={() => { setActiveTab('donate'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'donate' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PlusCircle className="w-5 h-5 shrink-0" />
            Donate Food
          </button>
          <button 
            onClick={() => { setActiveTab('my_donations'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'my_donations' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderHeart className="w-5 h-5 shrink-0" />
            My Donations
          </button>
          <button 
            onClick={() => { setActiveTab('track'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'track' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Navigation className="w-5 h-5 shrink-0" />
            Track Delivery
          </button>
          <button 
            onClick={() => { setActiveTab('history'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'history' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <History className="w-5 h-5 shrink-0" />
            History Log
          </button>
          <button 
            onClick={() => { setActiveTab('impact'); setSidebarOpen(false); }} 
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === 'impact' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Leaf className="w-5 h-5 shrink-0" />
            Our Impact
          </button>

          <div className="border-t border-slate-100 dark:border-slate-800 my-2 pt-2 space-y-1">
            <button 
              onClick={() => { setActiveTab('profile'); setSidebarOpen(false); }} 
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === 'profile' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-5 h-5 shrink-0" />
              Profile
            </button>
            <button 
              onClick={() => { setActiveTab('settings'); setSidebarOpen(false); }} 
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === 'settings' ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Settings className="w-5 h-5 shrink-0" />
              Settings
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={logout}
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
            <h1 className="text-lg font-black text-slate-900 dark:text-white hidden sm:block">Donor Portal</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-5">
            {/* Global Search */}
            <div ref={searchRef} className="hidden md:block w-64 lg:w-80 relative">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary-500 transition-all">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search donations..."
                  className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-200 outline-none px-2 font-medium"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Search Dropdown Panel */}
              {searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50 text-slate-800 max-h-80 overflow-y-auto">
                  <div className="flex flex-col gap-2">
                    {filteredDonations.length > 0 ? (
                      filteredDonations.map(d => (
                        <button
                          key={d._id}
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedDonation(d);
                            if (['DELIVERED', 'COMPLETED'].includes(d.status)) {
                              setActiveTab('history');
                            } else if (['AVAILABLE'].includes(d.status)) {
                              setActiveTab('my_donations');
                            } else {
                              setActiveTab('track');
                            }
                          }}
                          className="w-full text-left p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-primary-100 dark:hover:border-primary-900 hover:bg-primary-50/10 dark:hover:bg-primary-500/5 transition-all flex items-center justify-between gap-4"
                        >
                          <div>
                            <span className="block text-sm font-bold text-slate-800 dark:text-white leading-tight">{d.foodName}</span>
                            <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                              {d.assignedNGO ? `NGO: ${d.assignedNGO.name}` : 'Awaiting NGO pickup'}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-black tracking-wide uppercase shrink-0 ${getStatusStyle(d.status)}`}>
                            {d.status.replace(/_/g, ' ')}
                          </span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 text-center py-4 block font-medium">
                        No matching donations found
                      </span>
                    )}
                  </div>
                </div>
              )}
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
                      <button 
                        onClick={markAllNotificationsRead} 
                        className="text-xs font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        Clear markers
                      </button>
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
                <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name || 'My Profile'}</p>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">{user?.role || 'Donor'} Portal</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-700 shadow-sm flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold overflow-hidden">
                 {user?.profileImage ? (
                   <img src={user.profileImage} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   user?.name?.charAt(0).toUpperCase() || 'U'
                 )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">

          {/* TAB RENDERING */}
          {/* TAB 1: DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <DonorOverview 
              donations={donations} 
              loading={loading} 
              setActiveTab={setActiveTab} 
            />
          )}

          {/* TAB 2: DONATE FOOD FORM */}
          {activeTab === 'donate' && (
            <DonateFoodForm
              donations={donations}
              setActiveTab={setActiveTab}
              onSuccess={fetchDonations}
            />
          )}

          {/* TAB 3: MY DONATIONS */}
          {activeTab === 'my_donations' && (
            <MyDonations
              donations={donations}
              loading={loading}
              setActiveTab={setActiveTab}
              setSelectedDonation={setSelectedDonation}
              externalSearch={searchQuery}
              refreshDonations={fetchDonations}
            />
          )}

          {/* TAB 4: TRACK DELIVERY */}
          {activeTab === 'track' && (
            <TrackDelivery
              donation={selectedDonation}
              donations={donations}
              setActiveTab={setActiveTab}
              setSelectedDonation={setSelectedDonation}
              socket={socket}
            />
          )}

          {/* TAB 5: HISTORY LOG */}
          {activeTab === 'history' && (
            <DonationHistory donations={donations} externalSearch={searchQuery} />
          )}

          {/* TAB 6: IMPACT ANALYSIS */}
          {activeTab === 'impact' && (
            <MyImpact donations={donations} user={user} />
          )}

          {/* TAB 7: PROFILE */}
          {activeTab === 'profile' && (
            <DonorProfile user={user} donations={donations} setUser={setUser} />
          )}

          {/* TAB 8: SETTINGS */}
          {activeTab === 'settings' && (
            <DonorSettings user={user} logout={logout} />
          )}

        </main>
      </div>
    </div>
  );
};

export default DonorDashboard;
