import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Users, 
  PlusCircle, 
  Search, 
  Edit2, 
  Trash2,
  MapPin,
  Phone,
  User,
  X,
  CheckCircle2
} from 'lucide-react';

const Beneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    phoneNumber: '',
    address: '',
    latitude: '',
    longitude: '',
    isActive: true
  });
  const [formLoading, setFormLoading] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  const fetchBeneficiaries = async () => {
    try {
      const res = await axios.get('/api/beneficiaries');
      setBeneficiaries(res.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch beneficiaries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeneficiaries();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const detectLocation = () => {
    setDetectingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6)
          }));
          toast.success('Coordinates detected!');
          setDetectingLocation(false);
        },
        (error) => {
          console.error(error);
          setFormData(prev => ({ ...prev, latitude: '12.9716', longitude: '77.5946' }));
          toast('Falling back to default coordinates', { icon: 'ℹ️' });
          setDetectingLocation(false);
        },
        { timeout: 8000 }
      );
    } else {
      toast.error('Geolocation not supported');
      setDetectingLocation(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingId) {
        await axios.put(`/api/beneficiaries/${editingId}`, formData);
        toast.success('Beneficiary updated successfully!');
      } else {
        await axios.post('/api/beneficiaries', formData);
        toast.success('Beneficiary added successfully!');
      }
      setShowModal(false);
      fetchBeneficiaries();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to save beneficiary');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this beneficiary?')) {
      try {
        await axios.delete(`/api/beneficiaries/${id}`);
        toast.success('Beneficiary deleted');
        fetchBeneficiaries();
      } catch (error) {
        toast.error('Failed to delete beneficiary');
      }
    }
  };

  const openModal = (beneficiary = null) => {
    if (beneficiary) {
      setEditingId(beneficiary._id);
      setFormData({
        name: beneficiary.name,
        contactPerson: beneficiary.contactPerson,
        phoneNumber: beneficiary.phoneNumber,
        address: beneficiary.address,
        latitude: beneficiary.location?.coordinates[1] || '',
        longitude: beneficiary.location?.coordinates[0] || '',
        isActive: beneficiary.isActive
      });
    } else {
      setEditingId(null);
      setFormData({
        name: '', contactPerson: '', phoneNumber: '', address: '', latitude: '', longitude: '', isActive: true
      });
    }
    setShowModal(true);
  };

  const filteredBeneficiaries = beneficiaries.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Beneficiaries Directory</h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Manage drop-off locations and recipients</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-primary-500 hover:bg-primary-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <PlusCircle className="w-5 h-5" />
          Add Beneficiary
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by name or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredBeneficiaries.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">No beneficiaries found</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Add your first drop-off location to start assigning deliveries.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop View (Table) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[11px] font-black uppercase tracking-wider">
                    <th className="p-4 pl-6">Beneficiary Info</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Location</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredBeneficiaries.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors group">
                      <td className="p-4 pl-6">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{b.name}</p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                          <User className="w-3 h-3" /> {b.contactPerson}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {b.phoneNumber}
                        </p>
                      </td>
                      <td className="p-4">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 line-clamp-2">{b.address}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${b.isActive ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                          {b.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2 transition-opacity">
                          <button 
                            onClick={() => openModal(b)}
                            className="p-2 text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(b._id)}
                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View (Cards) */}
            <div className="md:hidden p-4 space-y-4">
              {filteredBeneficiaries.map((b) => (
                <div key={b._id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 space-y-3 shadow-sm">
                  {/* Beneficiary Name & Status */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{b.name}</p>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-450" /> {b.contactPerson}
                      </p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${b.isActive ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Contact Info & Address */}
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20 rounded-xl space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {b.phoneNumber}
                    </p>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span>{b.address}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/50">
                    <button 
                      onClick={() => openModal(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-xl transition-all"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(b._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">
                {editingId ? 'Edit Beneficiary' : 'Add Beneficiary'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Organization/Shelter Name</label>
                <input 
                  type="text" required name="name" value={formData.name} onChange={handleInputChange}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                  placeholder="e.g. Hope Orphanage"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Contact Person</label>
                  <input 
                    type="text" required name="contactPerson" value={formData.contactPerson} onChange={handleInputChange}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
                    placeholder="Jane Doe"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Phone</label>
                  <input 
                    type="text" required name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Address</label>
                <textarea 
                  required name="address" value={formData.address} onChange={handleInputChange} rows="2"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500 resize-none"
                  placeholder="Full physical address"
                ></textarea>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Coordinates</label>
                  <button type="button" onClick={detectLocation} className="text-xs font-bold text-primary-500 hover:text-primary-600 flex items-center gap-1">
                    {detectingLocation ? <div className="w-3 h-3 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div> : <MapPin className="w-3 h-3" />}
                    Auto-detect
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input 
                    type="text" required name="latitude" value={formData.latitude} onChange={handleInputChange}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
                    placeholder="Latitude"
                  />
                  <input 
                    type="text" required name="longitude" value={formData.longitude} onChange={handleInputChange}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-semibold outline-none focus:border-primary-500"
                    placeholder="Longitude"
                  />
                </div>
              </div>

              {editingId && (
                <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <input 
                    type="checkbox" id="isActive" name="isActive" checked={formData.isActive} onChange={handleInputChange}
                    className="w-4 h-4 text-primary-500 border-slate-300 rounded focus:ring-primary-500"
                  />
                  <label htmlFor="isActive" className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Active Drop-off Location
                  </label>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={formLoading} className="px-5 py-2.5 rounded-xl font-bold text-white bg-primary-500 hover:bg-primary-600 disabled:opacity-50 transition-colors flex items-center gap-2">
                  {formLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <CheckCircle2 className="w-4 h-4" />}
                  {editingId ? 'Save Changes' : 'Add Beneficiary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Beneficiaries;
