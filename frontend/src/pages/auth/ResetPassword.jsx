import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, AlertTriangle, CheckCircle, ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import axios from 'axios';

const PasswordStrength = ({ password }) => {
  const checks = [
    { label: 'At least 6 characters', ok: password.length >= 6 },
    { label: 'Contains a number',     ok: /\d/.test(password) },
    { label: 'Contains a letter',     ok: /[a-zA-Z]/.test(password) },
  ];
  const score = checks.filter(c => c.ok).length;
  const bar   = ['bg-red-400', 'bg-amber-400', 'bg-emerald-400'][score - 1] || 'bg-slate-200';
  const label = ['', 'Weak', 'Fair', 'Strong'][score];

  if (!password) return null;
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${bar}`}
            style={{ width: `${(score / 3) * 100}%` }}
          />
        </div>
        <span className="text-[10px] font-bold text-slate-500">{label}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        {checks.map(c => (
          <span key={c.label} className={`text-[10px] font-semibold flex items-center gap-1.5 ${c.ok ? 'text-emerald-600' : 'text-slate-400'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${c.ok ? 'bg-emerald-400' : 'bg-slate-300'}`} />
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
};

const ResetPassword = () => {
  const { token } = useParams();
  const navigate  = useNavigate();

  const [password,    setPassword]    = useState('');
  const [confirm,     setConfirm]     = useState('');
  const [showPw,      setShowPw]      = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [success,     setSuccess]     = useState('');

  // Redirect after success
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => navigate('/login'), 3500);
      return () => clearTimeout(t);
    }
  }, [success, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password || !confirm) { setError('Please fill in both fields.'); return; }
    if (password.length < 6)   { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm)  { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const res = await axios.put(`/api/auth/reset-password/${token}`, { password });
      setSuccess(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again or request a new link.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full pl-11 pr-12 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-semibold outline-none';

  return (
    <div className="min-h-screen bg-slate-50 relative flex items-center justify-center p-6 overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary-200/20 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-secondary-200/30 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2" />

      <div className="w-full max-w-md relative z-10">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold mb-8 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Sign In
        </Link>

        <div className="bg-white/80 backdrop-blur-xl border border-slate-100/80 rounded-3xl p-8 md:p-10 shadow-2xl shadow-slate-200/50">

          {/* Logo */}
          <div className="flex flex-col items-center text-center mb-8">
            <Link to="/" className="flex items-center gap-2 mb-4 group">
              <div className="w-9 h-9 rounded-lg bg-primary-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-primary-500/20 group-hover:scale-105 transition-transform">
                R
              </div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900">ResQMeal</span>
            </Link>

            {success ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-8 h-8 text-emerald-500" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Password Reset!</h2>
                <p className="text-slate-400 text-xs mt-2 font-medium">Redirecting you to sign in…</p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center mb-4">
                  <Lock className="w-7 h-7 text-primary-500" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Set New Password</h2>
                <p className="text-slate-400 text-xs mt-2 font-medium">Choose a strong password for your ResQMeal account.</p>
              </>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-sm mb-6">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl text-sm">
                <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{success}</p>
                  <p className="text-xs mt-1 text-emerald-600 font-medium">You'll be redirected to Sign In in a few seconds.</p>
                </div>
              </div>
              <Link
                to="/login"
                className="w-full bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm py-4 rounded-2xl shadow-xl shadow-primary-500/10 transition-all text-center"
              >
                Go to Sign In Now
              </Link>
            </div>
          )}

          {/* Form */}
          {!success && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* New Password */}
              <div>
                <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={inputCls}
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <PasswordStrength password={password} />
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Confirm Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    placeholder="Re-enter your new password"
                    className={inputCls}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {confirm && password !== confirm && (
                  <p className="mt-1.5 text-[11px] text-red-500 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Passwords don't match
                  </p>
                )}
                {confirm && password === confirm && confirm.length >= 6 && (
                  <p className="mt-1.5 text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Passwords match
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary-500 hover:bg-primary-600 active:scale-[0.99] text-white font-bold text-sm py-4 rounded-2xl shadow-xl shadow-primary-500/10 transition-all duration-200 flex justify-center items-center gap-2 mt-2 disabled:opacity-60"
              >
                {loading
                  ? <><Loader2 className="w-5 h-5 animate-spin" /> Resetting…</>
                  : <><ShieldCheck className="w-5 h-5" /> Reset Password</>}
              </button>

              <p className="text-center text-xs text-slate-400 font-semibold">
                Remember your password?{' '}
                <Link to="/login" className="text-secondary-500 hover:underline">Sign in</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
