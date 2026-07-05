import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FolderHeart, 
  MapPin, 
  User, 
  Package, 
  Clock,
  UserCheck,
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';

const ActiveDonations = ({ donations, loading, fetchDonations, setActiveTab }) => {
  const { user } = useAuth();
  
  // Modal states
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [selectedVolunteer, setSelectedVolunteer] = useState('');
  const [selectedBeneficiary, setSelectedBeneficiary] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Review Interruption States
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [isValidEmergency, setIsValidEmergency] = useState(true);
  const [warningReason, setWarningReason] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleReviewInterruptionClick = (donation) => {
    setReviewTarget(donation);
    setIsValidEmergency(true);
    setWarningReason('');
    setShowReviewModal(true);
  };

  // Fetch volunteers & beneficiaries for the assignment dropdowns
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [volRes, benRes] = await Promise.all([
          axios.get('/api/ngos/volunteers'),
          axios.get('/api/beneficiaries')
        ]);
        setVolunteers(volRes.data.filter(v => v.status === 'APPROVED' && v.isAvailable));
        setBeneficiaries(benRes.data.filter(b => b.isActive !== false));
      } catch (error) {
        console.error('Failed to fetch dropdown data', error);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Filter donations assigned to this NGO or requested by it (not COMPLETED/CANCELLED/INTERRUPTED)
  const activeDonations = donations.filter(d => 
    !['COMPLETED', 'DELIVERED', 'CANCELLED', 'EXPIRED', 'AVAILABLE', 'INTERRUPTED'].includes(d.status) &&
    (
      (d.assignedNGO && (d.assignedNGO._id === user._id || d.assignedNGO === user._id)) ||
      (d.status === 'REQUESTED' && d.requestedByNGOs?.some(req => req.ngo === user._id))
    )
  );

  const handleAssignClick = (donation) => {
    setSelectedDonation(donation);
    setSelectedVolunteer('');
    setSelectedBeneficiary('');
    setShowAssignModal(true);
  };

  const submitAssignment = async () => {
    if (!selectedVolunteer || !selectedBeneficiary) {
      return toast.error('Please select both a volunteer and a beneficiary.');
    }
    setAssigning(true);
    try {
      await axios.post(`/api/donations/${selectedDonation._id}/assign-volunteer`, {
        volunteerId: selectedVolunteer,
        beneficiaryId: selectedBeneficiary
      });
      toast.success('Volunteer and Beneficiary assigned successfully! Delivery Locked.');
      setShowAssignModal(false);
      fetchDonations(); // Refresh donations
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to assign volunteer');
    } finally {
      setAssigning(false);
    }
  };

  const submitInterruptionReview = async () => {
    setSubmittingReview(true);
    try {
      await axios.post(`/api/ngos/deliveries/${reviewTarget._id}/review-interruption`, {
        isValid: isValidEmergency,
        warningReason: isValidEmergency ? undefined : warningReason
      });
      toast.success(isValidEmergency ? 'Emergency approved. Delivery reset.' : 'Emergency rejected. Warning issued to volunteer.');
      setShowReviewModal(false);
      setReviewTarget(null);
      setWarningReason('');
      fetchDonations(); // Refresh donations list
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'REQUESTED': return <span className="bg-amber-50 dark:bg-amber-500/10 text-amber-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">Pickup Requested</span>;
      case 'LOCKED': return <span className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">Assignment Locked</span>;
      case 'VOLUNTEER_ASSIGNED': return <span className="bg-blue-50 dark:bg-blue-500/10 text-blue-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">Volunteer Dispatched</span>;
      case 'LIVE_TRACKING_STARTED': return <span className="bg-purple-50 dark:bg-purple-500/10 text-purple-600 px-3 py-1 rounded-xl text-xs font-bold uppercase animate-pulse">Live Tracking</span>;
      case 'PICKED_UP': return <span className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">Picked Up</span>;
      case 'IN_TRANSIT': return <span className="bg-purple-50 dark:bg-purple-500/10 text-purple-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">In Transit</span>;
      case 'INTERRUPTED': return <span className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 px-3 py-1 rounded-xl text-xs font-bold uppercase animate-pulse">Emergency Interrupted</span>;
      default: return <span className="bg-slate-50 dark:bg-slate-800 text-slate-600 px-3 py-1 rounded-xl text-xs font-bold uppercase">{status.replace(/_/g, ' ')}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Active Donations</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Manage deliveries and track volunteers in real-time</p>
        </div>
      </div>

      {activeDonations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FolderHeart className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">No active donations</h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium">You don't have any ongoing deliveries at the moment. Request pickups from the Nearby Donations tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {activeDonations.map((donation) => (
            <div key={donation._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col relative overflow-hidden">
              
              {/* Status Ribbon Indicator on left edge */}
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${['LOCKED', 'REQUESTED'].includes(donation.status) ? 'bg-amber-500' : donation.status === 'INTERRUPTED' ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />

              <div className="flex justify-between items-start mb-5 pl-2">
                <h3 className="font-black text-lg text-slate-900 dark:text-white leading-tight pr-2">
                  {donation.foodName}
                </h3>
                <div className="shrink-0 mt-0.5">
                  {getStatusBadge(donation.status)}
                </div>
              </div>

              <div className="space-y-3 mb-6 flex-1 pl-2">
                <div className="flex items-start gap-3">
                  <Package className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">{donation.quantity}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pickup</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-350 line-clamp-2">{donation.pickupLocation?.address}</p>
                  </div>
                </div>

                {donation.assignedVolunteer ? (
                  <div className="flex items-start gap-3">
                    <UserCheck className="w-4 h-4 text-primary-500 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-bold text-primary-500 uppercase tracking-wider">Assigned Volunteer</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{donation.assignedVolunteer.name || 'Assigned'}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Action Required</p>
                      <p className="text-sm font-semibold text-amber-600 dark:text-amber-500">Needs Volunteer & Beneficiary</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-auto pl-2">
                {donation.status === 'REQUESTED' && !donation.assignedVolunteer ? (
                  <button
                    onClick={() => handleAssignClick(donation)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-primary-500 hover:bg-primary-600 text-white transition-colors"
                  >
                    Assign to Delivery
                  </button>
                ) : donation.status === 'INTERRUPTED' ? (
                  <button
                    onClick={() => handleReviewInterruptionClick(donation)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-rose-500 hover:bg-rose-600 text-white transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/10"
                  >
                    <AlertCircle className="w-4 h-4" /> Review Interruption
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('livemap')}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    View Live Tracking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">Assign Delivery</h3>
              <p className="text-sm font-semibold text-slate-500 mt-1">Lock this donation by dispatching a volunteer.</p>
            </div>
            
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Volunteer</label>
                <select 
                  value={selectedVolunteer}
                  onChange={(e) => setSelectedVolunteer(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                >
                  <option value="" disabled>Choose an available volunteer...</option>
                  {volunteers.map(v => (
                    <option key={v.user._id} value={v.user._id}>{v.user.name} ({v.user.phoneNumber})</option>
                  ))}
                </select>
                {volunteers.length === 0 && (
                  <p className="text-xs font-bold text-rose-500 mt-1">No volunteers available. Approve some from the Volunteers tab.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Beneficiary</label>
                <select 
                  value={selectedBeneficiary}
                  onChange={(e) => setSelectedBeneficiary(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                >
                  <option value="" disabled>Choose a destination...</option>
                  {beneficiaries.map(b => (
                    <option key={b._id} value={b._id}>{b.name} - {b.address}</option>
                  ))}
                </select>
                {beneficiaries.length === 0 && (
                  <p className="text-xs font-bold text-rose-500 mt-1">No beneficiaries exist. Add them from the Beneficiaries tab.</p>
                )}
              </div>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
              <button 
                onClick={() => setShowAssignModal(false)}
                className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={submitAssignment}
                disabled={assigning || !selectedVolunteer || !selectedBeneficiary}
                className="px-5 py-2.5 rounded-xl font-bold text-white bg-primary-500 hover:bg-primary-600 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {assigning ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : <CheckCircle2 className="w-4 h-4" />}
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Review Interruption Modal */}
      {showReviewModal && reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-rose-50 dark:bg-rose-500/10 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center shrink-0 text-rose-600">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">Review Interruption</h3>
                <p className="text-xs font-semibold text-slate-500">Audit emergency cancellations and issue warnings.</p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Volunteer Details</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  {reviewTarget.assignedVolunteer?.name || 'Assigned Volunteer'}
                </p>
                <p className="text-xs font-semibold text-slate-500">
                  Phone: {reviewTarget.assignedVolunteer?.phoneNumber || 'No phone'}
                </p>
              </div>

              <div className="bg-amber-50/50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-900/10 p-4 rounded-2xl space-y-1.5">
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Cancellation Reason Provided</p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-350 italic">
                  "{reviewTarget.cancellationReason || 'No reason provided.'}"
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Audit Judgement</label>
                <select
                  value={isValidEmergency ? 'true' : 'false'}
                  onChange={(e) => setIsValidEmergency(e.target.value === 'true')}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white font-semibold outline-none focus:border-primary-500"
                >
                  <option value="true">Valid Emergency (Approve - No Warning)</option>
                  <option value="false">Invalid Cancellation (Reject - Issue Warning)</option>
                </select>
              </div>

              {!isValidEmergency && (
                <div className="space-y-1.5 animate-fade-in">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Warning Reason details</label>
                  <textarea
                    rows="3"
                    value={warningReason}
                    onChange={(e) => setWarningReason(e.target.value)}
                    placeholder="Enter details explaining why this interruption is invalid..."
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white font-medium outline-none focus:border-rose-500 resize-none"
                    required
                  />
                  <p className="text-[10px] font-bold text-rose-500">
                    * If this volunteer has received a warning previously, they will be suspended automatically.
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => {
                  setShowReviewModal(false);
                  setReviewTarget(null);
                }}
                className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs"
              >
                Close
              </button>
              <button
                onClick={submitInterruptionReview}
                disabled={submittingReview || (!isValidEmergency && !warningReason.trim())}
                className="px-5 py-2.5 rounded-xl font-bold text-white bg-rose-500 hover:bg-rose-600 disabled:opacity-50 transition-colors text-xs flex items-center gap-1.5"
              >
                {submittingReview ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : <CheckCircle2 className="w-4 h-4" />}
                Submit Judgement
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ActiveDonations;
