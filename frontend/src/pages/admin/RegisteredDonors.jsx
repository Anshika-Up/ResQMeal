import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, Phone, Mail, User, AlertCircle, Heart, ChevronRight, X, Calendar, Activity, Utensils
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const RegisteredDonors = () => {
  const { user } = useAuth();
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDonor, setSelectedDonor] = useState(null);

  useEffect(() => {
    fetchRegisteredDonors();
  }, []);

  const fetchRegisteredDonors = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/donors/registered');
      setDonors(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load registered donors.');
    } finally {
      setLoading(false);
    }
  };

  const filteredDonors = donors.filter(donor => 
    donor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    donor.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    donor.phoneNumber?.includes(searchQuery)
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
        <AlertCircle className="w-5 h-5" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Registered Donors</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">View all registered donors and their lifetime donations.</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl leading-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-colors"
          />
        </div>
      </div>

      {filteredDonors.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
            <Search className="w-10 h-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">No Donors Found</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
            {searchQuery ? "We couldn't find any donors matching your search." : "There are currently no registered donors on the platform."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDonors.map((donor) => (
            <div 
              key={donor._id} 
              className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md flex flex-col h-full"
            >
              {/* Donor Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
                    {donor.profileImage ? (
                      <img src={donor.profileImage} alt={donor.name} className="w-full h-full rounded-2xl object-cover" />
                    ) : (
                      <User className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{donor.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Joined {new Date(donor.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedDonor(donor)}
                  className="flex items-center text-xs font-bold text-primary-500 hover:text-primary-600 transition-colors group"
                >
                  View <ChevronRight className="w-3 h-3 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              {donor.accountStatus === 'SUSPENDED' && (
                <div className="mb-4">
                  <span className="px-2 py-1 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 text-[10px] font-bold rounded-lg border border-rose-200 dark:border-rose-500/20">
                    SUSPENDED
                  </span>
                </div>
              )}

              {/* Contact Info */}
              <div className="space-y-3 mb-5 flex-1">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                  <div className="space-y-2">
                    <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-slate-400" /> 
                      <span className="truncate">{donor.email}</span>
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400" /> 
                      {donor.phoneNumber || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats Footer */}
              <div className="mt-auto">
                <div className="bg-primary-50/50 dark:bg-primary-500/10 rounded-xl p-4 flex items-center justify-between border border-primary-100 dark:border-primary-900/50">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-primary-500" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Total Donations</p>
                  </div>
                  <p className="text-2xl font-black text-primary-600 dark:text-primary-400">
                    {donor.stats?.totalDonationsMade || 0}
                  </p>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Donor Details Modal */}
      {selectedDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setSelectedDonor(null)}
          ></div>
          
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                <User className="text-primary-500 w-6 h-6" />
                Donor Profile
              </h2>
              <button 
                onClick={() => setSelectedDonor(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-8 bg-slate-50/50 dark:bg-slate-900/50">
              
              {/* Profile & Core Stats */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Profile Card */}
                <div className="md:col-span-4 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full bg-primary-50 dark:bg-primary-500/10 text-primary-500 flex items-center justify-center mb-4 overflow-hidden border-4 border-white dark:border-slate-700 shadow-lg">
                    {selectedDonor.profileImage ? (
                      <img src={selectedDonor.profileImage} alt={selectedDonor.name} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10" />
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedDonor.name}</h3>
                  <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 mt-2 text-sm">
                    <Mail className="w-4 h-4" /> {selectedDonor.email}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 mt-1 text-sm">
                    <Phone className="w-4 h-4" /> {selectedDonor.phoneNumber || 'No phone provided'}
                  </div>
                </div>

                {/* Advanced Stats Grid */}
                <div className="md:col-span-8 grid grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-2">
                      <Heart className="w-5 h-5 text-rose-500" />
                      <span className="font-semibold text-sm">Total Donations</span>
                    </div>
                    <p className="text-3xl font-black text-slate-900 dark:text-white">{selectedDonor.stats?.totalDonationsMade || 0}</p>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-2">
                      <Activity className="w-5 h-5 text-amber-500" />
                      <span className="font-semibold text-sm">Active Donations</span>
                    </div>
                    <p className="text-3xl font-black text-slate-900 dark:text-white">{selectedDonor.stats?.activeDonations || 0}</p>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-2">
                      <Utensils className="w-5 h-5 text-emerald-500" />
                      <span className="font-semibold text-sm">Total Meals (Approx)</span>
                    </div>
                    <p className="text-3xl font-black text-slate-900 dark:text-white">{selectedDonor.stats?.totalMeals || 0}</p>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-2">
                      <Calendar className="w-5 h-5 text-blue-500" />
                      <span className="font-semibold text-sm">Last Donation</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedDonor.stats?.lastDonationDate 
                        ? new Date(selectedDonor.stats.lastDonationDate).toLocaleDateString() 
                        : 'Never'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Donation History */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                  <h3 className="font-bold text-slate-900 dark:text-white">Donation History</h3>
                </div>
                
                {(!selectedDonor.donations || selectedDonor.donations.length === 0) ? (
                  <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                    <Heart className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <p>No donations found for this user.</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 font-semibold">Food Item</th>
                          <th className="px-6 py-3 font-semibold">Quantity</th>
                          <th className="px-6 py-3 font-semibold">Date</th>
                          <th className="px-6 py-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {selectedDonor.donations.map(donation => (
                          <tr key={donation._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                              {donation.foodName}
                            </td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                              {donation.quantity}
                            </td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                              {new Date(donation.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                donation.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                                donation.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' :
                                ['AVAILABLE', 'REQUESTED'].includes(donation.status) ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400' :
                                'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                              }`}>
                                {donation.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegisteredDonors;
