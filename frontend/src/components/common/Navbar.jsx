import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { Sun, Moon, Menu, X } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dark/Light theme state
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const handleLogoClick = (e) => {
    e.preventDefault();
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'Impact', path: '/impact' },
    { label: 'About', path: '/about' },
    { label: 'Join ResQMeal', path: '/join' }
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link to="/" onClick={handleLogoClick} className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-500 to-primary-600 flex items-center justify-center text-white font-bold shadow-md shadow-primary-500/20">
            R
          </div>
          <div>
            <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent font-sans">
              ResQMeal
            </span>
            <span className="block text-[10px] text-secondary-500 font-extrabold tracking-wider">
              Extra Hai? ResQ Karo!
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `transition-colors duration-200 ${
                  isActive 
                    ? 'text-primary-500 font-black' 
                    : 'text-slate-600 dark:text-slate-100 hover:text-primary-500 dark:hover:text-primary-400'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right side CTA & Theme Actions */}
        <div className="hidden md:flex items-center gap-4">
          {/* Light/Dark Toggle */}
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title="Toggle theme"
          >
            {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>

          {user ? (
            <>
              <Link 
                to={getDashboardPath(user.role)}
                className="text-slate-655 dark:text-slate-100 hover:text-primary-600 dark:hover:text-primary-400 font-bold text-sm px-4 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-850 transition-all"
              >
                Dashboard
              </Link>
              <button 
                onClick={() => { logout(); navigate('/'); }}
                className="bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white text-white font-extrabold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow-lg transition-all duration-200"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link 
                to="/login" 
                className="text-slate-655 dark:text-slate-100 hover:text-primary-600 dark:hover:text-primary-400 font-bold text-sm px-4 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-850 transition-all"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white font-bold text-sm px-5 py-3 rounded-xl shadow-lg shadow-primary-500/20 transition-all duration-200"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex items-center gap-3 md:hidden">
          {/* Light/Dark Toggle */}
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 animate-in slide-in-from-top-4 duration-200">
          <div className="px-6 py-4 space-y-3">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block text-sm font-bold py-2 ${
                  location.pathname === item.path 
                    ? 'text-primary-500' 
                    : 'text-slate-655 dark:text-slate-100'
                }`}
              >
                {item.label}
              </Link>
            ))}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-3">
              {user ? (
                <>
                  <Link 
                    to={getDashboardPath(user.role)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center font-bold text-sm text-slate-650 dark:text-slate-100 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl"
                  >
                    Dashboard
                  </Link>
                  <button 
                    onClick={() => { logout(); navigate('/'); setMobileMenuOpen(false); }}
                    className="w-full py-3 bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl text-center"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center font-bold text-sm text-slate-655 dark:text-slate-100 py-2.5 bg-slate-55 dark:bg-slate-800 rounded-xl"
                  >
                    Sign In
                  </Link>
                  <Link 
                    to="/register" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm rounded-xl text-center shadow-md shadow-primary-500/10"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
