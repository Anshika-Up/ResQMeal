import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MapPin, 
  Clock, 
  User, 
  Package, 
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';

const NearbyDonations = ({ donations, loading, fetchDonations }) => {
  const { user } = useAuth();
  const [requestingId, setRequestingId] = useState(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Filter donations that are AVAILABLE or REQUESTED by this NGO
  const nearbyDonations = donations.filter(d => 
    d.status === 'AVAILABLE' || 
    (d.status === 'REQUESTED' && d.requestedByNGOs?.some(req => req.ngo === user._id))
  );

  const handleRequestPickup = async (donationId) => {
    setRequestingId(donationId);
    try {
      await axios.post(`/api/donations/${donationId}/request`);
      toast.success('Pickup request sent successfully! Waiting for assignment.');
      fetchDonations(); // Refresh the list
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to request pickup.');
    } finally {
      setRequestingId(null);
    }
  };

  const calculateTimeLeft = (expiryDate) => {
    const diff = new Date(expiryDate) - new Date();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m left`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Nearby Donations</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Available food donations within your service radius</p>
        </div>
      </div>

      {nearbyDonations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">No donations nearby</h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium">There are currently no available donations in your service area. We will notify you when someone donates nearby.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {nearbyDonations.map((donation) => {
            const isRequested = donation.requestedByNGOs?.some(req => req.ngo === user._id);
            const isExpiringSoon = new Date(donation.expiryTime) - new Date() < 2 * 60 * 60 * 1000; // less than 2 hours

            return (
              <div key={donation._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                
                {/* Image Section */}
                <div className="h-48 bg-slate-100 dark:bg-slate-800 relative">
                  {donation.images && donation.images.length > 0 ? (
                    <img src={donation.images[0]} alt={donation.foodName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Package className="w-12 h-12 opacity-50" />
                    </div>
                  )}
                  {isRequested && (
                    <div className="absolute top-4 left-4 bg-amber-500 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-lg">
                      PICKUP REQUESTED
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-black text-lg text-slate-900 dark:text-white leading-tight pr-4">
                      {donation.foodName}
                    </h3>
                    <div className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${isExpiringSoon ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600'}`}>
                      <Clock className="w-3.5 h-3.5" />
                      {calculateTimeLeft(donation.expiryTime)}
                    </div>
                  </div>

                  <div className="space-y-3 mb-6 flex-1">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 bg-slate-50 dark:bg-slate-800 p-1.5 rounded-lg shrink-0">
                        <Package className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{donation.quantity}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 bg-slate-50 dark:bg-slate-800 p-1.5 rounded-lg shrink-0">
                        <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Donor</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{donation.donor?.name || 'Anonymous'}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 bg-slate-50 dark:bg-slate-800 p-1.5 rounded-lg shrink-0">
                        <MapPin className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pickup Location</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 line-clamp-2">{donation.pickupLocation?.address || 'Address not provided'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-auto">
                    {isRequested ? (
                      <div className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Awaiting Assignment
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRequestPickup(donation._id)}
                        disabled={requestingId === donation._id}
                        className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-primary-500 hover:bg-primary-600 text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                      >
                        {requestingId === donation._id ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <>
                            Request Pickup <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NearbyDonations;
