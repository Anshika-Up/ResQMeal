const { protect } = require('./authMiddleware');

const adminGuard = async (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'super_admin')) {
    next();
  } else {
    return res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

// Middleware array to ensure user is logged in AND is an admin
const adminAuth = [protect, adminGuard];

module.exports = { adminAuth, adminGuard };
