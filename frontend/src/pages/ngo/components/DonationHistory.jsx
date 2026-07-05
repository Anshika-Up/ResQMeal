import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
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

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedInterruption, setSelectedInterruption] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('VALID'); // 'VALID', 'DONOR_FAULT', 'VOLUNTEER_FAULT'
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('/api/donations');
        // Filter out completed, delivered, and cancelled donations that were assigned to this NGO
        const history = res.data.filter(d => 
          ['COMPLETED', 'DELIVERED', 'CANCELLED', 'INTERRUPTED'].includes(d.status) &&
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

  const handleReviewSubmit = async () => {
    if (!reviewDecision) return;
    setReviewSubmitting(true);
    try {
      await axios.post(`/api/ngos/deliveries/${selectedInterruption._id}/review-interruption`, {
        decision: reviewDecision,
        reason: reviewNotes
      });
      toast.success('Cancellation reviewed successfully!');
      
      // Update local state list to reflect reviewed status immediately
      setDonations(prev => prev.map(d => 
        d._id === selectedInterruption._id 
          ? { ...d, cancellationReviewed: true, cancellationReviewDecision: reviewDecision } 
          : d
      ));
      
      setShowReviewModal(false);
      setSelectedInterruption(null);
      setReviewNotes('');
      setReviewDecision('VALID');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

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
      case 'INTERRUPTED':
        return <span className="bg-rose-50 dark:bg-rose-500/10 text-rose-650 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">Interrupted</span>;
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
          <div className="space-y-4">
            {/* Desktop View (Table) */}
            <div className="hidden md:block overflow-x-auto">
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
                          {d.status === 'INTERRUPTED' && !d.cancellationReviewed && (
                            <button 
                              onClick={() => {
                                setSelectedInterruption(d);
                                setShowReviewModal(true);
                              }}
                              className="px-2.5 py-1 text-[10px] font-black bg-amber-500 hover:bg-amber-600 text-white rounded-lg uppercase tracking-wider transition-colors shadow-sm"
                            >
                              Review Interruption
                            </button>
                          )}
                          {d.status === 'INTERRUPTED' && d.cancellationReviewed && (
                            <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 italic">
                              Reviewed: {d.cancellationReviewDecision}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (Cards) */}
            <div className="md:hidden p-4 space-y-4">
              {filteredHistory.map((d) => (
                <div key={d._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 space-y-4 shadow-sm">
                  {/* Item Image & Description */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                      {d.images && d.images[0] ? (
                        <img src={d.images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-6 h-6 m-3 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{d.foodName}</p>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{d.quantity}</p>
                    </div>
                  </div>

                  {/* Route details */}
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20 rounded-xl space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">From:</span> {d.donor?.name || 'Anonymous'}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">To:</span> {d.assignedBeneficiary?.name || 'Unknown Shelter'}
                    </p>
                  </div>

                  {/* Timeline & Status */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/50">
                    <div className="space-y-1 text-slate-500 dark:text-slate-400 text-[10px] font-semibold">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{new Date(d.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      {getStatusBadge(d.status)}
                      {d.status === 'CANCELLED' && (
                        <button 
                          onClick={() => {
                            setReportTarget({ user: d.donor?._id, name: d.donor?.name || 'Anonymous', donationId: d._id });
                            setShowReportModal(true);
                          }}
                          className="text-[9px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 uppercase tracking-wider"
                        >
                          <AlertTriangle className="w-3 h-3" /> Report Donor
                        </button>
                      )}
                      {d.status === 'INTERRUPTED' && !d.cancellationReviewed && (
                        <button 
                          onClick={() => {
                            setSelectedInterruption(d);
                            setShowReviewModal(true);
                          }}
                          className="px-2.5 py-1 text-[9px] font-black bg-amber-500 hover:bg-amber-600 text-white rounded-lg uppercase tracking-wider transition-colors shadow-sm"
                        >
                          Review Interruption
                        </button>
                      )}
                      {d.status === 'INTERRUPTED' && d.cancellationReviewed && (
                        <span className="text-[9px] font-black text-slate-500 dark:text-slate-400 italic">
                          Reviewed: {d.cancellationReviewDecision}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Review Interruption Modal */}
      {showReviewModal && selectedInterruption && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-black text-lg text-slate-900 dark:text-white">Review Cancellation Proofs</h3>
                <p className="text-xs font-semibold text-slate-500">Logistics incident investigation</p>
              </div>
              <button 
                onClick={() => {
                  setShowReviewModal(false);
                  setSelectedInterruption(null);
                }} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6 text-left">
              {/* Incident Context */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <span className="block text-[9px] font-black uppercase text-slate-400">Food Item</span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{selectedInterruption.foodName}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <span className="block text-[9px] font-black uppercase text-slate-400">Quantity</span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{selectedInterruption.quantity}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl col-span-2">
                  <span className="block text-[9px] font-black uppercase text-slate-400">Assigned Volunteer</span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {selectedInterruption.assignedVolunteer?.name || 'Assigned Volunteer'}
                  </span>
                </div>
              </div>

              {/* Interruption Info */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-black uppercase text-slate-400">Cancellation Reason</h4>
                <div className="p-4 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-100/50 dark:border-rose-900/30 rounded-2xl">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-350 leading-relaxed">
                    "{selectedInterruption.cancellationReason}"
                  </p>
                </div>
              </div>

              {/* Interruption Proof Photos */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-black uppercase text-slate-400">Submitted Proof Images</h4>
                {selectedInterruption.cancellationProofImages && selectedInterruption.cancellationProofImages.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {selectedInterruption.cancellationProofImages.map((img, idx) => (
                      <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative group cursor-pointer" onClick={() => window.open(img, '_blank')}>
                        <img src={img} alt="Cancellation Proof" className="w-full h-28 object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="bg-white text-slate-900 px-3 py-1.5 rounded-lg text-[9px] font-bold">Click to view</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center text-xs text-slate-400 italic font-semibold">
                    No proof images uploaded.
                  </div>
                )}
              </div>

              {/* Decision Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400">Investigation Decision</h4>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'VALID', label: 'Valid Interruption', color: 'bg-emerald-500 text-white', inactive: 'bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800/40 dark:text-slate-400' },
                    { id: 'DONOR_FAULT', label: 'Donor Fault', color: 'bg-rose-500 text-white', inactive: 'bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800/40 dark:text-slate-400' },
                    { id: 'VOLUNTEER_FAULT', label: 'Volunteer Fault', color: 'bg-amber-500 text-white', inactive: 'bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800/40 dark:text-slate-400' }
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setReviewDecision(btn.id)}
                      className={`py-3 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                        reviewDecision === btn.id 
                          ? `${btn.color} border-transparent shadow-sm scale-[1.02]` 
                          : `${btn.inactive} border-slate-200 dark:border-slate-700`
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Comments / Warning Reason */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Review Notes / Warning Description</label>
                <textarea
                  rows="3"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={
                    reviewDecision === 'VOLUNTEER_FAULT'
                      ? "Enter the reason for issuing warning to volunteer..."
                      : reviewDecision === 'DONOR_FAULT'
                      ? "Explain what donor violation occurred..."
                      : "Describe why this cancellation is marked as valid..."
                  }
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white text-xs font-semibold outline-none focus:ring-2 focus:ring-primary-500/20 resize-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 flex justify-end gap-3 font-semibold">
              <button 
                type="button"
                onClick={() => {
                  setShowReviewModal(false);
                  setSelectedInterruption(null);
                }}
                className="px-5 py-2.5 rounded-xl font-bold text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleReviewSubmit}
                disabled={reviewSubmitting || !reviewDecision}
                className="px-5 py-2.5 rounded-xl font-black text-xs text-white bg-primary-500 hover:bg-primary-600 disabled:opacity-50 transition-colors flex items-center gap-2 shadow-lg shadow-primary-500/20"
              >
                {reviewSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  'Submit Decision'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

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
