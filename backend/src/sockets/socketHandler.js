const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { handleTrackingUpdates } = require('./trackingHandler');

const handleSocketConnection = (io, socket) => {
  console.log(`Socket client connected: ${socket.id}`);

  // Authentication handshake via token
  socket.on('AUTHENTICATE', async (data) => {
    try {
      const { token } = data;
      if (!token) {
        socket.emit('AUTH_ERROR', { message: 'Token required for socket authentication' });
        return;
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_here');
      const user = await User.findById(decoded.id);

      if (!user) {
        socket.emit('AUTH_ERROR', { message: 'Invalid token, user not found' });
        return;
      }

      // Store user details in socket session
      socket.user = user;
      console.log(`Socket authenticated: ${user.name} (${user.role})`);
      socket.emit('AUTHENTICATED', { message: 'Successfully authenticated' });

      // Join role-specific rooms and user-specific rooms
      socket.join(`user_room_${user._id}`);
      socket.join(`${user.role}_room_${user._id}`);
      socket.join(`role_${user.role}`);
      if (user.role === 'ngo_admin') {
        socket.join(`ngo_room_${user._id}`);
      }

      console.log(`Socket ${socket.id} joined rooms: user_room_${user._id}, ${user.role}_room_${user._id}`);
    } catch (error) {
      console.error('Socket authentication failed:', error.message);
      socket.emit('AUTH_ERROR', { message: 'Socket authentication failed' });
    }
  });

  // Handle volunteer tracking listener registration
  handleTrackingUpdates(io, socket);

  // Handle client disconnect
  socket.on('disconnect', () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
};

module.exports = {
  handleSocketConnection
};
