import React from 'react';
import { 
  Activity, 
  TrendingUp,
  Award,
  Users,
  Map,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const Analytics = ({ analytics, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const {
    totalAssigned = 0,
    totalCompleted = 0,
    activeDeliveries = 0,
    activeVolunteersCount = 0,
    registeredBeneficiariesCount = 0,
    monthlyDonations = [],
    monthlyDeliveries = []
  } = analytics;

  // Derive metrics
  const successRate = totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 0;
  
  const statusData = [
    { name: 'Completed', value: totalCompleted, color: '#10b981' },
    { name: 'Active', value: activeDeliveries, color: '#f59e0b' },
    { name: 'Cancelled/Failed', value: Math.max(0, totalAssigned - totalCompleted - activeDeliveries), color: '#f43f5e' }
  ].filter(item => item.value > 0);

  // Fallback for empty pie chart
  if (statusData.length === 0) {
    statusData.push({ name: 'No Data', value: 1, color: '#cbd5e1' });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Analytics & Reports</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Deep dive into your operational performance</p>
        </div>
      </div>

      {/* Top High-level Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10">
            <span className="block text-primary-100 font-bold text-sm uppercase tracking-wider mb-2">Delivery Success Rate</span>
            <span className="block text-4xl font-black">{successRate}%</span>
            <div className="w-full bg-primary-400/50 h-2 rounded-full mt-4 overflow-hidden">
              <div className="bg-white h-full rounded-full" style={{ width: `${successRate}%` }}></div>
            </div>
          </div>
          <Award className="absolute -right-6 -bottom-6 w-32 h-32 text-primary-400 opacity-20 pointer-events-none" />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <span className="block text-2xl font-black text-slate-900 dark:text-white leading-none">{activeVolunteersCount}</span>
              <span className="block text-xs font-bold text-slate-400 mt-1">Total Active Fleet</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center shrink-0">
              <Map className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <span className="block text-2xl font-black text-slate-900 dark:text-white leading-none">{registeredBeneficiariesCount}</span>
              <span className="block text-xs font-bold text-slate-400 mt-1">Drop-off Locations</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Deliveries Growth</h4>
              <p className="text-xs font-semibold text-slate-400">Monthly trend line of successful drop-offs</p>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <TrendingUp className="w-4 h-4 text-slate-400" />
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyDeliveries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} 
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} 
                  dx={-10} 
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)', fontWeight: 'bold' }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} 
                  activeDot={{ r: 6, strokeWidth: 0, fill: '#10b981' }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Status Distribution</h4>
              <p className="text-xs font-semibold text-slate-400">Breakdown of handled donations</p>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <PieChartIcon className="w-4 h-4 text-slate-400" />
            </div>
          </div>
          
          <div className="h-48 relative mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontSize: '12px', fontWeight: 'bold' }} 
                  itemStyle={{ color: '#1e293b' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">{totalAssigned}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Total</span>
            </div>
          </div>

          <div className="space-y-3">
            {statusData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{item.name}</span>
                </div>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
