import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  History, 
  Search, 
  MapPin, 
  Clock, 
  Package,
  CalendarDays,
  AlertTriangle
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';
import ReportModal from './ReportModal';

const DonationHistory = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('/api/donations');
        // Filter out completed, delivered, and cancelled donations that were assigned to this NGO
        const history = res.data.filter(d => 
          ['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(d.status) &&
          d.assignedNGO?._id === user._id
        );
        setDonations(history);
      } catch (error) {
        console.error('Failed to fetch donation history', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  const filteredHistory = donations.filter(d => 
    d.foodName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'DELIVERED':
      case 'COMPLETED':
        return <span className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">Completed</span>;
      case 'CANCELLED':
        return <span className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">Cancelled</span>;
      default:
        return <span className="bg-slate-50 dark:bg-slate-800 text-slate-500 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">History Log</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Archive of all completed and resolved deliveries</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by food name or status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <History className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">No history yet</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Completed and cancelled donations will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[11px] font-black uppercase tracking-wider">
                  <th className="p-4 pl-6">Donation Item</th>
                  <th className="p-4">Donor & Beneficiary</th>
                  <th className="p-4">Delivery Timeline</th>
                  <th className="p-4 text-center pr-6">Final Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredHistory.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                          {d.images && d.images[0] ? (
                            <img src={d.images[0]} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 m-2.5 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{d.foodName}</p>
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{d.quantity}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <span className="text-slate-400">From:</span> {d.donor?.name || 'Anonymous'}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <span className="text-slate-400">To:</span> {d.assignedBeneficiary?.name || 'Unknown Shelter'}
                        </p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                          {new Date(d.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {new Date(d.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </p>
                      </div>
                    </td>
                    <td className="p-4 text-center pr-6">
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(d.status)}
                        {d.status === 'CANCELLED' && (
                          <button 
                            onClick={() => {
                              setReportTarget({ user: d.donor?._id, name: d.donor?.name || 'Anonymous', donationId: d._id });
                              setShowReportModal(true);
                            }}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 uppercase tracking-wider transition-colors"
                          >
                            <AlertTriangle className="w-3 h-3" /> Report Donor
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReportModal 
        isOpen={showReportModal} 
        onClose={() => setShowReportModal(false)}
        targetUser={reportTarget?.user}
        targetName={reportTarget?.name}
        donationId={reportTarget?.donationId}
      />
    </div>
  );
};

export default DonationHistory;
