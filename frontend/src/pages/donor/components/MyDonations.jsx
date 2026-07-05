import React, { useState, useMemo, useEffect } from 'react';
import axios from 'axios';
import {
  FolderHeart,
  Search,
  Filter,
  Navigation,
  Clock,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Truck,
  Package,
  Users,
  Leaf,
  Drumstick,
  CalendarDays,
  Timer,
  Building2,
  User,
  PlusCircle,
  MapPin,
  RotateCcw,
  Eye,
  X,
  Phone,
  FileText,
  Hash,
  CalendarClock,
  Info,
  ImageIcon,
  ArrowRight,
  BadgeCheck,
  Milestone
} from 'lucide-react';

/* ──────────────────────────── status config ──────────────────────────── */
const STATUS_CONFIG = {
  AVAILABLE: {
    label: 'Available',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Package,
    group: 'active'
  },
  REQUESTED: {
    label: 'Requested',
    dot: 'bg-amber-400',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Users,
    group: 'active'
  },
  LOCKED: {
    label: 'Locked',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: AlertTriangle,
    group: 'active'
  },
  VOLUNTEER_ASSIGNED: {
    label: 'Volunteer Assigned',
    dot: 'bg-blue-400',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: User,
    group: 'active'
  },
  LIVE_TRACKING_STARTED: {
    label: 'Live Tracking',
    dot: 'bg-purple-400 animate-ping',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: Navigation,
    group: 'active'
  },
  PICKED_UP: {
    label: 'Picked Up',
    dot: 'bg-indigo-400',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Truck,
    group: 'active'
  },
  IN_TRANSIT: {
    label: 'In Transit',
    dot: 'bg-sky-400',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Truck,
    group: 'active'
  },
  DELIVERED: {
    label: 'Delivered',
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
    group: 'completed'
  },
  COMPLETED: {
    label: 'Completed',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700',
    icon: CheckCircle2,
    group: 'completed'
  },
  CANCELLED: {
    label: 'Cancelled',
    dot: 'bg-red-400',
    badge: 'bg-red-50 text-red-600 border-red-200',
    icon: XCircle,
    group: 'cancelled'
  },
  INTERRUPTED: {
    label: 'Interrupted',
    dot: 'bg-rose-400',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: AlertTriangle,
    group: 'interrupted'
  },
  EXPIRED: {
    label: 'Expired',
    dot: 'bg-orange-400',
    badge: 'bg-orange-50 text-orange-600 border-orange-200',
    icon: Timer,
    group: 'expired'
  }
};

const FILTERS = [
  { key: 'all',       label: 'All',       icon: Filter      },
  { key: 'active',    label: 'Active',    icon: Package     },
  { key: 'completed', label: 'Completed', icon: CheckCircle2 },
  { key: 'interrupted', label: 'Interrupted', icon: AlertTriangle },
  { key: 'expired',   label: 'Expired',   icon: Timer       },
];

/* ──────────────────────────── helpers ──────────────────────────── */
const getStatusConf = (status) =>
  STATUS_CONFIG[status] || {
    label: status?.replace(/_/g, ' ') || 'Unknown',
    dot: 'bg-slate-300',
    badge: 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-slate-200 dark:border-slate-700',
    icon: Package,
    group: 'active'
  };

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffHrs = diffMs / 3600000;
  if (diffHrs < 1)   return `${Math.round(diffMs / 60000)} min ago`;
  if (diffHrs < 24)  return `${Math.round(diffHrs)} hr ago`;
  if (diffHrs < 48)  return 'Yesterday ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) +
    ' · ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const formatExpiry = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = d - now;
  if (diffMs < 0) return { text: 'Expired', urgent: true };
  const diffHrs = diffMs / 3600000;
  if (diffHrs < 2)  return { text: `Expires in ${Math.round(diffMs / 60000)} min`, urgent: true };
  if (diffHrs < 24) return { text: `Expires in ${Math.round(diffHrs)} hr`, urgent: false };
  return {
    text: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' · ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    urgent: false
  };
};

/* ──────────────────────────── Detail Modal ──────────────────────────── */
const STATUS_TIMELINE = [
  'AVAILABLE',
  'REQUESTED',
  'LOCKED',
  'VOLUNTEER_ASSIGNED',
  'LIVE_TRACKING_STARTED',
  'PICKED_UP',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED'
];

const DonationDetailModal = ({ donation: d, onClose, onTrack, onCancel }) => {
  const conf   = getStatusConf(d.status);
  const expiry = formatExpiry(d.expiryTime);
  const isLive = ['IN_TRANSIT', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'LIVE_TRACKING_STARTED'].includes(d.status);
  const currentStepIdx = STATUS_TIMELINE.indexOf(d.status);
  const canCancel = !['PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'EXPIRED'].includes(d.status);

  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleCancelClick = async () => {
    setCancelling(true);
    try {
      await onCancel(d._id);
      onClose();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to cancel donation. Please try again.');
      setShowConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const DetailRow = ({ icon: Icon, label, value, urgent }) => (
    value ? (
      <div className="flex items-start gap-3 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0 transition-all duration-300">
        <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="w-3.5 h-3.5 text-slate-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
          <p className={`text-sm font-bold break-words ${urgent ? 'text-red-500' : 'text-slate-800 dark:text-slate-200'} transition-all duration-300`}>{value}</p>
        </div>
      </div>
    ) : null
  );

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative z-10 w-full sm:max-w-2xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-md flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden transition-all duration-300"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'slideUp 0.28s cubic-bezier(0.34,1.4,0.64,1)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-5 border-b border-slate-100 dark:border-slate-800 shrink-0 transition-all duration-300">
          <div className="flex-1 min-w-0">
            {/* Veg / Non-Veg */}
            {d.isVeg !== undefined && d.isVeg !== null && (
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border mb-2 ${
                d.isVeg
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-600 border-red-200'
              }`}>
                {d.isVeg ? <Leaf className="w-2.5 h-2.5" /> : <Drumstick className="w-2.5 h-2.5" />}
                {d.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
              </span>
            )}
            <h2 className="font-black text-slate-900 dark:text-white text-xl leading-tight truncate transition-all duration-300">{d.foodName}</h2>
            {d.category && (
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">{d.category}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-2xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-300 transition-all shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 flex flex-col gap-6">

          {/* Status badge + expiry row */}
          <div className="flex items-center justify-between gap-3">
            <span className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wide border ${conf.badge}`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${conf.dot}`} />
              {conf.label}
            </span>
            <span className={`text-xs font-bold ${expiry.urgent ? 'text-red-500' : 'text-slate-500'}`}>
              {expiry.text}
            </span>
          </div>

          {/* Progress timeline (only for non-cancelled/expired) */}
          {!['CANCELLED', 'EXPIRED'].includes(d.status) && (
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 transition-all duration-300">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Rescue Progress</p>
              <div className="flex items-center gap-0">
                {STATUS_TIMELINE.map((s, idx) => {
                  const stepConf = getStatusConf(s);
                  const done     = idx < currentStepIdx;
                  const active   = idx === currentStepIdx;
                  const isLast   = idx === STATUS_TIMELINE.length - 1;
                  return (
                    <React.Fragment key={s}>
                      <div className="flex flex-col items-center gap-1">
                        <div className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                          done   ? 'bg-primary-500 border-primary-500'
                          : active ? 'bg-white dark:bg-slate-900 border-primary-500 ring-2 ring-primary-300'
                          : 'bg-white dark:bg-slate-900 border-slate-300'
                        }`} />
                        {active && (
                          <span className="text-[8px] font-black text-primary-600 uppercase tracking-wider whitespace-nowrap max-w-[40px] text-center leading-tight">
                            {stepConf.label}
                          </span>
                        )}
                      </div>
                      {!isLast && (
                        <div className={`flex-1 h-0.5 mb-4 mx-0.5 transition-all ${
                          done ? 'bg-primary-400' : 'bg-slate-200'
                        }`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* Food Details */}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Food Details</p>
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 transition-all duration-300">
              <DetailRow icon={Hash}         label="Quantity"     value={d.quantity} />
              <DetailRow icon={FileText}     label="Description"  value={d.description} />
            </div>
          </div>

          {/* Pickup Details */}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pickup Details</p>
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 transition-all duration-300">
              <DetailRow icon={MapPin}       label="Address"       value={d.address} />
              <DetailRow
                icon={CalendarClock}
                label="Pickup Time"
                value={d.pickupTime ? new Date(d.pickupTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null}
              />
              <DetailRow
                icon={Timer}
                label="Expiry Time"
                value={d.expiryTime ? new Date(d.expiryTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null}
                urgent={expiry.urgent}
              />
              {d.pickupLocation?.coordinates && (
                <DetailRow
                  icon={MapPin}
                  label="GPS Coordinates"
                  value={`${d.pickupLocation.coordinates[1]?.toFixed(5)}, ${d.pickupLocation.coordinates[0]?.toFixed(5)}`}
                />
              )}
            </div>
          </div>

          {/* NGO & Volunteer */}
          {(d.assignedNGO || d.assignedVolunteer) && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned Partners</p>
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 transition-all duration-300">
                {d.assignedNGO && (
                  <DetailRow icon={Building2}  label="NGO Partner"      value={d.assignedNGO.name} />
                )}
                {d.assignedVolunteer && (
                  <>
                    <DetailRow icon={User}      label="Volunteer"        value={d.assignedVolunteer.name} />
                    <DetailRow icon={Phone}     label="Volunteer Contact" value={d.assignedVolunteer.phoneNumber} />
                  </>
                )}
              </div>
            </div>
          )}

          {/* Contact / Instructions */}
          {(d.altPhone || d.specialInstructions) && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Contact & Instructions</p>
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 transition-all duration-300">
                <DetailRow icon={Phone} label="Alternate Phone"     value={d.altPhone} />
                <DetailRow icon={Info}  label="Special Instructions" value={d.specialInstructions} />
              </div>
            </div>
          )}

          {/* Meta */}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Record Info</p>
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-4 transition-all duration-300">
              <DetailRow
                icon={CalendarDays}
                label="Posted On"
                value={d.createdAt ? new Date(d.createdAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }) : null}
              />
              <DetailRow
                icon={BadgeCheck}
                label="Donation ID"
                value={d._id}
              />
            </div>
          </div>

          {/* Images */}
          {d.images && d.images.filter(img => img && (img?.url || img)).length > 0 && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Food Photos ({d.images.filter(img => img && (img?.url || img)).length})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {d.images
                  .filter(img => img && (img?.url || img))
                  .map((img, idx) => {
                    const src = typeof img === 'string' ? img : img?.url || img?.secure_url;
                    return (
                      <div
                        key={idx}
                        className="aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 relative transition-all duration-300"
                      >
                        <img
                          src={src}
                          alt={`Donation photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={e => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                        {/* Fallback shown only when image fails */}
                        <div
                          className="absolute inset-0 hidden items-center justify-center flex-col gap-1 bg-slate-100"
                          style={{ display: 'none' }}
                        >
                          <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="text-[9px] text-slate-400 font-bold">No preview</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 px-6 py-5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3 transition-all duration-300">
          {showConfirmCancel ? (
            <div className="flex-1 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <span className="text-xs font-bold text-slate-500">Are you sure?</span>
              <div className="flex gap-2">
                <button
                  onClick={handleCancelClick}
                  disabled={cancelling}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {cancelling ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Yes, Cancel
                </button>
                <button
                  onClick={() => setShowConfirmCancel(false)}
                  disabled={cancelling}
                  className="border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:bg-slate-800/50 font-bold py-2.5 px-4 rounded-xl text-xs transition-all active:scale-95"
                >
                  No, Keep
                </button>
              </div>
            </div>
          ) : (
            <>
              {canCancel && (
                <button
                  onClick={() => setShowConfirmCancel(true)}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-3.5 rounded-2xl transition-all active:scale-95"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Donation
                </button>
              )}
              {isLive && (
                <button
                  onClick={() => { onClose(); onTrack(d); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold py-3.5 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
                >
                  <Navigation className="w-4 h-4 fill-white" />
                  Open Live Tracker
                </button>
              )}
              <button
                onClick={onClose}
                className={`flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold py-3.5 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all ${
                  (isLive || canCancel) ? 'px-5' : 'flex-1'
                }`}
              >
                <X className="w-4 h-4" />
                {(isLive || canCancel) ? 'Close' : 'Close Details'}
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(40px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
};

/* ──────────────────────────── DonationCard ──────────────────────────── */
const DonationCard = ({ d, onTrack, onViewDetail }) => {
  const conf    = getStatusConf(d.status);
  const StatusIcon = conf.icon;
  const expiry  = formatExpiry(d.expiryTime);
  const isLive  = ['IN_TRANSIT', 'VOLUNTEER_ASSIGNED', 'PICKED_UP', 'LIVE_TRACKING_STARTED'].includes(d.status);

  return (
    <div className="group relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm hover:shadow-sm hover:shadow-slate-200/50 hover:-translate-y-0.5 transition-all duration-300 flex flex-col gap-4 overflow-hidden">

      {/* Subtle gradient accent on top */}
      <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-3xl transition-opacity duration-300 ${
        d.isVeg === false
          ? 'bg-gradient-to-r from-red-400 to-orange-400'
          : 'bg-gradient-to-r from-emerald-400 to-primary-400'
      }`} />

      {/* Top row: veg badge + status + date */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Veg / Non-veg pill */}
          {d.isVeg !== undefined && d.isVeg !== null ? (
            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${
              d.isVeg
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-600 border-red-200'
            }`}>
              {d.isVeg ? <Leaf className="w-2.5 h-2.5" /> : <Drumstick className="w-2.5 h-2.5" />}
              {d.isVeg ? 'Veg' : 'Non-Veg'}
            </span>
          ) : null}

          {/* Status badge */}
          <span className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide border ${conf.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${conf.dot}`} />
            {conf.label}
          </span>
        </div>

        {/* Created date */}
        <span className="text-[10px] text-slate-400 font-semibold whitespace-nowrap shrink-0">
          {formatDate(d.createdAt)}
        </span>
      </div>

      {/* Food name + quantity */}
      <div>
        <h4 className="font-black text-slate-900 dark:text-white text-base leading-snug group-hover:text-primary-600 transition-colors">
          {d.foodName}
        </h4>
        {d.category && (
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{d.category}</span>
        )}
        <div className="flex items-center gap-1.5 mt-2">
          <div className="w-5 h-5 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
            <Package className="w-3 h-3 text-primary-500" />
          </div>
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300 transition-all duration-300">{d.quantity || '—'}</span>
        </div>
      </div>

      {/* Meta row: expiry + NGO/Volunteer */}
      <div className="flex flex-col gap-1.5">
        {/* Expiry */}
        <div className={`flex items-center gap-1.5 text-xs font-semibold ${expiry.urgent ? 'text-red-500' : 'text-slate-500'}`}>
          <Timer className={`w-3.5 h-3.5 shrink-0 ${expiry.urgent ? 'text-red-500' : 'text-slate-400'}`} />
          <span>{expiry.text}</span>
        </div>

        {/* NGO */}
        {d.assignedNGO && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{d.assignedNGO.name}</span>
          </div>
        )}

        {/* Volunteer */}
        {d.assignedVolunteer && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{d.assignedVolunteer.name}</span>
          </div>
        )}

        {/* Address */}
        {d.address && (
          <div className="flex items-start gap-1.5 text-xs font-semibold text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{d.address}</span>
          </div>
        )}
      </div>

      {/* Bottom action row */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between gap-2 transition-all duration-300">
        {isLive ? (
          <button
            onClick={() => onTrack(d)}
            className="flex items-center gap-1.5 bg-primary-500 hover:bg-primary-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-primary-500/20 active:scale-95"
          >
            <Navigation className="w-3.5 h-3.5 fill-white" />
            Live Track
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
            <Clock className="w-3.5 h-3.5" />
            {['DELIVERED', 'COMPLETED'].includes(d.status)
              ? 'Delivery complete'
              : 'Awaiting NGO claim'}
          </span>
        )}

        <button
          onClick={() => onViewDetail && onViewDetail(d)}
          className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-primary-600 transition-colors px-3 py-2 rounded-xl hover:bg-primary-50"
        >
          View <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

/* ──────────────────────────── skeleton card ──────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col gap-4 animate-pulse transition-all duration-300">
    <div className="flex items-center justify-between">
      <div className="h-5 bg-slate-100 rounded-full w-24" />
      <div className="h-4 bg-slate-100 rounded-full w-16" />
    </div>
    <div className="flex flex-col gap-2">
      <div className="h-5 bg-slate-100 rounded-lg w-3/4" />
      <div className="h-4 bg-slate-100 rounded-lg w-1/2" />
    </div>
    <div className="flex flex-col gap-1.5">
      <div className="h-3.5 bg-slate-100 rounded-lg w-2/3" />
      <div className="h-3.5 bg-slate-100 rounded-lg w-1/2" />
    </div>
    <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between transition-all duration-300">
      <div className="h-8 bg-slate-100 rounded-xl w-24" />
      <div className="h-8 bg-slate-100 rounded-xl w-16" />
    </div>
  </div>
);

/* ──────────────────────────── main component ──────────────────────────── */
const MyDonations = ({ donations = [], loading = false, setActiveTab, setSelectedDonation, externalSearch = '', refreshDonations }) => {
  const [filter,        setFilter]        = useState('all');
  const [search,        setSearch]        = useState(externalSearch);

  useEffect(() => {
    setSearch(externalSearch);
  }, [externalSearch]);

  const [viewDonation,  setViewDonation]  = useState(null);

  const handleCancelDonation = async (donationId) => {
    await axios.post(`/api/donations/${donationId}/cancel`);
    if (refreshDonations) {
      await refreshDonations();
    }
  };

  /* derived list */
  const displayed = useMemo(() => {
    let list = [...donations];

    // status group filter
    if (filter !== 'all') {
      list = list.filter(d => {
        const conf = getStatusConf(d.status);
        return conf.group === filter;
      });
    }

    // search
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(d =>
        d.foodName?.toLowerCase().includes(q) ||
        d.status?.toLowerCase().includes(q) ||
        d.category?.toLowerCase().includes(q) ||
        d.assignedNGO?.name?.toLowerCase().includes(q)
      );
    }

    // newest first
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [donations, filter, search]);

  /* counts per filter */
  const counts = useMemo(() => {
    const all = donations.length;
    const active    = donations.filter(d => getStatusConf(d.status).group === 'active').length;
    const completed = donations.filter(d => getStatusConf(d.status).group === 'completed').length;
    const interrupted = donations.filter(d => getStatusConf(d.status).group === 'interrupted').length;
    const expired   = donations.filter(d => getStatusConf(d.status).group === 'expired').length;
    return { all, active, completed, interrupted, expired };
  }, [donations]);

  const handleTrack = (donation) => {
    setSelectedDonation(donation);
    setActiveTab('track');
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">My Donations</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">
            Track every food rescue you've contributed to
          </p>
        </div>
        <button
          onClick={() => setActiveTab('donate')}
          className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          New Donation
        </button>
      </div>

      {/* Filters + Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-all duration-300">

        {/* Filter pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map(f => {
            const Icon = f.icon;
            const count = counts[f.key];
            const isActive = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all border ${
                  isActive
                    ? 'bg-primary-500 text-white border-primary-500 shadow-md shadow-primary-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-primary-50 hover:text-primary-600 hover:border-primary-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {f.label}
                {count > 0 && (
                  <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600 dark:text-slate-400'
                  } transition-all duration-300`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="sm:ml-auto flex items-center gap-2 w-full sm:w-auto bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary-500/20 focus-within:border-primary-400 transition-all">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by food name, status…"
            className="bg-transparent text-sm text-slate-700 dark:text-slate-300 placeholder-slate-400 outline-none font-semibold w-full min-w-[180px] transition-all duration-300"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600 dark:text-slate-400 transition-colors">
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : displayed.length > 0 ? (
        <>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest -mb-2">
            Showing {displayed.length} donation{displayed.length !== 1 ? 's' : ''}
          </p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayed.map(d => (
              <DonationCard
                key={d._id}
                d={d}
                onTrack={handleTrack}
                onViewDetail={setViewDonation}
              />
            ))}
          </div>
        </>
      ) : (
        /* Empty state */
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-16 shadow-sm flex flex-col items-center justify-center gap-5 text-center transition-all duration-300">
          <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center">
            <FolderHeart className="w-10 h-10 text-slate-300" />
          </div>
          <div>
            <h4 className="font-black text-slate-700 dark:text-slate-300 text-lg transition-all duration-300">
              {search ? 'No results found' : filter !== 'all' ? `No ${filter} donations` : 'No donations yet'}
            </h4>
            <p className="text-slate-400 text-sm font-semibold mt-1">
              {search
                ? 'Try a different search term.'
                : filter !== 'all'
                ? 'Switch to "All" or try a different filter.'
                : 'Start by posting your first surplus food donation.'}
            </p>
          </div>
          {!search && filter === 'all' && (
            <button
              onClick={() => setActiveTab('donate')}
              className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" /> Donate Food Now
            </button>
          )}
          {(search || filter !== 'all') && (
            <button
              onClick={() => { setSearch(''); setFilter('all'); }}
              className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm px-6 py-3 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Reset Filters
            </button>
          )}
        </div>
      )}
      {/* Donation Detail Modal */}
      {viewDonation && (
        <DonationDetailModal
          donation={viewDonation}
          onClose={() => setViewDonation(null)}
          onTrack={(d) => { setSelectedDonation(d); setActiveTab('track'); }}
          onCancel={handleCancelDonation}
        />
      )}
    </div>
  );
};

export default MyDonations;
