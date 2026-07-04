import React from 'react';
import Navbar from '../../components/common/Navbar';
import { Package, Users, Truck, Sparkles, CheckCircle2 } from 'lucide-react';

const HowItWorks = () => {
  const phases = [
    {
      name: 'Food Discovery',
      desc: 'Donors post excess food, triggering the match algorithms.',
      icon: Package,
      themeColor: 'border-primary-500 text-primary-500 bg-primary-50 dark:bg-primary-500/10',
      steps: [
        { num: 1, text: 'Donor posts surplus food with description, category, veggie tag, serves estimate, and expiry date.', role: 'DONOR' },
        { num: 2, text: 'System detects coordinates and broadcasts instant notification alerts to nearby verified NGOs.', role: 'SYSTEM' },
        { num: 3, text: 'NGOs review posting details (photos, portions, time constraints) and request the pickup assignment.', role: 'NGO' },
        { num: 4, text: 'System selects the most eligible NGO request based on proximity, response rate, and history.', role: 'SYSTEM' }
      ]
    },
    {
      name: 'Rescue Coordination',
      desc: 'Locking assignments and dispatching logistics backbones.',
      icon: Users,
      themeColor: 'border-secondary-500 text-secondary-500 bg-secondary-50 dark:bg-secondary-500/10',
      steps: [
        { num: 5, text: 'Donation is officially locked, removing it from other NGOs dashboards.', role: 'SYSTEM' },
        { num: 6, text: 'NGO selects the target beneficiary (e.g. night shelter, community soup kitchen) for this batch.', role: 'NGO' },
        { num: 7, text: 'NGO dispatches the run, assigning it to available volunteers in their roster.', role: 'NGO' },
        { num: 8, text: 'Volunteer receives details on mobile and accepts the rescue mission.', role: 'VOLUNTEER' }
      ]
    },
    {
      name: 'Live Delivery',
      desc: 'Real-time telemetry tracking and evidence upload.',
      icon: Truck,
      themeColor: 'border-blue-500 text-blue-500 bg-blue-50 dark:bg-blue-500/10',
      steps: [
        { num: 9, text: 'Volunteer starts the journey, enabling live route coordinates.', role: 'VOLUNTEER' },
        { num: 10, text: 'Live GPS tracking starts, streaming real-time location to the donor and NGO admins.', role: 'SYSTEM' },
        { num: 11, text: 'Volunteer reaches donor, captures clear photo proof of items, and uploads to verify pickup.', role: 'VOLUNTEER' },
        { num: 12, text: 'Surplus food is picked up and volunteer starts journey to beneficiary shelter.', role: 'VOLUNTEER' }
      ]
    },
    {
      name: 'Impact Completion',
      desc: 'Final dropoff verification and carbon audit ledger updates.',
      icon: Sparkles,
      themeColor: 'border-purple-500 text-purple-500 bg-purple-50 dark:bg-purple-500/10',
      steps: [
        { num: 13, text: 'Volunteer arrives at shelter and hands over the food items to beneficiary coordinators.', role: 'VOLUNTEER' },
        { num: 14, text: 'Volunteer uploads final delivery proof photos of handoff inside the app.', role: 'VOLUNTEER' },
        { num: 15, text: 'NGO reviews proofs and marks rescue mission complete, releasing volunteer availability.', role: 'NGO' },
        { num: 16, text: 'System aggregates totals: food portions rescued, carbon offsets saved, and metrics ledger is updated.', role: 'SYSTEM' }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      <Navbar />

      <main className="flex-grow max-w-5xl mx-auto px-6 py-12 md:py-20 w-full space-y-16">
        
        {/* Header Hero */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-black uppercase tracking-widest text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-3 py-1 rounded-full">
            Technical Architecture
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight font-sans tracking-tight pt-2">
            The ResQMeal Rescue Workflow
          </h1>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
            Follow the 16 stages of our automated logistics pipeline that coordinates excess food rescues from creation to drop-off.
          </p>
        </div>

        {/* Phase Layout */}
        <div className="space-y-12">
          {phases.map((phase, phaseIdx) => {
            const PhaseIcon = phase.icon;
            return (
              <div 
                key={phaseIdx} 
                className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl shadow-slate-100/20 dark:shadow-none space-y-6"
              >
                {/* Phase Title & Details */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border-2 ${phase.themeColor}`}>
                      <PhaseIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Phase 0{phaseIdx + 1}</span>
                      <h3 className="text-base font-black text-slate-900 dark:text-white leading-none mt-1">{phase.name}</h3>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold max-w-md sm:text-right">
                    {phase.desc}
                  </p>
                </div>

                {/* Steps Timeline Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {phase.steps.map((step) => (
                    <div 
                      key={step.num}
                      className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start gap-4 hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
                    >
                      {/* Step Number Circle */}
                      <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-200 flex items-center justify-center font-black text-xs shrink-0 shadow">
                        {step.num}
                      </div>

                      <div className="space-y-2">
                        {/* Role Indicator Badge */}
                        <span className={`inline-block text-[8px] font-black tracking-wider px-2 py-0.5 rounded uppercase ${
                          step.role === 'DONOR' ? 'bg-primary-500 text-white' :
                          step.role === 'NGO' ? 'bg-secondary-500 text-white' :
                          step.role === 'VOLUNTEER' ? 'bg-blue-500 text-white' :
                          'bg-slate-650 text-white'
                        }`}>
                          {step.role}
                        </span>

                        {/* Step Text Description */}
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                          {step.text}
                        </p>
                      </div>
                    </div>
                  ))}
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

export default HowItWorks;
