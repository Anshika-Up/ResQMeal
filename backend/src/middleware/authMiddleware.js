const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_here');

      // Get user from token (exclude password)
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      // Check if user is suspended
      if (req.user.accountStatus === 'SUSPENDED') {
        return res.status(403).json({ message: 'You have been blocked by NGO beacuse of mislead' });
      }

      if (req.user.role === 'volunteer') {
        const VolunteerProfile = require('../models/VolunteerProfile');
        const volProfile = await VolunteerProfile.findOne({ user: req.user._id });
        if (volProfile && volProfile.status === 'SUSPENDED') {
          return res.status(403).json({ message: 'You have been blocked by NGO beacuse of mislead' });
        }
      }

      // Check if user has logged out from all devices after this token was issued
      if (req.user.lastLogoutAll) {
        const issuedAtMs = decoded.iat * 1000;
        if (issuedAtMs < req.user.lastLogoutAll.getTime()) {
          return res.status(401).json({ message: 'Not authorized, session invalidated. Please log in again.' });
        }
      }

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token validation failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

module.exports = { protect };
