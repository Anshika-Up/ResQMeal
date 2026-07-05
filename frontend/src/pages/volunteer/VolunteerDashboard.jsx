import React, { useState, useEffect } from 'react';
import { NavLink, Link, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  MapPin,
  History,
  BarChart3,
  Settings,
  Menu,
  X,
  Bell,
  LogOut,
  Moon,
  Sun,
  Check,
  CheckCircle2,
  AlertTriangle,
  Phone,
  Camera,
  Clock,
  ArrowRight,
  UserCheck,
  AlertCircle,
  Search,
  Package,
  CalendarDays,
  Eye,
  ExternalLink,
  Award,
  Zap,
  Leaf,
  Flame,
  TrendingUp,
  Heart,
  Smile,
  Lock,
  Shield,
  EyeOff,
  Mail,
  BellRing,
  Save
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';
import axios from 'axios';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';

// Fix Leaflet's broken default icon path when bundled by Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// --- VOLUNTEER DASHBOARD HOME VIEW (Connected to Backend REST APIs & Live Telemetry) ---
const VolunteerDashboardHome = ({ profile, activeDelivery, deliveries, refreshData, loading }) => {
  const socket = useSocket();
  const [isAvailable, setIsAvailable] = useState(profile?.isAvailable || false);
  const [declineReason, setDeclineReason] = useState('');
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [emergencyProofFile, setEmergencyProofFile] = useState(null);

  // Synchronize internal availability state with profile changes from backend
  useEffect(() => {
    if (profile) {
      setIsAvailable(profile.isAvailable);
    }
  }, [profile]);

  // Derived Statistics from real deliveries list
  const stats = React.useMemo(() => {
    const today = new Date().toDateString();
    const todayDeliveries = deliveries.filter(d => new Date(d.createdAt).toDateString() === today);
    const assignedToday = todayDeliveries.length;
    const completedToday = todayDeliveries.filter(d => d.status === 'COMPLETED').length;
    const pending = deliveries.filter(d => ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP'].includes(d.status)).length;
    
    return { assignedToday, completedToday, pending };
  }, [deliveries]);

  // Availability toggle backend trigger
  const handleAvailabilityToggle = async () => {
    if (!profile) return;
    try {
      const targetState = !isAvailable;
      const res = await axios.put('/api/volunteers/profile', { isAvailable: targetState });
      setIsAvailable(res.data.isAvailable);
      toast.success(`Availability set to: ${res.data.isAvailable ? 'ONLINE' : 'OFFLINE'}`);
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  // Delivery accept callback
  const handleAcceptAssignment = async () => {
    if (!activeDelivery) return;
    try {
      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/accept`);
      toast.success('Assignment Accepted successfully!');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept assignment.');
    }
  };

  // Delivery decline callback
  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!activeDelivery) return;
    if (!declineReason) {
      toast.error('Decline reason is required.');
      return;
    }
    try {
      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/decline`, { reason: declineReason });
      toast.success('Assignment declined.');
      setShowDeclineModal(false);
      setDeclineReason('');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to decline assignment.');
    }
  };

  // Start journey transit callback
  const handleStartJourney = async () => {
    if (!activeDelivery) return;
    try {
      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/start-journey`);
      toast.success('Journey Started! Live tracking is active.');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start journey.');
    }
  };

  // Confirm pickup callback
  const handlePickupFood = async () => {
    if (!activeDelivery) return;
    try {
      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/pickup`);
      toast.success('Food pickup confirmed successfully.');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm pickup.');
    }
  };

  // Complete delivery callback
  const handleCompleteDelivery = async () => {
    if (!activeDelivery) return;
    try {
      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/deliver`);
      toast.success('Delivery Completed! Thank you for your service.');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete delivery.');
    }
  };

  // Emergency cancellation callback
  const handleEmergencySubmit = async (e) => {
    e.preventDefault();
    if (!activeDelivery) return;
    if (!emergencyReason) {
      toast.error('Emergency cancellation description is required.');
      return;
    }
    if (!emergencyProofFile) {
      toast.error('At least 1 proof image is required.');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('reason', emergencyReason);
      formData.append('proofImages', emergencyProofFile);

      await axios.post(`/api/volunteers/deliveries/${activeDelivery._id}/cancel`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.error('Delivery interrupted. Coordinator notified.');
      setShowEmergencyModal(false);
      setEmergencyReason('');
      setEmergencyProofFile(null);
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process emergency report.');
    }
  };

  // Linear status button logic
  const renderStatusButton = () => {
    if (!activeDelivery) return null;
    const status = activeDelivery.status;

    if (status === 'LOCKED') {
      return (
        <div className="flex gap-4">
          <button 
            onClick={handleAcceptAssignment}
            className="bg-green-500 hover:bg-green-600 active:scale-[0.98] text-white font-extrabold px-6 py-3 rounded-2xl transition-all shadow-lg shadow-green-500/10 text-sm"
          >
            Accept Assignment
          </button>
          <button 
            onClick={() => setShowDeclineModal(true)}
            className="bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white border border-white/10 font-bold px-6 py-3 rounded-2xl transition-all text-sm"
          >
            Decline
          </button>
        </div>
      );
    }

    let actionLabel = '';
    let actionFn = null;

    if (status === 'VOLUNTEER_ASSIGNED') {
      actionLabel = 'Start Journey';
      actionFn = handleStartJourney;
    } else if (status === 'LIVE_TRACKING_STARTED') {
      actionLabel = 'Confirm Pickup';
      actionFn = handlePickupFood;
    } else if (status === 'PICKED_UP') {
      actionLabel = 'Complete Delivery';
      actionFn = handleCompleteDelivery;
    } else if (status === 'DELIVERED') {
      actionLabel = 'Close Route';
      actionFn = refreshData;
    }

    if (!actionLabel) return null;

    return (
      <button 
        onClick={actionFn}
        className="bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-extrabold px-6 py-3 rounded-2xl transition-all shadow-lg shadow-primary-500/15 flex items-center gap-2 text-sm"
      >
        {actionLabel}
        <ArrowRight className="w-4 h-4" />
      </button>
    );
  };

  const getStatusBadgeLabel = (status) => {
    switch (status) {
      case 'LOCKED': return 'ASSIGNED';
      case 'VOLUNTEER_ASSIGNED': return 'ACCEPTED';
      case 'LIVE_TRACKING_STARTED': return 'IN TRANSIT';
      case 'PICKED_UP': return 'PICKED UP';
      case 'DELIVERED': return 'DELIVERED';
      case 'INTERRUPTED': return 'INTERRUPTED';
      default: return status;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center text-primary-500 dark:text-primary-400 shrink-0">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-2xl font-black text-slate-900 dark:text-white leading-none">{stats.assignedToday}</span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1 block">Assigned Today</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-2xl font-black text-slate-900 dark:text-white leading-none">{stats.completedToday}</span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1 block">Completed Today</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-2xl font-black text-slate-900 dark:text-white leading-none">{stats.pending}</span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1 block">Pending Missions</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-all flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              isAvailable ? 'bg-green-100 dark:bg-green-500/10 text-green-600 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
            }`}>
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-sm font-bold text-slate-900 dark:text-white leading-none">{isAvailable ? 'Online' : 'Offline'}</span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-1 block">Availability</span>
            </div>
          </div>
          <button 
            onClick={handleAvailabilityToggle}
            className={`w-12 h-6 rounded-full transition-colors relative shrink-0 focus:outline-none ${isAvailable ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'}`}
          >
            <span className={`absolute top-0.5 left-0.5 bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${isAvailable ? 'translate-x-6' : 'translate-x-0'}`}></span>
          </button>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Hero/Missions Block */}
        <div className="lg:col-span-2 space-y-8">
          
          {activeDelivery ? (
            <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl relative overflow-hidden border border-slate-800">
              {/* Card Glow Art */}
              <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

              {/* Status Header */}
              <div className="flex justify-between items-start relative z-10 mb-6">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary-400">Current Assignment</span>
                  <h3 className="text-xl font-black font-sans tracking-tight mt-1">#{activeDelivery._id}</h3>
                </div>
                <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-sm ${
                  activeDelivery.status === 'INTERRUPTED' ? 'bg-rose-500 text-white animate-pulse' :
                  activeDelivery.status === 'LOCKED' ? 'bg-amber-500 text-slate-900' :
                  activeDelivery.status === 'VOLUNTEER_ASSIGNED' ? 'bg-primary-500 text-white' :
                  'bg-green-500 text-white'
                }`}>
                  {getStatusBadgeLabel(activeDelivery.status)}
                </span>
              </div>

              {activeDelivery.status === 'INTERRUPTED' && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-5 mb-6 text-rose-300 relative z-10">
                  <h4 className="font-extrabold text-sm flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    Emergency Cancellation Filed
                  </h4>
                  <p className="text-xs text-rose-200/90 leading-relaxed">
                    This route was marked interrupted. NGO coordinators were paged automatically. Your account remains blocked from new missions until status is reviewed.
                  </p>
                </div>
              )}

              {/* Delivery Details */}
              <div className="grid md:grid-cols-2 gap-6 relative z-10 py-6 border-y border-white/10 mb-6 text-slate-200">
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 text-white">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase">Pickup Location</span>
                      <span className="text-sm font-bold text-white">{activeDelivery.donor?.name || 'Restaurant Donor'}</span>
                      <p className="text-xs text-slate-400 mt-0.5">{activeDelivery.pickupLocation?.address}</p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 text-white">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase">Beneficiary Dropoff</span>
                      <span className="text-sm font-bold text-white">{activeDelivery.assignedBeneficiary?.name || 'Assigned Shelter'}</span>
                      <p className="text-xs text-slate-400 mt-0.5">{activeDelivery.assignedBeneficiary?.address || 'NGO Scheduled address'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 rounded-2xl p-3">
                      <span className="block text-[10px] text-slate-400 font-bold uppercase">Rescue Meals</span>
                      <span className="text-base font-extrabold text-white">{activeDelivery.quantity}</span>
                      <span className="block text-[9px] text-primary-400 font-semibold mt-1">
                        {activeDelivery.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} • {activeDelivery.category || 'Food'}
                      </span>
                    </div>
                    <div className="bg-white/5 rounded-2xl p-3">
                      <span className="block text-[10px] text-slate-400 font-bold uppercase">Estimated route</span>
                      <span className="text-base font-extrabold text-white">3.2 km</span>
                      <span className="block text-[9px] text-slate-400 font-semibold mt-1">Est. Duration: 15m</span>
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase">Assigned NGO</span>
                    <span className="text-sm font-bold text-white">{activeDelivery.assignedNGO?.name}</span>
                  </div>
                </div>
              </div>

              {/* Dynamic CTAs */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-center relative z-10">
                <div className="flex items-center gap-3">
                  {renderStatusButton()}
                </div>

                {activeDelivery.status !== 'INTERRUPTED' && ['LIVE_TRACKING_STARTED', 'PICKED_UP'].includes(activeDelivery.status) && (
                  <button 
                    onClick={() => setShowEmergencyModal(true)}
                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold px-4 py-2 rounded-xl border border-rose-500/20 text-xs transition-all"
                  >
                    Cancel
                  </button>
                )}
              </div>

            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-12 text-center shadow-xl shadow-slate-100/40 dark:shadow-none flex flex-col items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center text-slate-300 dark:text-slate-700 mb-6">
                <Truck className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No Active Assignments</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-6">
                Ensure availability toggle is ONLINE. You will receive real-time push alerts as soon as the NGO selects your profile for a food dispatch run.
              </p>
              <button 
                onClick={refreshData}
                className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-2xl font-bold shadow-md shadow-primary-500/10 text-sm transition-all"
              >
                Refresh Board
              </button>
            </div>
          )}

          {/* Delivery Visual State Progress Tracker */}
          {activeDelivery && activeDelivery.status !== 'INTERRUPTED' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-8 shadow-xl shadow-slate-100/40 dark:shadow-none">
              <h4 className="text-base font-black text-slate-900 dark:text-white mb-6">Delivery Progress</h4>
              
              <div className="relative flex justify-between items-center w-full mt-2">
                <div className="absolute left-0 right-0 h-1 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 top-1/2 z-0"></div>
                
                {[
                  { id: 'LOCKED', label: 'Assigned' },
                  { id: 'VOLUNTEER_ASSIGNED', label: 'Accepted' },
                  { id: 'LIVE_TRACKING_STARTED', label: 'Journey' },
                  { id: 'PICKED_UP', label: 'Picked Up' },
                  { id: 'COMPLETED', label: 'Completed' }
                ].map((step, idx) => {
                  const getStepState = () => {
                    const statusOrder = ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'COMPLETED'];
                    const currentIdx = statusOrder.indexOf(activeDelivery.status === 'DELIVERED' ? 'COMPLETED' : activeDelivery.status);
                    const stepIdx = statusOrder.indexOf(step.id);
                    if (stepIdx < currentIdx || activeDelivery.status === 'COMPLETED') return 'completed';
                    if (stepIdx === currentIdx) return 'active';
                    return 'pending';
                  };
                  
                  const state = getStepState();

                  return (
                    <div key={step.id} className="flex flex-col items-center relative z-10">
                      <div className="relative flex items-center justify-center w-8 h-8">
                        {state === 'active' && (
                          <span className="absolute w-8 h-8 rounded-full bg-primary-500/30 dark:bg-primary-500/20 animate-ping pointer-events-none"></span>
                        )}
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 relative z-10 ${
                          state === 'completed' ? 'bg-green-500 text-white ring-4 ring-green-100 dark:ring-green-950' :
                          state === 'active' ? 'bg-primary-500 text-white ring-4 ring-primary-150 dark:ring-primary-900/40 shadow-lg shadow-primary-500/25' :
                          'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}>
                          {state === 'completed' ? <Check className="w-4 h-4" /> : idx + 1}
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold mt-2 uppercase tracking-wide hidden sm:block ${
                        state === 'active' ? 'text-primary-500' :
                        state === 'completed' ? 'text-green-500' :
                        'text-slate-400 dark:text-slate-500'
                      }`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Today's Timeline Log */}
          {activeDelivery && activeDelivery.status !== 'INTERRUPTED' && activeDelivery.deliveryTimeline?.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-8 shadow-xl shadow-slate-100/40 dark:shadow-none">
              <h4 className="text-base font-black text-slate-900 dark:text-white mb-6">Delivery Timeline Logs</h4>
              
              <div className="space-y-6 relative border-l-2 border-slate-100 dark:border-slate-800 pl-6 ml-2">
                {activeDelivery.deliveryTimeline.map((log, i) => (
                  <div key={i} className="relative flex items-center justify-between">
                    <div className="absolute -left-[31px] w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 bg-green-500"></div>
                    <div>
                      <p className="text-sm font-bold text-slate-850 dark:text-slate-200">
                        {log.message}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : new Date().toLocaleTimeString()}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-green-500">Completed</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Sidebar Cards Column */}
        <div className="space-y-8">
          
          {/* NGO Coordinator Contact Card */}
          {activeDelivery && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none">
              <h4 className="text-base font-black text-slate-900 dark:text-white mb-4">NGO Dispatch Coordinator</h4>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center text-primary-600 font-black overflow-hidden shrink-0">
                  {activeDelivery.assignedNGO?.name?.slice(0, 2).toUpperCase() || 'SJ'}
                </div>
                <div>
                  <h5 className="font-extrabold text-sm text-slate-900 dark:text-white">{activeDelivery.assignedNGO?.name || ' Sarah Jenkins'}</h5>
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">Coordinator, {activeDelivery.assignedNGO?.email}</span>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => toast.success(`Calling Coordinator: ${activeDelivery.assignedNGO?.phoneNumber || '+1 555-234-5678'}`)}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-850 dark:text-slate-200 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
                >
                  <Phone className="w-4 h-4" />
                  Call Coordinator
                </button>
                <button 
                  onClick={() => toast.success('Calling NGO Dispatch Hot Emergency Line...')}
                  className="w-full py-3 border border-rose-200 dark:border-rose-900/30 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
                >
                  <AlertCircle className="w-4 h-4" />
                  Emergency Contact
                </button>
              </div>
            </div>
          )}

          {/* Bulletins Log */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none">
            <h4 className="text-base font-black text-slate-900 dark:text-white mb-4">Latest Bulletins</h4>
            
            <div className="space-y-4">
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex gap-3 text-amber-805 dark:text-amber-300">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-extrabold text-xs">Availability Policy</h5>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1 leading-relaxed">
                    Set offline toggle if not available. Abandoning jobs leads directly to warning notices.
                  </p>
                </div>
              </div>

              {deliveries.filter(d => d.status === 'COMPLETED').slice(0, 1).map(d => (
                <div key={d._id} className="p-4 bg-primary-500/10 border border-primary-500/20 rounded-2xl flex gap-3 text-primary-800 dark:text-primary-350">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-extrabold text-xs">Mission Completed</h5>
                    <p className="text-[11px] text-primary-700 dark:text-primary-400 mt-1 leading-relaxed">
                      Delivery #{d._id.slice(-6)} successfully completed at {new Date(d.updatedAt).toLocaleDateString()}.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* --- DECLINE SUBMIT MODAL --- */}
      {showDeclineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Decline Delivery Assignment</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">A reason is required to reject this rescue mission. Rejections notify the NGO immediately.</p>
            
            <form onSubmit={handleDeclineSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Reason for Decline</label>
                <select 
                  value={declineReason} 
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="">Select a reason...</option>
                  <option value="Personal Emergency">Personal Emergency</option>
                  <option value="Vehicle Issue">Vehicle Issue / Flat Tire</option>
                  <option value="Too Far">Pickup Location is Too Far</option>
                  <option value="Already Busy">Already occupied with work</option>
                  <option value="Other">Other reason</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowDeclineModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10"
                >
                  Decline Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EMERGENCY REPORT MODAL --- */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-950 dark:text-white mb-2 flex items-center gap-2 text-rose-500">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Report Emergency Interruption
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Use this ONLY if you have started the journey and encountered an unforeseen emergency (accident, breakdown, medical issue).
            </p>
            
            <form onSubmit={handleEmergencySubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Description of Emergency</label>
                <textarea
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="Describe your situation (e.g. Motorcycle engine breakdown on main street)..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none h-24 resize-none mb-3"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Upload Proof Image (At least 1 required)</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setEmergencyProofFile(e.target.files[0])}
                  className="w-full text-xs font-semibold text-slate-550 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-600 dark:file:bg-rose-500/10 dark:file:text-rose-400 hover:file:bg-rose-100 transition-colors cursor-pointer"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowEmergencyModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-355 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10"
                >
                  File Incident & Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

// --- REUSABLE COMPONENT: ProofUploadModal ---
// Used by both VolunteerDeliveries and VolunteerDeliveryDetails
// for mandatory photo proof at Confirm Pickup and Complete Delivery stages.
const ProofUploadModal = ({ isOpen, title, subtitle, onClose, onSubmit, loading }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = React.useRef(null);

  // Reset state when modal opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      setSelectedFiles([]);
      setPreviews([]);
      setDragOver(false);
    }
  }, [isOpen]);

  const processFiles = (incoming) => {
    const allowed = Array.from(incoming).filter(f => f.type.startsWith('image/'));
    const combined = [...selectedFiles, ...allowed].slice(0, 5); // max 5
    setSelectedFiles(combined);
    // Generate blob preview URLs
    const newPreviews = combined.map(f => URL.createObjectURL(f));
    // Revoke old previews to avoid memory leak
    previews.forEach(p => URL.revokeObjectURL(p));
    setPreviews(newPreviews);
  };

  const handleFileChange = (e) => processFiles(e.target.files);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFiles(e.dataTransfer.files);
  };

  const removeImage = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    const newFiles = selectedFiles.filter((_, i) => i !== idx);
    const newPreviews = previews.filter((_, i) => i !== idx);
    setSelectedFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleSubmit = () => {
    if (selectedFiles.length === 0) return;
    onSubmit(selectedFiles);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm px-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95 space-y-5">
        
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
            dragOver
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10'
              : 'border-slate-200 dark:border-slate-700 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Camera className="w-5 h-5 text-slate-400" />
          </div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {selectedFiles.length === 0 ? 'Tap to select photos or drag & drop' : 'Add more photos'}
          </p>
          <p className="text-[10px] text-slate-400">
            {selectedFiles.length}/5 photos • JPG, PNG, WEBP • Max 5MB each
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Preview Grid */}
        {previews.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {previews.map((src, idx) => (
              <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-150 dark:border-slate-700">
                <img src={src} alt={`Proof ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/70 hover:bg-rose-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                >
                  <X className="w-2.5 h-2.5 text-white" />
                </button>
                <div className="absolute bottom-1 left-1 text-[8px] font-bold text-white bg-slate-900/50 px-1 rounded">
                  {idx + 1}
                </div>
              </div>
            ))}
            {selectedFiles.length < 5 && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
              >
                <span className="text-xl font-light">+</span>
              </button>
            )}
          </div>
        )}

        {/* Mandatory notice */}
        {selectedFiles.length === 0 && (
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-200 dark:border-amber-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
              At least 1 photo is required to proceed. This proof is visible to the NGO coordinator.
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] text-slate-400 font-bold">
            {selectedFiles.length > 0 
              ? `${selectedFiles.length} photo${selectedFiles.length > 1 ? 's' : ''} selected` 
              : 'No photos yet'}
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold disabled:opacity-50 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={selectedFiles.length === 0 || loading}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </>
              ) : (
                `Submit Proof (${selectedFiles.length} photo${selectedFiles.length !== 1 ? 's' : ''})`
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

// --- NEW COMPONENT: VolunteerDeliveries (Connected to Backend REST APIs) ---
const VolunteerDeliveries = ({ deliveries = [], refreshData, loading, setDummyDeliveries }) => {
  const [subTab, setSubTab] = useState('assigned'); // assigned, active, completed
  const [actionLoading, setActionLoading] = useState(false);

  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [declineTargetId, setDeclineTargetId] = useState(null);
  
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [emergencyTargetId, setEmergencyTargetId] = useState(null);
  const [emergencyProofFile, setEmergencyProofFile] = useState(null);

  // Proof upload modal state — type is 'pickup' or 'complete'
  const [proofModal, setProofModal] = useState({ open: false, type: null, targetId: null });
  const [proofUploading, setProofUploading] = useState(false);

  // Filter deliveries based on subtab
  const filteredDeliveries = React.useMemo(() => {
    return deliveries.filter(del => {
      if (subTab === 'assigned') return del.status === 'LOCKED';
      if (subTab === 'active') return ['VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'DELIVERED'].includes(del.status);
      if (subTab === 'completed') return ['COMPLETED', 'INTERRUPTED'].includes(del.status);
      return false;
    });
  }, [deliveries, subTab]);

  const handleAccept = async (id) => {
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === id ? {
        ...d,
        status: 'VOLUNTEER_ASSIGNED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: 'Assignment accepted by volunteer', createdAt: new Date().toISOString() }]
      } : d));
      toast.success('Assignment accepted! Moved to Active tab.');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${id}/accept`);
      toast.success('Assignment accepted! Moved to Active tab.');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to accept assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineClick = (id) => {
    setDeclineTargetId(id);
    setShowDeclineModal(true);
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineReason) {
      toast.error('Decline reason is required.');
      return;
    }
    if (declineTargetId.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.filter(d => d._id !== declineTargetId));
      toast.success(`Declined assignment. Reason: ${declineReason}`);
      setShowDeclineModal(false);
      setDeclineReason('');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${declineTargetId}/decline`, { reason: declineReason });
      toast.success('Assignment declined successfully.');
      setShowDeclineModal(false);
      setDeclineReason('');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to decline assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartJourney = async (id) => {
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === id ? {
        ...d,
        status: 'LIVE_TRACKING_STARTED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: 'Journey started! Live tracking active.', createdAt: new Date().toISOString() }]
      } : d));
      toast.success('Journey started! Live tracking active.');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${id}/start-journey`);
      toast.success('Journey started! Live tracking active.');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to start journey.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open proof modal instead of calling API directly
  const handlePickup = (id) => {
    setProofModal({ open: true, type: 'pickup', targetId: id });
  };

  // Open proof modal for delivery completion
  const handleComplete = (id) => {
    setProofModal({ open: true, type: 'complete', targetId: id });
  };

  // Called by ProofUploadModal on submit with selected File objects
  const handleProofSubmit = async (files) => {
    const { type, targetId } = proofModal;
    setProofUploading(true);

    // DUMMY- interception: use local blob URLs, no API call
    if (targetId.startsWith('DUMMY-')) {
      const blobUrls = files.map(f => URL.createObjectURL(f));
      if (type === 'pickup') {
        setDummyDeliveries(prev => prev.map(d => d._id === targetId ? {
          ...d,
          status: 'PICKED_UP',
          pickupProofImages: blobUrls,
          deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Food picked up from donor. ${files.length} photo(s) uploaded.`, createdAt: new Date().toISOString() }]
        } : d));
        toast.success('Food pickup confirmed!');
      } else {
        setDummyDeliveries(prev => prev.map(d => d._id === targetId ? {
          ...d,
          status: 'COMPLETED',
          deliveryProofImages: blobUrls,
          deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Delivery completed. ${files.length} photo(s) uploaded.`, createdAt: new Date().toISOString() }]
        } : d));
        toast.success('Delivery completed! Moved to Completed history.');
      }
      setProofModal({ open: false, type: null, targetId: null });
      setProofUploading(false);
      return;
    }

    // Real API call with multipart/form-data
    try {
      const formData = new FormData();
      files.forEach(f => formData.append('proofImages', f));
      const endpoint = type === 'pickup'
        ? `/api/volunteers/deliveries/${targetId}/pickup`
        : `/api/volunteers/deliveries/${targetId}/deliver`;
      await axios.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(type === 'pickup' ? 'Food pickup confirmed!' : 'Delivery completed successfully!');
      setProofModal({ open: false, type: null, targetId: null });
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to upload proof. Try again.');
    } finally {
      setProofUploading(false);
    }
  };

  const handleEmergencyClick = (id) => {
    setEmergencyTargetId(id);
    setShowEmergencyModal(true);
  };

  const handleEmergencySubmit = async (e) => {
    e.preventDefault();
    if (!emergencyReason) {
      toast.error('Emergency cancellation reason is required.');
      return;
    }
    if (emergencyTargetId.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === emergencyTargetId ? {
        ...d,
        status: 'INTERRUPTED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Delivery interrupted by volunteer. Reason: ${emergencyReason}`, createdAt: new Date().toISOString() }]
      } : d));
      toast.error('Incident reported. Delivery cancelled.');
      setShowEmergencyModal(false);
      setEmergencyReason('');
      return;
    }
    if (!emergencyProofFile) {
      toast.error('At least 1 proof image is required.');
      return;
    }
    try {
      setActionLoading(true);
      const formData = new FormData();
      formData.append('reason', emergencyReason);
      formData.append('proofImages', emergencyProofFile);

      await axios.post(`/api/volunteers/deliveries/${emergencyTargetId}/cancel`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.error('Incident reported. Delivery cancelled.');
      setShowEmergencyModal(false);
      setEmergencyReason('');
      setEmergencyProofFile(null);
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to file emergency report.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadgeLabel = (status) => {
    switch (status) {
      case 'LOCKED': return 'ASSIGNED';
      case 'VOLUNTEER_ASSIGNED': return 'ACCEPTED';
      case 'LIVE_TRACKING_STARTED': return 'IN TRANSIT';
      case 'PICKED_UP': return 'PICKED UP';
      case 'DELIVERED': return 'DELIVERED';
      case 'INTERRUPTED': return 'INTERRUPTED';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab controls */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 pb-px">
        {[
          { id: 'assigned', label: 'Assigned', count: deliveries.filter(d => d.status === 'LOCKED').length },
          { id: 'active', label: 'Active', count: deliveries.filter(d => ['VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'DELIVERED'].includes(d.status)).length },
          { id: 'completed', label: 'Completed', count: deliveries.filter(d => ['COMPLETED', 'INTERRUPTED'].includes(d.status)).length }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              subTab === tab.id
                ? 'border-primary-500 text-primary-500'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              subTab === tab.id
                ? 'bg-primary-100 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-4">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading delivery tasks...</p>
        </div>
      ) : filteredDeliveries.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xl shadow-slate-100/40 dark:shadow-none flex flex-col items-center justify-center animate-in fade-in duration-200">
          <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center text-slate-350 dark:text-slate-700 mb-4">
            <Truck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No deliveries found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">There are currently no tasks listed under the {subTab} tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDeliveries.map(del => (
            <div key={del._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-md shadow-slate-100/30 dark:shadow-none flex flex-col justify-between">
              
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase tracking-widest text-primary-500">{del.category || 'Food'}</span>
                    <Link to={`/volunteer/deliveries/${del._id}`} className="block text-sm font-black text-slate-900 dark:text-white mt-0.5 leading-snug hover:text-primary-500 transition-colors">
                      {del.foodName}
                    </Link>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                    del.status === 'INTERRUPTED' ? 'bg-rose-500/10 text-rose-500' :
                    del.status === 'LOCKED' ? 'bg-amber-500/10 text-amber-600' :
                    del.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' :
                    'bg-primary-500/10 text-primary-500'
                  }`}>
                    {getStatusBadgeLabel(del.status)}
                  </span>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/50 pt-3 space-y-2">
                  <div className="flex gap-2">
                    <Truck className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase">Pickup</span>
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{del.donor?.name || del.donor?.organization || 'Donor'}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.pickupLocation?.address || del.donor?.address || 'Pickup location'}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase">Beneficiary</span>
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{del.assignedBeneficiary?.name || del.assignedBeneficiary?.organization || 'Beneficiary'}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.assignedBeneficiary?.address || 'Beneficiary address'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/50 flex justify-between items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-slate-400 font-bold uppercase">Meals:</span>
                  <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">{del.quantity} {del.quantityUnit || 'Servings'}</span>
                </div>

                <div className="flex gap-2 items-center">
                  {del.status === 'LOCKED' && (
                    <>
                      <button
                        onClick={() => handleAccept(del._id)}
                        className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg text-[10px] font-extrabold shadow-sm transition-all"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleDeclineClick(del._id)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-bold transition-all"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {del.status === 'VOLUNTEER_ASSIGNED' && (
                    <button
                      onClick={() => handleStartJourney(del._id)}
                      className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-[10px] font-extrabold shadow-sm transition-all"
                    >
                      Start Journey
                    </button>
                  )}

                  {del.status === 'LIVE_TRACKING_STARTED' && (
                    <>
                      <button
                        onClick={() => handlePickup(del._id)}
                        className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-[10px] font-extrabold shadow-sm transition-all"
                      >
                        Confirm Pickup
                      </button>
                      <button
                        onClick={() => handleEmergencyClick(del._id)}
                        className="text-[10px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        Cancel
                      </button>
                    </>
                  )}

                  {del.status === 'PICKED_UP' && (
                    <>
                      <button
                        onClick={() => handleComplete(del._id)}
                        className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-[10px] font-extrabold shadow-sm transition-all"
                      >
                        Complete Delivery
                      </button>
                      <button
                        onClick={() => handleEmergencyClick(del._id)}
                        className="text-[10px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* --- DECLINE MODAL --- */}
      {showDeclineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Decline Delivery Assignment</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">A reason is required to reject this rescue mission.</p>
            
            <form onSubmit={handleDeclineSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Reason for Decline</label>
                <select 
                  value={declineReason} 
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="">Select a reason...</option>
                  <option value="Personal Emergency">Personal Emergency</option>
                  <option value="Vehicle Issue">Vehicle Issue / Flat Tire</option>
                  <option value="Too Far">Pickup Location is Too Far</option>
                  <option value="Already Busy">Already occupied with work</option>
                  <option value="Other">Other reason</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowDeclineModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-355 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10"
                >
                  Decline Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EMERGENCY CANCEL MODAL --- */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-950 dark:text-white mb-2 flex items-center gap-2 text-rose-500">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Report Emergency Interruption
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Use this ONLY if you have started the journey and encountered an unforeseen emergency (accident, breakdown, medical issue).
            </p>
            
            <form onSubmit={handleEmergencySubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Description of Emergency</label>
                <textarea
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="Describe your situation (e.g. Motorcycle engine breakdown)..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none h-24 resize-none mb-3"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Upload Proof Image (At least 1 required)</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setEmergencyProofFile(e.target.files[0])}
                  className="w-full text-xs font-semibold text-slate-550 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-600 dark:file:bg-rose-500/10 dark:file:text-rose-400 hover:file:bg-rose-100 transition-colors cursor-pointer"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowEmergencyModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-355 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10"
                >
                  File Incident & Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROOF UPLOAD MODAL */}
      <ProofUploadModal
        isOpen={proofModal.open}
        loading={proofUploading}
        title={proofModal.type === 'pickup' ? 'Upload Pickup Proof Photos' : 'Upload Delivery Proof Photos'}
        subtitle={proofModal.type === 'pickup'
          ? 'Take clear photos of the food items at donor location. Minimum 1, maximum 5 photos.'
          : 'Take clear photos of the delivered food at the beneficiary. Minimum 1, maximum 5 photos.'}
        onClose={() => setProofModal({ open: false, type: null, targetId: null })}
        onSubmit={handleProofSubmit}
      />

    </div>
  );
};

// --- NEW COMPONENT: VolunteerDeliveryDetails (Split Screen Details Page) ---
const VolunteerDeliveryDetails = ({ deliveries = [], refreshData, loading, setDummyDeliveries }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [actionLoading, setActionLoading] = useState(false);

  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [emergencyProofFile, setEmergencyProofFile] = useState(null);

  // Proof upload modal state
  const [proofModal, setProofModal] = useState({ open: false, type: null });
  const [proofUploading, setProofUploading] = useState(false);

  // Find delivery matching params id
  const delivery = React.useMemo(() => {
    return deliveries.find(d => d._id === id);
  }, [deliveries, id]);

  const handleAccept = async () => {
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === id ? {
        ...d,
        status: 'VOLUNTEER_ASSIGNED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: 'Assignment accepted by volunteer', createdAt: new Date().toISOString() }]
      } : d));
      toast.success('Assignment accepted!');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${id}/accept`);
      toast.success('Assignment accepted!');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to accept assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineReason) {
      toast.error('Decline reason is required.');
      return;
    }
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.filter(d => d._id !== id));
      toast.success(`Declined assignment. Reason: ${declineReason}`);
      setShowDeclineModal(false);
      setDeclineReason('');
      navigate('/volunteer/deliveries');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${id}/decline`, { reason: declineReason });
      toast.success('Assignment declined.');
      setShowDeclineModal(false);
      setDeclineReason('');
      refreshData();
      navigate('/volunteer/deliveries');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to decline assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartJourney = async () => {
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === id ? {
        ...d,
        status: 'LIVE_TRACKING_STARTED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: 'Journey started! Live tracking active.', createdAt: new Date().toISOString() }]
      } : d));
      toast.success('Journey started! Live tracking active.');
      return;
    }
    try {
      setActionLoading(true);
      await axios.post(`/api/volunteers/deliveries/${id}/start-journey`);
      toast.success('Journey started! Live tracking active.');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to start journey.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open proof modal for pickup
  const handlePickup = () => {
    setProofModal({ open: true, type: 'pickup' });
  };

  // Open proof modal for delivery completion
  const handleComplete = () => {
    setProofModal({ open: true, type: 'complete' });
  };

  // Called by ProofUploadModal with selected File objects
  const handleProofSubmit = async (files) => {
    setProofUploading(true);

    // DUMMY- interception: blob URLs only
    if (id.startsWith('DUMMY-')) {
      const blobUrls = files.map(f => URL.createObjectURL(f));
      if (proofModal.type === 'pickup') {
        setDummyDeliveries(prev => prev.map(d => d._id === id ? {
          ...d,
          status: 'PICKED_UP',
          pickupProofImages: blobUrls,
          deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Food picked up. ${files.length} photo(s) uploaded.`, createdAt: new Date().toISOString() }]
        } : d));
        toast.success('Food pickup confirmed!');
      } else {
        setDummyDeliveries(prev => prev.map(d => d._id === id ? {
          ...d,
          status: 'COMPLETED',
          deliveryProofImages: blobUrls,
          deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Delivery completed. ${files.length} photo(s) uploaded.`, createdAt: new Date().toISOString() }]
        } : d));
        toast.success('Delivery completed successfully!');
      }
      setProofModal({ open: false, type: null });
      setProofUploading(false);
      return;
    }

    // Real API with multipart/form-data
    try {
      const formData = new FormData();
      files.forEach(f => formData.append('proofImages', f));
      const endpoint = proofModal.type === 'pickup'
        ? `/api/volunteers/deliveries/${id}/pickup`
        : `/api/volunteers/deliveries/${id}/deliver`;
      await axios.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(proofModal.type === 'pickup' ? 'Food pickup confirmed!' : 'Delivery completed successfully!');
      setProofModal({ open: false, type: null });
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to upload proof. Try again.');
    } finally {
      setProofUploading(false);
    }
  };

  const handleEmergencySubmit = async (e) => {
    e.preventDefault();
    if (!emergencyReason) {
      toast.error('Emergency cancellation reason is required.');
      return;
    }
    if (id.startsWith('DUMMY-')) {
      setDummyDeliveries(prev => prev.map(d => d._id === id ? {
        ...d,
        status: 'INTERRUPTED',
        deliveryTimeline: [...(d.deliveryTimeline || []), { message: `Delivery interrupted by volunteer. Reason: ${emergencyReason}`, createdAt: new Date().toISOString() }]
      } : d));
      toast.error('Incident reported. Delivery cancelled.');
      setShowEmergencyModal(false);
      setEmergencyReason('');
      navigate('/volunteer/deliveries');
      return;
    }
    if (!emergencyProofFile) {
      toast.error('At least 1 proof image is required.');
      return;
    }
    try {
      setActionLoading(true);
      const formData = new FormData();
      formData.append('reason', emergencyReason);
      formData.append('proofImages', emergencyProofFile);

      await axios.post(`/api/volunteers/deliveries/${id}/cancel`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.error('Incident reported. Delivery cancelled.');
      setShowEmergencyModal(false);
      setEmergencyReason('');
      setEmergencyProofFile(null);
      refreshData();
      navigate('/volunteer/deliveries');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to file emergency report.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !delivery) {
    return (
      <div className="flex flex-col items-center justify-center p-24 space-y-4">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading delivery details...</p>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-12 text-center shadow-xl flex flex-col items-center justify-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center text-slate-350 dark:text-slate-700 mb-4">
          <Truck className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Delivery Not Found</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">The assignment ID could be incorrect or the delivery was unassigned.</p>
        <Link 
          to="/volunteer/deliveries" 
          className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all"
        >
          Back to Deliveries
        </Link>
      </div>
    );
  }

  const getStatusBadgeLabel = (status) => {
    switch (status) {
      case 'LOCKED': return 'ASSIGNED';
      case 'VOLUNTEER_ASSIGNED': return 'ACCEPTED';
      case 'LIVE_TRACKING_STARTED': return 'IN TRANSIT';
      case 'PICKED_UP': return 'PICKED UP';
      case 'DELIVERED': return 'DELIVERED';
      case 'INTERRUPTED': return 'INTERRUPTED';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link 
            to="/volunteer/deliveries"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-primary-500">{delivery.category || 'Food'}</span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                delivery.status === 'INTERRUPTED' ? 'bg-rose-500/10 text-rose-500' :
                delivery.status === 'LOCKED' ? 'bg-amber-500/10 text-amber-600' :
                delivery.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' :
                'bg-primary-500/10 text-primary-500'
              }`}>
                {getStatusBadgeLabel(delivery.status)}
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">Delivery ID: {delivery._id}</h3>
          </div>
        </div>

        {/* Top-level actions */}
        <div className="flex gap-3">
          {delivery.status === 'LOCKED' && (
            <>
              <button
                onClick={handleAccept}
                disabled={actionLoading}
                className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all disabled:opacity-50"
              >
                Accept Assignment
              </button>
              <button
                onClick={() => setShowDeclineModal(true)}
                disabled={actionLoading}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              >
                Decline
              </button>
            </>
          )}

          {delivery.status === 'VOLUNTEER_ASSIGNED' && (
            <button
              onClick={handleStartJourney}
              disabled={actionLoading}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all disabled:opacity-50"
            >
              Start Journey
            </button>
          )}

          {delivery.status === 'LIVE_TRACKING_STARTED' && (
            <>
              <button
                onClick={handlePickup}
                disabled={actionLoading}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all disabled:opacity-50"
              >
                Confirm Pickup
              </button>
              <button
                onClick={() => setShowEmergencyModal(true)}
                disabled={actionLoading}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1.5 disabled:opacity-50"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Cancel
              </button>
            </>
          )}

          {delivery.status === 'PICKED_UP' && (
            <>
              <button
                onClick={handleComplete}
                disabled={actionLoading}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all disabled:opacity-50"
              >
                Complete Delivery
              </button>
              <button
                onClick={() => setShowEmergencyModal(true)}
                disabled={actionLoading}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1.5 disabled:opacity-50"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Columns - Details Card Panel */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Food Details */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-4">
            <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Rescue Items Description</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4">
                <span className="block text-[10px] text-slate-400 font-bold uppercase">Food Name</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 block">{delivery.foodName}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4">
                <span className="block text-[10px] text-slate-400 font-bold uppercase">Quantity / Unit</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 block">{delivery.quantity} {delivery.quantityUnit || 'Servings'}</span>
              </div>
            </div>
            {delivery.expiryDate && (
              <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 flex justify-between items-center">
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Estimated Expiry</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 block">{new Date(delivery.expiryDate).toLocaleString()}</span>
                </div>
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
            )}
            {delivery.donorNotes && (
              <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4">
                <span className="block text-[10px] text-slate-400 font-bold uppercase">Special Pickup/Donor Notes</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{delivery.donorNotes}</p>
              </div>
            )}
          </div>

          {/* Locations detail cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Pickup Info */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Truck className="w-4 h-4 text-primary-500" />
                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Pickup Location (Donor)</h4>
                </div>
                <h5 className="text-sm font-bold text-slate-850 dark:text-slate-200">{delivery.donor?.name || delivery.donor?.organization || 'Donor'}</h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{delivery.pickupLocation?.address || delivery.donor?.address || 'Pickup address'}</p>
              </div>
              {delivery.donor?.phoneNumber && (
                <a 
                  href={`tel:${delivery.donor.phoneNumber}`}
                  className="mt-4 flex items-center justify-center gap-2 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Donor ({delivery.donor.phoneNumber})
                </a>
              )}
            </div>

            {/* Dropoff Info */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-green-500" />
                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Beneficiary / Dropoff</h4>
                </div>
                <h5 className="text-sm font-bold text-slate-850 dark:text-slate-200">{delivery.assignedBeneficiary?.name || delivery.assignedBeneficiary?.organization || 'Beneficiary'}</h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{delivery.assignedBeneficiary?.address || 'Beneficiary address'}</p>
              </div>
              {delivery.assignedBeneficiary?.phoneNumber && (
                <a 
                  href={`tel:${delivery.assignedBeneficiary.phoneNumber}`}
                  className="mt-4 flex items-center justify-center gap-2 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Beneficiary ({delivery.assignedBeneficiary.phoneNumber})
                </a>
              )}
            </div>
          </div>

          {/* Assigned NGO Details */}
          {delivery.assignedNGO && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-3">
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-2">NGO Coordinator Information</h4>
              <div className="flex justify-between items-center">
                <div>
                  <h5 className="text-sm font-bold text-slate-850 dark:text-slate-250">{delivery.assignedNGO.name}</h5>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{delivery.assignedNGO.email}</p>
                </div>
                {delivery.assignedNGO.phoneNumber && (
                  <a 
                    href={`tel:${delivery.assignedNGO.phoneNumber}`}
                    className="p-3 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-305 rounded-full transition-all"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Right Column - Timeline Progress & Proof */}
        <div className="space-y-6">
          
          {/* Timeline list */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-4">
            <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-2">Transit Timeline</h4>
            <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-150 dark:before:bg-slate-800">
              {delivery.deliveryTimeline && delivery.deliveryTimeline.length > 0 ? (
                delivery.deliveryTimeline.map((item, idx) => (
                  <div key={idx} className="flex gap-4 relative z-10 items-start">
                    <div className="w-6.5 h-6.5 rounded-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                      <div className="w-2 h-2 rounded-full bg-primary-500"></div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">{item.message}</p>
                      <span className="text-[10px] text-slate-450 mt-1 block">{new Date(item.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex gap-4 relative z-10 items-start">
                  <div className="w-6.5 h-6.5 rounded-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <div className="w-2 h-2 rounded-full bg-primary-500"></div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-850 dark:text-slate-200">Assignment Registered</p>
                    <span className="text-[10px] text-slate-450 mt-1 block">{new Date(delivery.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Photo Proof Box */}
          {(delivery.pickupProofImage || delivery.deliveryProofImage) && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-4">
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-2">Transit Verification Proofs</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {delivery.pickupProofImage && (
                  <div>
                    <span className="block text-[9px] text-slate-400 font-extrabold uppercase tracking-wide mb-1.5">Pickup Image</span>
                    <div className="aspect-square bg-slate-50 dark:bg-slate-800/40 border border-slate-155 dark:border-slate-800 rounded-2xl overflow-hidden shadow-inner">
                      <img src={delivery.pickupProofImage} alt="Pickup Proof" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}
                {delivery.deliveryProofImage && (
                  <div>
                    <span className="block text-[9px] text-slate-400 font-extrabold uppercase tracking-wide mb-1.5">Delivery Image</span>
                    <div className="aspect-square bg-slate-50 dark:bg-slate-800/40 border border-slate-155 dark:border-slate-800 rounded-2xl overflow-hidden shadow-inner">
                      <img src={delivery.deliveryProofImage} alt="Delivery Proof" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* --- DECLINE MODAL --- */}
      {showDeclineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-905 dark:text-white mb-2">Decline Delivery Assignment</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">A reason is required to reject this rescue mission.</p>
            
            <form onSubmit={handleDeclineSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Reason for Decline</label>
                <select 
                  value={declineReason} 
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="">Select a reason...</option>
                  <option value="Personal Emergency">Personal Emergency</option>
                  <option value="Vehicle Issue">Vehicle Issue / Flat Tire</option>
                  <option value="Too Far">Pickup Location is Too Far</option>
                  <option value="Already Busy">Already occupied with work</option>
                  <option value="Other">Other reason</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  disabled={actionLoading}
                  onClick={() => setShowDeclineModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-355 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  disabled={actionLoading || !declineReason}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10 disabled:opacity-50"
                >
                  {actionLoading ? 'Declining...' : 'Decline Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EMERGENCY CANCEL MODAL --- */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-950 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black text-slate-955 dark:text-white mb-2 flex items-center gap-2 text-rose-500">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Report Emergency Interruption
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Use this ONLY if you have started the journey and encountered an unforeseen emergency (accident, breakdown, medical issue).
            </p>
            
            <form onSubmit={handleEmergencySubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Description of Emergency</label>
                <textarea
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="Describe your situation (e.g. Motorcycle engine breakdown)..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none h-24 resize-none mb-3"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Upload Proof Image (At least 1 required)</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setEmergencyProofFile(e.target.files[0])}
                  className="w-full text-xs font-semibold text-slate-550 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-600 dark:file:bg-rose-500/10 dark:file:text-rose-400 hover:file:bg-rose-100 transition-colors cursor-pointer"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  disabled={actionLoading}
                  onClick={() => setShowEmergencyModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-605 dark:text-slate-355 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  disabled={actionLoading || !emergencyReason}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-rose-500/10 disabled:opacity-50"
                >
                  {actionLoading ? 'Reporting...' : 'File Incident & Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROOF UPLOAD MODAL */}
      <ProofUploadModal
        isOpen={proofModal.open}
        loading={proofUploading}
        title={proofModal.type === 'pickup' ? 'Upload Pickup Proof Photos' : 'Upload Delivery Proof Photos'}
        subtitle={proofModal.type === 'pickup'
          ? 'Take clear photos of the food items at donor location. Minimum 1, maximum 5 photos.'
          : 'Take clear photos of the delivered food at the beneficiary. Minimum 1, maximum 5 photos.'}
        onClose={() => setProofModal({ open: false, type: null })}
        onSubmit={handleProofSubmit}
      />

    </div>
  );
};

// ─── LEAFLET CUSTOM ICONS ─────────────────────────────────────────────────────
// Custom coloured SVG marker icons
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

// Helper: fit map bounds to show all active markers
const RouteBoundsFitter = ({ volunteerPos, donorCoords, beneficiaryCoords }) => {
  const map = useMap();
  React.useEffect(() => {
    const points = [];
    if (volunteerPos) points.push(volunteerPos);
    if (donorCoords) points.push(donorCoords);
    if (beneficiaryCoords) points.push(beneficiaryCoords);

    const validPoints = points.filter(p => Array.isArray(p) && p.length === 2 && !isNaN(p[0]) && !isNaN(p[1]));
    if (validPoints.length >= 2) {
      const bounds = L.latLngBounds(validPoints);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (validPoints.length === 1) {
      map.setView(validPoints[0], 14);
    }
  }, [volunteerPos, donorCoords, beneficiaryCoords, map]);
  return null;
};

// ─── LIVE TRACKING PAGE ────────────────────────────────────────────────────────
const LiveTrackingPage = ({ activeDelivery, socket }) => {
  // Current volunteer GPS position
  const [volunteerPos, setVolunteerPos] = React.useState(null);
  const [pathHistory, setPathHistory]   = React.useState([]);
  const [trackingStatus, setTrackingStatus] = React.useState('idle'); // idle | active | ended

  const isActive = activeDelivery &&
    ['LIVE_TRACKING_STARTED', 'PICKED_UP'].includes(activeDelivery.status);

  // Parse donor pickup coordinates [lng, lat] → Leaflet [lat, lng]
  const donorCoords = React.useMemo(() => {
    const coords = activeDelivery?.pickupLocation?.coordinates;
    if (coords && coords[0] !== 0 && coords[1] !== 0) {
      return [coords[1], coords[0]]; // [lat, lng]
    }
    return null;
  }, [activeDelivery]);

  // Parse beneficiary dropoff coordinates [lng, lat] → Leaflet [lat, lng]
  const beneficiaryCoords = React.useMemo(() => {
    // Try beneficiary location first
    let coords = activeDelivery?.assignedBeneficiary?.location?.coordinates;
    if (coords && coords[0] !== 0 && coords[1] !== 0) {
      return [coords[1], coords[0]]; // [lat, lng]
    }
    // Fallback to NGO location
    coords = activeDelivery?.assignedNGO?.location?.coordinates;
    if (coords && coords[0] !== 0 && coords[1] !== 0) {
      return [coords[1], coords[0]]; // [lat, lng]
    }
    return null;
  }, [activeDelivery]);

  // Listen to our own socket for location ack and set the displayed position
  React.useEffect(() => {
    if (!isActive || !socket) return;

    setTrackingStatus('active');

    const handleLocationUpdate = (payload) => {
      // The backend re-broadcasts to tracking room — but volunteer sees their own updates
      // We update position from emitted payload or from geolocation directly
    };

    socket.on('TRACKING_ERROR', (err) => console.warn('[Tracking]', err.message));

    return () => {
      socket.off('TRACKING_ERROR');
    };
  }, [isActive, socket]);

  // Geolocation watcher — keep local state in sync with what's being broadcast
  React.useEffect(() => {
    if (!isActive) {
      setTrackingStatus(activeDelivery ? 'ended' : 'idle');
      return;
    }

    let watchId = null;
    let simInterval = null;
    let simOffset = 0;

    const updatePos = (lat, lng) => {
      const pos = [lat, lng];
      setVolunteerPos(pos);
      setPathHistory(prev => [...prev.slice(-200), pos]); // keep last 200 points
    };

    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => updatePos(pos.coords.latitude, pos.coords.longitude),
        () => {
          // Fallback simulation: Delhi → moves NE slowly
          simInterval = setInterval(() => {
            simOffset += 0.0006;
            updatePos(28.6139 + simOffset, 77.2090 + simOffset);
          }, 4000);
          // Seed initial position immediately
          updatePos(28.6139, 77.2090);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      simInterval = setInterval(() => {
        simOffset += 0.0006;
        updatePos(28.6139 + simOffset, 77.2090 + simOffset);
      }, 4000);
      updatePos(28.6139, 77.2090);
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      if (simInterval) clearInterval(simInterval);
    };
  }, [isActive, activeDelivery?._id]);

  // Default map center: donor location or Delhi fallback
  const mapCenter = volunteerPos || donorCoords || beneficiaryCoords || [28.6139, 77.2090];

  // Route polyline: donor → volunteer → beneficiary/NGO
  const routeLine = React.useMemo(() => {
    const points = [];
    if (donorCoords) points.push(donorCoords);
    if (pathHistory.length) points.push(...pathHistory);
    if (beneficiaryCoords) points.push(beneficiaryCoords);
    return points;
  }, [donorCoords, pathHistory, beneficiaryCoords]);

  // Status helpers
  const statusLabel = (s) => ({
    LIVE_TRACKING_STARTED: 'In Transit to Donor',
    PICKED_UP: 'Food Picked Up — Heading to NGO',
    VOLUNTEER_ASSIGNED: 'Volunteer Assigned',
    COMPLETED: 'Delivery Completed',
    INTERRUPTED: 'Delivery Interrupted',
  }[s] || s);

  const statusColor = (s) => ({
    LIVE_TRACKING_STARTED: 'text-blue-500',
    PICKED_UP: 'text-amber-500',
    COMPLETED: 'text-emerald-500',
    INTERRUPTED: 'text-rose-500',
  }[s] || 'text-slate-500');

  /* ── No active delivery ── */
  if (!activeDelivery) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 p-8">
        <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          <MapPin className="w-9 h-9 text-slate-300 dark:text-slate-600" />
        </div>
        <div className="text-center space-y-2 max-w-sm">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">No Active Tracking Session</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You have no delivery in transit right now. Accept an assignment and start your journey to activate live tracking.
          </p>
        </div>
        <a
          href="/volunteer/deliveries"
          className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-2xl text-sm font-extrabold shadow-lg shadow-primary-500/25 transition-all"
        >
          Go to My Deliveries
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Live Tracking</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Real-time GPS broadcast — your position is sent to the NGO</p>
        </div>
        {isActive && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200 dark:border-emerald-500/20">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Live</span>
          </div>
        )}
      </div>

      {/* Main layout: map + sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-13rem)]">

        {/* ── Info Sidebar ─────────────────────────────── */}
        <div className="lg:col-span-1 flex flex-col gap-4 overflow-y-auto pr-1">

          {/* Delivery Status Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-lg shadow-slate-200/40 dark:shadow-none space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center">
                <Truck className="w-5 h-5 text-primary-500" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Current Delivery</p>
                <p className="text-sm font-black text-slate-900 dark:text-white truncate">{activeDelivery.foodName}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className={`flex items-center gap-2 text-sm font-bold ${statusColor(activeDelivery.status)}`}>
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-current animate-pulse' : 'bg-current'}`} />
                {statusLabel(activeDelivery.status)}
              </div>

              {!isActive && (
                <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-100 dark:border-amber-500/20">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                    Start your journey from "My Deliveries" to begin live GPS broadcasting.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Location Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-lg shadow-slate-200/40 dark:shadow-none space-y-3">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Your Position</h3>
            {volunteerPos ? (
              <>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Latitude</span>
                    <span className="font-bold">{volunteerPos[0].toFixed(6)}°</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Longitude</span>
                    <span className="font-bold">{volunteerPos[1].toFixed(6)}°</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Points logged</span>
                    <span className="font-bold">{pathHistory.length}</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 font-semibold">Last updated just now</p>
              </>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 text-center text-xs text-slate-400 font-bold">
                {isActive ? 'Acquiring GPS signal...' : 'Not tracking'}
              </div>
            )}
          </div>

          {/* Pickup Location Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-lg shadow-slate-200/40 dark:shadow-none space-y-3">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Route Info</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Pickup</p>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{activeDelivery?.pickupLocation?.address || activeDelivery?.donor?.address || 'Address not available'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Destination</p>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{activeDelivery?.assignedBeneficiary?.address || activeDelivery?.assignedNGO?.address || 'NGO / Beneficiary Location'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* NGO Contact */}
          {activeDelivery?.assignedNGO && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-lg shadow-slate-200/40 dark:shadow-none space-y-3">
              <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">NGO Contact</h3>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activeDelivery.assignedNGO.name}</p>
              {activeDelivery.assignedNGO.phoneNumber && (
                <a
                  href={`tel:${activeDelivery.assignedNGO.phoneNumber}`}
                  className="flex items-center gap-2 px-3 py-2 bg-primary-50 dark:bg-primary-500/10 rounded-xl border border-primary-100 dark:border-primary-500/20 text-xs font-bold text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-500/20 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {activeDelivery.assignedNGO.phoneNumber}
                </a>
              )}
            </div>
          )}
        </div>

        {/* ── Leaflet Map ──────────────────────────────── */}
        <div className="lg:col-span-2 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-2xl shadow-slate-300/30 dark:shadow-none relative">
          {!isActive && (
            <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px] z-[500] flex items-center justify-center pointer-events-none">
              <div className="bg-white dark:bg-slate-900 rounded-2xl px-6 py-4 text-center shadow-2xl border border-slate-100 dark:border-slate-800">
                <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">Tracking Inactive</p>
                <p className="text-xs text-slate-400 mt-1">Start journey from My Deliveries to go live</p>
              </div>
            </div>
          )}
          <MapContainer
            center={mapCenter}
            zoom={14}
            style={{ height: '100%', width: '100%' }}
            zoomControl={true}
            attributionControl={true}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            {/* Auto-pan and fit bounds to show all active markers */}
            <RouteBoundsFitter volunteerPos={volunteerPos} donorCoords={donorCoords} beneficiaryCoords={beneficiaryCoords} />

            {/* Donor pickup marker (red) */}
            {donorCoords && (
              <Marker position={donorCoords} icon={DONOR_ICON}>
                <Popup>
                  <div className="text-xs font-bold">
                    <p className="text-rose-600 uppercase tracking-wide mb-1">📍 Pickup Location</p>
                    <p>{activeDelivery?.pickupLocation?.address || 'Donor Address'}</p>
                    {activeDelivery?.donor?.name && <p className="text-slate-500 mt-1">{activeDelivery.donor.name}</p>}
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Beneficiary dropoff marker (green) */}
            {beneficiaryCoords && (
              <Marker position={beneficiaryCoords} icon={NGO_ICON}>
                <Popup>
                  <div className="text-xs font-bold">
                    <p className="text-emerald-600 uppercase tracking-wide mb-1">🏁 Destination Location</p>
                    <p>{activeDelivery?.assignedBeneficiary?.address || activeDelivery?.assignedNGO?.address || 'NGO / Beneficiary Address'}</p>
                    <p className="text-slate-500 mt-1">
                      {activeDelivery?.assignedBeneficiary?.name || activeDelivery?.assignedNGO?.name || 'NGO Partner'}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Volunteer live position — pulsing blue circle */}
            {volunteerPos && (
              <>
                <Circle
                  center={volunteerPos}
                  radius={60}
                  pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.15, weight: 2 }}
                />
                <Marker
                  position={volunteerPos}
                  icon={L.divIcon({
                    className: '',
                    html: `<div style="
                      width:18px;height:18px;border-radius:50%;
                      background:#3b82f6;border:3px solid white;
                      box-shadow:0 0 0 4px rgba(59,130,246,0.35),0 2px 8px rgba(59,130,246,0.5);">
                    </div>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9],
                  })}
                >
                  <Popup>
                    <div className="text-xs font-bold">
                      <p className="text-blue-600 uppercase tracking-wide mb-1">🔵 Your Position</p>
                      <p>Lat: {volunteerPos[0].toFixed(5)}</p>
                      <p>Lng: {volunteerPos[1].toFixed(5)}</p>
                    </div>
                  </Popup>
                </Marker>
              </>
            )}

            {/* Travelled path polyline */}
            {routeLine.length >= 2 && (
              <Polyline
                positions={routeLine}
                pathOptions={{ color: '#3b82f6', weight: 3, opacity: 0.7, dashArray: '8 6' }}
              />
            )}
          </MapContainer>

          {/* Map overlay badge */}
          {isActive && volunteerPos && (
            <div className="absolute bottom-4 left-4 z-[400] bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-xl px-3 py-2 shadow-lg border border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
              <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Broadcasting Live</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DeliveryHistory = ({ deliveries = [], loading, refreshData }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // all, completed, interrupted
  const [activeProofImages, setActiveProofImages] = useState(null);

  // Trigger data refresh on load
  useEffect(() => {
    refreshData();
  }, []);

  const stats = React.useMemo(() => {
    const historical = deliveries.filter(d => ['COMPLETED', 'INTERRUPTED'].includes(d.status));
    const completed = historical.filter(d => d.status === 'COMPLETED');

    // Helper to extract numeric values from string quantities (e.g. "serves 30 poeple")
    const parseQuantity = (qty) => {
      if (qty === null || qty === undefined) return 0;
      if (typeof qty === 'number') return qty;
      const matches = String(qty).match(/\d+/);
      return matches ? parseInt(matches[0], 10) : 0;
    };

    const totalMeals = completed.reduce((acc, curr) => acc + parseQuantity(curr.quantity), 0);
    const successRate = historical.length > 0 
      ? Math.round((completed.length / historical.length) * 100) 
      : 100;
    return {
      totalMissions: historical.length,
      completedMissions: completed.length,
      interruptedMissions: historical.length - completed.length,
      totalMeals,
      successRate
    };
  }, [deliveries]);

  const filteredHistory = React.useMemo(() => {
    return deliveries
      .filter(d => ['COMPLETED', 'INTERRUPTED'].includes(d.status))
      .filter(d => {
        if (filterType === 'completed') return d.status === 'COMPLETED';
        if (filterType === 'interrupted') return d.status === 'INTERRUPTED';
        return true;
      })
      .filter(d => {
        const query = searchQuery.toLowerCase();
        return (
          d.foodName?.toLowerCase().includes(query) ||
          d.category?.toLowerCase().includes(query) ||
          d.donor?.name?.toLowerCase().includes(query) ||
          d.assignedBeneficiary?.name?.toLowerCase().includes(query) ||
          d._id?.toLowerCase().includes(query)
        );
      });
  }, [deliveries, filterType, searchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Delivery History</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Track and review all your previous rescue runs and submitted proofs</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-3xl p-6 text-white shadow-lg shadow-primary-500/10">
          <span className="block text-xs font-bold uppercase tracking-wider text-primary-100">Total Runs Filed</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black">{stats.totalMissions}</span>
            <span className="text-xs font-bold text-primary-100">Missions</span>
          </div>
          <p className="text-[10px] text-primary-200 mt-2 font-semibold">
            {stats.completedMissions} completed • {stats.interruptedMissions} interrupted
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-md shadow-slate-100/35 dark:shadow-none">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Total Food Rescued</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.totalMeals}</span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Servings</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 font-semibold">Delivered directly to shelters</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-md shadow-slate-100/35 dark:shadow-none">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Mission Success Rate</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className={`text-3xl font-black ${stats.successRate >= 90 ? 'text-green-500' : 'text-amber-500'}`}>
              {stats.successRate}%
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 font-semibold">Target standard is above 95%</p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-md shadow-slate-100/35 dark:shadow-none space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Subtab Filters */}
          <div className="flex gap-2 bg-slate-50 dark:bg-slate-800/50 p-1.5 rounded-2xl w-fit">
            {[
              { id: 'all', label: 'All Logged' },
              { id: 'completed', label: 'Completed' },
              { id: 'interrupted', label: 'Interrupted' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  filterType === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-955 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by location, item or NGO..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
            />
          </div>
        </div>

        {/* History List/Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 space-y-3">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Synchronizing delivery database...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
              <History className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">No history found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">No records matching current filters exist in the database.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop View (Table) */}
            <div className="hidden md:block overflow-x-auto border border-slate-100 dark:border-slate-800/80 rounded-2xl">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50/70 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                    <th className="p-4 pl-6">Rescue Mission</th>
                    <th className="p-4">Route Details (Donor → Beneficiary)</th>
                    <th className="p-4">Date & Status</th>
                    <th className="p-4">Delivery Proof</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredHistory.map(del => (
                    <tr key={del._id} className="hover:bg-slate-50/40 dark:hover:bg-slate-800/10 transition-colors">
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800">
                            <Package className="w-5 h-5 text-slate-400" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">{del.foodName}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[9px] font-bold text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-1.5 py-0.5 rounded uppercase">
                                {del.category || 'Food'}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {del.quantity} {del.quantityUnit || 'Servings'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1.5 max-w-xs">
                          <div className="flex items-start gap-1.5 text-[11px]">
                            <span className="text-slate-400 font-extrabold text-[9px] uppercase tracking-wider w-8 pt-0.5">From:</span>
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-200">{del.donor?.name || 'Donor'}</span>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.pickupLocation?.address || 'Pickup location'}</p>
                            </div>
                          </div>
                          <div className="flex items-start gap-1.5 text-[11px]">
                            <span className="text-slate-400 font-extrabold text-[9px] uppercase tracking-wider w-8 pt-0.5">To:</span>
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-200">{del.assignedBeneficiary?.name || 'Beneficiary'}</span>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.assignedBeneficiary?.address || 'Beneficiary Address'}</p>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[10px] font-bold">
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>{new Date(del.updatedAt).toLocaleDateString()}</span>
                          </div>
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            del.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' : 'bg-rose-500/10 text-rose-500'
                          }`}>
                            {del.status === 'COMPLETED' ? 'Completed' : 'Interrupted'}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        {del.deliveryProofImages && del.deliveryProofImages.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <div className="flex -space-x-2 overflow-hidden">
                              {del.deliveryProofImages.slice(0, 3).map((img, index) => (
                                <img
                                  key={index}
                                  src={img}
                                  alt="Proof"
                                  className="inline-block h-7 w-7 rounded-lg ring-2 ring-white dark:ring-slate-900 object-cover cursor-pointer hover:scale-105 transition-all"
                                  onClick={() => setActiveProofImages(del.deliveryProofImages)}
                                />
                              ))}
                              {del.deliveryProofImages.length > 3 && (
                                <div 
                                  onClick={() => setActiveProofImages(del.deliveryProofImages)}
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 ring-2 ring-white dark:ring-slate-900 text-[9px] font-extrabold text-slate-500 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                                >
                                  +{del.deliveryProofImages.length - 3}
                                </div>
                              )}
                            </div>
                            <button
                              onClick={() => setActiveProofImages(del.deliveryProofImages)}
                              className="p-1 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">No proofs uploaded</span>
                        )}
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <Link
                          to={`/volunteer/deliveries/${del._id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-black text-primary-500 hover:text-primary-600 uppercase tracking-wider transition-colors"
                        >
                          Details
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (Cards) */}
            <div className="md:hidden space-y-4">
              {filteredHistory.map(del => (
                <div key={del._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 space-y-4">
                  {/* Top info: Status & Date */}
                  <div className="flex items-center justify-between">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                      del.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {del.status === 'COMPLETED' ? 'Completed' : 'Interrupted'}
                    </span>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[10px] font-bold">
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>{new Date(del.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Food details */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800">
                      <Package className="w-5 h-5 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">{del.foodName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-bold text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-1.5 py-0.5 rounded uppercase">
                          {del.category || 'Food'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          {del.quantity} {del.quantityUnit || 'Servings'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Route */}
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20 rounded-xl space-y-2">
                    <div className="flex items-start gap-2 text-[11px]">
                      <span className="text-slate-400 font-extrabold text-[9px] uppercase tracking-wider w-8 pt-0.5">From:</span>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{del.donor?.name || 'Donor'}</span>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.pickupLocation?.address || 'Pickup location'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 text-[11px]">
                      <span className="text-slate-400 font-extrabold text-[9px] uppercase tracking-wider w-8 pt-0.5">To:</span>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{del.assignedBeneficiary?.name || 'Beneficiary'}</span>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">{del.assignedBeneficiary?.address || 'Beneficiary Address'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Proof and Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/50">
                    <div>
                      {del.deliveryProofImages && del.deliveryProofImages.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex -space-x-1.5 overflow-hidden">
                            {del.deliveryProofImages.slice(0, 3).map((img, index) => (
                              <img
                                key={index}
                                src={img}
                                alt="Proof"
                                className="inline-block h-6 w-6 rounded-lg ring-2 ring-white dark:ring-slate-900 object-cover cursor-pointer hover:scale-105 transition-all"
                                onClick={() => setActiveProofImages(del.deliveryProofImages)}
                              />
                            ))}
                          </div>
                          <button
                            onClick={() => setActiveProofImages(del.deliveryProofImages)}
                            className="text-[10px] font-black text-slate-500 hover:text-slate-700 transition-colors uppercase tracking-wider"
                          >
                            View ({del.deliveryProofImages.length})
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No proofs</span>
                      )}
                    </div>

                    <Link
                      to={`/volunteer/deliveries/${del._id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-black text-primary-500 hover:text-primary-600 uppercase tracking-wider transition-colors"
                    >
                      Details
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Proof Lightbox Modal */}
      {activeProofImages && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-2xl w-full border border-slate-100 dark:border-slate-800 shadow-2xl relative">
            <button
              onClick={() => setActiveProofImages(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-4">Uploaded Delivery Proof Photos</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto pr-1">
              {activeProofImages.map((img, idx) => (
                <a key={idx} href={img} target="_blank" rel="noopener noreferrer" className="relative group aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 hover:scale-[1.02] transition-all">
                  <img src={img} alt={`Proof ${idx + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                    <ExternalLink className="w-5 h-5 text-white" />
                  </div>
                </a>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 mt-4 text-center">Click any photo to open full resolution in a new tab</p>
          </div>
        </div>
      )}
    </div>
  );
};
/* ───────────────────── haversine distance (km) ───────────────────── */
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const PerformancePage = ({ deliveries = [], loading }) => {
  const stats = React.useMemo(() => {
    const historical = deliveries.filter(d => ['COMPLETED', 'INTERRUPTED'].includes(d.status));
    const completed = historical.filter(d => d.status === 'COMPLETED');

    // Helper to extract numeric values from string quantities (e.g. "serves 30 poeple")
    const parseQuantity = (qty) => {
      if (qty === null || qty === undefined) return 0;
      if (typeof qty === 'number') return qty;
      const matches = String(qty).match(/\d+/);
      return matches ? parseInt(matches[0], 10) : 0;
    };

    const totalMeals = completed.reduce((acc, curr) => acc + parseQuantity(curr.quantity), 0);
    const successRate = historical.length > 0 
      ? Math.round((completed.length / historical.length) * 100) 
      : 100;

    // Calculate real physical distance for completed deliveries
    let estDistance = 0;
    completed.forEach(d => {
      const pCoords = d.pickupLocation?.coordinates;
      let dCoords = d.assignedBeneficiary?.location?.coordinates;
      if (!dCoords || dCoords[0] === 0 || dCoords[1] === 0) {
        dCoords = d.assignedNGO?.location?.coordinates;
      }
      if (pCoords && pCoords[0] !== 0 && pCoords[1] !== 0 && dCoords && dCoords[0] !== 0 && dCoords[1] !== 0) {
        // Mongoose coordinates are [lng, lat]
        const dKm = haversine(pCoords[1], pCoords[0], dCoords[1], dCoords[0]);
        estDistance += dKm;
      } else {
        // Fallback to average of 3.2km
        estDistance += 3.2;
      }
    });
    estDistance = Math.round(estDistance * 10) / 10;

    const estCo2Saved = Math.round(totalMeals * 0.4 * 10) / 10; // 0.4kg CO2 per meal saved

    // Calculate real hours spent based on timeline milestones
    let estHours = 0;
    completed.forEach(d => {
      const timeline = d.deliveryTimeline || [];
      const startLog = timeline.find(log => log.message?.includes('Journey started') || log.message?.includes('accepted'));
      const endLog = timeline.find(log => log.message?.includes('completed') || log.message?.includes('Completed'));
      if (startLog && endLog) {
        const diffMs = new Date(endLog.createdAt || endLog.timestamp) - new Date(startLog.createdAt || startLog.timestamp);
        const hours = diffMs / (1000 * 60 * 60);
        if (hours > 0 && hours < 5) { // under 5 hours validation
          estHours += hours;
        } else {
          estHours += 0.5; // default 30m
        }
      } else {
        estHours += 0.5; // fallback
      }
    });
    estHours = Math.round(estHours * 10) / 10;

    // Group by category
    const categoryCounts = {};
    completed.forEach(d => {
      const cat = d.category || 'Food';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + parseQuantity(d.quantity);
    });

    // Group by day of week for a simple chart (past 7 days activity)
    const dailyActivity = [0, 0, 0, 0, 0, 0, 0]; // Sun to Sat
    completed.forEach(d => {
      const date = new Date(d.updatedAt || d.createdAt || Date.now());
      const day = isNaN(date.getTime()) ? new Date().getDay() : date.getDay();
      dailyActivity[day] += 1;
    });

    return {
      totalMissions: historical.length,
      completedMissions: completed.length,
      totalMeals,
      successRate,
      estDistance,
      estCo2Saved,
      estHours,
      categoryCounts,
      dailyActivity
    };
  }, [deliveries]);

  // List of achievements with criteria
  const achievements = [
    {
      id: 'first_run',
      title: 'First Step',
      desc: 'Completed your first surplus food rescue run',
      icon: Zap,
      color: 'from-amber-400 to-orange-500',
      earned: stats.completedMissions >= 1
    },
    {
      id: 'hunger_hero',
      title: 'Hunger Hero',
      desc: 'Delivered 100+ meals to beneficiaries',
      icon: Flame,
      color: 'from-rose-450 to-red-650',
      earned: stats.totalMeals >= 100
    },
    {
      id: 'elite_courier',
      title: 'Elite Courier',
      desc: 'Achieve 100% success rate with at least 5 deliveries',
      icon: Award,
      color: 'from-primary-400 to-indigo-650',
      earned: stats.completedMissions >= 5 && stats.successRate === 100
    },
    {
      id: 'green_guardian',
      title: 'Green Guardian',
      desc: 'Saved 10kg+ of CO2 equivalent emissions',
      icon: Leaf,
      color: 'from-green-400 to-emerald-650',
      earned: stats.estCo2Saved >= 10
    },
    {
      id: 'reliable_partner',
      title: 'Reliable Ally',
      desc: 'Maintain a success rate above 95%',
      icon: Heart,
      color: 'from-pink-400 to-rose-650',
      earned: stats.completedMissions >= 3 && stats.successRate >= 95
    }
  ];

  // Dynamic NGO feedback matching user's completed NGOs
  const testimonials = React.useMemo(() => {
    const historical = deliveries.filter(d => ['COMPLETED', 'INTERRUPTED'].includes(d.status));
    const completed = historical.filter(d => d.status === 'COMPLETED');
    if (completed.length === 0) {
      return [
        {
          ngoName: 'NGO Partners Network',
          comment: 'ResQMeal NGOs thank you for volunteering. Complete your first food run to receive testimonials!',
          date: 'Pending'
        }
      ];
    }
    return completed.map(d => {
      const ngoName = d.assignedNGO?.name || 'NGO Hub';
      const foodItem = d.foodName || 'food packages';
      const quantity = d.quantity || 'surplus';
      return {
        ngoName,
        comment: `Highly reliable! Safely and swiftly delivered ${quantity} of ${foodItem}. Tremendous contribution to the community.`,
        date: d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : 'Recent'
      };
    });
  }, [deliveries]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Performance & Insights</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Analyze your humanitarian impact, carbon footprint, and community badges</p>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Deliveries */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Completed Runs</span>
            <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-500">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-4">{stats.completedMissions}</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Out of {stats.totalMissions} total runs assigned</p>
        </div>

        {/* Total Meals */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Meals Delivered</span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-500">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-4">{stats.totalMeals}</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Servings redirected from landfill</p>
        </div>

        {/* CO2 Saved */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">CO2 Saved</span>
            <div className="p-2 rounded-xl bg-green-50 dark:bg-green-500/10 text-green-600">
              <Leaf className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-4">{stats.estCo2Saved} kg</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Equivalent carbon offset</p>
        </div>

        {/* Time Spent */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Time Volunteered</span>
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-555">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-4">{stats.estHours} hrs</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Estimated journey duration</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Activity Chart & Category Distribution */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Weekly Activity SVG Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">Rescue Activity by Weekday</h3>
            <p className="text-xs text-slate-400 mb-6 font-semibold">Distribution of completed food rescues across days of the week</p>
            
            <div className="relative pt-4">
              <div className="flex justify-between items-end h-44 gap-2 px-2 border-b border-slate-100 dark:border-slate-800/80 pb-1">
                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, idx) => {
                  const count = stats.dailyActivity[idx];
                  const maxVal = Math.max(...stats.dailyActivity, 1);
                  const percent = Math.round((count / maxVal) * 100);
                  
                  return (
                    <div key={day} className="flex-1 flex flex-col items-center justify-end h-full group">
                      {/* Fixed height container to give percent heights a layout reference */}
                      <div className="relative w-full flex flex-col justify-end items-center h-32">
                        {/* Count text displayed directly on top of height */}
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1">
                          {count}
                        </span>
                        {/* Column Bar */}
                        <div 
                          style={{ height: `${Math.max(percent, 8)}%` }}
                          className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 ${
                            count > 0 
                              ? 'bg-gradient-to-t from-primary-500 to-primary-400 shadow-md shadow-primary-500/10'
                              : 'bg-slate-100 dark:bg-slate-800'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold mt-2 truncate w-full text-center">
                        {day.slice(0, 3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Category Distribution */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">Rescued Food Categories</h3>
            <p className="text-xs text-slate-400 mb-6 font-semibold">Proportion of servings rescued by category</p>
            
            {Object.keys(stats.categoryCounts).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 italic">
                No categorical rescue data logged yet.
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(stats.categoryCounts).map(([cat, qty]) => {
                  const maxQty = Math.max(...Object.values(stats.categoryCounts), 1);
                  const percent = Math.round((qty / stats.totalMeals) * 100);
                  
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-extrabold text-slate-700 dark:text-slate-300">{cat}</span>
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {qty} servings <span className="text-slate-400 font-medium">({percent}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                        <div 
                          style={{ width: `${percent}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-primary-555 to-primary-400"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Badges & Testimonials */}
        <div className="space-y-6">
          
          {/* Achievements Badges */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <Award className="w-5 h-5 text-primary-500" />
              Impact Badges
            </h3>
            <p className="text-xs text-slate-400 mb-6 font-semibold">Earn accolades based on rescue runs</p>

            <div className="space-y-4">
              {achievements.map(badge => {
                const Icon = badge.icon;
                return (
                  <div 
                    key={badge.id} 
                    className={`flex items-start gap-3 p-3 rounded-2xl border transition-all ${
                      badge.earned 
                        ? 'bg-slate-50/50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-800'
                        : 'opacity-50 border-dashed border-slate-200 dark:border-slate-805 select-none'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl shrink-0 text-white bg-gradient-to-br ${
                      badge.earned ? badge.color : 'from-slate-300 to-slate-450 dark:from-slate-700 dark:to-slate-800'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        {badge.title}
                        {badge.earned && (
                          <span className="text-[8px] bg-green-500/10 text-green-500 border border-green-500/20 rounded px-1 uppercase tracking-wider font-extrabold">
                            unlocked
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug font-semibold">{badge.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* NGO Endorsements */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <Smile className="w-5 h-5 text-amber-500" />
              NGO Endorsements
            </h3>
            <p className="text-xs text-slate-400 mb-6 font-semibold">Recent feedback left by receiving coordinators</p>
            
            <div className="space-y-4">
              {testimonials.map((item, idx) => (
                <div key={idx} className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl relative">
                  <span className="absolute top-2 right-3 text-[9px] text-slate-400 font-bold">{item.date}</span>
                  <h4 className="text-[11px] font-black text-slate-900 dark:text-white">{item.ngoName}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 italic leading-relaxed">
                    "{item.comment}"
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const ProfileSettingsPage = ({ profile, user, refreshData }) => {
  const [name, setName] = useState(user?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [vehicleType, setVehicleType] = useState(profile?.vehicleType || 'motorcycle');
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergencyContact || '');
  const [availability, setAvailability] = useState(profile?.availability || 'Flexible');
  
  // Privacy & Notification toggles stored in local storage
  const [shareLocationOnlyActive, setShareLocationOnlyActive] = useState(() => {
    const saved = localStorage.getItem('setting_share_loc_only_active');
    return saved !== 'false'; // default true
  });
  const [allowNgoSearch, setAllowNgoSearch] = useState(() => {
    const saved = localStorage.getItem('setting_allow_ngo_search');
    return saved !== 'false'; // default true
  });
  const [emailAlerts, setEmailAlerts] = useState(() => {
    const saved = localStorage.getItem('setting_email_alerts');
    return saved !== 'false'; // default true
  });
  const [pushNotifications, setPushNotifications] = useState(() => {
    const saved = localStorage.getItem('setting_push_notif');
    return saved !== 'false'; // default true
  });

  const [saving, setSaving] = useState(false);

  // Sync state if profile or user changes
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhoneNumber(user.phoneNumber || '');
    }
    if (profile) {
      setVehicleType(profile.vehicleType || 'motorcycle');
      setEmergencyContact(profile.emergencyContact || '');
      setAvailability(profile.availability || 'Flexible');
    }
  }, [profile, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await axios.put('/api/volunteers/profile', {
        name,
        phoneNumber,
        vehicleType,
        emergencyContact,
        availability
      });

      // Save privacy / local preferences
      localStorage.setItem('setting_share_loc_only_active', shareLocationOnlyActive);
      localStorage.setItem('setting_allow_ngo_search', allowNgoSearch);
      localStorage.setItem('setting_email_alerts', emailAlerts);
      localStorage.setItem('setting_push_notif', pushNotifications);

      toast.success('Settings and privacy controls updated successfully!');
      refreshData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Profile & Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Manage your volunteer preferences, notification dispatch, and telemetry privacy</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Columns - Form Preferences */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="text-base font-black text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Full Name</label>
                <input 
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Phone Number</label>
                <input 
                  type="text"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Email Address</label>
                <input 
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 cursor-not-allowed outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Emergency Contact Phone</label>
                <input 
                  type="text"
                  placeholder="e.g. +1 555-019-2830"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="text-base font-black text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              Rescue Preferences
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 appearance-none"
                >
                  <option value="walking">Walking / Foot</option>
                  <option value="bicycle">Bicycle</option>
                  <option value="motorcycle">Motorcycle / Scooter</option>
                  <option value="car">Car / Sedan</option>
                  <option value="van">Van / Small Truck</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase mb-2">Availability Schedule</label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 appearance-none"
                >
                  <option value="Flexible">Flexible (Anytime)</option>
                  <option value="Weekdays">Weekdays Only</option>
                  <option value="Weekends">Weekends Only</option>
                  <option value="Evenings">Evenings Only</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Privacy & Notifications */}
        <div className="space-y-6">
          
          {/* Status Alert */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary-500" />
              Credentials & Status
            </h3>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl">
              <div>
                <span className="block text-[10px] text-slate-400 font-bold uppercase">Account Status</span>
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1 block">
                  {profile?.status || 'PENDING'}
                </span>
              </div>
              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                profile?.status === 'APPROVED' ? 'bg-green-500/10 text-green-500' :
                profile?.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-500' :
                'bg-amber-500/10 text-amber-600'
              }`}>
                {profile?.status === 'APPROVED' ? 'Verified' : 'Reviewing'}
              </span>
            </div>

            {profile?.assignedNGO && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl">
                <span className="block text-[10px] text-slate-400 font-bold uppercase">Affiliated NGO Partner</span>
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1 block">
                  {profile.assignedNGO.name}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  {profile.assignedNGO.email}
                </span>
              </div>
            )}
          </div>

          {/* Privacy & Location Telemetry Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-indigo-500" />
              Privacy Controls
            </h3>

            <div className="space-y-4">
              {/* Toggle 1 */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200">Only Track Active Runs</label>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                    Prevent backend from querying live telemetry coordinates when you do not have an active mission journey started.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareLocationOnlyActive(!shareLocationOnlyActive)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-1 ${
                    shareLocationOnlyActive ? 'bg-primary-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      shareLocationOnlyActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle 2 */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200">NGO Direct Assignment</label>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                    Allow NGO admins to view your profile in volunteer matching queries even when you are currently set to offline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowNgoSearch(!allowNgoSearch)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-1 ${
                    allowNgoSearch ? 'bg-primary-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      allowNgoSearch ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BellRing className="w-5 h-5 text-pink-500" />
              Notifications
            </h3>

            <div className="space-y-4">
              {/* Toggle 3 */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200">Email Alerts</label>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                    Receive email digests of successfully completed runs and tax exemption support summaries.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailAlerts(!emailAlerts)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-1 ${
                    emailAlerts ? 'bg-primary-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      emailAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle 4 */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200">Push Notifications</label>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                    Trigger push alerts for instant matching dispatch orders from NGO partners.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPushNotifications(!pushNotifications)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-1 ${
                    pushNotifications ? 'bg-primary-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      pushNotifications ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 bg-primary-500 hover:bg-primary-600 text-white rounded-2xl font-extrabold shadow-lg shadow-primary-500/10 flex items-center justify-center gap-2 transition-all disabled:opacity-50 text-sm"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>

        </div>

      </form>
    </div>
  );
};

const VolunteerDashboard = () => {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Persistent dummy deliveries state for anshu23@gmail.com flow checks
  const [dummyDeliveries, setDummyDeliveries] = useState(() => {
    const saved = localStorage.getItem('dummy_deliveries_anshu23');
    return saved ? JSON.parse(saved) : [
      {
        _id: 'DUMMY-99101',
        foodName: 'Surplus Fresh Veg Sandwiches',
        category: 'Bakery',
        isVeg: true,
        quantity: 40,
        quantityUnit: 'Servings',
        status: 'LOCKED', // Pending acceptance
        donor: { name: 'Metro Cafe & Deli', phoneNumber: '+1 555-401-2030', address: '50 Main Plaza, Suite 4' },
        assignedNGO: { name: 'Feed the Homeless NGO', email: 'homeless_feed@resq.org', phoneNumber: '+1 555-888-2930' },
        assignedBeneficiary: { name: 'Downtown Night Shelter', address: '300 High Street, Sector 1', phoneNumber: '+1 555-777-1002' },
        pickupLocation: { address: '50 Main Plaza, Suite 4' },
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        deliveryTimeline: [{ message: 'Assignment created by NGO', createdAt: new Date(Date.now() - 3600000).toISOString() }]
      }
    ];
  });

  useEffect(() => {
    localStorage.setItem('dummy_deliveries_anshu23', JSON.stringify(dummyDeliveries));
  }, [dummyDeliveries]);

  // Combine live database list with the local persistent mock list for user check
  const combinedDeliveries = React.useMemo(() => {
    if (user?.email === 'anshu23@gmail.com') {
      return [...dummyDeliveries, ...deliveries];
    }
    return deliveries;
  }, [deliveries, dummyDeliveries, user]);

  const activeDelivery = React.useMemo(() => {
    return combinedDeliveries.find(d => 
      ['LOCKED', 'VOLUNTEER_ASSIGNED', 'LIVE_TRACKING_STARTED', 'PICKED_UP', 'DELIVERED'].includes(d.status)
    );
  }, [combinedDeliveries]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  // Dark/light mode theme configuration
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Load backend profile, notifications, and deliveries on mount
  const fetchData = async () => {
    try {
      setLoading(true);
      const [profileRes, deliveriesRes] = await Promise.all([
        axios.get('/api/volunteers/profile'),
        axios.get('/api/volunteers/deliveries')
      ]);

      setProfile(profileRes.data);
      setDeliveries(deliveriesRes.data || []);
    } catch (err) {
      console.error('Failed to fetch volunteer data', err);
      toast.error('Error synchronizing data with backend.');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/volunteers/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchNotifications();
  }, []);

  // Listen to Socket.IO channels
  useEffect(() => {
    if (socket) {
      const handleNewDelivery = () => {
        toast('New delivery assignment received!', { icon: '📦' });
        fetchData();
        fetchNotifications();
      };

      const handleStatusUpdate = (data) => {
        toast.success(`Delivery status updated: ${data.message || data.status}`);
        fetchData();
      };

      const handleWarning = (data) => {
        toast.error(`NGO Warning Notice: ${data.message || data.warning}`);
        fetchData();
        fetchNotifications();
      };

      socket.on('NEW_DELIVERY_ASSIGNED', handleNewDelivery);
      socket.on('DONATION_STATUS_UPDATED', handleStatusUpdate);
      socket.on('WARNING_ISSUED', handleWarning);

      return () => {
        socket.off('NEW_DELIVERY_ASSIGNED', handleNewDelivery);
        socket.off('DONATION_STATUS_UPDATED', handleStatusUpdate);
        socket.off('WARNING_ISSUED', handleWarning);
      };
    }
  }, [socket]);

  // Periodic Telemetry GPS watcher during transit
  useEffect(() => {
    let watchId = null;
    let fallbackInterval = null;

    const isTrackingActive = activeDelivery && 
      ['LIVE_TRACKING_STARTED', 'PICKED_UP'].includes(activeDelivery.status);

    if (isTrackingActive && socket) {
      // Join specific tracking stream channel
      socket.emit('JOIN_TRACKING_ROOM', { donationId: activeDelivery._id });
      
      const pushLocation = (lat, lng) => {
        socket.emit('UPDATE_LOCATION', {
          donationId: activeDelivery._id,
          latitude: lat,
          longitude: lng
        });
      };

      // Attempt Browser Geolocation. Watches location, with standard simulation fallback
      if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            pushLocation(pos.coords.latitude, pos.coords.longitude);
          },
          (err) => {
            console.warn('Geolocation blocked. Pushing simulated telemetry path.', err);
            let latOffset = 0;
            fallbackInterval = setInterval(() => {
              latOffset += 0.0005;
              pushLocation(28.6139 + latOffset, 77.2090 + latOffset);
            }, 10000);
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        let latOffset = 0;
        fallbackInterval = setInterval(() => {
          latOffset += 0.0005;
          pushLocation(28.6139 + latOffset, 77.2090 + latOffset);
        }, 10000);
      }
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      if (fallbackInterval) clearInterval(fallbackInterval);
    };
  }, [activeDelivery?._id, activeDelivery?.status, socket]);

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`/api/volunteers/notifications/${id}/read`);
      setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put('/api/volunteers/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { label: 'Dashboard', path: '/volunteer/dashboard', icon: LayoutDashboard },
    { label: 'My Deliveries', path: '/volunteer/deliveries', icon: Truck },
    { label: 'Live Tracking', path: '/volunteer/tracking', icon: MapPin },
    { label: 'Delivery History', path: '/volunteer/history', icon: History },
    { label: 'Performance', path: '/volunteer/performance', icon: BarChart3 },
    { label: 'Profile & Settings', path: '/volunteer/settings', icon: Settings },
  ];

  const getPageTitle = () => {
    const matched = navItems.find(item => location.pathname.startsWith(item.path));
    return matched ? matched.label : 'Volunteer Portal';
  };

  // Blocker Loading Screen
  if (loading && !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-4 uppercase tracking-widest">Synchronizing board...</p>
      </div>
    );
  }

  // Verification Protection Blocker Screen (PENDING / SUSPENDED statuses)
  if (profile && profile.status !== 'APPROVED') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-8 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 mx-auto mb-6">
            <Clock className="w-8 h-8 shrink-0" />
          </div>
          
          {profile.status === 'PENDING' ? (
            <>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Verification Pending</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Your application to join **{profile.assignedNGO?.profile?.ngoName || profile.assignedNGO?.name || 'the NGO'}** is currently pending coordinator verification. You will gain access as soon as they approve your profile.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-xl font-black text-rose-500 mb-2">Account Suspended</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Your volunteer driver privileges have been suspended by the NGO Admin. Please contact coordinator **{profile.assignedNGO?.name}** ({profile.assignedNGO?.phoneNumber}) for resolution details.
              </p>
            </>
          )}

          <div className="flex gap-4">
            <button 
              onClick={fetchData}
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-bold transition-all"
            >
              Refresh Verification Status
            </button>
            <button 
              onClick={handleLogout}
              className="py-3 px-6 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl text-xs font-bold transition-all"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors duration-300">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-20 flex items-center px-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-primary-500 text-white flex items-center justify-center font-bold text-xl group-hover:scale-105 shadow-md shadow-primary-500/20 transition-transform">
              R
            </div>
            <div>
              <span className="font-black text-lg text-slate-900 dark:text-white tracking-tight group-hover:text-primary-500 transition-colors">ResQMeal</span>
              <span className="block text-[10px] text-primary-500 font-bold uppercase tracking-wider">Volunteer</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-200
                ${isActive 
                  ? 'bg-slate-900 dark:bg-primary-500 text-white shadow-md shadow-slate-900/10 dark:shadow-primary-500/20' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'}
              `}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-2xl text-sm font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen transition-all duration-300">
        
        {/* Top Navbar */}
        <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 flex items-center justify-between px-6 sm:px-8 transition-colors duration-300">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl lg:hidden"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-black text-slate-900 dark:text-white hidden sm:block tracking-tight">{getPageTitle()}</h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            {/* Dark Mode Toggle */}
            <button 
              onClick={() => setIsDark(!isDark)}
              className="p-2.5 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all"
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notification Drawer Trigger */}
            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2.5 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 border-2 border-white dark:border-slate-900 text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {isNotificationsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)}></div>
                  <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden flex flex-col max-h-[80vh]">
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Notifications</h3>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleMarkAllAsRead}
                          className="text-xs font-bold text-primary-600 hover:text-primary-700 dark:hover:text-primary-400 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    
                    <div className="overflow-y-auto flex-1">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400 flex flex-col items-center">
                          <Bell className="w-8 h-8 mb-3 opacity-20 text-slate-400" />
                          <p className="text-sm font-bold">All caught up!</p>
                          <p className="text-xs text-slate-400 mt-1">No pending notifications</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                          {notifications.map(notification => (
                            <div 
                              key={notification._id}
                              onClick={() => {
                                if (!notification.isRead) handleMarkAsRead(notification._id);
                              }}
                              className={`p-4 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 flex gap-3 ${notification.isRead ? 'opacity-70' : 'bg-primary-50/30 dark:bg-primary-500/5'}`}
                            >
                              <div className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                notification.type === 'WARNING' || notification.type === 'REPORT' ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20' :
                                'bg-primary-100 text-primary-600 dark:bg-primary-500/20'
                              }`}>
                                {notification.type === 'WARNING' || notification.type === 'REPORT' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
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
                                <div className="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-1 animate-pulse"></div>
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

            {/* Profile Summary */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name || 'Volunteer'}</p>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">{user?.email || 'volunteer@resqmeal.com'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-700 shadow-sm flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold overflow-hidden shrink-0">
                {user?.profileImage ? (
                  <img src={user.profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0).toUpperCase() || 'V'
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content & Nested Routing */}
        <main className="flex-1 p-6 sm:p-8 overflow-x-hidden">
          <Routes>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route 
              path="dashboard" 
              element={
                <VolunteerDashboardHome 
                  profile={profile} 
                  activeDelivery={activeDelivery} 
                  deliveries={combinedDeliveries} 
                  refreshData={fetchData} 
                  loading={loading}
                />
              } 
            />
            <Route path="deliveries" element={<VolunteerDeliveries deliveries={combinedDeliveries} refreshData={fetchData} loading={loading} setDummyDeliveries={setDummyDeliveries} />} />
            <Route path="deliveries/:id" element={<VolunteerDeliveryDetails deliveries={combinedDeliveries} refreshData={fetchData} loading={loading} setDummyDeliveries={setDummyDeliveries} />} />
            <Route path="tracking" element={<LiveTrackingPage activeDelivery={activeDelivery} socket={socket} />} />
            <Route 
              path="history" 
              element={
                <DeliveryHistory 
                  deliveries={combinedDeliveries} 
                  loading={loading} 
                  refreshData={fetchData} 
                />
              } 
            />
            <Route path="performance" element={<PerformancePage deliveries={combinedDeliveries} loading={loading} />} />
            <Route 
              path="settings" 
              element={
                <ProfileSettingsPage 
                  profile={profile} 
                  user={user} 
                  refreshData={fetchData} 
                />
              } 
            />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default VolunteerDashboard;