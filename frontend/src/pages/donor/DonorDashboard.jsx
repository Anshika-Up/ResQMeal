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
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState('light');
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
    totalMeals: donations.reduce((acc, curr) => {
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
    <div className={`min-h-screen flex flex-col font-sans ${theme === 'dark' ? 'dark bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-100 h-20 px-6 flex items-center justify-between shadow-sm">
        
        {/* Brand logo & redirect */}
        <div className="flex items-center gap-3">
          <Link 
            to="/" 
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-500 to-primary-600 flex items-center justify-center text-white font-bold shadow-md shadow-primary-500/20">
              R
            </div>
            <div>
              <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent font-sans">
                ResQMeal
              </span>
              <span className="block text-[10px] text-slate-400 font-semibold tracking-widest uppercase">
                Save Food • Feed Lives
              </span>
            </div>
          </Link>
        </div>

        {/* Global Search */}
        <div ref={searchRef} className="hidden md:block max-w-md w-full relative">
          <div className="flex items-center bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-slate-500 focus-within:ring-2 focus-within:ring-secondary-500/10 focus-within:border-secondary-500 transition-all">
            <Search className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search donations, NGOs, or statuses..."
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder-slate-400 font-semibold"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 ml-1"
              >
                <XCircle className="w-4.5 h-4.5" />
              </button>
            )}
          </div>

          {/* Search Dropdown Panel */}
          {searchQuery.trim() && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-2xl p-4 z-[100] text-slate-800 max-h-80 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Search Results</span>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-bold">
                  {filteredDonations.length} found
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {filteredDonations.length > 0 ? (
                  filteredDonations.map(d => (
                    <button
                      key={d._id}
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedDonation(d);
                        // Redirect to corresponding tab
                        if (['DELIVERED', 'COMPLETED'].includes(d.status)) {
                          setActiveTab('history');
                        } else if (['AVAILABLE'].includes(d.status)) {
                          setActiveTab('my_donations');
                        } else {
                          // Locked, requested, picked up, transit, tracking
                          setActiveTab('track');
                        }
                      }}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-100 hover:border-secondary-100 hover:bg-secondary-50/10 transition-all flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="block text-sm font-bold text-slate-800 leading-tight">{d.foodName}</span>
                        <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                          {d.assignedNGO ? `NGO: ${d.assignedNGO.name}` : 'Awaiting NGO pickup'}
                        </span>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide border uppercase shrink-0 ${getStatusStyle(d.status)}`}>
                        {d.status.replace(/_/g, ' ')}
                      </span>
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 text-center py-6 block font-medium">
                    No matching donations found
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Navbar Actions */}
        <div className="flex items-center gap-4">
          
          {/* Theme Toggle */}
          <button 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-all active:scale-95"
            title="Toggle theme mode"
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-amber-500" />}
          </button>

          {/* Notifications dropdown trigger */}
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-all active:scale-95 relative"
            >
              <Bell className="w-5 h-5" />
              {notifications.some(n => !n.read) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl p-4 z-50 text-slate-800">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                  <h4 className="font-bold text-sm text-slate-800">Notifications</h4>
                  <button 
                    onClick={markAllNotificationsRead} 
                    className="text-xs text-secondary-500 hover:underline font-bold"
                  >
                    Clear markers
                  </button>
                </div>
                <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map(n => (
                      <div key={n.id} className={`p-2.5 rounded-xl border text-xs leading-relaxed ${n.read ? 'bg-slate-50 border-slate-100 text-slate-400' : 'bg-secondary-50/20 border-secondary-100/30 text-slate-700 font-semibold'}`}>
                        {n.message}
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 text-center py-4 block">No new notifications</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-600 hover:bg-slate-100 transition-all active:scale-95"
            >
              <div className="w-7 h-7 rounded-lg bg-secondary-500 flex items-center justify-center text-white font-extrabold text-xs">
                {user?.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <span className="text-xs font-bold hidden sm:inline">{user?.name || 'My Profile'}</span>
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-3 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl p-4 z-50 text-slate-800">
                <div className="border-b border-slate-100 pb-3 mb-3">
                  <span className="block font-bold text-sm text-slate-900">{user?.name}</span>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{user?.role} Portal</span>
                </div>
                <button 
                  onClick={() => { setShowProfileMenu(false); setActiveTab('profile'); }}
                  className="w-full text-left p-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-xs font-semibold flex items-center gap-2"
                >
                  <User className="w-4 h-4 text-slate-400" /> Account details
                </button>
                <button 
                  onClick={() => { setShowProfileMenu(false); setActiveTab('settings'); }}
                  className="w-full text-left p-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-xs font-semibold flex items-center gap-2"
                >
                  <Settings className="w-4 h-4 text-slate-400" /> Settings Panel
                </button>
                <button 
                  onClick={logout}
                  className="w-full text-left p-2 rounded-lg text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-2 border-t border-slate-100 mt-2 pt-3"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Main Dashboard Layout Grid */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl mx-auto w-full px-6 py-8 gap-8">
        
        {/* Left Sidebar Menu */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-6">
          <nav className="bg-white border border-slate-100 rounded-3xl p-4 shadow-xl shadow-slate-200/30 flex flex-col gap-1.5">
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'dashboard' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <LayoutDashboard className="w-5 h-5 shrink-0" />
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('donate')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'donate' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <PlusCircle className="w-5 h-5 shrink-0" />
              Donate Food
            </button>
            <button 
              onClick={() => setActiveTab('my_donations')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'my_donations' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <FolderHeart className="w-5 h-5 shrink-0" />
              My Donations
            </button>
            <button 
              onClick={() => setActiveTab('track')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'track' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Navigation className="w-5 h-5 shrink-0 animate-pulse" />
              Track Delivery
            </button>
            <button 
              onClick={() => setActiveTab('history')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'history' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <History className="w-5 h-5 shrink-0" />
              History Log
            </button>
            <button 
              onClick={() => setActiveTab('impact')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                activeTab === 'impact' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Leaf className="w-5 h-5 shrink-0" />
              Our Impact
            </button>
            <div className="border-t border-slate-100 my-2 pt-2">
              <button 
                onClick={() => setActiveTab('profile')} 
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                  activeTab === 'profile' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                <User className="w-5 h-5 shrink-0" />
                Profile
              </button>
              <button 
                onClick={() => setActiveTab('settings')} 
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                  activeTab === 'settings' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                <Settings className="w-5 h-5 shrink-0" />
                Settings
              </button>
            </div>
          </nav>
        </aside>

        {/* Right Main Content Block */}
        <main className="flex-1 flex flex-col gap-6">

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
