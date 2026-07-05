import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Building2, Search, MapPin, Phone, Mail, FileText, Users, HeartHandshake, UtensilsCrossed, AlertCircle, Eye, X, Image as ImageIcon, ChevronRight
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSocket from '../../hooks/useSocket';

const RegisteredNGOs = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNGO, setSelectedNGO] = useState(null);

  useEffect(() => {
    fetchRegisteredNGOs();
  }, []);

  useEffect(() => {
    if (socket) {
      const handleMutation = (data) => {
        if (data.entity === 'NGO') {
          fetchRegisteredNGOsSilently();
        }
      };
      socket.on('DATABASE_MUTATION', handleMutation);
      return () => {
        socket.off('DATABASE_MUTATION', handleMutation);
      };
    }
  }, [socket]);

  const fetchRegisteredNGOsSilently = async () => {
    try {
      const { data } = await axios.get('/api/admin/ngos/registered');
      setNgos(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRegisteredNGOs = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/ngos/registered');
      setNgos(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load registered NGOs.');
    } finally {
      setLoading(false);
    }
  };

  const filteredNGOs = ngos.filter(ngo => 
    ngo.ngoName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ngo.registrationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ngo.user?.name.toLowerCase().includes(searchQuery.toLowerCase())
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
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Registered NGOs</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">View all verified NGOs and their platform statistics.</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search by NGO name, registration, or owner..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl leading-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-colors"
          />
        </div>
      </div>

      {filteredNGOs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
            <Search className="w-10 h-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">No NGOs Found</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
            {searchQuery ? "We couldn't find any NGOs matching your search." : "There are currently no verified NGOs on the platform."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredNGOs.map((ngo) => (
            <div 
              key={ngo._id} 
              className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md flex flex-col h-full relative group"
            >
              {/* NGO Header */}
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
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

              {ngo.user?.accountStatus === 'SUSPENDED' && (
                <div className="mb-4">
                  <span className="px-2 py-1 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 text-[10px] font-bold rounded-lg border border-rose-200 dark:border-rose-500/20">
                    SUSPENDED
                  </span>
                </div>
              )}

              {/* Owner & Contact Info */}
              <div className="space-y-3 mb-5 flex-1">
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

                <div className="px-1">
                  <p className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{ngo.address}</span>
                  </p>
                </div>
              </div>

              {/* Stats Footer */}
              <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 text-center border border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center justify-center text-purple-500 mb-1">
                    <Users className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-black text-slate-900 dark:text-white">{ngo.stats?.totalVolunteers || 0}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Volunteers</p>
                </div>
                
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 text-center border border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center justify-center text-rose-500 mb-1">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-black text-slate-900 dark:text-white">{ngo.stats?.totalBeneficiaries || 0}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Beneficiaries</p>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 text-center border border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center justify-center text-primary-500 mb-1">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-black text-slate-900 dark:text-white">{ngo.stats?.totalDonationsHandled || 0}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Donations</p>
                </div>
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
                    {selectedNGO.registrationDocuments.map((doc, idx) => (
                      <a 
                        key={idx}
                        href={doc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:ring-2 hover:ring-primary-500 transition-all"
                      >
                        <ImageIcon className="w-8 h-8 text-slate-400 group-hover:scale-110 transition-transform" />
                        <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors"></div>
                      </a>
                    ))}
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

export default RegisteredNGOs;
