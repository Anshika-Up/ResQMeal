import React, { useMemo, useEffect, useRef, useState } from 'react';
import {
  Heart, Leaf, Users, Building2, Package, TrendingUp,
  Droplets, Wind, Award, Star, Trophy, Flame, Zap,
  Target, CheckCircle2, Clock, Truck, Share2
} from 'lucide-react';

/* ─────────────── animated counter hook ─────────────── */
const useCounter = (target, duration = 1400, start = 0) => {
  const [val, setVal] = useState(start);
  const ref = useRef(null);

  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(start + (target - start) * eased));
      if (progress < 1) ref.current = requestAnimationFrame(tick);
    };
    ref.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(ref.current);
  }, [target, duration, start]);

  return val;
};

/* ─────────────── stat card with animated counter ─────────────── */
const StatCard = ({ icon: Icon, label, value, unit = '', sub, gradient, iconBg, delay = 0 }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const animated = useCounter(visible ? value : 0, 1600);
  const display  = animated.toLocaleString('en-IN');

  return (
    <div
      className={`relative rounded-3xl p-6 overflow-hidden border border-white/20 shadow-sm transition-all duration-700 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
      style={{ background: gradient }}
    >
      {/* Decorative blob */}
      <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-10 bg-white dark:bg-slate-900 transition-all duration-300" />
      <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full opacity-10 bg-white dark:bg-slate-900 transition-all duration-300" />

      <div className={`w-12 h-12 rounded-2xl ${iconBg} flex items-center justify-center mb-4 shadow-md`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <p className="text-3xl font-black text-white tracking-tight">
        {display}<span className="text-lg font-bold opacity-70 ml-1">{unit}</span>
      </p>
      <p className="text-sm font-bold text-white/90 mt-1">{label}</p>
      {sub && <p className="text-[10px] text-white/60 font-semibold mt-1 leading-snug">{sub}</p>}
    </div>
  );
};

/* ─────────────── achievement definition ─────────────── */
const ACHIEVEMENTS = [
  {
    id: 'first_blood',
    icon: '🥉',
    title: 'First Rescue',
    desc: 'Posted your very first food donation',
    threshold: (s) => s.totalDonations >= 1,
    tier: 'bronze',
    color: 'from-amber-700 to-amber-500',
    light: 'bg-amber-50 border-amber-200'
  },
  {
    id: 'ten_meals',
    icon: '🍱',
    title: '10 Meals Milestone',
    desc: 'Donated enough for 10+ servings',
    threshold: (s) => s.mealsShared >= 10,
    tier: 'bronze',
    color: 'from-amber-700 to-amber-500',
    light: 'bg-amber-50 border-amber-200'
  },
  {
    id: 'hundred_meals',
    icon: '🥈',
    title: '100 Meals Donated',
    desc: 'Crossed the century mark in meals rescued',
    threshold: (s) => s.mealsShared >= 100,
    tier: 'silver',
    color: 'from-slate-500 to-slate-400',
    light: 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
  },
  {
    id: 'five_donations',
    icon: '📦',
    title: 'Regular Rescuer',
    desc: 'Made 5 or more donations',
    threshold: (s) => s.totalDonations >= 5,
    tier: 'silver',
    color: 'from-slate-500 to-slate-400',
    light: 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
  },
  {
    id: 'two_ngos',
    icon: '🤝',
    title: 'NGO Connector',
    desc: 'Partnered with 2+ NGO organizations',
    threshold: (s) => s.ngosHelped >= 2,
    tier: 'silver',
    color: 'from-slate-500 to-slate-400',
    light: 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
  },
  {
    id: 'fifty_kg',
    icon: '🌱',
    title: 'Food Saver',
    desc: 'Prevented 50+ kg of food from going to waste',
    threshold: (s) => s.foodSavedKg >= 50,
    tier: 'gold',
    color: 'from-yellow-500 to-amber-400',
    light: 'bg-yellow-50 border-yellow-200'
  },
  {
    id: 'ten_donations',
    icon: '🥇',
    title: 'Community Hero',
    desc: 'Reached 10 food rescue missions',
    threshold: (s) => s.totalDonations >= 10,
    tier: 'gold',
    color: 'from-yellow-500 to-amber-400',
    light: 'bg-yellow-50 border-yellow-200'
  },
  {
    id: 'five_hundred_meals',
    icon: '🌟',
    title: 'Hunger Fighter',
    desc: '500+ meals contributed to the cause',
    threshold: (s) => s.mealsShared >= 500,
    tier: 'gold',
    color: 'from-yellow-500 to-amber-400',
    light: 'bg-yellow-50 border-yellow-200'
  },
  {
    id: 'twenty_donations',
    icon: '🏆',
    title: 'Rescue Champion',
    desc: '20 rescue missions completed',
    threshold: (s) => s.completedDonations >= 20,
    tier: 'platinum',
    color: 'from-violet-600 to-purple-500',
    light: 'bg-violet-50 border-violet-200'
  },
  {
    id: 'thousand_meals',
    icon: '👑',
    title: 'Meal Legend',
    desc: '1,000 meals rescued — you are a legend!',
    threshold: (s) => s.mealsShared >= 1000,
    tier: 'platinum',
    color: 'from-violet-600 to-purple-500',
    light: 'bg-violet-50 border-violet-200'
  },
];

/* ─────────────── milestone timeline item ─────────────── */
const Milestone = ({ icon, label, value, done }) => (
  <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
    done ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 opacity-60'
  }`}>
    <span className="text-xl shrink-0">{icon}</span>
    <div className="flex-1 min-w-0">
      <p className={`text-sm font-bold truncate ${done ? 'text-emerald-800' : 'text-slate-500'}`}>{label}</p>
    </div>
    {done
      ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
      : <p className="text-[10px] font-bold text-slate-400 shrink-0 whitespace-nowrap">{value}</p>}
  </div>
);

/* ─────────────── extract numeric quantity ─────────────── */
const extractMeals = (qty) => {
  if (!qty) return 10;
  const n = parseInt(String(qty).replace(/[^0-9]/g, ''));
  return isNaN(n) ? 10 : n;
};

/* ═══════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════ */
const MyImpact = ({ donations, user }) => {

  /* ─── Compute all stats from real donation data (based on completed deliveries) ─── */
  const stats = useMemo(() => {
    const completed  = donations.filter(d => ['DELIVERED','COMPLETED'].includes(d.status));
    const total      = completed.length;
    const active     = donations.filter(d => ['VOLUNTEER_ASSIGNED','LIVE_TRACKING_STARTED','PICKED_UP','IN_TRANSIT'].includes(d.status));

    const mealsShared = completed.reduce((acc, d) => acc + extractMeals(d.quantity), 0);

    // Unique NGOs
    const ngoIds = new Set(
      completed.map(d => d.assignedNGO?._id).filter(Boolean)
    );

    // Food saved: estimate 0.5 kg per meal
    const foodSavedKg = Math.round(mealsShared * 0.5);

    // People reached: 1 meal = ~1.2 people (accounting for families)
    const peopleReached = Math.round(mealsShared * 1.2);

    // Carbon offset: 1 kg food saved = ~2.5 kg CO2
    const carbonOffset = (foodSavedKg * 2.5).toFixed(1);

    // Water saved: 1 meal ~120 litres
    const waterSavedLitres = mealsShared * 120;

    // Monthly donations (last 6 months)
    const now = new Date();
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        label: d.toLocaleString('en-IN', { month: 'short' }),
        count: completed.filter(don => {
          const dd = new Date(don.createdAt);
          return dd.getMonth() === d.getMonth() && dd.getFullYear() === d.getFullYear();
        }).length
      };
    });

    return {
      totalDonations: total,
      completedDonations: completed.length,
      activeDonations: active.length,
      mealsShared,
      foodSavedKg,
      ngosHelped: ngoIds.size,
      peopleReached,
      carbonOffset,
      waterSavedLitres,
      monthly,
    };
  }, [donations]);

  /* ─── Achievements ─── */
  const earned   = ACHIEVEMENTS.filter(a => a.threshold(stats));
  const locked   = ACHIEVEMENTS.filter(a => !a.threshold(stats));

  /* ─── Bar chart max ─── */
  const chartMax = Math.max(...stats.monthly.map(m => m.count), 1);

  return (
    <div className="flex flex-col gap-8 animate-fade-in">

      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">My Impact</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">
            Your real-world food rescue footprint, all in one place
          </p>
        </div>
        <div className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-orange-500 text-white px-4 py-2 rounded-2xl shadow-md shadow-primary-500/20">
          <Flame className="w-4 h-4" />
          <span className="text-sm font-black">{stats.totalDonations} Total Missions</span>
        </div>
      </div>

      {/* ─── KPI Cards ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon={Package}
          label="Total Donations"
          value={stats.totalDonations}
          gradient="linear-gradient(135deg,#f97316,#ea580c)"
          iconBg="bg-orange-400/30"
          sub="All food rescue missions"
          delay={0}
        />
        <StatCard
          icon={Heart}
          label="Meals Shared"
          value={stats.mealsShared}
          gradient="linear-gradient(135deg,#ec4899,#db2777)"
          iconBg="bg-pink-400/30"
          sub="Estimated servings donated"
          delay={80}
        />
        <StatCard
          icon={Leaf}
          label="Food Saved"
          value={stats.foodSavedKg}
          unit="kg"
          gradient="linear-gradient(135deg,#10b981,#059669)"
          iconBg="bg-emerald-400/30"
          sub="Kept out of landfills"
          delay={160}
        />
        <StatCard
          icon={Building2}
          label="NGOs Helped"
          value={stats.ngosHelped}
          gradient="linear-gradient(135deg,#3b82f6,#2563eb)"
          iconBg="bg-blue-400/30"
          sub="Verified partner organizations"
          delay={240}
        />
        <StatCard
          icon={Users}
          label="People Reached"
          value={stats.peopleReached}
          gradient="linear-gradient(135deg,#8b5cf6,#7c3aed)"
          iconBg="bg-violet-400/30"
          sub="Estimated beneficiaries"
          delay={320}
        />
        <StatCard
          icon={Wind}
          label="CO₂ Offset"
          value={parseFloat(stats.carbonOffset)}
          unit="kg"
          gradient="linear-gradient(135deg,#06b6d4,#0891b2)"
          iconBg="bg-cyan-400/30"
          sub="Carbon dioxide prevented"
          delay={400}
        />
      </div>

      {/* ─── Middle grid ─── */}
      <div className="grid lg:grid-cols-12 gap-6">

        {/* ── Donation trend chart (8 cols) ── */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm transition-all duration-300">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight transition-all duration-300">Donation Activity</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">Last 6 months</p>
            </div>
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>

          <div className="flex items-end gap-3 h-40">
            {stats.monthly.map(({ label, count }, i) => {
              const pct = chartMax === 0 ? 0 : (count / chartMax) * 100;
              return (
                <div key={label} className="flex-1 flex flex-col items-center gap-2 group">
                  <span className={`text-[10px] font-black transition-all ${count > 0 ? 'text-primary-600' : 'text-slate-300'}`}>
                    {count > 0 ? count : ''}
                  </span>
                  <div className="w-full relative flex items-end" style={{ height: '100px' }}>
                    <div
                      className="w-full rounded-t-xl transition-all duration-1000 group-hover:brightness-110"
                      style={{
                        height: `${Math.max(pct, count > 0 ? 8 : 4)}%`,
                        background: count > 0
                          ? 'linear-gradient(to top, #f97316, #fb923c)'
                          : '#e2e8f0',
                        transitionDelay: `${i * 80}ms`
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{label}</span>
                </div>
              );
            })}
          </div>

          {/* Mini stats row */}
          <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 transition-all duration-300">
            {[
              { label: 'Completed', value: stats.completedDonations, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Active',    value: stats.activeDonations,    color: 'text-blue-600',    bg: 'bg-blue-50' },
              { label: 'Water Saved', value: `${(stats.waterSavedLitres / 1000).toFixed(1)}K L`, color: 'text-cyan-600', bg: 'bg-cyan-50' },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`${bg} rounded-2xl px-4 py-3 text-center`}>
                <p className={`text-xl font-black ${color}`}>{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Progress milestones (4 cols) ── */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col gap-4 transition-all duration-300">
          <div>
            <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight transition-all duration-300">Progress Milestones</h3>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">Next goals to unlock</p>
          </div>
          <div className="flex flex-col gap-2 flex-1">
            {[
              { icon: '🍱', label: '1 Donation',    done: stats.totalDonations >= 1,    value: `${stats.totalDonations}/1` },
              { icon: '📦', label: '5 Donations',   done: stats.totalDonations >= 5,    value: `${stats.totalDonations}/5` },
              { icon: '🏅', label: '10 Donations',  done: stats.totalDonations >= 10,   value: `${stats.totalDonations}/10` },
              { icon: '🌱', label: '100 Meals',      done: stats.mealsShared >= 100,     value: `${stats.mealsShared}/100` },
              { icon: '🌟', label: '500 Meals',      done: stats.mealsShared >= 500,     value: `${stats.mealsShared}/500` },
              { icon: '👑', label: '1,000 Meals',    done: stats.mealsShared >= 1000,    value: `${stats.mealsShared}/1000` },
              { icon: '🤝', label: '2 NGOs Helped',  done: stats.ngosHelped >= 2,        value: `${stats.ngosHelped}/2` },
              { icon: '🏆', label: '50 kg Saved',    done: stats.foodSavedKg >= 50,      value: `${stats.foodSavedKg}/50` },
            ].map((m) => (
              <Milestone key={m.label} {...m} />
            ))}
          </div>
        </div>
      </div>

      {/* ─── Achievements ─── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm transition-all duration-300">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight transition-all duration-300">Achievements</h3>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
              {earned.length} of {ACHIEVEMENTS.length} unlocked
            </p>
          </div>
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-black text-amber-700">{earned.length} Earned</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1.5">
            <span>Achievement Progress</span>
            <span>{Math.round((earned.length / ACHIEVEMENTS.length) * 100)}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1000 bg-gradient-to-r from-amber-400 to-yellow-400"
              style={{ width: `${(earned.length / ACHIEVEMENTS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Unlocked */}
        {earned.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3">✓ Unlocked</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {earned.map(a => (
                <div
                  key={a.id}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border text-center ${a.light}`}
                >
                  <span className="text-3xl">{a.icon}</span>
                  <div>
                    <p className="text-xs font-black text-slate-800 dark:text-slate-200 leading-tight transition-all duration-300">{a.title}</p>
                    <p className="text-[9px] text-slate-500 font-semibold mt-0.5 leading-snug">{a.desc}</p>
                  </div>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full text-white bg-gradient-to-r ${a.color}`}>
                    {a.tier.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Locked */}
        {locked.length > 0 && (
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">🔒 Locked</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {locked.map(a => (
                <div
                  key={a.id}
                  className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 text-center opacity-50 grayscale transition-all duration-300"
                >
                  <span className="text-3xl">{a.icon}</span>
                  <div>
                    <p className="text-xs font-black text-slate-500 leading-tight">{a.title}</p>
                    <p className="text-[9px] text-slate-400 font-semibold mt-0.5 leading-snug">{a.desc}</p>
                  </div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-500">
                    {a.tier.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {earned.length === 0 && (
          <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl transition-all duration-300">
            <p className="text-3xl mb-3">🎯</p>
            <p className="font-bold text-slate-600 dark:text-slate-400 text-sm transition-all duration-300">Start your rescue journey!</p>
            <p className="text-slate-400 text-xs font-semibold mt-1">Post your first donation to unlock achievements.</p>
          </div>
        )}
      </div>

      

    </div>
  );
};

export default MyImpact;
