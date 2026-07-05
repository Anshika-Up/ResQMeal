import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  User, 
  MapPin, 
  Settings, 
  Lock,
  Save,
  Building,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Trash2,
  UploadCloud,
  FileText,
  X,
  Image as ImageIcon
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';
import useSocket from '../../../hooks/useSocket';

const ProfileSettings = () => {
  const { user, setUser } = useAuth();
  const socket = useSocket();
  const [loading, setLoading] = useState(true);
  const [savingUser, setSavingUser] = useState(false);
  const [savingNgo, setSavingNgo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  const [newDocs, setNewDocs] = useState([]);
  const [verificationStatus, setVerificationStatus] = useState('PENDING');

  // User Profile State
  const [userForm, setUserForm] = useState({
    name: user?.name || '',
    phoneNumber: user?.phoneNumber || ''
  });

  // NGO Settings State
  const [ngoForm, setNgoForm] = useState({
    ngoName: '',
    address: '',
    serviceRadiusKm: 10,
    isAcceptingDonations: true,
    latitude: '',
    longitude: '',
    registrationDocuments: []
  });

  // Password State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const fetchProfileSilently = async () => {
    try {
      const res = await axios.get('/api/ngos/profile');
      const profileInfo = res.data;
      if (profileInfo) {
        setNgoForm({
          ngoName: profileInfo.ngoName || '',
          address: profileInfo.address || '',
          serviceRadiusKm: profileInfo.serviceRadiusKm || 10,
          isAcceptingDonations: profileInfo.isAcceptingDonations !== false,
          latitude: profileInfo.location?.coordinates[1] || '',
          longitude: profileInfo.location?.coordinates[0] || '',
          registrationDocuments: profileInfo.registrationDocuments || []
        });
        setVerificationStatus(profileInfo.status || 'PENDING');
      }
    } catch (error) {
      console.error('Failed to fetch NGO profile silently', error);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get('/api/ngos/profile');
        const profileInfo = res.data;
        if (profileInfo) {
          setNgoForm({
            ngoName: profileInfo.ngoName || '',
            address: profileInfo.address || '',
            serviceRadiusKm: profileInfo.serviceRadiusKm || 10,
            isAcceptingDonations: profileInfo.isAcceptingDonations !== false,
            latitude: profileInfo.location?.coordinates[1] || '',
            longitude: profileInfo.location?.coordinates[0] || '',
            registrationDocuments: profileInfo.registrationDocuments || []
          });
          setVerificationStatus(profileInfo.status || 'PENDING');
        }
      } catch (error) {
        console.error('Failed to fetch NGO profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  useEffect(() => {
    if (socket) {
      const handleMutation = (data) => {
        if (data.entity === 'NGO') {
          fetchProfileSilently();
        }
      };
      socket.on('DATABASE_MUTATION', handleMutation);
      return () => {
        socket.off('DATABASE_MUTATION', handleMutation);
      };
    }
  }, [socket]);

  const detectLocation = () => {
    setDetectingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setNgoForm(prev => ({
            ...prev,
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6)
          }));
          toast.success('Location detected!');
          setDetectingLocation(false);
        },
        (error) => {
          console.error(error);
          toast.error('Failed to detect location');
          setDetectingLocation(false);
        },
        { timeout: 8000 }
      );
    } else {
      toast.error('Geolocation not supported');
      setDetectingLocation(false);
    }
  };

  const handleUserUpdate = async (e) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      const res = await axios.put('/api/auth/updatedetails', userForm);
      setUser(res.data.data);
      toast.success('Personal profile updated!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Update failed');
    } finally {
      setSavingUser(false);
    }
  };

  const handleNgoUpdate = async (e) => {
    e.preventDefault();
    setSavingNgo(true);
    try {
      const formData = new FormData();
      formData.append('ngoName', ngoForm.ngoName);
      formData.append('address', ngoForm.address);
      formData.append('serviceRadiusKm', ngoForm.serviceRadiusKm);
      formData.append('isAcceptingDonations', ngoForm.isAcceptingDonations);
      formData.append('latitude', ngoForm.latitude);
      formData.append('longitude', ngoForm.longitude);
      
      // Append list of remaining document URLs
      formData.append('remainingDocuments', JSON.stringify(ngoForm.registrationDocuments));

      // Append newly queued document files
      newDocs.forEach(file => {
        formData.append('documents', file);
      });

      const res = await axios.put('/api/ngos/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const updatedProfile = res.data;
      setNgoForm({
        ngoName: updatedProfile.ngoName || '',
        address: updatedProfile.address || '',
        serviceRadiusKm: updatedProfile.serviceRadiusKm || 10,
        isAcceptingDonations: updatedProfile.isAcceptingDonations !== false,
        latitude: updatedProfile.location?.coordinates[1] || '',
        longitude: updatedProfile.location?.coordinates[0] || '',
        registrationDocuments: updatedProfile.registrationDocuments || []
      });
      setVerificationStatus(updatedProfile.status || 'PENDING');
      setNewDocs([]); // Reset local file upload queue
      toast.success('NGO Operations profile updated!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setSavingNgo(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    setSavingPassword(true);
    try {
      await axios.put('/api/auth/updatepassword', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      toast.success('Password updated successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Profile & Settings</h2>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Manage your operational boundaries and account security</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* NGO Operations Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center shrink-0">
              <Building className="w-5 h-5 text-primary-500" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">NGO Operations</h3>
              <p className="text-xs font-semibold text-slate-500">Service area and public details</p>
            </div>
          </div>

          <form onSubmit={handleNgoUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Registered NGO Name</label>
              <input 
                type="text" required value={ngoForm.ngoName} onChange={(e) => setNgoForm({...ngoForm, ngoName: e.target.value})}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Headquarters Address</label>
              <textarea 
                required value={ngoForm.address} onChange={(e) => setNgoForm({...ngoForm, address: e.target.value})} rows="2"
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500 resize-none"
              ></textarea>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Service Radius (km)</label>
                <input 
                  type="number" min="1" max="100" required value={ngoForm.serviceRadiusKm} onChange={(e) => setNgoForm({...ngoForm, serviceRadiusKm: e.target.value})}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Coordinates</label>
                  <button type="button" onClick={detectLocation} className="text-xs font-bold text-primary-500 hover:text-primary-600">
                    {detectingLocation ? 'Detecting...' : 'Auto-detect'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="Lat" required value={ngoForm.latitude} onChange={(e) => setNgoForm({...ngoForm, latitude: e.target.value})} className="w-1/2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold text-xs outline-none" />
                  <input type="text" placeholder="Lng" required value={ngoForm.longitude} onChange={(e) => setNgoForm({...ngoForm, longitude: e.target.value})} className="w-1/2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold text-xs outline-none" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl mt-4">
              <input 
                type="checkbox" id="accepting" checked={ngoForm.isAcceptingDonations} onChange={(e) => setNgoForm({...ngoForm, isAcceptingDonations: e.target.checked})}
                className="w-4 h-4 text-primary-500 border-slate-300 rounded focus:ring-primary-500"
              />
              <label htmlFor="accepting" className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Accepting new nearby donation requests
              </label>
            </div>

            {/* Verification Documents */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-850 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Verification Documents</label>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Upload registration certificates, tax IDs, or permits (PDF or images, max 5MB)</p>
              </div>

              {/* Status Alert Banner */}
              {(!ngoForm.registrationDocuments || ngoForm.registrationDocuments.length === 0) ? (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-950/20 text-rose-600 dark:text-rose-450 rounded-xl text-xs flex gap-2.5 items-start">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <div>
                    <p className="font-bold">Verification Pending</p>
                    <p className="font-semibold text-[11px] mt-0.5">Please upload at least one verification document so our administrators can verify your NGO profile.</p>
                  </div>
                </div>
              ) : verificationStatus === 'PENDING' ? (
                <div className="p-3.5 bg-amber-55 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-950/20 text-amber-600 dark:text-amber-500 rounded-xl text-xs flex gap-2.5 items-start">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <p className="font-bold">Awaiting Review</p>
                    <p className="font-semibold text-[11px] mt-0.5">Your documents have been submitted. Our administrators are currently reviewing your registration request.</p>
                  </div>
                </div>
              ) : verificationStatus === 'REJECTED' ? (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-950/20 text-rose-600 dark:text-rose-450 rounded-xl text-xs flex gap-2.5 items-start">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <div>
                    <p className="font-bold">Verification Rejected</p>
                    <p className="font-semibold text-[11px] mt-0.5">Your application was rejected. Please re-upload valid credentials and save again to re-submit.</p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <div>
                    <p className="font-bold">Verified Account</p>
                    <p className="font-semibold text-[11px] mt-0.5">Your profile is fully verified. Thank you for partnering with ResQMeal!</p>
                  </div>
                </div>
              )}

              {/* Current Documents List */}
              {ngoForm.registrationDocuments?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Submitted Documents</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {ngoForm.registrationDocuments.map((doc, idx) => {
                      const isPdf = doc.toLowerCase().endsWith('.pdf') || doc.includes('/raw/upload/');
                      return (
                        <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                          <a href={doc} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-semibold text-primary-500 hover:underline truncate max-w-[80%]">
                            {isPdf ? <FileText className="w-4 h-4 text-rose-500 shrink-0" /> : <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />}
                            <span className="truncate">Document #{idx + 1}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const remaining = ngoForm.registrationDocuments.filter((_, i) => i !== idx);
                              setNgoForm({ ...ngoForm, registrationDocuments: remaining });
                            }}
                            className="p-1 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            title="Remove document"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Files to Upload */}
              {newDocs.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Queue to Upload</h4>
                  <div className="space-y-1.5">
                    {newDocs.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-primary-500/5 border border-primary-500/10 rounded-xl text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[85%]">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedList = newDocs.filter((_, i) => i !== idx);
                            setNewDocs(updatedList);
                          }}
                          className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* File input trigger */}
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-200 dark:border-slate-800 border-dashed rounded-xl cursor-pointer bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                    <UploadCloud className="w-6 h-6 text-slate-400 mb-1.5 animate-pulse" />
                    <p className="text-[11px] font-bold text-slate-500"><span className="text-primary-500">Click to upload</span> or drag and drop</p>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setNewDocs(prev => [...prev, ...Array.from(e.target.files)]);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button type="submit" disabled={savingNgo} className="w-full py-3 rounded-xl font-bold text-white bg-primary-500 hover:bg-primary-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 mt-4">
              {savingNgo ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Save className="w-4 h-4" />}
              Save Operations
            </button>
          </form>
        </div>

        <div className="space-y-6">
          {/* Admin User Profile */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Admin Account</h3>
                <p className="text-xs font-semibold text-slate-500">Your personal administrator details</p>
              </div>
            </div>

            <form onSubmit={handleUserUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                <input 
                  type="text" required value={userForm.name} onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
                <input 
                  type="text" required value={userForm.phoneNumber} onChange={(e) => setUserForm({...userForm, phoneNumber: e.target.value})}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <button type="submit" disabled={savingUser} className="w-full py-3 rounded-xl font-bold text-blue-600 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                {savingUser ? <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div> : <CheckCircle2 className="w-4 h-4" />}
                Update Admin Details
              </button>
            </form>
          </div>

          {/* Security */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Security</h3>
                <p className="text-xs font-semibold text-slate-500">Update your account password</p>
              </div>
            </div>

            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <input 
                type="password" required placeholder="Current Password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-slate-500 text-sm"
              />
              <input 
                type="password" required placeholder="New Password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-slate-500 text-sm"
              />
              <input 
                type="password" required placeholder="Confirm New Password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-slate-500 text-sm"
              />
              <button type="submit" disabled={savingPassword} className="w-full py-3 rounded-xl font-bold text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                {savingPassword ? <div className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin"></div> : <Lock className="w-4 h-4" />}
                Change Password
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
