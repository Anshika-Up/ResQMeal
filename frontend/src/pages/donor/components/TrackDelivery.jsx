import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Navigation, MapPin, User, Clock, Truck, Building2,
  Phone, Package, CheckCircle2, AlertTriangle, Wifi, WifiOff,
  RefreshCw, ZoomIn, ChevronRight, Activity, Timer
} from 'lucide-react';

/* ───────────────────── constants ───────────────────── */
const TILE_URL   = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR  = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const OSRM_BASE  = 'https://router.project-osrm.org/route/v1/driving';

const STATUS_META = {
  AVAILABLE:            { label: 'Awaiting NGO',         color: '#64748b', phase: 0 },
  REQUESTED:            { label: 'NGO Interested',        color: '#f59e0b', phase: 1 },
  LOCKED:               { label: 'NGO Locked',            color: '#f97316', phase: 2 },
  VOLUNTEER_ASSIGNED:   { label: 'Volunteer Assigned',    color: '#3b82f6', phase: 3 },
  LIVE_TRACKING_STARTED:{ label: 'On the way to Pickup',  color: '#8b5cf6', phase: 4 },
  PICKED_UP:            { label: 'Food Picked Up',        color: '#06b6d4', phase: 5 },
  IN_TRANSIT:           { label: 'In Transit to NGO',     color: '#10b981', phase: 6 },
  DELIVERED:            { label: 'Delivered ✓',           color: '#059669', phase: 7 },
  COMPLETED:            { label: 'Completed ✓',           color: '#047857', phase: 8 },
};

const PHASES = [
  { key: 'VOLUNTEER_ASSIGNED',    icon: '👤', label: 'Volunteer Assigned' },
  { key: 'LIVE_TRACKING_STARTED', icon: '🚗', label: 'Heading to Pickup' },
  { key: 'PICKED_UP',             icon: '📦', label: 'Food Picked Up' },
  { key: 'IN_TRANSIT',            icon: '🚚', label: 'In Transit' },
  { key: 'DELIVERED',             icon: '🏠', label: 'Delivered' },
];

/* ───────────────────── haversine distance (km) ───────────────────── */
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/* ───────────────────── interpolate along route ───────────────────── */
const interpolateRoute = (coords, fraction) => {
  if (!coords || coords.length < 2) return coords?.[0] ?? [0, 0];
  const totalSegments = coords.length - 1;
  const targetIdx = fraction * totalSegments;
  const segIdx = Math.min(Math.floor(targetIdx), totalSegments - 1);
  const segFrac = targetIdx - segIdx;
  const [lat1, lon1] = coords[segIdx];
  const [lat2, lon2] = coords[segIdx + 1];
  return [lat1 + (lat2 - lat1) * segFrac, lon1 + (lon2 - lon1) * segFrac];
};

/* ───────────────────── SVG icon helpers ───────────────────── */
const pinSVG = (color, emoji) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="40" height="52" viewBox="0 0 40 52">
    <filter id="shadow"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/></filter>
    <path filter="url(#shadow)" d="M20 0 C9 0 0 9 0 20 C0 34 20 52 20 52 C20 52 40 34 40 20 C40 9 31 0 20 0Z" fill="${color}"/>
    <circle cx="20" cy="20" r="13" fill="white" opacity="0.95"/>
    <text x="20" y="26" font-size="14" text-anchor="middle">${emoji}</text>
  </svg>`;

const truckSVG = (heading = 0) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52">
    <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <g transform="rotate(${heading} 26 26)" filter="url(#glow)">
      <circle cx="26" cy="26" r="22" fill="#10b981" opacity="0.25"/>
      <circle cx="26" cy="26" r="17" fill="#10b981"/>
      <circle cx="26" cy="26" r="17" fill="#10b981" opacity="0.4" class="ping"/>
      <text x="26" y="32" font-size="16" text-anchor="middle">🚚</text>
    </g>
  </svg>`;

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════ */
const TrackDelivery = ({ donation, donations, setActiveTab, setSelectedDonation, socket }) => {
  const mapRef        = useRef(null);
  const leafletMap    = useRef(null);
  const markersRef    = useRef({});
  const polylineRef   = useRef(null);
  const progressRef   = useRef(null);
  const simInterval   = useRef(null);
  const animFrame     = useRef(null);
  const lastPosRef    = useRef(null);
  const lastTimeRef   = useRef(null);

  const [routeCoords,   setRouteCoords]   = useState([]);
  const [simProgress,   setSimProgress]   = useState(0);      // 0–1
  const [volunteerPos,  setVolunteerPos]  = useState(null);
  const [eta,           setEta]           = useState(null);   // minutes
  const [distance,      setDistance]      = useState(null);   // km
  const [speed,         setSpeed]         = useState(0);      // km/h
  const [routeLoading,  setRouteLoading]  = useState(false);
  const [routeError,    setRouteError]    = useState('');
  const [isLive,        setIsLive]        = useState(false);
  const [socketOnline,  setSocketOnline]  = useState(false);

  const active = donation; // currently selected donation

  /* ─── Donor coords ─── */
  const donorLat = active?.pickupLocation?.coordinates?.[1] ?? 12.9716;
  const donorLng = active?.pickupLocation?.coordinates?.[0] ?? 77.5946;

  /* ─── Destination coordinates (NGO / beneficiary / mock fallback) ─── */
  const { destLat, destLng } = React.useMemo(() => {
    // Try assigned beneficiary first
    let coords = active?.assignedBeneficiary?.location?.coordinates;
    if (coords && coords[0] !== 0 && coords[1] !== 0) {
      return { destLat: coords[1], destLng: coords[0] };
    }
    // Fallback to assigned NGO location
    coords = active?.assignedNGO?.location?.coordinates;
    if (coords && coords[0] !== 0 && coords[1] !== 0) {
      return { destLat: coords[1], destLng: coords[0] };
    }
    // Final mock fallback
    return { destLat: donorLat + 0.032, destLng: donorLng + 0.044 };
  }, [active, donorLat, donorLng]);

  /* ─── Status meta ─── */
  const statusMeta = STATUS_META[active?.status] ?? STATUS_META.AVAILABLE;
  const isTrackable = active && ['VOLUNTEER_ASSIGNED','LIVE_TRACKING_STARTED','PICKED_UP','IN_TRANSIT'].includes(active.status);

  /* ══════════════ Init Leaflet ══════════════ */
  useEffect(() => {
    if (!active || leafletMap.current || !mapRef.current) return;

    const L = window.L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: [donorLat, donorLng],
      zoom: 14,
      zoomControl: false,
    });

    L.tileLayer(TILE_URL, { attribution: TILE_ATTR, maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    leafletMap.current = map;

    return () => {
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
    };
  }, [active?._id]); // eslint-disable-line

  /* ══════════════ Fetch OSRM route ══════════════ */
  const fetchRoute = useCallback(async (fromLat, fromLng, toLat, toLng) => {
    setRouteLoading(true);
    setRouteError('');
    try {
      const url = `${OSRM_BASE}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=false`;
      const res  = await fetch(url);
      const data = await res.json();

      if (data.code !== 'Ok' || !data.routes?.[0]) throw new Error('No route found');

      const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const dist   = (data.routes[0].distance / 1000).toFixed(1);
      const dur    = Math.ceil(data.routes[0].duration / 60);

      setRouteCoords(coords);
      setDistance(dist);
      setEta(dur);
      return coords;
    } catch {
      // Fallback: straight-line with intermediate points
      const fallback = [];
      for (let i = 0; i <= 20; i++) {
        fallback.push([
          fromLat + (toLat - fromLat) * (i / 20),
          fromLng + (toLng - fromLng) * (i / 20)
        ]);
      }
      const dist = haversine(fromLat, fromLng, toLat, toLng).toFixed(1);
      setRouteCoords(fallback);
      setDistance(dist);
      setEta(Math.ceil((dist / 30) * 60));
      setRouteError('Using estimated route (OSRM unavailable)');
      return fallback;
    } finally {
      setRouteLoading(false);
    }
  }, []);

  /* ══════════════ Draw route on map ══════════════ */
  useEffect(() => {
    const L = window.L;
    if (!L || !leafletMap.current || routeCoords.length < 2) return;
    const map = leafletMap.current;

    /* Remove old layer */
    if (polylineRef.current) { map.removeLayer(polylineRef.current); }
    if (progressRef.current) { map.removeLayer(progressRef.current); }
    Object.values(markersRef.current).forEach(m => map.removeLayer(m));
    markersRef.current = {};

    /* Grey base route */
    polylineRef.current = L.polyline(routeCoords, {
      color: '#94a3b8', weight: 5, opacity: 0.45, dashArray: '8 6'
    }).addTo(map);

    /* Progress route (green, updated during sim) */
    progressRef.current = L.polyline([], {
      color: '#10b981', weight: 6, opacity: 0.9
    }).addTo(map);

    /* Donor marker */
    markersRef.current.donor = L.marker([donorLat, donorLng], {
      icon: L.divIcon({
        html: pinSVG('#ef4444', '📍'),
        className: '', iconSize: [40, 52], iconAnchor: [20, 52]
      }),
      zIndexOffset: 100
    }).addTo(map).bindPopup(`<b>📍 Pickup Point</b><br>${active?.pickupLocation?.address || 'Donor Location'}`);

    /* Destination marker */
    markersRef.current.dest = L.marker([destLat, destLng], {
      icon: L.divIcon({
        html: pinSVG('#3b82f6', '🏠'),
        className: '', iconSize: [40, 52], iconAnchor: [20, 52]
      }),
      zIndexOffset: 100
    }).addTo(map).bindPopup(`<b>🏠 Beneficiary / NGO</b><br>${active?.assignedNGO?.name ?? 'Destination'}`);

    /* Fit map to bounds */
    map.fitBounds(polylineRef.current.getBounds(), { padding: [48, 48] });
  }, [routeCoords, donorLat, donorLng, destLat, destLng, active]);

  /* ══════════════ Move volunteer marker ══════════════ */
  const moveVolunteer = useCallback((fraction, coords) => {
    const L = window.L;
    if (!L || !leafletMap.current || coords.length < 2) return;
    const map   = leafletMap.current;
    const pos   = interpolateRoute(coords, fraction);

    /* Compute heading */
    const nextFrac = Math.min(fraction + 0.01, 1);
    const nextPos  = interpolateRoute(coords, nextFrac);
    const heading  = Math.atan2(nextPos[1] - pos[1], nextPos[0] - pos[0]) * (180 / Math.PI);

    if (markersRef.current.volunteer) {
      markersRef.current.volunteer.setLatLng(pos);
    } else {
      markersRef.current.volunteer = L.marker(pos, {
        icon: L.divIcon({
          html: truckSVG(heading + 90),
          className: '', iconSize: [52, 52], iconAnchor: [26, 26]
        }),
        zIndexOffset: 200
      }).addTo(map).bindPopup(`<b>🚚 ${active?.assignedVolunteer?.name ?? 'Volunteer'}</b><br>Speed: ${speed} km/h`);
    }
    setVolunteerPos(pos);

    /* Update green progress polyline */
    if (progressRef.current) {
      const progressSlice = coords.slice(0, Math.floor(fraction * coords.length) + 1);
      progressRef.current.setLatLngs([...progressSlice, pos]);
    }
  }, [active, speed]);

  /* ══════════════ Load route when donation changes ══════════════ */
  useEffect(() => {
    if (!active) return;

    setSimProgress(0);
    setSpeed(0);
    setVolunteerPos(null);
    if (lastPosRef) lastPosRef.current = null;
    if (lastTimeRef) lastTimeRef.current = null;
    setSocketOnline(false);

    if (simInterval.current) {
      clearInterval(simInterval.current);
      simInterval.current = null;
    }

    fetchRoute(donorLat, donorLng, destLat, destLng).then(coords => {
      if (coords && coords.length > 0) {
        // Place volunteer at start
        moveVolunteer(0, coords);
      }
      setIsLive(false);
    });

    return () => {
      if (simInterval.current) {
        clearInterval(simInterval.current);
        simInterval.current = null;
      }
    };
  }, [active?._id]); // eslint-disable-line

  /* ══════════════ Join tracking room on active donation load ══════════════ */
  useEffect(() => {
    if (socket && active?._id) {
      socket.emit('JOIN_TRACKING_ROOM', { donationId: active._id });
    }
  }, [socket, active?._id]);

  /* ══════════════ Real socket VOLUNTEER_LOCATION_UPDATED ══════════════ */
  useEffect(() => {
    if (!socket) return;

    const onLocation = (data) => {
      if (!active || data.donationId !== active._id) return;
      
      // Stop simulation when real tracking signals are active
      if (simInterval.current) {
        clearInterval(simInterval.current);
        simInterval.current = null;
      }
      setSocketOnline(true);
      setIsLive(true);

      const lat = parseFloat(data.latitude);
      const lng = parseFloat(data.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      const pos = [lat, lng];
      const L = window.L;
      if (!L || !leafletMap.current) return;
      const map = leafletMap.current;

      // Calculate distances
      const totalDist = haversine(donorLat, donorLng, destLat, destLng);
      let remainDist = 0;
      let progressVal = 0;

      if (active.status === 'LIVE_TRACKING_STARTED') {
        // Heading to pickup
        remainDist = haversine(lat, lng, donorLat, donorLng);
        // Progress scale 0 to 50%
        const estStartDist = 5; // assume starting 5km away
        const fraction = Math.max(0, Math.min(1, 1 - (remainDist / estStartDist)));
        progressVal = fraction * 0.5;
      } else {
        // Food Picked Up / In Transit to Destination
        remainDist = haversine(lat, lng, destLat, destLng);
        // Progress scale 50% to 100%
        const fraction = Math.max(0, Math.min(1, 1 - (remainDist / Math.max(0.1, totalDist))));
        progressVal = 0.5 + fraction * 0.5;
      }

      setSimProgress(progressVal);

      // Calculate speed (default to 28 km/h or randomized if speed field is missing)
      const currentSpeed = data.speed ? parseFloat(data.speed) : Math.floor(Math.random() * 8) + 25;
      setSpeed(currentSpeed);

      // Calculate remaining time
      const computedEta = Math.ceil((remainDist / Math.max(currentSpeed, 15)) * 60);
      setEta(computedEta);
      setDistance(remainDist.toFixed(1));

      // Calculate rotation/heading of truck marker
      let heading = 0;
      if (volunteerPos) {
        heading = Math.atan2(lat - volunteerPos[0], lng - volunteerPos[1]) * (180 / Math.PI);
      }

      if (markersRef.current.volunteer) {
        markersRef.current.volunteer.setLatLng(pos);
        // Update icon with new heading rotation
        markersRef.current.volunteer.setIcon(L.divIcon({
          html: truckSVG(heading + 90),
          className: '', iconSize: [52, 52], iconAnchor: [26, 26]
        }));
      } else {
        markersRef.current.volunteer = L.marker(pos, {
          icon: L.divIcon({
            html: truckSVG(heading + 90),
            className: '', iconSize: [52, 52], iconAnchor: [26, 26]
          }),
          zIndexOffset: 200
        }).addTo(map).bindPopup(`<b>🚚 Volunteer</b><br>Speed: ${currentSpeed} km/h`);
      }
      setVolunteerPos(pos);

      // Update traveled polyline progress (green)
      if (progressRef.current) {
        progressRef.current.setLatLngs([[donorLat, donorLng], pos]);
      }

      // Update remaining route polyline (gray)
      if (polylineRef.current) {
        polylineRef.current.setLatLngs([pos, [destLat, destLng]]);
      }
    };

    socket.on('VOLUNTEER_LOCATION_UPDATED', onLocation);
    return () => socket.off('VOLUNTEER_LOCATION_UPDATED', onLocation);
  }, [socket, active, donorLat, donorLng, destLat, destLng, volunteerPos]);

  /* ══════════════ Cleanup ══════════════ */
  useEffect(() => () => {
    if (simInterval.current) clearInterval(simInterval.current);
    if (animFrame.current)   cancelAnimationFrame(animFrame.current);
  }, []);

  /* ══════════════ Progress bar ══════════════ */
  const isDeliveredOrCompleted = ['DELIVERED', 'COMPLETED'].includes(active?.status);
  const progressPct = isDeliveredOrCompleted ? 100 : Math.round(simProgress * 100);
  const displayDistance = isDeliveredOrCompleted ? '0.0' : (distance != null ? distance : '—');
  const displayEta = isDeliveredOrCompleted ? '0' : (eta != null ? eta : '—');
  const displaySpeed = isDeliveredOrCompleted ? '0' : speed;
  const currentPhaseIdx = PHASES.findIndex(p => p.key === active?.status);

  /* ══════════════ No active donation ══════════════ */
  if (!active) {
    return (
      <div className="flex flex-col gap-6 animate-fade-in">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">Track Delivery</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">Live GPS tracking of your food rescue mission</p>
        </div>

        {/* Donation selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-8 shadow-sm flex flex-col items-center gap-6 text-center transition-all duration-300">
          <div className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
            <Navigation className="w-10 h-10 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-black text-xl text-slate-800 dark:text-slate-200 transition-all duration-300">No Active Delivery Selected</h3>
            <p className="text-slate-400 text-sm mt-1 font-medium">Choose a donation that's currently in-transit to see the live map.</p>
          </div>

          {donations.filter(d => ['VOLUNTEER_ASSIGNED','LIVE_TRACKING_STARTED','PICKED_UP','IN_TRANSIT'].includes(d.status)).length > 0 ? (
            <div className="w-full max-w-sm flex flex-col gap-3">
              {donations
                .filter(d => ['VOLUNTEER_ASSIGNED','LIVE_TRACKING_STARTED','PICKED_UP','IN_TRANSIT'].includes(d.status))
                .map(d => (
                  <button
                    key={d._id}
                    onClick={() => { setSelectedDonation(d); }}
                    className="flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50 border border-slate-200 dark:border-slate-700 hover:border-emerald-200 rounded-2xl px-5 py-4 transition-all group"
                  >
                    <div className="text-left">
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm transition-all duration-300">{d.foodName}</p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                        {STATUS_META[d.status]?.label}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                  </button>
                ))}
            </div>
          ) : (
            <button
              onClick={() => setActiveTab('donate')}
              className="flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-md shadow-primary-500/20 transition-all active:scale-95"
            >
              Post a Donation First
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ══════════════ MAIN TRACKING VIEW ══════════════ */
  return (
    <div className="flex flex-col gap-5 animate-fade-in">

      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-all duration-300">Track Delivery</h2>
          <p className="text-slate-400 text-sm font-semibold mt-1">
            {active.foodName} • {active.quantity}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Live / Sim badge */}
          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black border ${
            socketOnline
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : isTrackable
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-slate-100 text-slate-500 border-slate-200 dark:border-slate-700'
          } transition-all duration-300`}>
            {socketOnline ? <Wifi className="w-3 h-3" /> : isTrackable ? <Activity className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {socketOnline ? 'Live GPS' : isTrackable ? 'Simulated' : 'Not Tracking'}
          </span>

          {/* Change donation */}
          <button
            onClick={() => setSelectedDonation(null)}
            className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold text-xs px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:bg-slate-800/50 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Change
          </button>
        </div>
      </div>

      {/* ─── Status bar ─── */}
      <div
        className="rounded-2xl px-5 py-3 flex items-center gap-3 text-white font-bold text-sm"
        style={{ background: `linear-gradient(135deg, ${statusMeta.color}dd, ${statusMeta.color})` }}
      >
        <Truck className="w-5 h-5 shrink-0" />
        <span>{statusMeta.label}</span>
        {isTrackable && (
          <span className="ml-auto text-xs font-black opacity-80 flex items-center gap-1">
            <Timer className="w-3.5 h-3.5" />
            ETA: {eta != null ? `${eta} min` : '—'}
          </span>
        )}
      </div>

      {/* ─── Main grid ─── */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">

        {/* ═══ MAP (8 cols) ═══ */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-md transition-all duration-300" style={{ height: '460px' }}>
            {/* Map container */}
            <div ref={mapRef} style={{ height: '100%', width: '100%', zIndex: 1 }} />

            {/* Loading overlay */}
            {routeLoading && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-[999]">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-400 transition-all duration-300">Fetching route…</span>
                </div>
              </div>
            )}

            {/* Route error toast */}
            {routeError && (
              <div className="absolute top-3 left-3 right-3 z-[999] bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {routeError}
              </div>
            )}

            {/* HUD overlay */}
            <div className="absolute bottom-0 left-0 right-0 z-[999] bg-slate-950/85 backdrop-blur-sm border-t border-slate-800 grid grid-cols-4 gap-0">
              {[
                { label: 'Distance',    value: displayDistance !== '—' ? `${displayDistance} km` : '—' },
                { label: 'ETA',         value: displayEta !== '—' ? `${displayEta} min` : '—' },
                { label: 'Speed',       value: `${displaySpeed} km/h` },
                { label: 'Progress',    value: `${progressPct}%` },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col items-center py-3 px-2 border-r border-slate-800 last:border-r-0">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</span>
                  <span className="text-sm font-black text-slate-100 mt-0.5">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Progress bar */}
          {isTrackable && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-md transition-all duration-300">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider transition-all duration-300">Delivery Progress</span>
                <span className="text-sm font-black text-emerald-600">{progressPct}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all duration-1000"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-[9px] font-bold text-slate-400 uppercase">
                <span>📍 Pickup</span>
                <span>🏠 Destination</span>
              </div>
            </div>
          )}
        </div>

        {/* ═══ SIDEBAR (4 cols) ═══ */}
        <div className="lg:col-span-4 flex flex-col gap-4">

          {/* Volunteer card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-md transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Volunteer</p>
            {active.assignedVolunteer ? (
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-lg shrink-0 shadow-lg shadow-blue-500/20">
                  {active.assignedVolunteer.name?.charAt(0) ?? 'V'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-slate-900 dark:text-white text-base truncate transition-all duration-300">{active.assignedVolunteer.name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-500 font-semibold">{active.assignedVolunteer.phoneNumber ?? '—'}</span>
                  </div>
                </div>
                {isTrackable && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <User className="w-6 h-6 text-slate-300" />
                </div>
                <p className="text-sm font-bold text-amber-600">Awaiting NGO dispatch…</p>
              </div>
            )}
          </div>

          {/* ETA card */}
          {isTrackable && (
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 shadow-lg shadow-emerald-500/20 text-white">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Estimated Arrival</p>
              <p className="text-4xl font-black tracking-tight">{displayEta}<span className="text-base font-bold opacity-70 ml-1">min</span></p>
              <p className="text-xs font-semibold opacity-70 mt-1">{displayDistance} km remaining • {displaySpeed} km/h</p>
              <div className="mt-3 h-1 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white dark:bg-slate-900 rounded-full transition-all duration-1000"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* NGO card */}
          {active.assignedNGO && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-md transition-all duration-300">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">NGO Partner</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="font-black text-slate-800 dark:text-slate-200 text-sm transition-all duration-300">{active.assignedNGO.name}</p>
                  <p className="text-[10px] text-slate-400 font-semibold">{active.assignedNGO.phoneNumber ?? 'Verified NGO'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Donation info */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-md transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Donation Details</p>
            <div className="flex flex-col gap-2.5">
              {[
                { icon: Package, label: 'Food', value: active.foodName },
                { icon: Activity, label: 'Quantity', value: active.quantity },
                { icon: MapPin, label: 'Pickup', value: active.pickupLocation?.address ?? `${donorLat.toFixed(4)}, ${donorLng.toFixed(4)}` },
              ].map(({ icon: Icon, label, value }) => (
                value ? (
                  <div key={label} className="flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-3 h-3 text-slate-500" />
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{label}</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-snug transition-all duration-300">{value}</p>
                    </div>
                  </div>
                ) : null
              ))}
            </div>
          </div>

          {/* Milestone timeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-md transition-all duration-300">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Milestone Timeline</p>
            <div className="flex flex-col gap-0">
              {PHASES.map((phase, idx) => {
                const done   = idx < currentPhaseIdx;
                const current = idx === currentPhaseIdx;
                return (
                  <div key={phase.key} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm border-2 transition-all ${
                        done    ? 'bg-emerald-500 border-emerald-500 text-white'
                        : current ? 'bg-white dark:bg-slate-900 border-primary-500 text-primary-600 animate-pulse'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-300'
                      }`}>
                        {done ? <CheckCircle2 className="w-4 h-4" /> : <span>{phase.icon}</span>}
                      </div>
                      {idx < PHASES.length - 1 && (
                        <div className={`w-0.5 h-6 my-0.5 rounded-full transition-all ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                      )}
                    </div>
                    <div className="pb-5">
                      <p className={`text-xs font-bold transition-colors ${
                        done ? 'text-emerald-600' : current ? 'text-primary-600' : 'text-slate-400'
                      }`}>{phase.label}</p>
                      {current && (
                        <span className="text-[9px] font-black text-primary-400 uppercase tracking-wider">Current</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Map legend */}
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 transition-all duration-300">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Map Legend</p>
            <div className="flex flex-col gap-2">
              {[
                { color: '#ef4444', emoji: '📍', label: 'Pickup / Donor Location' },
                { color: '#10b981', emoji: '🚚', label: 'Volunteer (Live)' },
                { color: '#3b82f6', emoji: '🏠', label: 'Beneficiary / NGO Hub' },
                { color: '#10b981', emoji: '─',  label: 'Travelled Route' },
                { color: '#94a3b8', emoji: '╌',  label: 'Remaining Route' },
              ].map(({ color, emoji, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="text-sm">{emoji}</span>
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 transition-all duration-300">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackDelivery;
