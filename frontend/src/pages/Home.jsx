import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import useAuth from '../hooks/useAuth';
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
  FileCheck,
  Smartphone
} from 'lucide-react';

const Home = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('donor');
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, [location]);

  const stats = [
    { value: '54,200+', label: 'Meals Rescued', color: 'text-primary-500' },
    { value: '120+', label: 'Verified NGOs', color: 'text-secondary-500' },
    { value: '1,500+', label: 'Active Volunteers', color: 'text-blue-500' },
    { value: '12.4t', label: 'CO2 Saved', color: 'text-emerald-500' }
  ];

  const workflows = {
    donor: {
      title: 'For Food Donors',
      subtitle: 'Restaurants, Wedding Halls, Offices, or Households',
      description: 'Quickly upload details of surplus food, set expiry thresholds, specify pickup instructions, and track NGO pickups in real time.',
      steps: [
        'Upload food photos & details (quantity, expiry time).',
        'System matches & alerts nearest active NGOs.',
        'View the assigned NGO, volunteer, and live GPS map tracking until handover.'
      ],
      cta: 'Start Donating Surplus Food',
      badgeColor: 'bg-primary-100 text-primary-800'
    },
    ngo: {
      title: 'For NGOs & Charities',
      subtitle: 'Verified Non-Governmental Organizations',
      description: 'Receive real-time notifications for nearby surplus food donations within your service radius. Lock, assign delivery routes, and log beneficiaries.',
      steps: [
        'Get notified of available food inside your customizable service area.',
        'Claim and lock the donation instantly.',
        'Assign a beneficiary destination and dispatch approved volunteers.'
      ],
      cta: 'Register Your NGO for Verification',
      badgeColor: 'bg-secondary-100 text-secondary-800'
    },
    volunteer: {
      title: 'For Passionate Volunteers',
      subtitle: 'The Core Delivery Backbone',
      description: 'Coordinate pickups, fetch delivery directions via integrated maps, stream location coordinates to donors/NGOs, and upload delivery photo proofs.',
      steps: [
        'Register and join a verified local NGO\'s delivery roster.',
        'Accept delivery tasks and navigate using in-app location maps.',
        'Share live location during transit, upload handoff proofs to complete tasks.'
      ],
      cta: 'Join as a Rescue Volunteer',
      badgeColor: 'bg-blue-100 text-blue-800'
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Premium Reusable Header */}
      <Navbar />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-12 pb-20 md:py-24 grid md:grid-cols-12 gap-12 items-center">
        <div className="md:col-span-7 flex flex-col gap-6 text-left">
          <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-100 text-primary-700 px-3.5 py-1.5 rounded-full text-xs font-semibold w-fit animate-soft-pulse transition-all duration-300 hover:bg-primary-100/50">
            <Heart className="w-3.5 h-3.5 fill-primary-500" />
            Empowering Communities to Combat Hunger
          </div>
          
          <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.1] font-sans">
            Rescue Surplus Food.<br />
            <span className="bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent">
              Feed Hungry Lives.
            </span>
          </h1>
          
          <p className="text-lg text-slate-600 max-w-xl leading-relaxed">
            Connecting local restaurants, wedding halls, and businesses with verified NGOs and volunteer dispatchers in real time to rescue surplus food before it goes to waste.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            {user ? (
              <>
                {user.role === 'donor' && (
                  <>
                    <Link 
                      to="/donor"
                      className="group bg-primary-500 text-white font-semibold px-6 py-4 rounded-2xl shadow-xl shadow-primary-500/10 hover:bg-primary-600 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      Create Food Donation
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <Link 
                      to="/donor"
                      className="bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      View Impact Profile
                    </Link>
                  </>
                )}
                {user.role === 'ngo_admin' && (
                  <>
                    <Link 
                      to="/ngo"
                      className="group bg-secondary-500 text-white font-semibold px-6 py-4 rounded-2xl shadow-xl shadow-secondary-500/10 hover:bg-secondary-600 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      Claim Available Food
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <Link 
                      to="/ngo"
                      className="bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      Manage Deliveries
                    </Link>
                  </>
                )}
                {user.role === 'volunteer' && (
                  <>
                    <Link 
                      to="/volunteer"
                      className="group bg-blue-500 text-white font-semibold px-6 py-4 rounded-2xl shadow-xl shadow-blue-500/10 hover:bg-blue-600 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      View Active Pickups
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <Link 
                      to="/volunteer"
                      className="bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      My Route Map
                    </Link>
                  </>
                )}
                {user.role === 'super_admin' && (
                  <>
                    <Link 
                      to="/admin"
                      className="group bg-slate-900 text-white font-semibold px-6 py-4 rounded-2xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      Go to Admin Panel
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <Link 
                      to="/admin"
                      className="bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                    >
                      Verify NGOs
                    </Link>
                  </>
                )}
              </>
            ) : (
              <>
                <Link 
                  to="/register"
                  className="group bg-slate-900 text-white font-semibold px-6 py-4 rounded-2xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                >
                  Become a Partner
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/login"
                  className="bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 animate-in fade-in"
                >
                  Explore Active Donations
                </Link>
              </>
            )}
          </div>

          {/* Micro-Features Row */}
          <div className="grid grid-cols-3 gap-6 border-t border-slate-200/60 pt-8 mt-4 text-slate-500">
            <div className="flex flex-col gap-1">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary-500" /> Geolocation
              </span>
              <span className="text-xs">Radius Searches</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-secondary-500" /> Real-time
              </span>
              <span className="text-xs">Socket.IO updates</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-500" /> Verified
              </span>
              <span className="text-xs">Only approved NGOs</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 relative flex justify-center">
          <div className="absolute -inset-4 bg-gradient-to-tr from-primary-200/30 to-secondary-200/20 rounded-full blur-3xl -z-10 animate-spin-slow"></div>
          <img 
            src="/hero_donation.jpg" 
            alt="Food Rescue Illustration" 
            className="w-full max-w-md md:max-w-full rounded-2xl drop-shadow-2xl hover:scale-[1.02] transition-transform duration-500"
          />
        </div>
      </section>

      {/* Impact Counter Section */}
      <section id="impact" className="bg-white border-y border-slate-100 py-12 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="flex flex-col items-center justify-center text-center">
              <span className={`text-3xl md:text-5xl font-extrabold ${stat.color} tracking-tight font-sans`}>
                {stat.value}
              </span>
              <span className="text-sm text-slate-500 font-semibold uppercase tracking-wider mt-2">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Workflow Section */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20 md:py-28 text-center">
        <div className="max-w-3xl mx-auto mb-16">
          <span className="text-primary-500 font-bold uppercase text-xs tracking-widest">Seamless Coordination</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mt-2 font-sans">
            How The Rescue Workflow Operates
          </h2>
          <p className="text-slate-500 mt-4 leading-relaxed">
            Our specialized platform segments operations into three custom user interfaces to make surplus food rescue fast, hygienic, and trace-friendly.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex justify-center p-1 bg-slate-200/60 rounded-2xl max-w-md mx-auto mb-12 border border-slate-300/30">
          {Object.keys(workflows).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-bold rounded-xl capitalize transition-all ${
                activeTab === tab 
                  ? 'bg-white text-slate-900 shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab === 'ngo' ? 'NGO Admin' : tab}
            </button>
          ))}
        </div>

        {/* Active Tab Panel */}
        <div className="glass-panel rounded-3xl p-8 md:p-12 max-w-4xl mx-auto grid md:grid-cols-2 gap-10 items-center text-left shadow-xl shadow-slate-200/50">
          <div className="flex flex-col gap-6">
            <span className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${workflows[activeTab].badgeColor}`}>
              {workflows[activeTab].subtitle}
            </span>
            <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-sans">
              {workflows[activeTab].title}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {workflows[activeTab].description}
            </p>
            
            {user ? (
              <Link 
                to={
                  user.role === 'ngo_admin' ? '/ngo' : 
                  user.role === 'donor' ? '/donor' : 
                  user.role === 'volunteer' ? '/volunteer' : '/admin'
                } 
                className="mt-2 text-primary-500 font-bold text-sm flex items-center gap-1.5 hover:underline animate-in fade-in"
              >
                Go to Your {user.role === 'ngo_admin' ? 'NGO' : user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                <ChevronRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link 
                to={`/register?role=${activeTab === 'ngo' ? 'ngo_admin' : activeTab}`} 
                className="mt-2 text-primary-500 font-bold text-sm flex items-center gap-1.5 hover:underline"
              >
                {workflows[activeTab].cta}
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {/* Tab Steps */}
          <div className="bg-slate-50/50 border border-slate-200/60 rounded-2xl p-6 md:p-8 flex flex-col gap-6 shadow-sm">
            <h4 className="font-bold text-slate-800 border-b border-slate-200/80 pb-3">Operational Milestones</h4>
            <div className="flex flex-col gap-4">
              {workflows[activeTab].steps.map((step, i) => (
                <div key={i} className="flex gap-4 items-start">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <p className="text-sm text-slate-600">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="bg-white border-y border-slate-100 py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center mb-20">
            <span className="text-secondary-500 font-bold uppercase text-xs tracking-widest">Premium Features</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mt-2 font-sans">
              Designed For High Reliability Logistics
            </h2>
            <p className="text-slate-500 mt-4">
              We leverage real-time technologies, interactive maps, and automated algorithms to make food rescue fast and transparent.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-primary-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Navigation className="w-6 h-6 fill-primary-200" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Live GPS Tracking</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Watch the volunteer's journey live on the Google Maps tracker. Donors and NGOs see exact paths, vehicle types, and real-time handoff ETA updates.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-secondary-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-secondary-100 text-secondary-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Smart Expansion Radius</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                If nearby NGOs do not accept, our backend automatically expands the search radius (10km → 20km → 50km) until food is safely claimed before expiry.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-blue-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Bell className="w-6 h-6 fill-blue-200" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Socket.IO Live Alerts</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Instant websocket notification alerts connect users directly. Get prompt notifications for assignments, claims, pick-ups, and handoff actions.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-emerald-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Cloudinary Photo Proofs</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Ensuring transparency. Volunteers capture and upload image proofs at pickup and delivery locations to guarantee successful dropoffs.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-violet-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Role Verification Control</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Super Admins verify NGO license numbers. NGO Admins review and approve pending volunteer applications to prevent unauthorized usage.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-8 rounded-3xl bg-slate-50 hover:bg-slate-50/50 border border-slate-200/60 hover:border-orange-500/20 transition-all hover:shadow-lg group">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Smartphone className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Mobile Responsive UI</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Designed to run on smartphones. Volunteers on motorcycles can easily update status flags, navigate routes, and handle deliveries on-the-go.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section className="bg-slate-900 text-white py-20 px-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary-500/10 rounded-full blur-3xl -ml-20 -mb-20"></div>
        
        <div className="max-w-4xl mx-auto text-center flex flex-col gap-6 relative z-10">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight font-sans">
            Ready to Help Feed Lives?
          </h2>
          <p className="text-slate-300 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
            Join ResQMeal today. Help us reduce landfills, conserve resources, and bridge the gap between abundance and shortage.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-4">
            {user ? (
              <>
                <Link 
                  to={
                    user.role === 'ngo_admin' ? '/ngo' : 
                    user.role === 'donor' ? '/donor' : 
                    user.role === 'volunteer' ? '/volunteer' : '/admin'
                  }
                  className="bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-bold px-8 py-4 rounded-2xl transition-all shadow-lg shadow-primary-500/10 flex items-center justify-center gap-2 animate-in fade-in"
                >
                  Go to Dashboard
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <button 
                  onClick={() => {
                    const element = document.getElementById('features');
                    if (element) element.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/10 text-white font-bold px-8 py-4 rounded-2xl transition-all animate-in fade-in"
                >
                  Explore Features
                </button>
              </>
            ) : (
              <>
                <Link 
                  to="/register" 
                  className="bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-bold px-8 py-4 rounded-2xl transition-all shadow-lg shadow-primary-500/10"
                >
                  Sign Up to Partner
                </Link>
                <Link 
                  to="/login" 
                  className="bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/10 text-white font-bold px-8 py-4 rounded-2xl transition-all"
                >
                  Partner Log In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Real Footer */}
      <footer className="bg-slate-950 text-slate-500 text-xs py-12 border-t border-slate-900 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <Link 
            to="/" 
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 group cursor-pointer"
          >
            <div className="w-6 h-6 rounded-md bg-primary-500 flex items-center justify-center text-white font-extrabold text-[11px] group-hover:scale-105 transition-transform">
              R
            </div>
            <span className="font-bold text-slate-300 text-sm">ResQMeal</span>
          </Link>
          
          <div className="flex gap-8">
            <span className="hover:text-slate-300 cursor-pointer">Security Protocol</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">Privacy Charter</span>
          </div>
          
          <div>
            &copy; {new Date().getFullYear()} ResQMeal. Built for Student Final-Year Project.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
