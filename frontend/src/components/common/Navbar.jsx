import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (sectionId) => {
    if (location.pathname === '/') {
      // Smooth scroll if already on homepage
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // Navigate to homepage first, then scroll
      navigate(`/#${sectionId}`);
    }
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Helper to determine dashboard path based on role
  const getDashboardPath = (role) => {
    switch (role) {
      case 'donor':
        return '/donor';
      case 'ngo_admin':
        return '/ngo';
      case 'volunteer':
        return '/volunteer';
      case 'super_admin':
        return '/admin';
      default:
        return '/';
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" onClick={handleLogoClick} className="flex items-center gap-3">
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

        {/* Navigation Links using router anchors */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <button 
            onClick={() => handleNavClick('how-it-works')} 
            className="hover:text-primary-500 transition-colors font-semibold"
          >
            How It Works
          </button>
          <button 
            onClick={() => handleNavClick('features')} 
            className="hover:text-primary-500 transition-colors font-semibold"
          >
            Features
          </button>
          <button 
            onClick={() => handleNavClick('impact')} 
            className="hover:text-primary-500 transition-colors font-semibold"
          >
            Our Impact
          </button>
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link 
                to={getDashboardPath(user.role)}
                className="text-slate-600 hover:text-primary-600 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-slate-50 transition-all"
              >
                Dashboard
              </Link>
              <button 
                onClick={() => { logout(); navigate('/'); }}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-lg transition-all duration-200"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link 
                to="/login" 
                className="text-slate-600 hover:text-primary-600 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-slate-50 transition-all"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-primary-500/20 transition-all duration-200"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
