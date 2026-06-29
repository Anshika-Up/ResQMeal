import React, { useState, useRef } from 'react';
import axios from 'axios';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Compass,
  MapPin,
  Upload,
  X,
  Eye,
  Send,
  Utensils,
  Tag,
  Leaf,
  Drumstick,
  Hash,
  FileText,
  Clock,
  CalendarClock,
  Phone,
  Info,
  Image as ImageIcon,
  Loader2
} from 'lucide-react';

/* ─────────────────────────── constants ─────────────────────────── */
const STEPS = [
  { id: 1, label: 'Food Info',     icon: Utensils },
  { id: 2, label: 'Pickup',        icon: MapPin    },
  { id: 3, label: 'Images',        icon: ImageIcon },
  { id: 4, label: 'Preview',       icon: Eye       },
];

const FOOD_CATEGORIES = [
  'Cooked Meals', 'Packaged Food', 'Bakery & Breads', 'Fruits & Vegetables',
  'Dairy Products', 'Beverages', 'Sweets & Desserts', 'Snacks', 'Other'
];

/* ─────────────────────────── helper ─────────────────────────── */
const Field = ({ label, children, required }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest transition-all duration-300">
      {label}{required && <span className="text-red-400 ml-1">*</span>}
    </label>
    {children}
  </div>
);

const inputCls =
  'w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-800 dark:text-slate-200 ' +
  'placeholder-slate-400 text-sm focus:bg-white dark:bg-slate-900 focus:ring-2 focus:ring-primary-500/20 ' +
  'focus:border-primary-500 transition-all font-medium outline-none';

/* ─────────────────────────── component ─────────────────────────── */
const DonateFoodForm = ({ donations, setActiveTab, onSuccess }) => {
  /* ── step state ── */
  const [step, setStep] = useState(1);

  /* ── step 1 – food info ── */
  const [foodName,     setFoodName]     = useState('');
  const [category,     setCategory]     = useState('');
  const [isVeg,        setIsVeg]        = useState(null);   // true | false | null
  const [quantity,     setQuantity]     = useState('');
  const [description,  setDescription]  = useState('');

  /* ── step 2 – pickup info ── */
  const [address,          setAddress]          = useState('');
  const [latitude,         setLatitude]         = useState('12.9716');
  const [longitude,        setLongitude]        = useState('77.5946');
  const [pickupTime,       setPickupTime]       = useState('');
  const [expiryTime,       setExpiryTime]       = useState('');
  const [detectingLoc,     setDetectingLoc]     = useState(false);

  /* ── map: derive iframe src from lat/lng (updates whenever coordinates change) ── */
  const mapIframeSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${(parseFloat(longitude) - 0.005).toFixed(6)}%2C${(parseFloat(latitude) - 0.004).toFixed(6)}%2C${(parseFloat(longitude) + 0.005).toFixed(6)}%2C${(parseFloat(latitude) + 0.004).toFixed(6)}&layer=mapnik&marker=${latitude}%2C${longitude}`;

  /* ── step 3 – images & contact ── */
  const [images,       setImages]       = useState([]);   // array of { file, preview }
  const [altPhone,     setAltPhone]     = useState('');
  const [instructions, setInstructions] = useState('');
  const fileInputRef = useRef(null);

  /* ── submission ── */
  const [formLoading, setFormLoading] = useState(false);
  const [formError,   setFormError]   = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  /* ──────────────── validators per step ────────────────── */
  const step1Valid = foodName.trim() && category && isVeg !== null && quantity.trim();
  const step2Valid = address.trim() && expiryTime;

  /* ──────────────── GPS ────────────────── */
  const detectCoordinates = () => {
    setDetectingLoc(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude.toFixed(6));
          setLongitude(pos.coords.longitude.toFixed(6));
          setAddress(`Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}`);
          setDetectingLoc(false);
        },
        () => {
          setLatitude('12.9716');
          setLongitude('77.5946');
          setAddress('Silicon Valley Square, Bangalore Central (Mock)');
          setDetectingLoc(false);
        },
        { timeout: 8000 }
      );
    } else {
      setDetectingLoc(false);
    }
  };

  /* ──────────────── image handling ────────────────── */
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    const newImages = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newImages].slice(0, 6)); // max 6
  };

  const removeImage = (idx) => {
    setImages(prev => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  /* ──────────────── submission ────────────────── */
  const handleSubmit = async () => {
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    try {
      const formData = new FormData();
      formData.append('foodName', foodName);
      formData.append('category', category);
      formData.append('isVeg',    isVeg ? 'true' : 'false');
      formData.append('quantity', quantity);
      formData.append('description', description);
      formData.append('address', address);
      formData.append('latitude', parseFloat(latitude));
      formData.append('longitude', parseFloat(longitude));
      if (pickupTime) formData.append('pickupTime', new Date(pickupTime).toISOString());
      formData.append('expiryTime', new Date(expiryTime).toISOString());
      formData.append('altPhone', altPhone);
      formData.append('specialInstructions', instructions);
      images.forEach(img => formData.append('images', img.file));

      await axios.post('/api/donations', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setFormSuccess('🎉 Donation posted! Nearby NGOs have been alerted.');
      if (onSuccess) onSuccess();
      setTimeout(() => {
        setActiveTab('my_donations');
        setFormSuccess('');
      }, 2000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to submit donation. Please try again.');
    } finally {
      setFormLoading(false);
    }
  };

  /* ──────────────── step navigation ────────────────── */
  const next = () => setStep(s => Math.min(s + 1, 4));
  const back = () => setStep(s => Math.max(s - 1, 1));

  /* ──────────────── render ────────────────── */
  return (
    <div className="flex flex-col gap-6 animate-fade-in">

      {/* Page Header */}
      <div>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">Donate Surplus Food</h2>
        <p className="text-slate-400 text-sm font-semibold mt-1">
          Every meal shared saves a life. Fill out the form below — it takes under 2 minutes.
        </p>
      </div>

      {/* Step Progress Indicator */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm transition-all duration-300">
        <div className="flex items-center justify-between relative">
          {/* connector line */}
          <div className="absolute left-0 right-0 top-5 h-0.5 bg-slate-100 z-0 mx-12" />

          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isActive    = step === s.id;
            const isCompleted = step > s.id;
            return (
              <div key={s.id} className="flex flex-col items-center gap-2 z-10 relative">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm transition-all duration-300 shadow-sm ${
                  isCompleted
                    ? 'bg-primary-500 text-white shadow-primary-500/30'
                    : isActive
                    ? 'bg-slate-900 text-white shadow-slate-900/20 scale-110'
                    : 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-400'
                }`}>
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4.5 h-4.5" />}
                </div>
                <span className={`text-xs font-bold whitespace-nowrap transition-colors ${
                  isActive ? 'text-slate-900 dark:text-white' : isCompleted ? 'text-primary-500' : 'text-slate-400'
                }`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-sm transition-all duration-300">

        {/* ─── STEP 1: Food Information ─── */}
        {step === 1 && (
          <div className="flex flex-col gap-5 animate-fade-in">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <Utensils className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-lg transition-all duration-300">Food Information</h3>
                <p className="text-slate-400 text-xs font-semibold">Tell us about the food you're donating</p>
              </div>
            </div>

            <Field label="Food Name" required>
              <input
                type="text"
                value={foodName}
                onChange={e => setFoodName(e.target.value)}
                placeholder="e.g. Vegetarian Buffet Surplus, Fresh Breads"
                className={inputCls}
              />
            </Field>

            <Field label="Category" required>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className={inputCls}
              >
                <option value="">Select a category…</option>
                {FOOD_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>

            <Field label="Food Type" required>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsVeg(true)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl border-2 font-bold text-sm transition-all ${
                    isVeg === true
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 hover:border-emerald-200'
                  }`}
                >
                  <Leaf className="w-4 h-4" /> Vegetarian
                </button>
                <button
                  type="button"
                  onClick={() => setIsVeg(false)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl border-2 font-bold text-sm transition-all ${
                    isVeg === false
                      ? 'border-red-400 bg-red-50 text-red-700'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 hover:border-red-200'
                  }`}
                >
                  <Drumstick className="w-4 h-4" /> Non-Vegetarian
                </button>
              </div>
            </Field>

            <Field label="Quantity / Serving Size" required>
              <input
                type="text"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                placeholder="e.g. Serves 40 people, 15 kg, 30 packets"
                className={inputCls}
              />
            </Field>

            <Field label="Description">
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the food, freshness, allergens, or any additional details…"
                rows={3}
                className={`${inputCls} resize-none`}
              />
            </Field>
          </div>
        )}

        {/* ─── STEP 2: Pickup Information ─── */}
        {step === 2 && (
          <div className="flex flex-col gap-5 animate-fade-in">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-lg transition-all duration-300">Pickup Information</h3>
                <p className="text-slate-400 text-xs font-semibold">Where and when can we collect the food?</p>
              </div>
            </div>

            <Field label="Pickup Address" required>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Building name, floor, street, landmark…"
                className={inputCls}
              />
            </Field>

            {/* GPS Pin */}
            <Field label="GPS Location Verification">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={detectCoordinates}
                  disabled={detectingLoc}
                  className="flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-5 py-3 rounded-2xl hover:bg-slate-700 transition-all disabled:opacity-60 shrink-0"
                >
                  {detectingLoc
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Compass className="w-4 h-4" />}
                  {detectingLoc ? 'Detecting…' : 'Detect GPS'}
                </button>
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={latitude}
                    onChange={e => setLatitude(e.target.value)}
                    placeholder="Latitude"
                    step="any"
                    className={inputCls}
                  />
                  <input
                    type="number"
                    value={longitude}
                    onChange={e => setLongitude(e.target.value)}
                    placeholder="Longitude"
                    step="any"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Live Map Preview — container clips OSM attribution footer via overflow:hidden */}
              <div className="mt-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 shadow-md overflow-hidden transition-all duration-300" style={{ height: '224px' }}>
                {latitude && longitude ? (
                  <iframe
                    key={`${latitude},${longitude}`}
                    src={mapIframeSrc}
                    title="Pickup Location Map"
                    width="100%"
                    style={{ border: 'none', display: 'block', height: '254px', marginBottom: '-30px' }}
                    loading="lazy"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-800/50 transition-all duration-300">
                    <MapPin className="w-8 h-8 text-slate-300" />
                    <span className="text-xs text-slate-400 font-semibold">Enter coordinates or use Detect GPS</span>
                  </div>
                )}
              </div>

              {/* Tip banner */}
              <div className="mt-2 flex items-start gap-2 bg-primary-50 border border-primary-100 rounded-2xl px-4 py-3">
                <MapPin className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
                <p className="text-xs text-primary-700 font-semibold leading-relaxed">
                  <span className="font-black">Confirm your pickup location on the map.</span>{' '}
                  Click <span className="font-black">Detect GPS</span> to auto-fill from your device, or manually enter coordinates above.
                  The map updates instantly to show your exact location.
                </p>
              </div>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Pickup Time">
                <input
                  type="datetime-local"
                  value={pickupTime}
                  onChange={e => setPickupTime(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Expiry Time" required>
                <input
                  type="datetime-local"
                  value={expiryTime}
                  onChange={e => setExpiryTime(e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
          </div>
        )}

        {/* ─── STEP 3: Images & Contact ─── */}
        {step === 3 && (
          <div className="flex flex-col gap-5 animate-fade-in">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <ImageIcon className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-lg transition-all duration-300">Images & Contact</h3>
                <p className="text-slate-400 text-xs font-semibold">Upload photos and add contact details</p>
              </div>
            </div>

            {/* Image Upload Zone */}
            <Field label="Food Photos (up to 6)">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-all group"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center group-hover:bg-primary-100 transition-all">
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-primary-500 transition-colors" />
                </div>
                <p className="text-sm font-bold text-slate-600 dark:text-slate-400 transition-all duration-300">Click to upload images</p>
                <p className="text-xs text-slate-400 font-medium">PNG, JPG, WEBP • Max 6 photos</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImageSelect}
              />

              {/* Preview thumbnails */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-2">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 transition-all duration-300">
                      <img
                        src={img.preview}
                        alt={`upload-${idx}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Field>

            <Field label="Alternate Phone Number">
              <input
                type="tel"
                value={altPhone}
                onChange={e => setAltPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className={inputCls}
              />
            </Field>

            <Field label="Special Instructions">
              <textarea
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                placeholder="e.g. Ring the bell at Gate 2, food is on the 3rd floor…"
                rows={3}
                className={`${inputCls} resize-none`}
              />
            </Field>
          </div>
        )}

        {/* ─── STEP 4: Preview ─── */}
        {step === 4 && (
          <div className="flex flex-col gap-5 animate-fade-in">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                <Eye className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-lg transition-all duration-300">Review & Submit</h3>
                <p className="text-slate-400 text-xs font-semibold">Double-check before posting your donation</p>
              </div>
            </div>

            {/* Preview Card */}
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-all duration-300">

              {/* Image strip */}
              {images.length > 0 && (
                <div className="flex gap-1 h-36 overflow-hidden">
                  {images.slice(0, 3).map((img, idx) => (
                    <div key={idx} className="flex-1 relative">
                      <img src={img.preview} alt="" className="w-full h-full object-cover" />
                      {idx === 2 && images.length > 3 && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-black text-lg">
                          +{images.length - 3}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="p-5 flex flex-col gap-4">
                {/* Title row */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-black text-slate-900 dark:text-white text-xl leading-tight transition-all duration-300">
                      {foodName || <span className="text-slate-400 italic font-normal">No name</span>}
                    </h4>
                    <p className="text-slate-400 text-xs font-semibold mt-0.5">{category}</p>
                  </div>
                  {isVeg !== null && (
                    <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold border ${
                      isVeg
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {isVeg ? '🌿 Veg' : '🍖 Non-Veg'}
                    </span>
                  )}
                </div>

                {description && (
                  <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-relaxed transition-all duration-300">{description}</p>
                )}

                {/* Grid details */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-100 dark:border-slate-800 transition-all duration-300">
                    <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">Quantity</div>
                    <div className="font-extrabold text-slate-800 dark:text-slate-200 transition-all duration-300">{quantity || '—'}</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-100 dark:border-slate-800 transition-all duration-300">
                    <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">Expires</div>
                    <div className="font-extrabold text-slate-800 dark:text-slate-200 transition-all duration-300">
                      {expiryTime ? new Date(expiryTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-100 dark:border-slate-800 col-span-2 transition-all duration-300">
                    <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">Pickup Address</div>
                    <div className="font-extrabold text-slate-800 dark:text-slate-200 break-words transition-all duration-300">{address || '—'}</div>
                    <div className="text-slate-400 font-medium mt-0.5">
                      {latitude && longitude ? `${parseFloat(latitude).toFixed(4)}, ${parseFloat(longitude).toFixed(4)}` : ''}
                    </div>
                  </div>
                  {pickupTime && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-100 dark:border-slate-800 transition-all duration-300">
                      <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">Pickup Time</div>
                      <div className="font-extrabold text-slate-800 dark:text-slate-200 transition-all duration-300">
                        {new Date(pickupTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </div>
                    </div>
                  )}
                  {altPhone && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-100 dark:border-slate-800 transition-all duration-300">
                      <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">Alt. Phone</div>
                      <div className="font-extrabold text-slate-800 dark:text-slate-200 transition-all duration-300">{altPhone}</div>
                    </div>
                  )}
                  {instructions && (
                    <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 col-span-2">
                      <div className="font-bold text-amber-600 uppercase tracking-wider mb-1 text-xs">Special Instructions</div>
                      <div className="font-semibold text-amber-800 text-sm">{instructions}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Alerts */}
            {formError && (
              <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{formSuccess}</span>
              </div>
            )}
          </div>
        )}

        {/* ─── Navigation Buttons ─── */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 transition-all duration-300">
          <button
            type="button"
            onClick={back}
            disabled={step === 1}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-sm hover:bg-slate-50 dark:bg-slate-800/50 hover:text-slate-900 dark:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          <div className="flex items-center gap-2">
            {STEPS.map(s => (
              <div key={s.id} className={`rounded-full transition-all duration-300 ${
                step === s.id ? 'w-6 h-2 bg-primary-500' : step > s.id ? 'w-2 h-2 bg-primary-300' : 'w-2 h-2 bg-slate-200'
              }`} />
            ))}
          </div>

          {step < 4 ? (
            <button
              type="button"
              onClick={next}
              disabled={
                (step === 1 && !step1Valid) ||
                (step === 2 && !step2Valid)
              }
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary-500 text-white font-bold text-sm hover:bg-primary-600 transition-all shadow-md shadow-primary-500/20 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={formLoading || !!formSuccess}
              className="flex items-center gap-2 px-7 py-3 rounded-2xl bg-primary-500 text-white font-bold text-sm hover:bg-primary-600 transition-all shadow-md shadow-primary-500/20 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {formLoading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Posting…</>
                : <><Send className="w-4 h-4" /> Post Donation</>
              }
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DonateFoodForm;
