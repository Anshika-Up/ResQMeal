const { searchNearbyNGOs } = require('./geoService');
const Donation = require('../models/Donation');

/**
 * Handle donation matching and expansion timeouts
 * If a donation is created and remains AVAILABLE, this service handles expanding the search radius.
 */
const initiateDonationMatching = async (io, donationId) => {
  // Configurable radius steps in km
  const radiusSteps = [10, 20, 50, 100]; // initial -> expand steps
  let stepIndex = 0;

  const matchInterval = setInterval(async () => {
    try {
      const donation = await Donation.findById(donationId);

      // Stop matching if donation has been requested, locked, or expired
      if (!donation || donation.status !== 'AVAILABLE' || donation.expiryTime < new Date()) {
        clearInterval(matchInterval);
        console.log(`Donation ${donationId} matching process stopped (Requested/Locked/Expired/Deleted).`);
        return;
      }

      const [longitude, latitude] = donation.pickupLocation.coordinates;
      const currentRadius = radiusSteps[stepIndex];

      console.log(`Searching NGOs for Donation ${donationId} at radius ${currentRadius}km...`);
      const nearbyNGOs = await searchNearbyNGOs(longitude, latitude, currentRadius);

      if (nearbyNGOs.length > 0) {
        // Send socket notifications to the newly found matching NGOs
        nearbyNGOs.forEach((ngo) => {
          io.to(`ngo_room_${ngo.user}`).emit('NEW_DONATION_ALERT', {
            message: `Donation match expanded! A donation is available within ${currentRadius}km.`,
            donationId: donation._id,
            foodName: donation.foodName,
            quantity: donation.quantity,
            radius: currentRadius
          });
        });
      }

      stepIndex++;

      // If we've exhausted all search radii, stop the interval
      if (stepIndex >= radiusSteps.length) {
        clearInterval(matchInterval);
        console.log(`Donation ${donationId} matching reached max search radius. Ending notifications.`);
      }
    } catch (error) {
      console.error(`Error in donation matching scheduler for ${donationId}:`, error);
      clearInterval(matchInterval);
    }
  }, 60000); // Check/expand every 60 seconds (in production, this would use a longer timeout, e.g., 5-15 mins)
};

module.exports = {
  initiateDonationMatching
};
