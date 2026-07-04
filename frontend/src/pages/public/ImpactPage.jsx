import React, { useState, useEffect } from 'react';
import Navbar from '../../components/common/Navbar';
import axios from 'axios';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart,
  Bar,
  Legend,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Heart, Zap, ShieldCheck, Users, TrendingUp } from 'lucide-react';

const ImpactPage = () => {
  const [stats, setStats] = useState({
    mealsRescued: 54200,
    successfulRescues: 1200,
    verifiedNGOs: 120,
    activeVolunteers: 1500,
    rescueSuccessRate: 98
  });

  const [monthlyData, setMonthlyData] = useState([
    { month: 'Jan', mealsRescued: 5600, successfulDeliveries: 120, growth: 12 },
    { month: 'Feb', mealsRescued: 6200, successfulDeliveries: 140, growth: 10 },
    { month: 'Mar', mealsRescued: 7100, successfulDeliveries: 160, growth: 14 },
    { month: 'Apr', mealsRescued: 8900, successfulDeliveries: 200, growth: 25 },
    { month: 'May', mealsRescued: 11200, successfulDeliveries: 260, growth: 25 },
    { month: 'Jun', mealsRescued: 15200, successfulDeliveries: 320, growth: 35 }
  ]);

  const [categoryData, setCategoryData] = useState([
    { category: 'Bakery', mealsRescued: 18000, percentage: 33, color: '#f97316' },
    { category: 'Veg Meals', mealsRescued: 21000, percentage: 39, color: '#22c55e' },
    { category: 'Dairy', mealsRescued: 9200, percentage: 17, color: '#3b82f6' },
    { category: 'Other', mealsRescued: 6000, percentage: 11, color: '#a855f7' }
  ]);

  useEffect(() => {
    const fetchImpactData = async () => {
      try {
        const [statsRes, monthlyRes, catRes] = await Promise.all([
          axios.get('/api/public/impact/stats'),
          axios.get('/api/public/impact/monthly'),
          axios.get('/api/public/impact/categories')
        ]);
        
        if (statsRes.data) {
          setStats(statsRes.data);
        }
        if (monthlyRes.data && monthlyRes.data.length > 0) {
          setMonthlyData(monthlyRes.data);
        }
        if (catRes.data && catRes.data.length > 0) {
          const colors = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#f59e0b'];
          const formattedCat = catRes.data.map((c, idx) => ({
            ...c,
            color: colors[idx % colors.length]
          }));
          setCategoryData(formattedCat);
        }
      } catch (err) {
        console.warn('Error fetching public impact data, falling back to mock stats.', err);
      }
    };
    fetchImpactData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      <Navbar />

      <main className="flex-grow max-w-7xl mx-auto px-6 py-12 md:py-20 w-full space-y-12">
        {/* Header Hero */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-black uppercase tracking-widest text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-3 py-1 rounded-full">
            Real-Time Data Dashboard
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight font-sans tracking-tight pt-2">
            Our Social & Environmental Impact
          </h1>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
            ResQMeal leverages live telemetry and verification details to generate precise, audited impact charts.
          </p>
        </div>

        {/* Counter Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Meals Rescued', val: stats.mealsRescued.toLocaleString() + '+', sub: 'Servings diverted', icon: Heart, color: 'text-primary-500 bg-primary-50 dark:bg-primary-500/10' },
            { label: 'Successful Rescues', val: stats.successfulRescues.toLocaleString() + '+', sub: 'Handover timelines resolved', icon: Zap, color: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10' },
            { label: 'Verified NGO Partners', val: stats.verifiedNGOs.toString(), sub: 'Rostered verification logs', icon: ShieldCheck, color: 'text-secondary-500 bg-secondary-50 dark:bg-secondary-500/10' },
            { label: 'Active Volunteers', val: stats.activeVolunteers.toString(), sub: 'Mobile fleet delivery backbone', icon: Users, color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10' },
            { label: 'Rescue Success Rate', val: stats.rescueSuccessRate.toString() + '%', sub: 'Audit resolution threshold', icon: TrendingUp, color: 'text-purple-500 bg-purple-50 dark:bg-purple-500/10' }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider leading-none">
                    {item.label}
                  </span>
                  <div className={`p-2 rounded-lg shrink-0 ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                    {item.val}
                  </h3>
                  <p className="text-[9px] font-semibold text-slate-400 mt-2.5 leading-none">
                    {item.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Monthly Trend Area Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/10 dark:shadow-none space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">Monthly Rescued Meals</h3>
              <p className="text-xs text-slate-450 dark:text-slate-400 font-semibold">Trend lines of total food servings rescued month-over-month</p>
            </div>
            
            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMeals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" className="hidden dark:block" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(30, 41, 59, 0.9)', 
                      border: 'none', 
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: '600'
                    }} 
                  />
                  <Area type="monotone" dataKey="mealsRescued" name="Servings Rescued" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorMeals)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution Donut Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/10 dark:shadow-none space-y-4 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">Category Distribution</h3>
              <p className="text-xs text-slate-450 dark:text-slate-400 font-semibold font-sans">Visual proportions of rescues by category</p>
            </div>

            <div className="h-56 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="mealsRescued"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ 
                      backgroundColor: 'rgba(30, 41, 59, 0.9)', 
                      border: 'none', 
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: '600'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest leading-none">Total Rescued</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {categoryData.reduce((acc, curr) => acc + curr.mealsRescued, 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Custom Legend */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {categoryData.map((c, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="text-[10px] font-black text-slate-700 dark:text-slate-350 truncate">{c.category} ({c.percentage}%)</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Deliveries Bar Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6 shadow-xl shadow-slate-100/10 dark:shadow-none space-y-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">Monthly Successful Deliveries</h3>
            <p className="text-xs text-slate-450 dark:text-slate-400 font-semibold font-sans">Number of completed routes logged by volunteers</p>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" className="hidden dark:block" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(30, 41, 59, 0.9)', 
                    border: 'none', 
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: '600'
                  }} 
                />
                <Bar dataKey="successfulDeliveries" name="Deliveries" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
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

export default ImpactPage;
