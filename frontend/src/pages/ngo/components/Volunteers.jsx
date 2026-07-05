import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  UserCheck,
  User,
  Search, 
  CheckCircle2, 
  XCircle,
  Phone,
  Mail,
  Car,
  Clock,
  AlertTriangle,
  ShieldAlert,
  ChevronRight,
  MapPin,
  FileText,
  Image as ImageIcon,
  Check,
  X
} from 'lucide-react';

const Volunteers = () => {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('APPROVED'); // 'APPROVED', 'PENDING'
  const [processingId, setProcessingId] = useState(null);

  // Warning Modal State
  const [showWarnModal, setShowWarnModal] = useState(false);
  const [warnTarget, setWarnTarget] = useState(null);
  const [warnReason, setWarnReason] = useState('');
  const [warnRejectionId, setWarnRejectionId] = useState(null);

  // Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedVol, setSelectedVol] = useState(null);

  const fetchVolunteers = async () => {
    try {
      const res = await axios.get('/api/ngos/volunteers');
      setVolunteers(res.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch volunteers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteers();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    setProcessingId(id);
    try {
      await axios.put(`/api/ngos/volunteers/${id}/status`, { status });
      toast.success(`Volunteer ${status.toLowerCase()} successfully`);
      if (showDetailsModal && selectedVol?._id === id) {
        setShowDetailsModal(false);
      }
      fetchVolunteers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setProcessingId(null);
    }
  };

  const handleWarn = async (e) => {
    e.preventDefault();
    if (!warnReason.trim()) return toast.error('Warning reason is required');
    setProcessingId(warnTarget._id);
    try {
      await axios.post(`/api/ngos/volunteers/${warnTarget._id}/warn`, { 
        reason: warnReason,
        rejectionId: warnRejectionId
      });
      toast.success('Warning issued to volunteer');
      setShowWarnModal(false);
      setWarnReason('');
      setWarnRejectionId(null);

      // Dynamically update the selectedVol details modal state so it updates in real time
      if (selectedVol && selectedVol._id === warnTarget._id) {
        setSelectedVol(prev => {
          const updatedRejections = (prev.rejections || []).map(r => 
            r._id === warnRejectionId ? { ...r, warned: true } : r
          );
          const updatedWarnings = [...(prev.warnings || []), { reason: warnReason, date: new Date() }];
          return { ...prev, rejections: updatedRejections, warnings: updatedWarnings };
        });
      }

      fetchVolunteers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to issue warning');
    } finally {
      setProcessingId(null);
    }
  };

  const handleSuspend = async (id) => {
    if (!window.confirm('Are you sure you want to suspend this volunteer? They will be removed from your active fleet.')) return;
    setProcessingId(id);
    try {
      await axios.post(`/api/ngos/volunteers/${id}/suspend`);
      toast.success('Volunteer has been suspended');
      fetchVolunteers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to suspend volunteer');
    } finally {
      setProcessingId(null);
    }
  };

  const filteredVolunteers = volunteers.filter(v => 
    v.status === activeTab &&
    (v.user?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
     v.user?.phoneNumber.includes(searchQuery))
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Volunteers Management</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Review applications and manage your delivery fleet</p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-2 rounded-2xl shadow-sm">
        <div className="flex bg-slate-50 dark:bg-slate-800/50 p-1 rounded-xl w-full sm:w-auto">
          <button 
            onClick={() => setActiveTab('APPROVED')}
            className={`flex-1 sm:px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'APPROVED' ? 'bg-white dark:bg-slate-700 text-primary-500 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Active Fleet
          </button>
          <button 
            onClick={() => setActiveTab('PENDING')}
            className={`flex-1 sm:px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'PENDING' ? 'bg-white dark:bg-slate-700 text-primary-500 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Applications
            {volunteers.filter(v => v.status === 'PENDING').length > 0 && (
              <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                {volunteers.filter(v => v.status === 'PENDING').length}
              </span>
            )}
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Search volunteers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredVolunteers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">
            {activeTab === 'PENDING' ? 'No pending applications' : 'No active volunteers'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            {activeTab === 'PENDING' ? "You're all caught up on volunteer reviews." : "You haven't approved any volunteers yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredVolunteers.map((vol) => (
            <div key={vol._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col relative group">
              
              {/* View > Button */}
              <button 
                onClick={() => {
                  setSelectedVol(vol);
                  setShowDetailsModal(true);
                }}
                className="absolute top-5 right-5 flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 hover:text-primary-500 transition-colors"
              >
                View <ChevronRight className="w-3 h-3" />
              </button>

              <div className="flex items-start gap-4 mb-6 pr-12">
                <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                  {vol.user?.profileImage ? (
                    <img src={vol.user.profileImage} alt={vol.user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-black text-slate-400">
                      {vol.user?.name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-black text-lg text-slate-900 dark:text-white">{vol.user?.name}</h3>
                  <div className="flex items-center flex-wrap gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${vol.status === 'APPROVED' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600'}`}>
                      {vol.status}
                    </span>
                    {vol.status === 'APPROVED' && (
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${vol.isAvailable ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                        {vol.isAvailable ? 'Available' : 'Busy'}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350">
                      Rejected {vol.rejections?.length || 0} donation{vol.rejections?.length !== 1 ? 's' : ''}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase flex items-center gap-1 ${vol.warnings?.length > 0 ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                      <AlertTriangle className="w-3 h-3" /> {vol.warnings?.length || 0} Warning{vol.warnings?.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 flex-1 mb-6">
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <Phone className="w-4 h-4 text-slate-400" /> {vol.user?.phoneNumber}
                </div>
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <Mail className="w-4 h-4 text-slate-400" /> {vol.user?.email}
                </div>
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <Car className="w-4 h-4 text-slate-400" /> {vol.vehicleType || 'Not specified'}
                </div>
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <Clock className="w-4 h-4 text-slate-400" /> {vol.availabilityHours || 'Flexible'}
                </div>
              </div>

              {/* The inline Approve/Reject buttons were removed. They are now accessed via 'View >' modal for PENDING volunteers */}

              {activeTab === 'APPROVED' && (
                <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={() => {
                      setWarnTarget(vol);
                      setWarnReason('');
                      setShowWarnModal(true);
                    }}
                    disabled={processingId === vol._id}
                    className="flex-1 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Issue Warning
                  </button>
                  <button 
                    onClick={() => handleSuspend(vol._id)}
                    disabled={processingId === vol._id || (vol.warnings?.length || 0) < 3}
                    title={(vol.warnings?.length || 0) < 3 ? 'Requires at least 3 warnings to suspend volunteer' : 'Suspend volunteer'}
                    className={`flex-1 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-colors flex items-center justify-center gap-1 ${
                      (vol.warnings?.length || 0) >= 3
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:hover:bg-rose-500/20'
                        : 'bg-slate-50 text-slate-400 dark:bg-slate-800/40 dark:text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Suspend
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Warn Modal */}
      {showWarnModal && warnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-amber-50 dark:bg-amber-500/10 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-500" />
              </div>
              <div>
                <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">Issue Warning</h3>
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-500">Internal disciplinary action</p>
              </div>
            </div>
            <form onSubmit={handleWarn} className="p-6">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4">
                Warning <span className="font-black text-slate-900 dark:text-white">{warnTarget.user?.name}</span>. This will be added to their internal record.
              </p>
              <textarea 
                rows="3"
                required
                value={warnReason}
                onChange={(e) => setWarnReason(e.target.value)}
                placeholder="Reason for warning..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-medium outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 resize-none mb-6"
              />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowWarnModal(false)} className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={processingId === warnTarget._id} className="px-5 py-2.5 rounded-xl font-bold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-50 transition-colors flex items-center gap-2">
                  {processingId === warnTarget._id ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <AlertTriangle className="w-4 h-4" />}
                  Submit Warning
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedVol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                  {selectedVol.user?.profileImage ? (
                    <img src={selectedVol.user.profileImage} alt={selectedVol.user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-black text-slate-400">
                      {selectedVol.user?.name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">{selectedVol.user?.name}</h3>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{selectedVol.status} VOLUNTEER</p>
                </div>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-400 mb-1"><Phone className="w-4 h-4" /><span className="text-[10px] font-bold uppercase">Phone</span></div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">{selectedVol.user?.phoneNumber}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-400 mb-1"><User className="w-4 h-4" /><span className="text-[10px] font-bold uppercase">Age</span></div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">{selectedVol.age ? `${selectedVol.age} yrs` : 'Not provided'}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:col-span-1 col-span-2">
                  <div className="flex items-center gap-2 text-slate-400 mb-1"><Car className="w-4 h-4" /><span className="text-[10px] font-bold uppercase">Vehicle</span></div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white capitalize">{selectedVol.vehicleType || 'Not specified'}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl col-span-2 md:col-span-1">
                  <div className="flex items-center gap-2 text-slate-400 mb-1"><Clock className="w-4 h-4" /><span className="text-[10px] font-bold uppercase">Availability</span></div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">{selectedVol.availability || 'Flexible'}</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl col-span-2 md:col-span-2">
                  <div className="flex items-center gap-2 text-slate-400 mb-1"><MapPin className="w-4 h-4" /><span className="text-[10px] font-bold uppercase">Address</span></div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">{selectedVol.address || 'No address provided'}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2"><FileText className="w-4 h-4" /> Motivation & Bio</h4>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed italic">
                    "{selectedVol.motivation || 'No motivation statement provided.'}"
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Identity Proof</h4>
                {selectedVol.identityProofUrl ? (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 relative group cursor-pointer" onClick={() => window.open(selectedVol.identityProofUrl, '_blank')}>
                    <img src={selectedVol.identityProofUrl} alt="ID Proof" className="w-full h-auto max-h-64 object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-slate-900 px-4 py-2 rounded-xl text-xs font-bold">Click to view full image</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center text-slate-400">
                    <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                    <span className="text-xs font-semibold">No identity proof uploaded</span>
                  </div>
                )}
              </div>

              {/* Delivery Rejections History */}
              {selectedVol.status === 'APPROVED' && (
                <div>
                  <h4 className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">❌ Rejections History</h4>
                  {selectedVol.rejections && selectedVol.rejections.length > 0 ? (
                    <div className="space-y-3">
                      {selectedVol.rejections.map((rej) => (
                        <div key={rej._id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                          <div className="text-left">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white">Donation: {rej.foodName}</span>
                              <span className="text-[9px] text-slate-400 font-bold">{new Date(rej.date).toLocaleDateString()}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1"><span className="font-bold">Reason:</span> "{rej.reason}"</p>
                          </div>
                          
                          {rej.warned ? (
                            <span className="self-start sm:self-center px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-500 text-[9px] font-black uppercase tracking-wider">
                              Warned
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setWarnTarget(selectedVol);
                                setWarnReason(`Invalid rejection reason for donation "${rej.foodName}": "${rej.reason}"`);
                                setWarnRejectionId(rej._id);
                                setShowWarnModal(true);
                              }}
                              className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[9px] font-black uppercase tracking-wider transition-colors shadow-sm"
                            >
                              Warn Volunteer
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-center text-xs text-slate-400 italic">
                      No delivery rejections on record.
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedVol.status === 'PENDING' && (
              <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 flex gap-3 sticky bottom-0 z-10">
                <button 
                  onClick={() => handleUpdateStatus(selectedVol._id, 'REJECTED')}
                  disabled={processingId === selectedVol._id}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-rose-100 text-rose-600 hover:bg-rose-200 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" /> Reject Application
                </button>
                <button 
                  onClick={() => handleUpdateStatus(selectedVol._id, 'APPROVED')}
                  disabled={processingId === selectedVol._id}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-primary-500 hover:bg-primary-600 text-white transition-colors disabled:opacity-50 shadow-lg shadow-primary-500/20 flex items-center justify-center gap-2"
                >
                  {processingId === selectedVol._id ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Check className="w-4 h-4" /> 
                  )}
                  Approve Volunteer
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Volunteers;
