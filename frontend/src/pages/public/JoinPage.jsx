import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import useAuth from '../../hooks/useAuth';
import { Heart, ShieldCheck, UserCheck, ArrowRight } from 'lucide-react';

const JoinPage = () => {
  const { user } = useAuth();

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
      case 'donor': return 'Donor Dashboard';
      case 'ngo_admin': return 'NGO Dashboard';
      case 'volunteer': return 'Volunteer Dashboard';
      case 'super_admin': return 'Admin Panel';
      default: return 'Dashboard';
    }
  };
  const cards = [
    {
      role: 'DONOR',
      title: 'I have surplus food.',
      desc: 'Perfect for restaurants, supermarkets, wedding halls, office pantries, or active households.',
      bullets: [
        'Share food details and photos in seconds',
        'Track NGO pickup routes on a live GPS map',
        'See your actual carbon offset and meals rescued impact'
      ],
      icon: Heart,
      iconColor: 'text-primary-500 bg-primary-50 dark:bg-primary-500/10',
      borderColor: 'hover:border-primary-400',
      cta: 'Become a Donor',
      link: '/register?role=donor'
    },
    {
      role: 'NGO',
      title: 'We distribute food.',
      desc: 'Perfect for local food banks, verified shelters, NGO networks, and community kitchens.',
      bullets: [
        'Discover surplus food donations inside your service radius',
        'Manage beneficiary shelter drop-offs and dispatch lists',
        'Coordinate volunteers and log delivery proof records'
      ],
      icon: ShieldCheck,
      iconColor: 'text-secondary-500 bg-secondary-50 dark:bg-secondary-500/10',
      borderColor: 'hover:border-secondary-400',
      cta: 'Register NGO',
      link: '/register?role=ngo_admin'
    },
    {
      role: 'VOLUNTEER',
      title: 'I want to help deliver.',
      desc: 'Perfect for riders, cyclists, drivers, and walkers who want to offer hands-on delivery support.',
      bullets: [
        'Receive instant notifications for rescue runs near you',
        'Navigate smoothly using integrated route maps',
        'Upload delivery proof photos to secure each handoff'
      ],
      icon: UserCheck,
      iconColor: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10',
      borderColor: 'hover:border-blue-400',
      cta: 'Become a Volunteer',
      link: '/register?role=volunteer'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-6 py-12 md:py-24 max-w-7xl mx-auto w-full">
        {/* Title */}
        <div className="text-center max-w-2xl mb-16 space-y-3">
          <span className="text-xs font-black uppercase tracking-widest text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-3 py-1 rounded-full">
            Join the Movement
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight font-sans tracking-tight pt-2">
            How would you like to make an impact?
          </h1>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
            Choose your role in the ResQMeal ecosystem and start rescuing food or feeding lives in your local community today.
          </p>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div 
                key={card.role}
                className={`bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-8 shadow-xl shadow-slate-100/30 dark:shadow-none transition-all duration-300 flex flex-col justify-between hover:-translate-y-2 hover:shadow-2xl border-t-4 ${card.role === 'DONOR' ? 'border-t-primary-500' : card.role === 'NGO' ? 'border-t-secondary-500' : 'border-t-blue-500'} ${card.borderColor}`}
              >
                <div className="space-y-6">
                  {/* Header Icon & Role Badge */}
                  <div className="flex items-center justify-between">
                    <div className={`p-3.5 rounded-2xl ${card.iconColor}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`text-[10px] font-black tracking-widest px-2.5 py-1 rounded-full uppercase ${
                      card.role === 'DONOR' ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400' :
                      card.role === 'NGO' ? 'bg-secondary-100 dark:bg-secondary-500/20 text-secondary-600 dark:text-secondary-400' :
                      'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                    }`}>
                      {card.role}
                    </span>
                  </div>

                  {/* Copy */}
                  <div className="space-y-2">
                    <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                      {card.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  {/* Bullet Highlights */}
                  <ul className="space-y-3 pt-2">
                    {card.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex gap-2.5 text-xs font-semibold text-slate-650 dark:text-slate-300 items-start">
                        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                          card.role === 'DONOR' ? 'bg-primary-500' : card.role === 'NGO' ? 'bg-secondary-500' : 'bg-blue-500'
                        }`} />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Link */}
                <div className="pt-8">
                  <Link
                    to={user ? getDashboardPath(user.role) : card.link}
                    className={`w-full py-3.5 px-6 rounded-2xl font-extrabold flex items-center justify-center gap-2 text-xs uppercase tracking-wider transition-all duration-200 active:scale-[0.98] ${
                      card.role === 'DONOR' ? 'bg-primary-500 hover:bg-primary-600 text-white shadow-md shadow-primary-500/10' :
                      card.role === 'NGO' ? 'bg-secondary-500 hover:bg-secondary-600 text-white shadow-md shadow-secondary-500/10' :
                      'bg-blue-500 hover:bg-blue-600 text-white shadow-md shadow-blue-500/10'
                    }`}
                  >
                    {user ? getDashboardLabel(user.role) : card.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800/80 py-8 px-6 text-center text-xs text-slate-450 dark:text-slate-400 font-semibold transition-colors duration-300">
        &copy; {new Date().getFullYear()} ResQMeal. All rights reserved. Save Food • Feed Lives.
      </footer>
    </div>
  );
};

export default JoinPage;
