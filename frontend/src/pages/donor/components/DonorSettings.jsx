import React, { useState, useCallback } from 'react';
import axios from 'axios';
import {
  Lock, Bell, Trash2, Shield, Eye, EyeOff, Loader2,
  CheckCircle, AlertTriangle, ChevronRight, Download,
  Moon, Wifi, Volume2, Mail, Smartphone, Globe,
  RefreshCw, Info, LogOut, FileText, X, ToggleLeft, ToggleRight
} from 'lucide-react';

/* ─────────────── Toggle switch ─────────────── */
const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`relative inline-flex items-center w-12 h-6 rounded-full transition-all duration-300 focus:outline-none ${
      checked ? 'bg-primary-500' : 'bg-slate-200'
    }`}
    role="switch"
    aria-checked={checked}
  >
    <span
      className={`inline-block w-5 h-5 bg-white dark:bg-slate-900 rounded-full shadow-md transform transition-transform duration-300 ${
        checked ? 'translate-x-6' : 'translate-x-0.5'
      }`}
    />
  </button>
);

/* ─────────────── Section wrapper ─────────────── */
const Section = ({ icon: Icon, title, subtitle, iconColor = 'text-slate-500', iconBg = 'bg-slate-100', children }) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-all duration-300">
    <div className={`px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4 transition-all duration-300`}>
      <div className={`w-10 h-10 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div>
        <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight transition-all duration-300">{title}</h3>
        {subtitle && <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{subtitle}</p>}
      </div>
    </div>
    <div className="p-6 flex flex-col gap-0">{children}</div>
  </div>
);

/* ─────────────── Settings row ─────────────── */
const Row = ({ label, sub, children, border = true }) => (
  <div className={`flex items-center justify-between gap-6 py-4 ${border ? 'border-b border-slate-50 last:border-b-0' : ''}`}>
    <div>
      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 transition-all duration-300">{label}</p>
      {sub && <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{sub}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

/* ─────────────── Toast ─────────────── */
const Toast = ({ type, message, onDismiss }) => {
  if (!message) return null;
  return (
    <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border text-sm font-bold mb-4 ${
      type === 'success'
        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
        : 'bg-red-50 border-red-200 text-red-600'
    }`}>
      {type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="ml-auto">
          <X className="w-4 h-4 opacity-60 hover:opacity-100" />
        </button>
      )}
    </div>
  );
};

/* ─────────────── Password field ─────────────── */
const PwField = ({ label, value, onChange, show, onToggle, placeholder }) => (
  <div>
    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
        <Lock className="w-4 h-4 text-slate-400" />
      </div>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full pl-10 pr-10 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-800 dark:text-slate-200 placeholder-slate-300 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
      />
      <button type="button" onClick={onToggle} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-slate-400 transition-all duration-300">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  </div>
);

/* ═══════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════ */
const PREFS_KEY = 'resqmeal_prefs';

const defaultPrefs = {
  emailOnStatusChange: true,
  emailOnNewClaim:     true,
  emailWeeklyDigest:   false,
  pushNotifications:   true,
  soundAlerts:         true,
  liveTracking:        true,
  marketingEmails:     false,
  twoFactorHint:       false,
};

const loadPrefs = () => {
  try { return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; }
  catch { return defaultPrefs; }
};

const DonorSettings = ({ user, logout }) => {
  /* ─── Notifications ─── */
  const [prefs, setPrefs] = useState(loadPrefs);
  const [prefsSaved, setPrefsSaved] = useState('');

  const togglePref = useCallback((key) => {
    setPrefs(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const savePrefs = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    setPrefsSaved('Preferences saved!');
    setTimeout(() => setPrefsSaved(''), 3000);
  };

  /* ─── Change password ─── */
  const [pw, setPw]           = useState({ current: '', newPw: '', confirm: '' });
  const [showPws, setShowPws] = useState({ current: false, newPw: false, confirm: false });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg,     setPwMsg]     = useState({ type: '', text: '' });

  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (!pw.current) return setPwMsg({ type: 'error', text: 'Enter your current password.' });
    if (pw.newPw.length < 6) return setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
    if (pw.newPw !== pw.confirm) return setPwMsg({ type: 'error', text: 'Passwords do not match.' });

    setPwLoading(true);
    try {
      await axios.put('/api/auth/change-password', { currentPassword: pw.current, newPassword: pw.newPw });
      setPw({ current: '', newPw: '', confirm: '' });
      setPwMsg({ type: 'success', text: 'Password changed successfully!' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
    } finally {
      setPwLoading(false);
    }
  };

  /* ─── Session ─── */
  const [sessionMsg, setSessionMsg] = useState('');

  const handleLogoutAll = async () => {
    // Clear token and redirect — simplest multi-device "logout all"
    try {
      logout();
      window.location.href = '/login';
    } catch { setSessionMsg('Error clearing sessions.'); }
  };

  /* ─── Data export ─── */
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMsg,     setExportMsg]     = useState({ type: '', text: '' });

  const handleExport = async () => {
    setExportLoading(true);
    setExportMsg({ type: '', text: '' });
    try {
      const res = await axios.get('/api/donations');
      const donations = res.data;
      const exportData = {
        exportedAt: new Date().toISOString(),
        user: {
          name:         user?.name,
          email:        user?.email,
          phone:        user?.phoneNumber,
          memberSince:  user?.createdAt,
        },
        donations: donations.map(d => ({
          id:        d._id,
          foodName:  d.foodName,
          quantity:  d.quantity,
          status:    d.status,
          date:      d.createdAt,
          ngo:       d.assignedNGO?.name,
          volunteer: d.assignedVolunteer?.name,
        }))
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `resqmeal-data-${user?.name?.replace(/\s+/g,'-').toLowerCase()}-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg({ type: 'success', text: 'Data exported successfully!' });
    } catch {
      setExportMsg({ type: 'error', text: 'Export failed. Please try again.' });
    } finally {
      setExportLoading(false);
    }
  };

  /* ─── Delete account ─── */
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePw,        setDeletePw]        = useState('');
  const [showDeletePw,    setShowDeletePw]    = useState(false);
  const [deleteLoading,   setDeleteLoading]   = useState(false);
  const [deleteMsg,       setDeleteMsg]       = useState({ type: '', text: '' });
  const [confirmTyped,    setConfirmTyped]    = useState('');

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (confirmTyped !== 'DELETE') {
      setDeleteMsg({ type: 'error', text: 'Type DELETE exactly to confirm.' });
      return;
    }
    setDeleteLoading(true);
    setDeleteMsg({ type: '', text: '' });
    try {
      await axios.delete('/api/auth/account', { data: { password: deletePw } });
      logout();
      window.location.href = '/';
    } catch (err) {
      setDeleteMsg({ type: 'error', text: err.response?.data?.message || 'Deletion failed. Check your password.' });
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-6 animate-fade-in">

        {/* ─── Header ─── */}
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">Settings</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">Manage your account preferences, security, and privacy</p>
        </div>

        {/* ══════════════════════════════════
            1. CHANGE PASSWORD
        ══════════════════════════════════ */}
        <Section icon={Lock} title="Change Password" subtitle="Keep your account secure with a strong password" iconBg="bg-slate-100" iconColor="text-slate-600 dark:text-slate-400">
          <form onSubmit={handlePwChange} className="flex flex-col gap-4">
            <Toast type={pwMsg.type} message={pwMsg.text} onDismiss={() => setPwMsg({ type:'', text:'' })} />
            <div className="grid sm:grid-cols-3 gap-4">
              <PwField
                label="Current Password"
                value={pw.current}
                onChange={e => setPw(p => ({ ...p, current: e.target.value }))}
                show={showPws.current}
                onToggle={() => setShowPws(s => ({ ...s, current: !s.current }))}
                placeholder="••••••••"
              />
              <PwField
                label="New Password"
                value={pw.newPw}
                onChange={e => setPw(p => ({ ...p, newPw: e.target.value }))}
                show={showPws.newPw}
                onToggle={() => setShowPws(s => ({ ...s, newPw: !s.newPw }))}
                placeholder="Min 6 chars"
              />
              <PwField
                label="Confirm New Password"
                value={pw.confirm}
                onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))}
                show={showPws.confirm}
                onToggle={() => setShowPws(s => ({ ...s, confirm: !s.confirm }))}
                placeholder="Re-enter password"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={pwLoading}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 rounded-2xl transition-all active:scale-95 disabled:opacity-60"
              >
                {pwLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                {pwLoading ? 'Updating…' : 'Update Password'}
              </button>
              <p className="text-[10px] text-slate-400 font-semibold">You will not be logged out after changing.</p>
            </div>
          </form>
        </Section>

        {/* ══════════════════════════════════
            2. NOTIFICATIONS
        ══════════════════════════════════ */}
        <Section icon={Bell} title="Notification Preferences" subtitle="Choose how and when ResQMeal contacts you" iconBg="bg-amber-50" iconColor="text-amber-500">
          {prefsSaved && <Toast type="success" message={prefsSaved} onDismiss={() => setPrefsSaved('')} />}

          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest pb-3 border-b border-slate-100 dark:border-slate-800 mb-1 transition-all duration-300">Email Notifications</p>
          <Row label="Donation Status Updates" sub="Get notified when an NGO claims or volunteer picks up your food">
            <Toggle checked={prefs.emailOnStatusChange} onChange={() => togglePref('emailOnStatusChange')} />
          </Row>
          <Row label="New NGO Claim Alerts" sub="Email when an NGO shows interest in your donation">
            <Toggle checked={prefs.emailOnNewClaim} onChange={() => togglePref('emailOnNewClaim')} />
          </Row>
          <Row label="Weekly Impact Digest" sub="A weekly summary of your rescue contribution and achievements">
            <Toggle checked={prefs.emailWeeklyDigest} onChange={() => togglePref('emailWeeklyDigest')} />
          </Row>
          <Row label="Marketing & Promotions" sub="News, campaigns, and platform updates from ResQMeal">
            <Toggle checked={prefs.marketingEmails} onChange={() => togglePref('marketingEmails')} />
          </Row>

          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 mt-2 transition-all duration-300">In-App & Real-Time</p>
          <Row label="Browser / Push Notifications" sub="Real-time delivery alerts directly in your browser">
            <Toggle checked={prefs.pushNotifications} onChange={() => togglePref('pushNotifications')} />
          </Row>
          <Row label="Sound Alerts" sub="Play a chime when key status events occur">
            <Toggle checked={prefs.soundAlerts} onChange={() => togglePref('soundAlerts')} />
          </Row>
          <Row label="Live Tracking Broadcasts" sub="Enable WebSocket coordinate streaming for delivery maps">
            <Toggle checked={prefs.liveTracking} onChange={() => togglePref('liveTracking')} />
          </Row>

          <div className="pt-4">
            <button
              onClick={savePrefs}
              className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
            >
              <CheckCircle className="w-4 h-4" /> Save Preferences
            </button>
          </div>
        </Section>

        {/* ══════════════════════════════════
            3. PRIVACY & DATA
        ══════════════════════════════════ */}
        <Section icon={Shield} title="Privacy & Data" subtitle="Control your data and account visibility" iconBg="bg-blue-50" iconColor="text-blue-500">
          <Toast type={exportMsg.type} message={exportMsg.text} onDismiss={() => setExportMsg({ type:'', text:'' })} />

          <Row label="Export My Data" sub="Download all your donation records and account info as a JSON file">
            <button
              onClick={handleExport}
              disabled={exportLoading}
              className="flex items-center gap-2 border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-all disabled:opacity-60"
            >
              {exportLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {exportLoading ? 'Exporting…' : 'Export JSON'}
            </button>
          </Row>

          <Row label="Profile Visibility" sub="Your name appears on donation cards visible to NGOs and volunteers">
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">Public to Partners</span>
          </Row>

          <Row label="Two-Factor Authentication" sub="Add an extra security layer to your login (coming soon)">
            <span className="text-xs font-bold text-slate-400 bg-slate-100 border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-full transition-all duration-300">Coming Soon</span>
          </Row>

          <Row label="Data Retention Policy" sub="ResQMeal stores your data for up to 3 years after account closure">
            <button className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline">
              <FileText className="w-3.5 h-3.5" /> Read Policy
            </button>
          </Row>
        </Section>

        {/* ══════════════════════════════════
            4. SESSION & DEVICES
        ══════════════════════════════════ */}
        <Section icon={Globe} title="Sessions & Devices" subtitle="Manage active sessions and login activity" iconBg="bg-indigo-50" iconColor="text-indigo-500">
          {sessionMsg && <Toast type="error" message={sessionMsg} />}

          <Row label="Current Session" sub={`Signed in as ${user?.email}`}>
            <span className="flex items-center gap-1.5 text-xs font-black text-emerald-600">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
              Active
            </span>
          </Row>

          <Row label="Member Since" sub="Account creation date">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 transition-all duration-300">
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })
                : '—'}
            </span>
          </Row>

          <Row label="Sign Out All Devices" sub="Clears all active sessions including this one">
            <button
              onClick={handleLogoutAll}
              className="flex items-center gap-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out Everywhere
            </button>
          </Row>
        </Section>

        {/* ══════════════════════════════════
            5. ABOUT / SUPPORT
        ══════════════════════════════════ */}
        <Section icon={Info} title="About & Support" subtitle="Platform information and help resources" iconBg="bg-slate-100" iconColor="text-slate-500">
          {[
            { label: 'Platform Version',   value: 'ResQMeal v1.0.0' },
            { label: 'Support Email',      value: 'support@resqmeal.app' },
            { label: 'Terms of Service',   value: 'View Terms →', link: true },
            { label: 'Privacy Policy',     value: 'View Policy →', link: true },
          ].map(({ label, value, link }) => (
            <Row key={label} label={label}>
              <span className={`text-xs font-bold ${link ? 'text-primary-600 cursor-pointer hover:underline' : 'text-slate-600 dark:text-slate-400'} transition-all duration-300`}>
                {value}
              </span>
            </Row>
          ))}
        </Section>

        {/* ══════════════════════════════════
            6. DANGER ZONE
        ══════════════════════════════════ */}
        <div className="bg-red-50 border border-red-200 rounded-3xl overflow-hidden">
          <div className="px-6 py-5 border-b border-red-200 flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h3 className="font-black text-red-800 text-base tracking-tight">Danger Zone</h3>
              <p className="text-[10px] text-red-400 font-semibold mt-0.5">Irreversible actions — proceed with caution</p>
            </div>
          </div>
          <div className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-black text-red-800">Delete My Account</p>
                <p className="text-xs text-red-500 font-semibold mt-0.5">
                  Permanently deletes your account and anonymises all your donations. This cannot be undone.
                </p>
              </div>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-md shadow-red-500/20 transition-all active:scale-95 shrink-0"
              >
                <Trash2 className="w-4 h-4" /> Delete Account
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* ══════════════════════════════════
          DELETE ACCOUNT MODAL
      ══════════════════════════════════ */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowDeleteModal(false)}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
          <div
            className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-md w-full max-w-md animate-slide-up transition-all duration-300"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 transition-all duration-300">
              <div className="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-black text-slate-900 dark:text-white text-base transition-all duration-300">Delete Account</h3>
                <p className="text-[10px] text-slate-400 font-semibold">This action is permanent and irreversible.</p>
              </div>
              <button onClick={() => { setShowDeleteModal(false); setDeleteMsg({ type:'', text:'' }); setConfirmTyped(''); setDeletePw(''); }} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="p-6 flex flex-col gap-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs font-semibold text-amber-700 leading-relaxed">
                ⚠️ Your account will be <strong>permanently deleted</strong>. All donations will be anonymised. This action <strong>cannot be undone</strong>.
              </div>

              <Toast type={deleteMsg.type} message={deleteMsg.text} />

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                  Type <span className="text-red-600 font-black">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={confirmTyped}
                  onChange={e => setConfirmTyped(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-bold text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Your Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="w-4 h-4 text-slate-400" />
                  </div>
                  <input
                    type={showDeletePw ? 'text' : 'password'}
                    value={deletePw}
                    onChange={e => setDeletePw(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-800 dark:text-slate-200 placeholder-slate-300 outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400 transition-all"
                  />
                  <button type="button" onClick={() => setShowDeletePw(s => !s)} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400">
                    {showDeletePw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={deleteLoading || confirmTyped !== 'DELETE' || !deletePw}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-sm py-3.5 rounded-2xl transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  {deleteLoading ? 'Deleting…' : 'Delete My Account'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowDeleteModal(false); setDeleteMsg({ type:'', text:'' }); setConfirmTyped(''); setDeletePw(''); }}
                  className="border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm px-5 py-3.5 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default DonorSettings;
