import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import useAuth from '../hooks/useAuth';
import axios from 'axios';
import { 
  Heart, 
  MapPin, 
  Clock, 
  Navigation, 
  ShieldCheck, 
  UserCheck, 
  Bell, 
  ArrowRight,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  Package,
  Truck,
  Sparkles
} from 'lucide-react';

const Home = () => {
  const { user } = useAuth();
  const [activeRole, setActiveRole] = useState('donor');

  const getDashboardPath = (role) => {
    switch (role) {
      case 'donor': return '/donor';
      case 'ngo_admin': return '/ngo';
      case 'volunteer': return '/volunteer';
      case 'super_admin': return '/admin';
      default: return '/';
    }
  };

  const getDashboardLabel = (role) => {
    switch (role) {
      case 'donor': return 'Donate Surplus Food';
      case 'ngo_admin': return 'Claim Available Food';
      case 'volunteer': return 'View Rescue Missions';
      case 'super_admin': return 'Manage Platform';
      default: return 'Go to Dashboard';
    }
  };
  
  // Real stats state initialized with fallback mock stats
  const [impactStats, setImpactStats] = useState({
    mealsRescued: 54200,
    successfulRescues: 1200,
    verifiedNGOs: 120,
    activeVolunteers: 1500,
    rescueSuccessRate: 98
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get('/api/public/impact/stats');
        if (res.data) {
          setImpactStats(res.data);
        }
      } catch (err) {
        console.warn('Could not load public impact stats, using default metrics.');
      }
    };
    fetchStats();
  }, []);

  const ecosystemRoles = {
    donor: {
      title: 'Food Donors',
      subtitle: 'Restaurants, Wedding Halls, Offices, & Households',
      desc: 'Quickly upload details of surplus food, set expiry thresholds, specify pickup instructions, and track NGO pickups in real time.',
      bullets: [
        'Prevent fresh food from entering landfills',
        'Receive live maps of volunteer collection runs',
        'Obtain verified delivery logs for community tax offsets'
      ],
      cta: 'Start Donating Surplus',
      link: '/register?role=donor'
    },
    ngo: {
      title: 'NGOs & Charities',
      subtitle: 'Verified Non-Profits & Food Banks',
      desc: 'Receive real-time notifications for nearby surplus food donations within your service radius. Lock, assign delivery routes, and log beneficiaries.',
      bullets: [
        'Customize notification radius dynamically',
        'Secure logistics assignments with single-tap locks',
        'Manage local shelter beneficiaries and rosters'
      ],
      cta: 'Register NGO for Verification',
      link: '/register?role=ngo_admin'
    },
    volunteer: {
      title: 'Passionate Volunteers',
      subtitle: 'The Hands-On Transport Fleet',
      desc: 'Accept assignments, navigate using integrated direction maps, stream live coordinates, and upload photo confirmations of handovers.',
      bullets: [
        'Secure local rescue missions from approved NGOs',
        'Ensure rapid transport before food expiry triggers',
        'Upload delivery proof photos to confirm handover'
      ],
      cta: 'Join Delivery Fleet',
      link: '/register?role=volunteer'
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      <Navbar />

      {/* --- HERO SECTION WITH BG IMAGE --- */}
      <section className="relative w-full min-h-[75vh] md:min-h-[85vh] flex items-center justify-center overflow-hidden bg-slate-900 transition-colors duration-300">
        
        {/* Background Image aligned to the right side */}
        <img 
          src="/herosection_image.png" 
          alt="Food Rescue Background" 
          className="absolute inset-0 w-full h-full object-cover object-center md:object-right select-none z-0 opacity-80 md:opacity-95" 
        />
        {/* Gradient Overlay for blending and text readability (dark backdrop on both themes for high contrast) */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-950/60 md:bg-gradient-to-r md:from-slate-950/95 md:via-slate-950/70 md:to-transparent z-10"></div>
 
        {/* Content Container (overlay text on top) */}
        <div className="relative z-20 max-w-7xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-12 gap-12 w-full items-center">
          <div className="md:col-span-8 lg:col-span-7 flex flex-col gap-6 text-left">
            <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-900/30 text-primary-400 px-3.5 py-1.5 rounded-full text-xs font-semibold w-fit">
              <Heart className="w-3.5 h-3.5 fill-primary-500 text-primary-500" />
              Empowering Communities to Combat Hunger
            </div>
            
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-[1.1] font-sans">
              <span className="text-white">Rescue Surplus Food.</span><br />
              <span className="bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent">
                Feed Hungry Lives.
              </span>
            </h1>
            
            <p className="text-sm md:text-base text-slate-300 max-w-xl leading-relaxed font-bold">
              ResQMeal connects local businesses and food donors with verified NGOs and volunteer fleets in real time to rescue surplus food before it goes to waste.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <Link 
                to={user ? getDashboardPath(user.role) : "/join"}
                className="group bg-primary-500 hover:bg-primary-600 text-white font-extrabold px-6 py-4 rounded-2xl shadow-xl shadow-primary-500/15 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-widest active:scale-[0.98]"
              >
                {user ? getDashboardLabel(user.role) : "Get Started"}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link 
                to="/how-it-works"
                className="bg-slate-900/80 backdrop-blur-sm border border-slate-800 text-slate-300 hover:bg-slate-800 font-bold px-6 py-4 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
              >
                See How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- REAL IMPACT STATS --- */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-150 dark:border-slate-800/80 py-12 shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { val: impactStats.mealsRescued.toLocaleString() + '+', label: 'Meals Rescued', color: 'text-primary-500' },
            { val: impactStats.successfulRescues.toLocaleString() + '+', label: 'Completed Rescues', color: 'text-secondary-500' },
            { val: impactStats.verifiedNGOs.toString(), label: 'Verified NGOs', color: 'text-blue-500' },
            { val: impactStats.rescueSuccessRate.toString() + '%', label: 'Success Rate', color: 'text-purple-500' }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center justify-center text-center">
              <span className={`text-3xl md:text-5xl font-black ${item.color} tracking-tight font-sans`}>
                {item.val}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest mt-2 block">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* --- SHORT PROBLEM STATEMENT --- */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <span className="text-[10px] font-black tracking-widest text-rose-500 uppercase">The Coordination Problem</span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white font-sans tracking-tight">
            Why Does Fresh, Edible Food Go to Waste?
          </h2>
        </div>
        <p className="text-xs md:text-sm text-slate-600 dark:text-slate-350 leading-relaxed font-semibold max-w-2xl mx-auto">
          Caterers, wedding halls, and restaurants cannot store surplus food, yet local shelters are in desperate need. The bottleneck has always been **coordination**: matching donor expiry windows with verified NGO dispatch fleets in real-time. ResQMeal bridges this gap instantly.
        </p>
      </section>

      {/* --- SOLUTION & HOW IT WORKS PREVIEW --- */}
      <section className="bg-slate-100 dark:bg-slate-900/40 border-y border-slate-150 dark:border-slate-800/80 py-20 text-center transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl mx-auto space-y-2">
            <span className="text-[10px] font-black uppercase text-secondary-500 tracking-widest">Platform Design</span>
            <h2 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              An Automated Rescue Pipeline
            </h2>
            <p className="text-xs text-slate-550 dark:text-slate-400 font-semibold leading-relaxed">
              ResQMeal manages logistics through four integrated operational phases.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
            {[
              { num: '01', title: 'Food Discovery', desc: 'Donors post details about fresh surplus batches including photos and exact expiry.', icon: Package, color: 'text-primary-500 bg-primary-50 dark:bg-primary-500/10' },
              { num: '02', title: 'Rescue Match', desc: 'System parses location coordinates and notifies verified local NGOs immediately.', icon: Bell, color: 'text-secondary-500 bg-secondary-50 dark:bg-secondary-500/10' },
              { num: '03', title: 'Live Tracking', desc: 'Dispatched volunteer acceptance triggers live route GPS tracking to donor.', icon: Truck, color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10' },
              { num: '04', title: 'Handoff Proof', desc: 'Volunteer drops off items and uploads proof photo for the final carbon audit.', icon: Sparkles, color: 'text-purple-500 bg-purple-50 dark:bg-purple-550/10' }
            ].map((phase, idx) => {
              const Icon = phase.icon;
              return (
                <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-2.5 rounded-xl ${phase.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-lg font-black text-slate-300 dark:text-slate-700">{phase.num}</span>
                  </div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">{phase.title}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-2 leading-relaxed">
                    {phase.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-4">
            <Link 
              to="/how-it-works"
              className="inline-flex items-center gap-1.5 text-xs font-black text-primary-500 hover:text-primary-600 uppercase tracking-widest transition-colors"
            >
              Learn More About Architecture
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* --- MEET THE ECOSYSTEM --- */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center space-y-12 w-full">
        <div className="max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-black uppercase text-primary-500 tracking-widest">Our Ecosystem</span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Role-Based Portals For Rapid Action
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
            ResQMeal provides custom interfaces built to address role-specific logistics constraints.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex justify-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-1.5 rounded-2xl w-fit mx-auto gap-2">
          {[
            { id: 'donor', label: 'Donors' },
            { id: 'ngo', label: 'NGO Admins' },
            { id: 'volunteer', label: 'Volunteers' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveRole(tab.id)}
              className={`px-6 py-3 rounded-xl text-xs font-bold transition-all ${
                activeRole === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Ecosystem Tab Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-8 max-w-4xl mx-auto grid md:grid-cols-2 gap-8 text-left shadow-xl shadow-slate-100/25 dark:shadow-none items-center">
          <div className="space-y-6">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-primary-500">
                {ecosystemRoles[activeRole].subtitle}
              </span>
              <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-tight mt-1">
                {ecosystemRoles[activeRole].title}
              </h3>
            </div>
            <p className="text-xs text-slate-655 dark:text-slate-400 font-semibold leading-relaxed">
              {ecosystemRoles[activeRole].desc}
            </p>
            
            <ul className="space-y-3 pt-2">
              {ecosystemRoles[activeRole].bullets.map((bullet, i) => (
                <li key={i} className="flex gap-2 text-xs font-semibold text-slate-650 dark:text-slate-300 items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-6 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col justify-center items-center text-center space-y-6">
            <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Join as {ecosystemRoles[activeRole].title}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed max-w-xs">
              Complete your verification profile and begin coordinating rescues immediately.
            </p>
            <Link
              to={user ? getDashboardPath(user.role) : ecosystemRoles[activeRole].link}
              className="px-5 py-3 bg-primary-500 hover:bg-primary-600 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-md shadow-primary-500/10"
            >
              {user ? getDashboardLabel(user.role) : ecosystemRoles[activeRole].cta}
            </Link>
          </div>
        </div>
      </section>

      {/* --- WHY RESQMEAL --- */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-150 dark:border-slate-800/80 py-20 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="text-[10px] font-black uppercase text-secondary-500 tracking-widest">Platform Core Strengths</span>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Built For Operational Excellence
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
              We leverage live telemetry, automated matching, and photo verifications to resolve surplus food pickup.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="space-y-3">
              <span className="text-lg font-black text-primary-500">01 / GPS Telemetry</span>
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Live Route Tracking</h4>
              <p className="text-[11px] text-slate-550 dark:text-slate-450 font-semibold leading-relaxed">
                Watch volunteers move in real-time from donor locations to beneficiary shelters. Reduces communication gaps and updates timing ETAs automatically.
              </p>
            </div>
            <div className="space-y-3">
              <span className="text-lg font-black text-secondary-500">02 / Fraud Shield</span>
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Mandated Photo Verification</h4>
              <p className="text-[11px] text-slate-550 dark:text-slate-450 font-semibold leading-relaxed">
                Volunteers must submit photo proofs at the pickup (from donor) and handover stages to verify physical compliance logs.
              </p>
            </div>
            <div className="space-y-3">
              <span className="text-lg font-black text-blue-500">03 / Verified Network</span>
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Secure Partner Ecosystem</h4>
              <p className="text-[11px] text-slate-550 dark:text-slate-450 font-semibold leading-relaxed">
                Only approved NGOs with government registration details can lock donations, ensuring food hygiene compliance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- FINAL CTA --- */}
      <section className="bg-slate-900 text-white py-20 px-6 relative overflow-hidden text-center w-full">
        {/* Glow effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-500/10 rounded-full blur-3xl -z-10 animate-pulse"></div>

        <div className="max-w-2xl mx-auto space-y-6 relative z-10">
          <h2 className="text-3xl md:text-5xl font-black font-sans tracking-tight">
            Ready to combat food waste?
          </h2>
          <p className="text-xs md:text-sm text-slate-400 font-semibold leading-relaxed">
            Create your account today. Whether you have surplus food, distribute it to shelters, or deliver missions on the road—your actions feed local lives.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
            {user ? (
              <Link 
                to={getDashboardPath(user.role)}
                className="bg-primary-500 hover:bg-primary-600 text-white font-extrabold px-8 py-4 rounded-2xl shadow-xl shadow-primary-500/15 transition-all text-xs uppercase tracking-widest active:scale-[0.98]"
              >
                {getDashboardLabel(user.role)}
              </Link>
            ) : (
              <>
                <Link 
                  to="/join"
                  className="bg-primary-500 hover:bg-primary-600 text-white font-extrabold px-6 py-4 rounded-2xl shadow-xl shadow-primary-500/15 transition-all text-xs uppercase tracking-widest active:scale-[0.98]"
                >
                  Become a Partner
                </Link>
                <Link 
                  to="/login"
                  className="bg-white/10 hover:bg-white/15 text-white border border-white/15 font-bold px-6 py-4 rounded-2xl transition-all text-xs uppercase tracking-widest"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-150 dark:border-slate-800 py-8 px-6 text-center text-xs text-slate-450 dark:text-slate-400 font-semibold transition-colors duration-300">
        &copy; {new Date().getFullYear()} ResQMeal. All rights reserved. Save Food • Feed Lives.
      </footer>
    </div>
  );
};

export default Home;
