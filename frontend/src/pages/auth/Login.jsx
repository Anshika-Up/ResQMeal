import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertTriangle, CheckCircle, ArrowLeft, KeyRound, Send, Loader2 } from 'lucide-react';
import axios from 'axios';
import useAuth from '../../hooks/useAuth';

const Login = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const getRoleMessage = (role) => {
    switch (role) {
      case 'donor':      return 'Thank you for rescuing food! Redirecting to your donor dashboard...';
      case 'ngo_admin':  return 'Preparing to manage donations. Redirecting to your NGO portal...';
      case 'volunteer':  return 'Ready to serve! Redirecting to your volunteer dashboard...';
      case 'super_admin':return 'Access granted. Redirecting to administration dashboard...';
      default:           return 'Logged in successfully! Redirecting to your dashboard...';
    }
  };

  // Login state
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState('');
  const [success,      setSuccess]      = useState('');
  const [loggedInUser, setLoggedInUser] = useState(null);

  // Forgot password state
  const [showForgot,   setShowForgot]   = useState(false);
  const [fpEmail,      setFpEmail]      = useState('');
  const [fpLoading,    setFpLoading]    = useState(false);
  const [fpError,      setFpError]      = useState('');
  const [fpSuccess,    setFpSuccess]    = useState('');

  /* ─── Login handler ─── */
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) { setError('Please fill in all fields.'); return; }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) { setError('Please enter a valid email address.'); return; }

    try {
      const res = await login(email, password);
      if (res.success) {
        setLoggedInUser(res.user);
        setSuccess('Logged in successfully!');
        setTimeout(() => {
          switch (res.user.role) {
            case 'donor':      navigate('/donor');     break;
            case 'ngo_admin':  navigate('/ngo');       break;
            case 'volunteer':  navigate('/volunteer'); break;
            case 'super_admin':navigate('/admin');     break;
            default:           navigate('/');
          }
        }, 1500);
      } else {
        setError(res.error || 'Invalid credentials. Please try again.');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    }
  };

  /* ─── Forgot Password handler ─── */
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setFpError('');
    setFpSuccess('');

    if (!fpEmail) { setFpError('Please enter your email address.'); return; }

    setFpLoading(true);
    try {
      const res = await axios.post('/api/auth/forgot-password', { email: fpEmail });
      setFpSuccess(res.data.message);
      setFpEmail('');
    } catch (err) {
      setFpError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setFpLoading(false);
    }
  };

  /* ─── Shared input styles ─── */
  const inputCls = 'w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none';

  return (
    <div className="min-h-screen bg-slate-50 relative flex items-center justify-center p-6 overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-secondary-200/30 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-secondary-200/40 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2" />

      <div className="w-full max-w-md relative z-10">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold mb-8 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Homepage
        </Link>

        {/* Card */}
        <div className="bg-white/80 backdrop-blur-xl border border-slate-100/80 rounded-3xl p-8 md:p-10 shadow-2xl shadow-slate-200/50 overflow-hidden relative">

          {/* Premium Success Overlay */}
          {success && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-10 text-center animate-in fade-in duration-300">
              <style>{`
                @keyframes stroke {
                  100% { stroke-dashoffset: 0; }
                }
                @keyframes scale {
                  0%, 100% { transform: none; }
                  50% { transform: scale3d(1.1, 1.1, 1); }
                }
                @keyframes fill {
                  100% { box-shadow: inset 0px 0px 0px 30px #10b981; }
                }
                .checkmark__circle {
                  stroke-dasharray: 166;
                  stroke-dashoffset: 166;
                  stroke-width: 2;
                  stroke-miterlimit: 10;
                  stroke: #10b981;
                  fill: none;
                  animation: stroke 0.6s cubic-bezier(0.65, 0, 0.45, 1) forwards;
                }
                .checkmark {
                  width: 72px;
                  height: 72px;
                  border-radius: 50%;
                  display: block;
                  stroke-width: 2;
                  stroke: #fff;
                  stroke-miterlimit: 10;
                  box-shadow: inset 0px 0px 0px #10b981;
                  animation: fill .4s ease-in-out .4s forwards, scale .3s ease-in-out .9s forwards;
                }
                .checkmark__check {
                  transform-origin: 50% 50%;
                  stroke-dasharray: 48;
                  stroke-dashoffset: 48;
                  animation: stroke 0.3s cubic-bezier(0.65, 0, 0.45, 1) 0.8s forwards;
                }
                @keyframes progress {
                  0% { width: 0%; }
                  100% { width: 100%; }
                }
                .success-progress-bar {
                  animation: progress 1.5s linear forwards;
                }
              `}</style>
              
              <div className="relative mb-6">
                {/* Floating sparkles */}
                <div className="absolute -top-2 -left-2 w-3 h-3 bg-amber-400 rounded-full animate-ping opacity-75" />
                <div className="absolute -bottom-1 -right-3 w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                <div className="absolute -top-3 right-6 w-2.5 h-2.5 bg-blue-400 rounded-full animate-pulse" />
                
                <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                  <circle className="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
                  <path className="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
                </svg>
              </div>

              <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">
                Welcome Back, {loggedInUser?.name || 'User'}!
              </h3>
              <p className="text-slate-500 text-sm font-semibold mb-8 max-w-xs leading-relaxed">
                {getRoleMessage(loggedInUser?.role)}
              </p>

              {/* Progress bar container */}
              <div className="w-48 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-500 h-full success-progress-bar rounded-full" />
              </div>
            </div>
          )}

          {/* ═══════════════ LOGIN VIEW ═══════════════ */}
          <div
            className="transition-all duration-400"
            style={{
              opacity: showForgot ? 0 : 1,
              transform: showForgot ? 'translateX(-30px)' : 'translateX(0)',
              pointerEvents: showForgot ? 'none' : 'auto',
              position: showForgot ? 'absolute' : 'relative',
              inset: 0,
              padding: showForgot ? '32px 40px' : undefined
            }}
          >
            {/* Logo & Header */}
            <div className="flex flex-col items-center text-center mb-8">
              <Link to="/" className="flex items-center gap-2 mb-4 group">
                <div className="w-9 h-9 rounded-lg bg-primary-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-primary-500/20 group-hover:scale-105 transition-transform">
                  R
                </div>
                <span className="font-extrabold text-xl tracking-tight text-slate-900">ResQMeal</span>
              </Link>
              <h2 className="text-2xl font-black text-slate-900 font-sans tracking-tight">Welcome Back</h2>
              <p className="text-slate-400 text-xs mt-1 font-medium">Enter your credentials to manage surplus rescue food</p>
            </div>

            {/* Alerts */}
            {error && (
              <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-sm mb-6">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="flex flex-col gap-5">
              {/* Email */}
              <div>
                <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-slate-700 font-bold text-xs uppercase tracking-wider">Password</label>
                  <button
                    type="button"
                    onClick={() => { setShowForgot(true); setError(''); setSuccess(''); setFpEmail(email); }}
                    className="text-xs font-bold text-secondary-500 hover:text-secondary-700 hover:underline transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password..."
                    className={`${inputCls} pr-12`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary-500 hover:bg-secondary-600 active:scale-[0.99] text-white font-bold text-sm py-4 rounded-2xl shadow-xl shadow-secondary-500/10 transition-all duration-200 flex justify-center items-center gap-2 mt-2 disabled:bg-secondary-300"
              >
                {loading
                  ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : 'Sign In'}
              </button>
            </form>

            <div className="text-center mt-8 text-xs font-semibold text-slate-400 border-t border-slate-100 pt-6">
              New to ResQMeal?{' '}
              <Link to="/register" className="text-secondary-500 hover:underline">Create an account</Link>
            </div>
          </div>

          {/* ═══════════════ FORGOT PASSWORD VIEW ═══════════════ */}
          <div
            className="transition-all duration-400"
            style={{
              opacity: showForgot ? 1 : 0,
              transform: showForgot ? 'translateX(0)' : 'translateX(30px)',
              pointerEvents: showForgot ? 'auto' : 'none',
              position: showForgot ? 'relative' : 'absolute',
              inset: 0
            }}
          >
            {/* Back to login */}
            <button
              onClick={() => { setShowForgot(false); setFpError(''); setFpSuccess(''); }}
              className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold mb-6 transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Sign In
            </button>

            {/* Header */}
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center mb-4">
                <KeyRound className="w-7 h-7 text-primary-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Forgot Password?</h2>
              <p className="text-slate-400 text-xs mt-2 font-medium leading-relaxed max-w-xs">
                No worries! Enter your email and we'll send you a secure reset link valid for <strong>15 minutes</strong>.
              </p>
            </div>

            {/* Alerts */}
            {fpError && (
              <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-sm mb-5">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{fpError}</span>
              </div>
            )}
            {fpSuccess && (
              <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl text-sm mb-5">
                <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{fpSuccess}</p>
                  <p className="text-xs mt-1 text-emerald-600 font-medium">Check your inbox (and spam folder). The link expires in 15 minutes.</p>
                </div>
              </div>
            )}

            {/* Form */}
            {!fpSuccess && (
              <form onSubmit={handleForgotPassword} className="flex flex-col gap-5">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Your Email Address</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      value={fpEmail}
                      onChange={e => setFpEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={inputCls}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={fpLoading}
                  className="w-full bg-primary-500 hover:bg-primary-600 active:scale-[0.99] text-white font-bold text-sm py-4 rounded-2xl shadow-xl shadow-primary-500/10 transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-60"
                >
                  {fpLoading
                    ? <><Loader2 className="w-5 h-5 animate-spin" /> Sending…</>
                    : <><Send className="w-4 h-4" /> Send Reset Link</>}
                </button>
              </form>
            )}

            {fpSuccess && (
              <button
                onClick={() => { setShowForgot(false); setFpSuccess(''); }}
                className="w-full border border-slate-200 text-slate-700 font-bold text-sm py-4 rounded-2xl hover:bg-slate-50 transition-all mt-2"
              >
                Return to Sign In
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;
