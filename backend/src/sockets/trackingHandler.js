const VolunteerProfile = require('../models/VolunteerProfile');
const Donation = require('../models/Donation');

const handleTrackingUpdates = (io, socket) => {
  /**
   * Event: UPDATE_LOCATION
   * Payload: { donationId, latitude, longitude }
   */
  socket.on('UPDATE_LOCATION', async (data) => {
    try {
      const { donationId, latitude, longitude } = data;

      if (!socket.user || socket.user.role !== 'volunteer') {
        socket.emit('TRACKING_ERROR', { message: 'Only authenticated volunteers can send location updates' });
        return;
      }

      // Update volunteer profile location in database
      await VolunteerProfile.findOneAndUpdate(
        { user: socket.user._id },
        {
          currentLocation: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          lastLocationUpdate: Date.now()
        }
      );

      // Find the active donation/delivery to identify donor and NGO rooms
      const donation = await Donation.findById(donationId);
      if (!donation) {
        socket.emit('TRACKING_ERROR', { message: 'Donation tracking context not found' });
        return;
      }

      // Broadcast the coordinates to both the donor's room and the NGO admin's room
      const locationPayload = {
        donationId: donation._id,
        volunteerId: socket.user._id,
        latitude,
        longitude,
        timestamp: Date.now()
      };

      io.to(`donor_room_${donation.donor}`).emit('VOLUNTEER_LOCATION_UPDATED', locationPayload);
      io.to(`ngo_room_${donation.assignedNGO}`).emit('VOLUNTEER_LOCATION_UPDATED', locationPayload);
      io.to(`donation_tracking_${donationId}`).emit('VOLUNTEER_LOCATION_UPDATED', locationPayload);

      console.log(`Live location broadcasted for donation ${donationId}: [Lat: ${latitude}, Lng: ${longitude}]`);
    } catch (error) {
      console.error('Error handling volunteer location update:', error.message);
      socket.emit('TRACKING_ERROR', { message: 'Failed to broadcast location update' });
    }
  });

  /**
   * Event: JOIN_TRACKING_ROOM
   * Payload: { donationId }
   */
  socket.on('JOIN_TRACKING_ROOM', async (data) => {
    try {
      const { donationId } = data;
      const donation = await Donation.findById(donationId);
      if (!donation) {
        socket.emit('TRACKING_ERROR', { message: 'Donation tracking context not found' });
        return;
      }

      // Join room associated with the donation to receive status alerts
      socket.join(`donation_tracking_${donationId}`);
      console.log(`Client ${socket.id} joined tracking room for donation ${donationId}`);
    } catch (error) {
      console.error('Error joining tracking room:', error.message);
    }
  });
};

module.exports = {
  handleTrackingUpdates
};
