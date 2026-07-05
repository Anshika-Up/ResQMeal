import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Building2, CheckCircle2, XCircle, MapPin, Phone, Mail, FileText, AlertCircle, Eye, X, Image as ImageIcon, ChevronRight
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';

const NGOVerification = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const [pendingNGOs, setPendingNGOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null); // stores NGO ID being processed
  const [selectedNGO, setSelectedNGO] = useState(null);

  useEffect(() => {
    fetchPendingNGOs();
  }, []);

  useEffect(() => {
    if (socket) {
      const handleMutation = (data) => {
        if (data.entity === 'NGO') {
          // Silent refresh
          fetchPendingNGOsSilently();
        }
      };
      socket.on('DATABASE_MUTATION', handleMutation);
      return () => {
        socket.off('DATABASE_MUTATION', handleMutation);
      };
    }
  }, [socket]);

  const fetchPendingNGOsSilently = async () => {
    try {
      const { data } = await axios.get('/api/admin/ngos/pending');
      setPendingNGOs(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingNGOs = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/ngos/pending');
      setPendingNGOs(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load pending NGO registrations.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id, status) => {
    try {
      setActionLoading(id);
      await axios.put(`/api/admin/ngos/${id}/verify`, { status });
      
      // Remove from list
      setPendingNGOs((prev) => prev.filter((ngo) => ngo._id !== id));
      
      // Close modal if open
      if (selectedNGO && selectedNGO._id === id) {
        setSelectedNGO(null);
      }
      
    } catch (err) {
      console.error(err);
      alert('Failed to update NGO status. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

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
        <AlertCircle className="w-5 h-5" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">NGO Verification</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Review and approve newly registered NGOs.</p>
        </div>
        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-600 dark:text-amber-500 rounded-xl font-semibold text-sm">
          {pendingNGOs.length} Pending Requests
        </div>
      </div>

      {pendingNGOs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">All Caught Up!</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
            There are no pending NGO registrations awaiting your review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {pendingNGOs.map((ngo) => (
            <div 
              key={ngo._id} 
              className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md flex flex-col h-full group relative"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{ngo.ngoName}</h3>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <FileText className="w-4 h-4" />
                      Reg: {ngo.registrationNumber}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedNGO(ngo)}
                  className="flex items-center text-xs font-bold text-primary-500 hover:text-primary-600 transition-colors"
                >
                  View <ChevronRight className="w-3 h-3 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              <div className="space-y-3 mb-6 flex-1">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Owner Contact</h4>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                        {ngo.user?.name?.charAt(0) || '?'}
                      </div>
                      {ngo.user?.name || 'Unknown User'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Mail className="w-4 h-4" /> {ngo.user?.email || 'N/A'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Phone className="w-4 h-4" /> {ngo.user?.phoneNumber || 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="px-1 flex items-center justify-between">
                  <p className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2 max-w-[70%] truncate">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="truncate">{ngo.address}</span>
                  </p>
                  <p className="text-xs font-semibold text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-2 py-1 rounded-md flex items-center gap-1 shrink-0">
                    <ImageIcon className="w-3 h-3" />
                    {ngo.registrationDocuments?.length || 0} Docs
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-auto">
                <button
                  onClick={() => handleVerify(ngo._id, 'REJECTED')}
                  disabled={actionLoading === ngo._id}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                  title="Reject"
                >
                  <XCircle className="w-5 h-5" />
                  <span className="sr-only sm:not-sr-only text-sm">Reject</span>
                </button>
                <button
                  onClick={() => handleVerify(ngo._id, 'VERIFIED')}
                  disabled={actionLoading === ngo._id}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition-colors disabled:opacity-70 shadow-sm shadow-emerald-500/20"
                  title="Approve"
                >
                  {actionLoading === ngo._id ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                  <span className="sr-only sm:not-sr-only text-sm">Approve</span>
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {selectedNGO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setSelectedNGO(null)}
          ></div>
          
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                <Building2 className="text-primary-500 w-6 h-6" />
                NGO Details
              </h2>
              <button 
                onClick={() => setSelectedNGO(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-8">
              
              {/* Organization Info */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Organization Profile</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">NGO Name</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedNGO.ngoName}</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Registration Number</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedNGO.registrationNumber}</p>
                  </div>
                </div>
              </div>

              {/* Owner Info */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Representative Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Full Name</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedNGO.user?.name}</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Contact Email</p>
                    <p className="font-bold text-slate-900 dark:text-white break-all">{selectedNGO.user?.email}</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Phone Number</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedNGO.user?.phoneNumber}</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Office Address</p>
                    <p className="font-bold text-slate-900 dark:text-white text-sm">{selectedNGO.address}</p>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Verification Documents</h3>
                {(!selectedNGO.registrationDocuments || selectedNGO.registrationDocuments.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-700/50 rounded-2xl border-dashed">
                    <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-500">No documents uploaded.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {selectedNGO.registrationDocuments.map((doc, idx) => {
                      const isPdf = doc.toLowerCase().endsWith('.pdf') || doc.includes('/raw/upload/');
                      return (
                        <a 
                          key={idx}
                          href={doc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:ring-2 hover:ring-primary-500 transition-all"
                        >
                          {isPdf ? (
                            <div className="flex flex-col items-center gap-1 p-2 text-center text-rose-500">
                              <FileText className="w-8 h-8" />
                              <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">PDF Document</span>
                            </div>
                          ) : (
                            <img 
                              src={doc} 
                              alt={`Document ${idx + 1}`} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" 
                            />
                          )}
                          <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors"></div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            {/* Modal Footer / Actions */}
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 grid grid-cols-2 gap-4">
              <button
                onClick={() => handleVerify(selectedNGO._id, 'REJECTED')}
                disabled={actionLoading === selectedNGO._id}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-5 h-5" />
                Reject Application
              </button>
              <button
                onClick={() => handleVerify(selectedNGO._id, 'VERIFIED')}
                disabled={actionLoading === selectedNGO._id}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition-colors disabled:opacity-70 shadow-sm shadow-emerald-500/20"
              >
                {actionLoading === selectedNGO._id ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                Approve NGO
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NGOVerification;
