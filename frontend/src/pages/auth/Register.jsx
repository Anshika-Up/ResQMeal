import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { 
  User, 
  Mail, 
  Lock, 
  Phone, 
  Building, 
  ShieldAlert, 
  Truck, 
  Check, 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  MapPin, 
  Briefcase 
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const Register = () => {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Selected role state (donor, ngo_admin, volunteer)
  const [role, setRole] = useState('donor');
  
  // Base fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // NGO Specific fields
  const [ngoName, setNgoName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('12.9716'); // default Bangalore
  const [longitude, setLongitude] = useState('77.5946');

  // Volunteer Specific fields
  const [vehicleType, setVehicleType] = useState('motorcycle');
  const [assignedNGO, setAssignedNGO] = useState('');
  const [volunteerAddress, setVolunteerAddress] = useState('');
  const [age, setAge] = useState('');
  const [availability, setAvailability] = useState('Flexible');
  const [motivation, setMotivation] = useState('');
  const [identityProof, setIdentityProof] = useState(null);

  // Verified NGOs state
  const [ngos, setNgos] = useState([]);
  const [ngoLoading, setNgoLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Pre-select role from search query params if available
  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam && ['donor', 'ngo_admin', 'volunteer'].includes(roleParam)) {
      setRole(roleParam);
    }
  }, [searchParams]);

  // Fetch verified NGOs for Volunteer dropdown selection
  useEffect(() => {
    if (role === 'volunteer') {
      const fetchNGOs = async () => {
        setNgoLoading(true);
        try {
          const res = await axios.get('/api/ngos');
          setNgos(res.data);
          if (res.data.length > 0) {
            setAssignedNGO(res.data[0].user?._id || res.data[0].user);
          }
        } catch (err) {
          console.error('Error fetching NGOs:', err);
        } finally {
          setNgoLoading(false);
        }
      };
      fetchNGOs();
    }
  }, [role]);

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = role === 'donor' ? 2 : 3;

  const handleNext = () => {
    setError('');
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if ((role !== 'ngo_admin' && !name) || (role === 'ngo_admin' && !ngoName) || !email || !phoneNumber || !password || !confirmPassword) {
        setError('Please fill in all standard fields.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      const phoneRegex = /^[+]?[0-9]{10,15}$/;
      if (!phoneRegex.test(phoneNumber.replace(/[\s-()]/g, ''))) {
        setError('Please enter a valid phone number (at least 10 digits).');
        return;
      }
      
      if (role === 'donor') {
        handleRegister();
      } else {
        setCurrentStep(3);
      }
    }
  };

  const handleBack = () => {
    setError('');
    setCurrentStep(currentStep - 1);
  };

  const handleRegister = async () => {
    setError('');
    setSuccess('');

    if (role === 'volunteer') {
      if (!volunteerAddress || !motivation || !identityProof) {
        setError('Please provide address, motivation, and an identity proof.');
        return;
      }
    }

    try {
      let res;
      if (role === 'volunteer') {
        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('password', password);
        formData.append('role', role);
        formData.append('phoneNumber', phoneNumber);
        
        const additionalInfo = { 
          vehicleType, 
          assignedNGO,
          address: volunteerAddress,
          age: parseInt(age),
          availability,
          motivation
        };
        formData.append('additionalInfo', JSON.stringify(additionalInfo));
        formData.append('identityProof', identityProof);
        
        res = await register(formData);
      } else {
        let additionalInfo = {};
        if (role === 'ngo_admin') {
          if (!ngoName || !registrationNumber || !address || !latitude || !longitude) {
            setError('Please fill in all NGO registration details.');
            return;
          }
          additionalInfo = { ngoName, registrationNumber, address, latitude: parseFloat(latitude), longitude: parseFloat(longitude) };
        }
        const payload = { name: role === 'ngo_admin' ? ngoName : name, email, password, role, phoneNumber, additionalInfo };
        res = await register(payload);
      }

      if (res.success) {
        setSuccess('Account created successfully! Welcome to ResQMeal.');
        setTimeout(() => {
          // Route based on role
          switch (res.user.role) {
            case 'donor':
              navigate('/donor');
              break;
            case 'ngo_admin':
              navigate('/ngo');
              break;
            case 'volunteer':
              navigate('/volunteer');
              break;
            case 'super_admin':
              navigate('/admin');
              break;
            default:
              navigate('/');
          }
        }, 1500);
      } else {
        setError(res.error || 'Registration failed. Email or NGO number may already exist.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (currentStep === totalSteps) {
      handleRegister();
    } else {
      handleNext();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 relative flex items-center justify-center p-6 overflow-hidden">
      {/* Dynamic blurred blobs */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary-200/40 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-secondary-200/40 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2"></div>

      <div className="w-full max-w-2xl relative z-10 my-8">
        
        {/* Back Link */}
        <button 
          onClick={() => currentStep > 1 ? handleBack() : navigate('/')}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold mb-6 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {currentStep > 1 ? 'Back to previous step' : 'Back to Homepage'}
        </button>

        {/* Register Card */}
        <div className="bg-white/80 backdrop-blur-xl border border-slate-100/80 rounded-3xl p-8 md:p-10 shadow-2xl shadow-slate-200/50">
          
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <Link to="/" className="flex items-center gap-2 mb-4 group">
              <div className="w-9 h-9 rounded-lg bg-primary-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-primary-500/20 group-hover:scale-105 transition-transform">
                R
              </div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900">
                ResQMeal
              </span>
            </Link>
            <h2 className="text-2xl font-black text-slate-900 font-sans tracking-tight">
              Create Your Account
            </h2>
            <p className="text-slate-400 text-xs mt-1 font-medium">
              Join the network fighting food waste and hunger in real time
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center justify-center gap-2 mb-8">
            {[...Array(totalSteps)].map((_, i) => (
              <React.Fragment key={i}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${currentStep === i + 1 ? 'bg-secondary-500 text-white shadow-md shadow-secondary-500/20' : currentStep > i + 1 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                  {currentStep > i + 1 ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                {i < totalSteps - 1 && (
                  <div className={`w-12 h-1 rounded-full transition-colors ${currentStep > i + 1 ? 'bg-emerald-500' : 'bg-slate-100'}`}></div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Feedback Messages */}
          {error && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-sm mb-6 animate-shake">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl text-sm mb-6 animate-fade-in">
              <Check className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            
            {/* Step 1: Role Selection */}
            {currentStep === 1 && (
              <div className="animate-slide-up">
                <h3 className="text-sm font-black text-slate-900 mb-4 text-center">Select your account type</h3>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {/* Donor Role Card */}
                  <button
                    type="button"
                    onClick={() => setRole('donor')}
                    className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all relative ${
                      role === 'donor'
                        ? 'border-secondary-500 bg-secondary-50/40 ring-2 ring-secondary-500/10'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100/50 hover:border-slate-200'
                    }`}
                  >
                    {role === 'donor' && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-secondary-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    )}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      role === 'donor' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/10' : 'bg-slate-200 text-slate-500'
                    }`}>
                      <User className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Food Donor</span>
                  </button>

                  {/* NGO Role Card */}
                  <button
                    type="button"
                    onClick={() => setRole('ngo_admin')}
                    className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all relative ${
                      role === 'ngo_admin'
                        ? 'border-secondary-500 bg-secondary-50/40 ring-2 ring-secondary-500/10'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100/50 hover:border-slate-200'
                    }`}
                  >
                    {role === 'ngo_admin' && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-secondary-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    )}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      role === 'ngo_admin' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/10' : 'bg-slate-200 text-slate-500'
                    }`}>
                      <Building className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">NGO / Charity</span>
                  </button>

                  {/* Volunteer Role Card */}
                  <button
                    type="button"
                    onClick={() => setRole('volunteer')}
                    className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all relative ${
                      role === 'volunteer'
                        ? 'border-secondary-500 bg-secondary-50/40 ring-2 ring-secondary-500/10'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100/50 hover:border-slate-200'
                    }`}
                  >
                    {role === 'volunteer' && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-secondary-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    )}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      role === 'volunteer' ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/10' : 'bg-slate-200 text-slate-500'
                    }`}>
                      <Truck className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Volunteer</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Basic Details */}
            {currentStep === 2 && (
              <div className="animate-slide-up space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      {role === 'ngo_admin' ? 'NGO Name' : 'Full Name'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                        {role === 'ngo_admin' ? <Building className="w-5 h-5" /> : <User className="w-5 h-5" />}
                      </div>
                      <input
                        type="text"
                        value={role === 'ngo_admin' ? ngoName : name}
                        onChange={(e) => role === 'ngo_admin' ? setNgoName(e.target.value) : setName(e.target.value)}
                        placeholder={role === 'ngo_admin' ? 'Enter your organization name...' : 'Enter your full name...'}
                        className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-5 h-5" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address..."
                        className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Phone Number
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                        <Phone className="w-5 h-5" />
                      </div>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Enter your 10-digit phone number..."
                        className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-5 h-5" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password..."
                        className="w-full pl-11 pr-12 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-5 h-5" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password..."
                      className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Specific Configuration */}
            {currentStep === 3 && role === 'ngo_admin' && (
              <div className="animate-slide-up space-y-5">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    Gov Registration Number
                  </label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Enter Government Registration ID..."
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    NGO Office Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter full office address including pincode..."
                      className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 placeholder-slate-400 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && role === 'volunteer' && (
              <div className="animate-slide-up space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Vehicle Type
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    >
                      <option value="motorcycle">Motorcycle / Scooter</option>
                      <option value="car">Car / Delivery Van</option>
                      <option value="bicycle">Bicycle</option>
                      <option value="walk">Walk / On foot</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Assigned NGO Organization
                    </label>
                    {ngoLoading ? (
                      <div className="h-[46px] flex items-center pl-4 bg-slate-50/50 border border-slate-200/80 rounded-2xl">
                        <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-xs text-slate-400 ml-2">Loading NGOs...</span>
                      </div>
                    ) : ngos.length > 0 ? (
                      <select
                        value={assignedNGO}
                        onChange={(e) => setAssignedNGO(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                        required
                      >
                        {ngos.map((ngo) => (
                          <option key={ngo._id} value={ngo.user?._id || ngo.user}>
                            {ngo.ngoName}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="text-xs text-red-500 border border-red-100 bg-red-50/50 p-3 rounded-2xl font-semibold">
                        No verified NGOs active in your system. Register an NGO Admin user first to verify the NGO organization!
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Residential Address / Pincode
                    </label>
                    <input
                      type="text"
                      value={volunteerAddress}
                      onChange={(e) => setVolunteerAddress(e.target.value)}
                      placeholder="Enter residential address with pincode..."
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                      Age
                    </label>
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 25"
                      min="16"
                      max="100"
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    Availability Schedule
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none"
                    required
                  >
                    <option value="Flexible">Flexible (Anytime)</option>
                    <option value="Weekends">Weekends Only</option>
                    <option value="Evenings">Evenings Only</option>
                    <option value="Weekdays">Weekdays 9-5</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    Why do you want to join? (Motivation)
                  </label>
                  <textarea
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    placeholder="Tell us briefly why you wish to volunteer..."
                    rows="2"
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 transition-all font-semibold outline-none resize-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">
                    Government ID Proof (Required)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setIdentityProof(e.target.files[0])}
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-secondary-50 file:text-secondary-600 hover:file:bg-secondary-100 transition-all font-semibold outline-none"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-secondary-500 hover:bg-secondary-600 active:scale-[0.99] text-white font-bold text-sm py-4 rounded-2xl shadow-xl shadow-secondary-500/10 transition-all duration-200 flex justify-center items-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : currentStep === totalSteps ? (
                'Create Account'
              ) : (
                'Next Step'
              )}
            </button>
          </form>

          {/* Router Links */}
          <div className="text-center mt-8 text-xs font-semibold text-slate-400 border-t border-slate-100 pt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-secondary-500 hover:underline">
              Sign In
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Register;
