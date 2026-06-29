import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AlertOctagon, CheckCircle2, XCircle, Search, 
  FileText, User, ChevronRight, X, Image as ImageIcon,
  ShieldAlert, UserX, MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPendingReports();
  }, []);

  // Clear admin notes when opening a new report modal
  useEffect(() => {
    if (selectedReport) {
      setAdminNotes('');
    }
  }, [selectedReport]);

  const fetchPendingReports = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/reports/pending');
      setReports(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load pending reports.');
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (action) => {
    if (!selectedReport) return;
    try {
      setActionLoading(true);
      const res = await axios.put(`/api/admin/reports/${selectedReport._id}/resolve`, {
        action,
        adminNotes
      });
      
      toast.success(res.data.message);
      
      // If a suspension was issued, we can notify the admin via toast
      if (res.data.actionTaken === 'PERMANENT_SUSPENSION') {
        toast.error('User permanently suspended.', { icon: '🚫' });
      } else if (res.data.actionTaken === 'WARNING') {
        toast('Warning issued to user.', { icon: '⚠️' });
      }

      // Remove from list and close modal
      setReports(prev => prev.filter(r => r._id !== selectedReport._id));
      setSelectedReport(null);
      setAdminNotes('');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to resolve report.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredReports = reports.filter(r => 
    r.reporter?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.reportedUser?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 text-rose-600 p-4 rounded-xl border border-rose-100 flex items-center gap-3">
        <AlertOctagon className="w-5 h-5" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Review Reports</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Investigate platform violations and enforce the two-strike policy.</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search by user names..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl leading-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-colors"
          />
        </div>
      </div>

      {filteredReports.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
            <ShieldAlert className="w-10 h-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">No Pending Reports</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
            {searchQuery ? "No reports match your search criteria." : "All platform reports have been resolved."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredReports.map((report) => (
            <div 
              key={report._id} 
              className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-rose-200 dark:border-rose-900/30 shadow-sm transition-all hover:shadow-md flex flex-col h-full group relative"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                    <AlertOctagon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      Complaint against
                    </h3>
                    <p className="text-base font-black text-rose-600 dark:text-rose-400 mt-0.5 truncate max-w-[150px]">
                      {report.reportedUser?.name || 'Unknown'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedReport(report)}
                  className="flex items-center text-xs font-bold text-primary-500 hover:text-primary-600 transition-colors"
                >
                  Review <ChevronRight className="w-3 h-3 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              <div className="space-y-3 mb-4 flex-1">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                  <p className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
                    <User className="w-3 h-3" /> Reported By
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {report.reporter?.name || 'Unknown'}
                  </p>
                </div>
                
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex-1">
                  <p className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3 h-3" /> Issue Description
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-3">
                    {report.description}
                  </p>
                </div>
              </div>

              <div className="text-xs text-slate-400 font-medium text-right mt-auto">
                {new Date(report.createdAt).toLocaleString()}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !actionLoading && setSelectedReport(null)}
          ></div>
          
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                <ShieldAlert className="text-rose-500 w-6 h-6" />
                Review Official Report
              </h2>
              <button 
                onClick={() => !actionLoading && setSelectedReport(null)}
                disabled={actionLoading}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30 dark:bg-slate-900/30">
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Column: Context */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* Reported User */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-rose-100 dark:border-rose-900/30 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-rose-500"></div>
                    <h3 className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-3">Accused User</h3>
                    <p className="font-black text-lg text-slate-900 dark:text-white">{selectedReport.reportedUser?.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{selectedReport.reportedUser?.email}</p>
                    <div className="flex gap-2 items-center">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-lg uppercase">
                        Role: {selectedReport.reportedUser?.role}
                      </span>
                      {selectedReport.reportedUser?.accountStatus === 'SUSPENDED' && (
                        <span className="px-2 py-1 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 text-[10px] font-bold rounded-lg border border-rose-200 dark:border-rose-500/20">
                          CURRENTLY SUSPENDED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Reporter */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                    <h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-3">Reporter</h3>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedReport.reporter?.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{selectedReport.reporter?.email}</p>
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-lg uppercase">
                      Role: {selectedReport.reporter?.role}
                    </span>
                  </div>

                  {/* Associated Donation */}
                  {selectedReport.donationId && (
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <FileText className="w-4 h-4" /> Related Donation
                      </h3>
                      <p className="font-bold text-slate-900 dark:text-white">{selectedReport.donationId.foodName}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Qty: {selectedReport.donationId.quantity}</p>
                      <span className="px-2 py-1 bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 text-[10px] font-bold rounded-lg border border-amber-200 dark:border-amber-500/20">
                        Status: {selectedReport.donationId.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  )}

                </div>

                {/* Right Column: Evidence */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Description */}
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" /> Official Statement
                    </h3>
                    <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                      <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {selectedReport.description}
                      </p>
                    </div>
                  </div>

                  {/* Photo Evidence */}
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" /> Attached Evidence Photos
                    </h3>
                    
                    {(!selectedReport.photos || selectedReport.photos.length === 0) ? (
                      <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 border-dashed rounded-xl">
                        <p className="text-sm font-medium text-slate-500">No photos were attached to this report.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {selectedReport.photos.map((photo, idx) => (
                          <a 
                            key={idx}
                            href={photo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 flex items-center justify-center hover:ring-2 hover:ring-primary-500 transition-all"
                          >
                            <img src={photo} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-colors flex items-center justify-center">
                              <ImageIcon className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all drop-shadow-lg" />
                            </div>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Show delivery/pickup proofs from donation if available to help context */}
                    {selectedReport.donationId && (selectedReport.donationId.pickupProofImage || selectedReport.donationId.deliveryProofImage) && (
                      <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Linked Donation Proofs (For Context)</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          {selectedReport.donationId.pickupProofImage && (
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 mb-1 text-center">Pickup Proof</p>
                              <a href={selectedReport.donationId.pickupProofImage} target="_blank" rel="noopener noreferrer" className="block aspect-square rounded-xl overflow-hidden border border-slate-200">
                                <img src={selectedReport.donationId.pickupProofImage} alt="Pickup" className="w-full h-full object-cover" />
                              </a>
                            </div>
                          )}
                          {selectedReport.donationId.deliveryProofImage && (
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 mb-1 text-center">Delivery Proof</p>
                              <a href={selectedReport.donationId.deliveryProofImage} target="_blank" rel="noopener noreferrer" className="block aspect-square rounded-xl overflow-hidden border border-slate-200">
                                <img src={selectedReport.donationId.deliveryProofImage} alt="Delivery" className="w-full h-full object-cover" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </div>

            </div>

            {/* Action Bar */}
            <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="mb-4">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Admin Resolution Notes (Optional)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Leave a note regarding your decision..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none h-20"
                ></textarea>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 justify-end">
                <button
                  onClick={() => handleResolve('REJECT')}
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  Dismiss (Reject Report)
                </button>
                <button
                  onClick={() => handleResolve('APPROVE')}
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <UserX className="w-5 h-5" />
                  Verify Offense (Strike)
                </button>
              </div>
              <p className="text-[10px] text-center sm:text-right mt-2 text-slate-500">
                Warning: Verifying an offense automatically enforces the Two-Strike policy on the accused user.
              </p>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
