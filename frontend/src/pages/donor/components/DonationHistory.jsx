import React, { useState, useMemo, useEffect } from 'react';
import {
  History, Search, Filter, Eye, Download, X, CheckCircle2,
  Package, Building2, User, MapPin, CalendarDays, Clock,
  Truck, ArrowUpDown, ChevronDown, FileText, Phone,
  Hash, BadgeCheck, Leaf, SlidersHorizontal, ChevronLeft,
  ChevronRight, Info
} from 'lucide-react';

/* ─────────────── status config ─────────────── */
const STATUS_CFG = {
  AVAILABLE:            { label: 'Available',          color: 'bg-slate-100 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
  REQUESTED:            { label: 'Requested',           color: 'bg-amber-50 text-amber-700 border-amber-200' },
  LOCKED:               { label: 'Locked',              color: 'bg-orange-50 text-orange-700 border-orange-200' },
  VOLUNTEER_ASSIGNED:   { label: 'Volunteer Assigned',  color: 'bg-blue-50 text-blue-700 border-blue-200' },
  LIVE_TRACKING_STARTED:{ label: 'In Transit',          color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  PICKED_UP:            { label: 'Picked Up',           color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  IN_TRANSIT:           { label: 'In Transit',          color: 'bg-teal-50 text-teal-700 border-teal-200' },
  DELIVERED:            { label: 'Delivered',           color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  COMPLETED:            { label: 'Completed',           color: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  EXPIRED:              { label: 'Expired',             color: 'bg-red-50 text-red-600 border-red-200' },
  CANCELLED:            { label: 'Cancelled',           color: 'bg-slate-100 text-slate-500 border-slate-200 dark:border-slate-700' },
  INTERRUPTED:          { label: 'Interrupted',        color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const fmt = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });

const fmtFull = (dateStr) =>
  new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

/* ─────────────── receipt generator (pure HTML print) ─────────────── */
const generateReceipt = (d) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8"/>
      <title>ResQMeal Receipt #${d._id?.slice(-8).toUpperCase()}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; background:#fff; color:#0f172a; padding:40px; max-width:680px; margin:0 auto; }
        .header { display:flex; align-items:center; gap:16px; padding-bottom:24px; border-bottom:2px solid #f97316; margin-bottom:28px; }
        .logo { width:44px; height:44px; border-radius:10px; background:linear-gradient(135deg,#f97316,#ea580c); display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:900; color:#fff; }
        .brand { font-size:22px; font-weight:900; color:#0f172a; }
        .brand span { display:block; font-size:11px; font-weight:500; color:#94a3b8; letter-spacing:.06em; }
        .receipt-id { margin-left:auto; text-align:right; }
        .receipt-id p { font-size:11px; color:#94a3b8; }
        .receipt-id strong { font-size:16px; font-weight:800; color:#f97316; }
        .badge { display:inline-block; padding:4px 12px; border-radius:999px; font-size:11px; font-weight:700; background:#dcfce7; color:#166534; border:1px solid #bbf7d0; }
        h2 { font-size:18px; font-weight:800; color:#0f172a; margin-bottom:16px; }
        .section { background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:20px; }
        .row { display:flex; justify-content:space-between; align-items:flex-start; padding:8px 0; border-bottom:1px solid #f1f5f9; }
        .row:last-child { border-bottom:none; }
        .row label { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:.05em; }
        .row span { font-size:13px; font-weight:600; color:#334155; text-align:right; max-width:60%; }
        .footer { text-align:center; margin-top:32px; padding-top:20px; border-top:1px solid #f1f5f9; font-size:11px; color:#94a3b8; line-height:1.8; }
        .footer strong { color:#f97316; }
        @media print { body { padding:20px; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">R</div>
        <div class="brand">ResQMeal<span>Food Rescue Platform</span></div>
        <div class="receipt-id">
          <p>Receipt No.</p>
          <strong>#${d._id?.slice(-8).toUpperCase() ?? 'N/A'}</strong>
        </div>
      </div>
      <h2>Donation Receipt</h2>
      <div class="section">
        <div class="row"><label>Food Item</label><span>${d.foodName}</span></div>
        <div class="row"><label>Category</label><span>${d.category || 'General'}</span></div>
        <div class="row"><label>Type</label><span>${d.isVeg === true ? '🌿 Vegetarian' : d.isVeg === false ? '🍗 Non-Vegetarian' : 'Not specified'}</span></div>
        <div class="row"><label>Quantity</label><span>${d.quantity}</span></div>
        <div class="row"><label>Description</label><span>${d.description || '—'}</span></div>
      </div>
      <div class="section">
        <div class="row"><label>Pickup Address</label><span>${d.pickupLocation?.address || '—'}</span></div>
        <div class="row"><label>Pickup Time</label><span>${d.pickupTime ? fmtFull(d.pickupTime) : '—'}</span></div>
        <div class="row"><label>Expiry Time</label><span>${d.expiryTime ? fmtFull(d.expiryTime) : '—'}</span></div>
        <div class="row"><label>Alternate Phone</label><span>${d.altPhone || '—'}</span></div>
      </div>
      <div class="section">
        <div class="row"><label>NGO Partner</label><span>${d.assignedNGO?.name || '—'}</span></div>
        <div class="row"><label>Volunteer</label><span>${d.assignedVolunteer?.name || '—'}</span></div>
        <div class="row"><label>Final Status</label><span><span class="badge">${STATUS_CFG[d.status]?.label || d.status}</span></span></div>
        <div class="row"><label>Donation Date</label><span>${fmtFull(d.createdAt)}</span></div>
        <div class="row"><label>Completed On</label><span>${fmtFull(d.updatedAt)}</span></div>
      </div>
      <div class="footer">
        Thank you for your generous contribution to <strong>ResQMeal</strong>.<br>
        Together we're rescuing food and feeding lives, one meal at a time.<br><br>
        This is a computer-generated receipt. For queries, contact <strong>support@resqmeal.app</strong>
      </div>
    </body>
    </html>
  `;
  const win = window.open('', '_blank', 'width=750,height=900');
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
};

/* ─────────────── Detail Modal ─────────────── */
const DetailModal = ({ donation: d, onClose }) => {
  if (!d) return null;
  const cfg = STATUS_CFG[d.status] ?? STATUS_CFG.AVAILABLE;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
      <div
        className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-md w-full max-w-xl max-h-[90vh] overflow-y-auto animate-slide-up transition-all duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex items-center justify-between rounded-t-3xl z-10 transition-all duration-300">
          <div>
            <h3 className="font-black text-slate-900 dark:text-white text-lg tracking-tight transition-all duration-300">{d.foodName}</h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">#{d._id?.slice(-8).toUpperCase()}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-black px-3 py-1.5 rounded-full border ${cfg.color}`}>
              {cfg.label}
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* Food info */}
          <Section title="Food Details">
            <Row icon={Package} label="Food Item" value={d.foodName} />
            <Row icon={Hash} label="Category" value={d.category || 'General'} />
            <Row icon={Leaf} label="Type" value={d.isVeg === true ? '🌿 Vegetarian' : d.isVeg === false ? '🍗 Non-Vegetarian' : 'Not specified'} />
            <Row icon={Info} label="Quantity" value={d.quantity} />
            {d.description && <Row icon={FileText} label="Description" value={d.description} />}
          </Section>

          {/* Logistics */}
          <Section title="Pickup & Timing">
            <Row icon={MapPin}       label="Pickup Address" value={d.pickupLocation?.address || '—'} />
            {d.pickupTime && <Row icon={Clock} label="Pickup Time"   value={fmtFull(d.pickupTime)} />}
            {d.expiryTime && <Row icon={CalendarDays} label="Expiry Time" value={fmtFull(d.expiryTime)} />}
            {d.altPhone && <Row icon={Phone} label="Alt. Phone" value={d.altPhone} />}
            {d.specialInstructions && <Row icon={Info} label="Instructions" value={d.specialInstructions} />}
          </Section>

          {/* Partners */}
          <Section title="Assigned Partners">
            {d.assignedNGO ? (
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-2xl border border-blue-100">
                <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-bold text-blue-900 text-sm">{d.assignedNGO.name}</p>
                  <p className="text-[10px] text-blue-600 font-semibold">NGO Partner</p>
                </div>
                {d.assignedNGO.isVerified && (
                  <BadgeCheck className="w-4 h-4 text-blue-400 ml-auto" />
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400 font-semibold">No NGO assigned</p>
            )}

            {d.assignedVolunteer ? (
              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-2xl border border-emerald-100 mt-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-bold text-emerald-900 text-sm">{d.assignedVolunteer.name}</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">
                    Volunteer • {d.assignedVolunteer.phoneNumber || '—'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 font-semibold mt-2">No volunteer assigned</p>
            )}
          </Section>

          {/* Images */}
          {d.images?.filter(Boolean).length > 0 && (
            <Section title={`Photos (${d.images.filter(Boolean).length})`}>
              <div className="grid grid-cols-3 gap-2">
                {d.images.filter(Boolean).map((img, i) => {
                  const src = typeof img === 'string' ? img : img?.url || img?.secure_url;
                  return (
                    <div key={i} className="aspect-square rounded-xl overflow-hidden bg-slate-100 relative">
                      <img
                        src={src}
                        alt={`photo-${i + 1}`}
                        className="w-full h-full object-cover"
                        onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                      />
                      <div className="absolute inset-0 hidden items-center justify-center bg-slate-100 text-slate-300 text-xs" style={{ display: 'none' }}>
                        No preview
                      </div>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* Timestamps */}
          <Section title="Timeline">
            <Row icon={CalendarDays} label="Donated on"    value={fmtFull(d.createdAt)} />
            <Row icon={Clock}        label="Last updated"  value={fmtFull(d.updatedAt)} />
          </Section>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => generateReceipt(d)}
              className="flex-1 flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm py-3.5 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
            >
              <Download className="w-4 h-4" /> Download Receipt
            </button>
            <button
              onClick={onClose}
              className="flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm px-5 py-3.5 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────── Small helpers ─────────────── */
const Section = ({ title, children }) => (
  <div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{title}</p>
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex flex-col gap-2.5 transition-all duration-300">
      {children}
    </div>
  </div>
);

const Row = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-2.5">
    <div className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5 transition-all duration-300">
      <Icon className="w-3 h-3 text-slate-400" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider">{label}</p>
      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-snug mt-0.5 break-words transition-all duration-300">{value}</p>
    </div>
  </div>
);

/* ═══════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════ */
const PAGE_SIZE = 8;

const DonationHistory = ({ donations, externalSearch = '' }) => {
  const [search,    setSearch]    = useState(externalSearch);

  useEffect(() => {
    setSearch(externalSearch);
  }, [externalSearch]);

  const [statusF,   setStatusF]   = useState('all');
  const [sortKey,   setSortKey]   = useState('date_desc');
  const [page,      setPage]      = useState(1);
  const [selected,  setSelected]  = useState(null); // for detail modal
  const [showFilter,setShowFilter]= useState(false);

  /* all statuses that belong to "history" = completed + cancelled + expired */
  const HISTORY_STATUSES = ['DELIVERED','COMPLETED','EXPIRED','CANCELLED','INTERRUPTED'];

  const filtered = useMemo(() => {
    let list = donations.filter(d => HISTORY_STATUSES.includes(d.status));

    if (statusF !== 'all') list = list.filter(d => d.status === statusF);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        d.foodName?.toLowerCase().includes(q) ||
        d.assignedNGO?.name?.toLowerCase().includes(q) ||
        d.assignedVolunteer?.name?.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      switch (sortKey) {
        case 'date_desc': return new Date(b.createdAt) - new Date(a.createdAt);
        case 'date_asc':  return new Date(a.createdAt) - new Date(b.createdAt);
        case 'name':      return a.foodName.localeCompare(b.foodName);
        default: return 0;
      }
    });
    return list;
  }, [donations, statusF, search, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageData   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key) => {
    setSortKey(prev =>
      prev === `${key}_desc` ? `${key}_asc` : `${key}_desc`
    );
    setPage(1);
  };

  const SortIcon = ({ k }) => (
    sortKey.startsWith(k)
      ? <ChevronDown className={`w-3 h-3 transition-transform ${sortKey.endsWith('asc') ? 'rotate-180' : ''}`} />
      : <ArrowUpDown className="w-3 h-3 text-slate-300" />
  );

  /* ─── Status filter tabs ─── */
  const TABS = [
    { key: 'all',       label: 'All' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'DELIVERED', label: 'Delivered' },
    { key: 'EXPIRED',   label: 'Expired' },
    { key: 'CANCELLED', label: 'Cancelled' },
    { key: 'INTERRUPTED', label: 'Interrupted' },
  ];

  return (
    <>
      <div className="flex flex-col gap-5 animate-fade-in">

        {/* ─── Header ─── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">Donation History</h2>
            <p className="text-slate-400 text-sm font-semibold mt-1">
              {filtered.length} record{filtered.length !== 1 ? 's' : ''} found
            </p>
          </div>

          {/* Search + filter toggle */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search food, NGO, volunteer…"
                className="pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 placeholder-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all w-56"
              />
            </div>
            <button
              onClick={() => setShowFilter(f => !f)}
              className={`flex items-center gap-1.5 border font-bold text-xs px-3 py-2.5 rounded-xl transition-all ${
                showFilter
                  ? 'bg-primary-50 border-primary-300 text-primary-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:bg-slate-800/50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filter
            </button>
          </div>
        </div>

        {/* ─── Filter panel ─── */}
        {showFilter && (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-md flex flex-wrap gap-3 items-center transition-all duration-300">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Status:</span>
            {TABS.map(t => (
              <button
                key={t.key}
                onClick={() => { setStatusF(t.key); setPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                  statusF === t.key
                    ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Sort:</span>
              <select
                value={sortKey}
                onChange={e => { setSortKey(e.target.value); setPage(1); }}
                className="text-xs font-bold bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-700 dark:text-slate-300 outline-none transition-all duration-300"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="name">Food Name A–Z</option>
              </select>
            </div>
          </div>
        )}

        {/* ─── Summary cards ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total',     count: donations.filter(d => HISTORY_STATUSES.includes(d.status)).length,                color: 'from-slate-100 to-slate-50', text: 'text-slate-700 dark:text-slate-300' },
            { label: 'Completed', count: donations.filter(d => ['DELIVERED','COMPLETED'].includes(d.status)).length,       color: 'from-emerald-50 to-green-50', text: 'text-emerald-700' },
            { label: 'Expired',   count: donations.filter(d => d.status === 'EXPIRED').length,                             color: 'from-red-50 to-rose-50',      text: 'text-red-600' },
            { label: 'Interrupted', count: donations.filter(d => d.status === 'INTERRUPTED').length,                           color: 'from-slate-100 to-slate-50',   text: 'text-slate-500' },
          ].map(({ label, count, color, text }) => (
            <div key={label} className={`bg-gradient-to-br ${color} border border-slate-100 dark:border-slate-800 rounded-2xl p-4 transition-all duration-300`}>
              <p className={`text-2xl font-black ${text}`}>{count}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* ─── Table ─── */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl py-24 text-center shadow-md flex flex-col items-center gap-4 transition-all duration-300">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
              <History className="w-8 h-8 text-slate-300" />
            </div>
            <div>
              <p className="font-black text-slate-700 dark:text-slate-300 text-lg transition-all duration-300">No history found</p>
              <p className="text-slate-400 text-sm font-medium mt-1">
                {search ? 'Try a different search term.' : 'Completed donations will appear here.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-all duration-300">

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 transition-all duration-300">
                    <th className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider w-8">#</th>
                    <th
                      className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-600 dark:text-slate-400 transition-colors select-none"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-1.5">Food <SortIcon k="name" /></div>
                    </th>
                    <th className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider">NGO Partner</th>
                    <th className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Volunteer</th>
                    <th className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                    <th
                      className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-600 dark:text-slate-400 transition-colors select-none"
                      onClick={() => handleSort('date')}
                    >
                      <div className="flex items-center gap-1.5">Date <SortIcon k="date" /></div>
                    </th>
                    <th className="text-right px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.map((d, idx) => {
                    const cfg = STATUS_CFG[d.status] ?? STATUS_CFG.AVAILABLE;
                    const isSuccess = ['DELIVERED','COMPLETED'].includes(d.status);
                    return (
                      <tr
                        key={d._id}
                        className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group"
                      >
                        {/* # */}
                        <td className="px-5 py-4 text-xs font-bold text-slate-400">
                          {(page - 1) * PAGE_SIZE + idx + 1}
                        </td>

                        {/* Food */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isSuccess ? 'bg-emerald-100' : 'bg-slate-100'
                            }`}>
                              {isSuccess
                                ? <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                : <Package className="w-4 h-4 text-slate-400" />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white text-sm transition-all duration-300">{d.foodName}</p>
                              <p className="text-[10px] text-slate-400 font-semibold">{d.quantity}</p>
                            </div>
                          </div>
                        </td>

                        {/* NGO */}
                        <td className="px-5 py-4">
                          {d.assignedNGO ? (
                            <div className="flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[140px] transition-all duration-300">
                                {d.assignedNGO.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 font-semibold">—</span>
                          )}
                        </td>

                        {/* Volunteer */}
                        <td className="px-5 py-4">
                          {d.assignedVolunteer ? (
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[120px] transition-all duration-300">
                                {d.assignedVolunteer.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 font-semibold">—</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${cfg.color}`}>
                            {cfg.label}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="px-5 py-4">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 transition-all duration-300">{fmt(d.createdAt)}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">
                            {new Date(d.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelected(d)}
                              title="View Details"
                              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-primary-100 text-slate-500 hover:text-primary-600 flex items-center justify-center transition-all"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => generateReceipt(d)}
                              title="Download Receipt"
                              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-emerald-100 text-slate-500 hover:text-emerald-600 flex items-center justify-center transition-all"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden flex flex-col divide-y divide-slate-50">
              {pageData.map((d) => {
                const cfg = STATUS_CFG[d.status] ?? STATUS_CFG.AVAILABLE;
                return (
                  <div key={d._id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-sm transition-all duration-300">{d.foodName}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{d.quantity} • {fmt(d.createdAt)}</p>
                      </div>
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border shrink-0 ${cfg.color}`}>
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 font-semibold">
                      {d.assignedNGO && (
                        <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{d.assignedNGO.name}</span>
                      )}
                      {d.assignedVolunteer && (
                        <span className="flex items-center gap-1"><User className="w-3 h-3" />{d.assignedVolunteer.name}</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelected(d)}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 font-bold text-xs py-2 rounded-xl transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                      <button
                        onClick={() => generateReceipt(d)}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs py-2 rounded-xl transition-all"
                      >
                        <Download className="w-3.5 h-3.5" /> Receipt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 flex items-center justify-between transition-all duration-300">
                <p className="text-xs font-semibold text-slate-400">
                  Page {page} of {totalPages} · {filtered.length} records
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:bg-slate-800/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce((acc, p, i, arr) => {
                      if (i > 0 && p - arr[i - 1] > 1) acc.push('…');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) =>
                      p === '…'
                        ? <span key={`e${i}`} className="w-8 text-center text-slate-400 text-sm">…</span>
                        : (
                          <button
                            key={p}
                            onClick={() => setPage(p)}
                            className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${
                              page === p
                                ? 'bg-primary-500 text-white shadow-sm'
                                : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:bg-slate-800/50'
                            }`}
                          >
                            {p}
                          </button>
                        )
                    )}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:bg-slate-800/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── Detail Modal ─── */}
      {selected && <DetailModal donation={selected} onClose={() => setSelected(null)} />}
    </>
  );
};

export default DonationHistory;
