import React from 'react';
import Navbar from '../../components/common/Navbar';
import { ShieldCheck, Heart, Users, Truck, AlertTriangle, Lightbulb } from 'lucide-react';

const AboutPage = () => {
  const principles = [
    {
      title: 'Save Food First',
      desc: 'Operational food rescue challenges are resolved in real-time to prevent spoilage and waste, keeping food moving immediately.',
      icon: Heart,
      color: 'text-primary-500 bg-primary-50 dark:bg-primary-500/10'
    },
    {
      title: 'Real-Time Coordination',
      desc: 'Smart match algorithms dispatch nearby verified NGOs and available volunteers immediately when surplus food is posted.',
      icon: Lightbulb,
      color: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10'
    },
    {
      title: 'Verified NGO Network',
      desc: 'Only background-checked and registration-verified non-profits are permitted to claim donations and feed shelter beneficiaries.',
      icon: ShieldCheck,
      color: 'text-secondary-500 bg-secondary-50 dark:bg-secondary-500/10'
    },
    {
      title: 'Transparent Delivery',
      desc: 'Real-time GPS telemetry tracks volunteers from donor locations to beneficiaries, backed by mandated photo confirmations.',
      icon: Truck,
      color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10'
    },
    {
      title: 'Evidence-Based Governance',
      desc: 'Every milestone generates tamper-evident logs. Post-delivery reports verify compliance and handle dispute protocols.',
      icon: Users,
      color: 'text-purple-500 bg-purple-50 dark:bg-purple-500/10'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      <Navbar />

      <main className="flex-grow max-w-5xl mx-auto px-6 py-12 md:py-20 w-full space-y-16">
        
        {/* Header Hero */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <span className="text-xs font-black uppercase tracking-widest text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-3 py-1 rounded-full">
            Our Story & Mission
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight font-sans tracking-tight pt-2">
            Bridging the Gap Between Excess and Need
          </h1>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
            ResQMeal was born out of a simple observation: massive amounts of perfectly good surplus food are discarded every day while millions face food insecurity.
          </p>
        </div>

        {/* The Core Challenge Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-8 shadow-xl shadow-slate-100/20 dark:shadow-none grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-primary-500 shrink-0" />
              The Coordination Gap
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
              Why does good food get wasted? It isn't a supply problem—it's a logistics and coordination problem.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-300 font-semibold leading-relaxed">
              Restaurants and caterers face strict safety timelines; they cannot store surplus food. Meanwhile, NGOs want the food but lack real-time notifications, verified transport, and evidence of collection to coordinate pickups on short notice.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-300 font-semibold leading-relaxed">
              ResQMeal fills this gap with an automated real-time matching system that links donors, volunteers, and shelters in minutes, keeping fresh food out of landfills.
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/40 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-4">
            <div className="border-l-4 border-primary-500 pl-4 space-y-1">
              <span className="text-[10px] text-slate-450 dark:text-slate-400 font-bold uppercase">Our Philosophy</span>
              <h4 className="text-sm font-black text-slate-900 dark:text-white">Operations First, Governance Later</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-350 leading-relaxed font-semibold">
              When food is nearing its expiration date, every second counts.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-350 leading-relaxed font-semibold">
              To keep rescue logistics moving, **operational hurdles are handled immediately**—volunteers can be reassigned or issues resolved on the fly. Detailed audits, compliance reports, and governance resolutions happen **afterward** without delaying the food rescue chain.
            </p>
          </div>
        </div>

        {/* Platform Principles */}
        <div className="space-y-8">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Our Platform Principles</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">The architectural pillars that drive our software</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {principles.map((pr, idx) => {
              const Icon = pr.icon;
              return (
                <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${pr.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white mb-1.5">{pr.title}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">{pr.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800/80 py-8 px-6 text-center text-xs text-slate-450 dark:text-slate-400 font-semibold transition-colors duration-300">
        &copy; {new Date().getFullYear()} ResQMeal. All rights reserved. Save Food • Feed Lives.
      </footer>
    </div>
  );
};

export default AboutPage;
