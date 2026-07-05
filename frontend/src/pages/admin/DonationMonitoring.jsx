import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, FileText, User, Building2, MapPin, Calendar, 
  Activity, X, Image as ImageIcon, ExternalLink, Filter
} from 'lucide-react';

const DonationMonitoring = () => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedDonation, setSelectedDonation] = useState(null);

  useEffect(() => {
    fetchDonations();
  }, []);

  const fetchDonations = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/donations/monitoring');
      setDonations(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load donations.');
    } finally {
      setLoading(false);
    }
  };

  // Status mapping for visual badges
  const getStatusColor = (status) => {
    switch (status) {
      case 'AVAILABLE':
      case 'REQUESTED':
      case 'LOCKED':
      case 'VOLUNTEER_ASSIGNED':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400';
      case 'LIVE_TRACKING_STARTED':
      case 'PICKED_UP':
      case 'IN_TRANSIT':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400';
      case 'DELIVERED':
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400';
      case 'CANCELLED':
      case 'EXPIRED':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-400';
    }
  };

  const filteredDonations = donations.filter(d => {
    const matchesSearch = 
      d.foodName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.donor?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.assignedNGO?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === 'ALL') return matchesSearch;
    if (statusFilter === 'ACTIVE') {
      return matchesSearch && !['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(d.status);
    }
    return matchesSearch && d.status === statusFilter;
  });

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
        <Activity className="w-5 h-5" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Donation Monitoring</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time global log of all platform donations.</p>
        </div>
        
        <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search food, donor, or NGO..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl leading-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-colors"
            />
          </div>
          
          <div className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1 overflow-x-auto hide-scrollbar">
            {['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map(filter => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  statusFilter === filter 
                    ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/20 dark:text-primary-400' 
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {filteredDonations.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
              <Filter className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">No Results Found</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
              Try adjusting your search query or status filter.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop View (Table) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Donation Info</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Donor</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Assigned NGO</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Status</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDonations.map((donation) => (
                    <tr key={donation._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900 dark:text-white">{donation.foodName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{donation.quantity}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{new Date(donation.createdAt).toLocaleString()}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                            <User className="w-3 h-3" />
                          </div>
                          <span className="font-medium text-slate-700 dark:text-slate-300">{donation.donor?.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {donation.assignedNGO ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                              <Building2 className="w-3 h-3" />
                            </div>
                            <span className="font-medium text-slate-700 dark:text-slate-300">{donation.assignedNGO.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${getStatusColor(donation.status)}`}>
                          {donation.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedDonation(donation)}
                          className="p-2 text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-lg transition-colors inline-flex"
                          title="View Full Details"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (Cards) */}
            <div className="md:hidden p-4 space-y-4">
              {filteredDonations.map((donation) => (
                <div key={donation._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 space-y-3 shadow-sm">
                  {/* Donation Header & Status */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white leading-tight">{donation.foodName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{donation.quantity}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusColor(donation.status)}`}>
                      {donation.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Donor & NGO info */}
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20 rounded-xl space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                        <User className="w-3 h-3" />
                      </div>
                      <span><span className="text-slate-400">Donor:</span> {donation.donor?.name || 'Unknown'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                        <Building2 className="w-3 h-3" />
                      </div>
                      <span>
                        <span className="text-slate-400">NGO:</span> {donation.assignedNGO ? donation.assignedNGO.name : <span className="italic text-slate-400">Unassigned</span>}
                      </span>
                    </div>
                  </div>

                  {/* Actions & Timestamp */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/50">
                    <span className="text-[9px] text-slate-400 font-mono">{new Date(donation.createdAt).toLocaleString()}</span>
                    <button
                      onClick={() => setSelectedDonation(donation)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-xl transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setSelectedDonation(null)}
          ></div>
          
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                  <FileText className="text-primary-500 w-6 h-6" />
                  Donation Record
                </h2>
                <p className="text-xs text-slate-400 mt-1 font-mono">ID: {selectedDonation._id}</p>
              </div>
              <button 
                onClick={() => setSelectedDonation(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50 space-y-6">
              
              {/* Top Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Food Details */}
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Item Details</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Food Name</p>
                      <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.foodName}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Quantity</p>
                        <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.quantity}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Dietary</p>
                        <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}</p>
                      </div>
                    </div>
                    {selectedDonation.description && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Description</p>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{selectedDonation.description}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status & Lifecycle */}
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Lifecycle</h3>
                    <div className="mb-4">
                      <p className="text-xs text-slate-500 mb-1">Current Status</p>
                      <span className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-block ${getStatusColor(selectedDonation.status)}`}>
                        {selectedDonation.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Created At</p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {new Date(selectedDonation.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-slate-400">{new Date(selectedDonation.createdAt).toLocaleTimeString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><Activity className="w-3 h-3 text-rose-500" /> Expires At</p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {new Date(selectedDonation.expiryTime).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-slate-400">{new Date(selectedDonation.expiryTime).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Assignments */}
              <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Stakeholders</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-2">
                      <User className="w-3 h-3 text-blue-500" /> Donor
                    </p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.donor?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-500">{selectedDonation.donor?.email}</p>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-2">
                      <Building2 className="w-3 h-3 text-emerald-500" /> Assigned NGO
                    </p>
                    {selectedDonation.assignedNGO ? (
                      <>
                        <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.assignedNGO.name}</p>
                        <p className="text-xs text-slate-500">{selectedDonation.assignedNGO.email}</p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-400 italic mt-2">No NGO assigned yet</p>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-2">
                      <User className="w-3 h-3 text-amber-500" /> Assigned Volunteer
                    </p>
                    {selectedDonation.assignedVolunteer ? (
                      <>
                        <p className="font-bold text-slate-900 dark:text-white">{selectedDonation.assignedVolunteer.name}</p>
                        <p className="text-xs text-slate-500">{selectedDonation.assignedVolunteer.phoneNumber}</p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-400 italic mt-2">No Volunteer assigned yet</p>
                    )}
                  </div>

                </div>
              </div>

              {/* Location & Proofs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Pickup Location
                  </h3>
                  <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 h-[120px] flex items-center justify-center text-center">
                    <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
                      {selectedDonation.pickupLocation?.address || 'Location data unavailable'}
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1">
                    <ImageIcon className="w-4 h-4" /> Proof Images
                  </h3>
                  <div className="flex gap-4 h-[120px]">
                    <div className="flex-1 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center overflow-hidden relative group">
                      {selectedDonation.pickupProofImage ? (
                        <>
                          <img src={selectedDonation.pickupProofImage} alt="Pickup Proof" className="w-full h-full object-cover" />
                          <a href={selectedDonation.pickupProofImage} target="_blank" rel="noreferrer" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <ExternalLink className="w-6 h-6 text-white" />
                          </a>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400">No Pickup Proof</p>
                      )}
                    </div>
                    <div className="flex-1 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center overflow-hidden relative group">
                      {selectedDonation.deliveryProofImage ? (
                        <>
                          <img src={selectedDonation.deliveryProofImage} alt="Delivery Proof" className="w-full h-full object-cover" />
                          <a href={selectedDonation.deliveryProofImage} target="_blank" rel="noreferrer" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <ExternalLink className="w-6 h-6 text-white" />
                          </a>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400">No Delivery Proof</p>
                      )}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DonationMonitoring;
