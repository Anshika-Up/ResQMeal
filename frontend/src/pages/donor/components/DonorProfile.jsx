import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import {
  User, Mail, Phone, MapPin, Building2, Camera, Save,
  CheckCircle, AlertTriangle, Loader2, Edit3, Lock,
  CalendarDays, Package, BadgeCheck, X, Eye, EyeOff
} from 'lucide-react';

/* ─────────────── reusable input field ─────────────── */
const Field = ({ icon: Icon, label, id, type = 'text', value, onChange, readOnly = false, placeholder = '', children }) => (
  <div>
    <label htmlFor={id} className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
        <Icon className="w-4 h-4" />
      </div>
      {children ?? (
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          readOnly={readOnly}
          className={`w-full pl-10 pr-4 py-3 rounded-2xl text-sm font-semibold outline-none border transition-all ${
            readOnly
              ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-400 cursor-not-allowed select-none'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-300 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500'
          }`}
        />
      )}
    </div>
  </div>
);

/* ═══════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════ */
const DonorProfile = ({ user, donations, setUser }) => {
  /* ─── form state (pre-filled from user) ─── */
  const [form, setForm] = useState({
    name:         user?.name         ?? '',
    email:        user?.email        ?? '',
    phoneNumber:  user?.phoneNumber  ?? '',
    address:      user?.address      ?? '',
    organization: user?.organization ?? '',
  });

  /* ─── photo state ─── */
  const [preview,  setPreview]  = useState(user?.profileImage || null);
  const [photoFile,setPhotoFile]= useState(null);
  const fileRef = useRef(null);

  /* ─── password change ─── */
  const [showPwSection, setShowPwSection] = useState(false);
  const [pw, setPw] = useState({ current: '', newPw: '', confirm: '' });
  const [showPws, setShowPws] = useState({ current: false, newPw: false, confirm: false });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  /* ─── save state ─── */
  const [saving,    setSaving]    = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveOk,    setSaveOk]    = useState('');
  const [editing,   setEditing]   = useState(false);

  /* Sync form if user changes externally */
  useEffect(() => {
    if (user) {
      setForm({
        name:         user.name         ?? '',
        email:        user.email        ?? '',
        phoneNumber:  user.phoneNumber  ?? '',
        address:      user.address      ?? '',
        organization: user.organization ?? '',
      });
      setPreview(user.profileImage || null);
    }
  }, [user]);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  /* ─── avatar pick ─── */
  const handleAvatarPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  /* ─── save profile ─── */
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveOk('');

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photoFile) fd.append('profileImage', photoFile);

      const res = await axios.put('/api/auth/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Update AuthContext user
      setUser(res.data);
      setPhotoFile(null);
      setEditing(false);
      setSaveOk('Profile updated successfully!');
      setTimeout(() => setSaveOk(''), 4000);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  /* ─── change password ─── */
  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!pw.current) { setPwError('Enter your current password.'); return; }
    if (pw.newPw.length < 6) { setPwError('New password must be at least 6 characters.'); return; }
    if (pw.newPw !== pw.confirm) { setPwError('New passwords do not match.'); return; }

    setPwLoading(true);
    try {
      await axios.put('/api/auth/change-password', {
        currentPassword: pw.current,
        newPassword: pw.newPw
      });
      setPwSuccess('Password changed successfully!');
      setPw({ current: '', newPw: '', confirm: '' });
      setTimeout(() => { setPwSuccess(''); setShowPwSection(false); }, 3000);
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setPwLoading(false);
    }
  };

  /* ─── computed read-only stats ─── */
  const totalDonations = donations?.length ?? 0;
  const completedDonations = donations?.filter(d => ['DELIVERED','COMPLETED'].includes(d.status)).length ?? 0;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';

  /* ─── avatar display ─── */
  const initials = (user?.name || 'U').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

  return (
    <div className="flex flex-col gap-6 animate-fade-in max-w-4xl">

      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">My Profile</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">Manage your personal information and account settings</p>
        </div>
        {!editing ? (
          <button
            onClick={() => { setEditing(true); setSaveOk(''); setSaveError(''); }}
            className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
          >
            <Edit3 className="w-4 h-4" /> Edit Profile
          </button>
        ) : (
          <button
            onClick={() => { setEditing(false); setSaveError(''); setPhotoFile(null); setPreview(user?.profileImage || null); }}
            className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm px-5 py-3 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
        )}
      </div>

      {/* ─── Toast messages ─── */}
      {saveOk && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 rounded-2xl text-sm font-bold">
          <CheckCircle className="w-5 h-5 shrink-0" /> {saveOk}
        </div>
      )}
      {saveError && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-600 px-5 py-4 rounded-2xl text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" /> {saveError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">

        {/* ═══ LEFT: Avatar + Read-only stats ═══ */}
        <div className="lg:col-span-4 flex flex-col gap-5">

          {/* Avatar card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center gap-4 transition-all duration-300">
            <div className="relative group">
              {preview ? (
                <img
                  src={preview}
                  alt="Profile"
                  className="w-28 h-28 rounded-3xl object-cover shadow-sm border-4 border-white"
                  onError={() => setPreview(null)}
                />
              ) : (
                <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary-500 to-orange-500 flex items-center justify-center text-white font-black text-4xl shadow-sm border-4 border-white">
                  {initials}
                </div>
              )}
              {editing && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="absolute inset-0 rounded-3xl bg-slate-900/40 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Camera className="w-6 h-6 text-white" />
                  <span className="text-[10px] text-white font-black uppercase tracking-wider">Change</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarPick} />
            </div>

            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-lg transition-all duration-300">{user?.name}</h3>
              <span className="inline-block mt-1.5 text-[10px] bg-primary-50 border border-primary-100 text-primary-700 px-3 py-0.5 rounded-full font-black uppercase tracking-wider">
                Donor
              </span>
            </div>

            {editing && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 text-xs font-bold text-primary-600 hover:text-primary-700 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" /> Upload New Photo
              </button>
            )}
            {photoFile && (
              <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> {photoFile.name} selected
              </p>
            )}
          </div>

          {/* Read-only stats */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col gap-4 transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Account Stats</p>

            {[
              { icon: CalendarDays, label: 'Member Since',       value: memberSince },
              { icon: Package,      label: 'Total Donations',    value: totalDonations.toString() },
              { icon: CheckCircle,  label: 'Completed Rescues',  value: completedDonations.toString() },
              { icon: BadgeCheck,   label: 'Account Status',     value: 'Verified Donor', green: true },
            ].map(({ icon: Icon, label, value, green }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${green ? 'text-emerald-500' : 'text-slate-400'}`} />
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
                  <p className={`text-sm font-bold ${green ? 'text-emerald-600' : 'text-slate-800 dark:text-slate-200'} transition-all duration-300`}>{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ═══ RIGHT: Editable form ═══ */}
        <div className="lg:col-span-8 flex flex-col gap-5">

          {/* Profile form */}
          <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col gap-5 transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-4 transition-all duration-300">
              Personal Information
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                icon={User}
                label="Full Name"
                id="name"
                value={form.name}
                onChange={set('name')}
                readOnly={!editing}
                placeholder="Your full name"
              />
              <Field
                icon={Mail}
                label="Email Address"
                id="email"
                type="email"
                value={form.email}
                onChange={set('email')}
                readOnly={!editing}
                placeholder="you@example.com"
              />
              <Field
                icon={Phone}
                label="Phone Number"
                id="phone"
                type="tel"
                value={form.phoneNumber}
                onChange={set('phoneNumber')}
                readOnly={!editing}
                placeholder="+91 XXXXX XXXXX"
              />
              <Field
                icon={Building2}
                label="Organization (optional)"
                id="org"
                value={form.organization}
                onChange={set('organization')}
                readOnly={!editing}
                placeholder="Restaurant, company, etc."
              />
            </div>

            <Field
              icon={MapPin}
              label="Address"
              id="address"
              value={form.address}
              onChange={set('address')}
              readOnly={!editing}
              placeholder="Your full address"
            />

            {editing && (
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => { setEditing(false); setSaveError(''); }}
                  className="border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm px-5 py-3.5 rounded-2xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>

          {/* Change Password */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col gap-4 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-slate-500" />
                </div>
                <div>
                  <p className="font-black text-slate-800 dark:text-slate-200 text-sm transition-all duration-300">Password & Security</p>
                  <p className="text-[10px] text-slate-400 font-semibold">Change your account password</p>
                </div>
              </div>
              <button
                onClick={() => { setShowPwSection(s => !s); setPwError(''); setPwSuccess(''); }}
                className={`text-xs font-bold px-4 py-2 rounded-xl border transition-all ${
                  showPwSection
                    ? 'bg-slate-100 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    : 'bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100'
                }`}
              >
                {showPwSection ? 'Cancel' : 'Change Password'}
              </button>
            </div>

            {showPwSection && (
              <form onSubmit={handlePwChange} className="flex flex-col gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 transition-all duration-300">
                {pwError && (
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 px-4 py-3 rounded-xl text-xs font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {pwError}
                  </div>
                )}
                {pwSuccess && (
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 border border-emerald-100 px-4 py-3 rounded-xl text-xs font-bold">
                    <CheckCircle className="w-4 h-4 shrink-0" /> {pwSuccess}
                  </div>
                )}

                {[
                  { key: 'current', label: 'Current Password',    placeholder: '••••••••' },
                  { key: 'newPw',   label: 'New Password',        placeholder: 'Min 6 characters' },
                  { key: 'confirm', label: 'Confirm New Password',placeholder: 'Re-enter new password' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPws[key] ? 'text' : 'password'}
                        value={pw[key]}
                        onChange={e => setPw(p => ({ ...p, [key]: e.target.value }))}
                        placeholder={placeholder}
                        className="w-full pl-10 pr-10 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-800 dark:text-slate-200 placeholder-slate-300 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPws(s => ({ ...s, [key]: !s[key] }))}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-slate-400 transition-all duration-300"
                      >
                        {showPws[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={pwLoading}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm px-5 py-3.5 rounded-2xl transition-all active:scale-95 disabled:opacity-60 w-fit"
                >
                  {pwLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  {pwLoading ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonorProfile;
