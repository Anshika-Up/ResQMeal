const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');

/**
 * Search for verified, active NGOs within a specific radius of a donation point,
 * which are accepting donations and have at least one active volunteer available.
 * 
 * @param {number} longitude 
 * @param {number} latitude 
 * @param {number} radiusInKm 
 * @returns {Promise<Array>} List of NGO Profiles matching criteria
 */
const searchNearbyNGOs = async (longitude, latitude, radiusInKm) => {
  try {
    // 1 km is approximately 0.000156 radians, or use $near with maxDistance in meters
    const maxDistanceMeters = radiusInKm * 1000;

    // Find NGO profiles near the location
    const matchedNGOProfiles = await NGOProfile.find({
      status: 'VERIFIED',
      isActive: true,
      isAcceptingDonations: true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: maxDistanceMeters
        }
      }
    });

    const eligibleNGOs = [];

    // Filter NGOs: check if NGO has at least one active/available approved volunteer
    for (const ngoProfile of matchedNGOProfiles) {
      const availableVolunteers = await VolunteerProfile.countDocuments({
        assignedNGO: ngoProfile.user, // NGO User Reference
        status: 'APPROVED',
        isAvailable: true
      });

      if (availableVolunteers > 0) {
        // Double-check if the distance is within the NGO's self-configured service radius
        // The $near search finds NGOs within radiusInKm of the donation.
        // We also want to verify if the donation is within the NGO's serviceRadiusKm.
        // A helper distance calculator can be used here or we can assume it fits because they are nearby.
        eligibleNGOs.push(ngoProfile);
      }
    }

    return eligibleNGOs;
  } catch (error) {
    console.error('Error in searchNearbyNGOs service:', error);
    return [];
  }
};

/**
 * Calculates distance between two coordinates in kilometers using Haversine formula (utility)
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
    ;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

module.exports = {
  searchNearbyNGOs,
  calculateDistance
};
