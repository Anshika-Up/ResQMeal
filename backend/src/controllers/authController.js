const User = require('../models/User');
const NGOProfile = require('../models/NGOProfile');
const VolunteerProfile = require('../models/VolunteerProfile');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');
const { cloudinary } = require('../config/cloudinary');
const UAParser = require('ua-parser-js');

// Helper to generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_jwt_secret_here', {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phoneNumber, profileImage } = req.body;
    let additionalInfo = req.body.additionalInfo;
    
    // Parse additionalInfo if it came as a string from FormData
    if (typeof additionalInfo === 'string') {
      try {
        additionalInfo = JSON.parse(additionalInfo);
      } catch (e) {
        additionalInfo = {};
      }
    }
    // Fallback if fields were spread in body
    if (!additionalInfo) {
      additionalInfo = req.body;
    }
    if (role === 'admin' || role === 'super_admin') {
      return res.status(403).json({ message: 'Admin registration is not allowed' });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create Base User
    const user = await User.create({
      name,
      email,
      password,
      role,
      phoneNumber,
      profileImage
    });

    // Handle role-specific profiles
    if (role === 'ngo_admin') {
      const { ngoName, registrationNumber, address, latitude, longitude } = additionalInfo;
      if (!ngoName || !registrationNumber || !address || !latitude || !longitude) {
        // Rollback user creation
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ message: 'NGO details (ngoName, registrationNumber, address, latitude, longitude) are required for NGO Admin registration' });
      }

      await NGOProfile.create({
        user: user._id,
        ngoName,
        registrationNumber,
        address,
        location: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        }
      });
    } else if (role === 'volunteer') {
      const { assignedNGO, vehicleType, address, age, availability, motivation } = additionalInfo;
      if (!assignedNGO) {
        // Rollback user creation
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ message: 'An assigned NGO reference is required for volunteer registration' });
      }

      let identityProofUrl = null;
      if (req.file) {
        try {
          const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { folder: 'resqmeal/identity_proofs' },
              (error, result) => error ? reject(error) : resolve(result)
            );
            stream.end(req.file.buffer);
          });
          identityProofUrl = result.secure_url;
        } catch (uploadErr) {
          console.error('[register] ID Proof upload failed:', uploadErr.message);
          await User.findByIdAndDelete(user._id);
          return res.status(500).json({ message: 'Failed to upload identity proof' });
        }
      }

      await VolunteerProfile.create({
        user: user._id,
        assignedNGO,
        vehicleType: vehicleType || 'motorcycle',
        status: 'PENDING', // Pending NGO Approval
        address,
        age,
        availability: availability || 'Flexible',
        motivation,
        identityProofUrl
      });
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate a user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user by email and select password field
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if user is suspended
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ message: 'You have been blocked by NGO beacuse of mislead' });
    }

    // If volunteer, check their registration status
    if (user.role === 'volunteer') {
      const VolunteerProfile = require('../models/VolunteerProfile');
      const volProfile = await VolunteerProfile.findOne({ user: user._id });
      if (volProfile) {
        if (volProfile.status === 'SUSPENDED') {
          return res.status(403).json({ message: 'You have been blocked by NGO beacuse of mislead' });
        }
        if (volProfile.status === 'PENDING') {
          return res.status(403).json({ message: 'Pending NGO Approval' });
        }
        if (volProfile.status === 'REJECTED') {
          return res.status(403).json({ message: 'Application rejected by NGO' });
        }
      }
    }

    // Track Login Activity
    const parser = new UAParser(req.headers['user-agent']);
    const browser = parser.getBrowser();
    const os = parser.getOS();
    const deviceName = os.name ? `${os.name} ${os.version || ''}` : 'Unknown Device';
    const browserName = browser.name ? `${browser.name} ${browser.version || ''}` : 'Unknown Browser';
    
    // We get IP from x-forwarded-for or connection.remoteAddress
    let ipAddress = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'Unknown IP';
    if (ipAddress === '::1' || ipAddress === '127.0.0.1') ipAddress = 'Localhost';

    user.loginActivity.unshift({
      device: deviceName,
      browser: browserName,
      ipAddress: ipAddress,
      timestamp: new Date()
    });
    
    // Keep only last 10 logins
    if (user.loginActivity.length > 10) {
      user.loginActivity = user.loginActivity.slice(0, 10);
    }
    await user.save();

    let extraDetails = {};
    if (user.role === 'ngo_admin') {
      const ngoProfile = await NGOProfile.findOne({ user: user._id });
      if (ngoProfile) {
        extraDetails.isVerified = ngoProfile.isVerified;
        extraDetails.status = ngoProfile.status;
      }
    } else if (user.role === 'volunteer') {
      const volProfile = await VolunteerProfile.findOne({ user: user._id });
      if (volProfile) {
        extraDetails.status = volProfile.status;
      }
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
      loginActivity: user.loginActivity,
      ...extraDetails
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let profile = null;

    if (user.role === 'ngo_admin') {
      profile = await NGOProfile.findOne({ user: user._id });
    } else if (user.role === 'volunteer') {
      profile = await VolunteerProfile.findOne({ user: user._id }).populate('assignedNGO', 'name email');
    }

    res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phoneNumber: user.phoneNumber,
        profileImage: user.profileImage,
        loginActivity: user.loginActivity
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot password — send reset email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Please provide your email address.' });

    const user = await User.findOne({ email: email.toLowerCase() });

    // Always respond the same way — prevents user enumeration attacks
    const safeResponse = { message: 'If an account with that email exists, a reset link has been sent.' };

    if (!user) return res.json(safeResponse);

    // Generate token and save
    const rawToken = user.generateResetToken();
    await user.save({ validateBeforeSave: false });

    // Build reset URL
    const clientOrigin = process.env.CLIENT_URL || 'http://localhost:3000';
    const resetUrl = `${clientOrigin}/reset-password/${rawToken}`;

    // Branded HTML email
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08)">
        <div style="background:linear-gradient(135deg,#f97316,#ea580c);padding:32px 40px;text-align:center">
          <div style="display:inline-block;background:#fff;border-radius:12px;width:44px;height:44px;line-height:44px;font-size:22px;font-weight:900;color:#f97316;margin-bottom:12px">R</div>
          <h1 style="color:#fff;font-size:22px;font-weight:900;margin:0">ResQMeal</h1>
          <p style="color:rgba(255,255,255,0.8);font-size:12px;margin:4px 0 0">Save Food • Feed Lives</p>
        </div>
        <div style="padding:40px">
          <h2 style="font-size:20px;font-weight:800;color:#0f172a;margin:0 0 8px">Reset Your Password</h2>
          <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 28px">We received a request to reset the password for your ResQMeal account (<strong>${user.email}</strong>). Click the button below — this link expires in <strong>15 minutes</strong>.</p>
          <a href="${resetUrl}" style="display:block;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;text-align:center;padding:14px 24px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;margin-bottom:24px">Reset My Password</a>
          <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin:0">If you didn't request this, you can safely ignore this email — your password won't change. If you're concerned, contact us at support@resqmeal.app</p>
          <hr style="border:none;border-top:1px solid #f1f5f9;margin:24px 0">
          <p style="color:#cbd5e1;font-size:11px;margin:0">Or paste this link in your browser:<br><span style="color:#f97316;word-break:break-all">${resetUrl}</span></p>
        </div>
      </div>
    `;

    try {
      await sendEmail({ to: user.email, subject: 'ResQMeal — Reset Your Password', html });
      res.json(safeResponse);
    } catch (emailErr) {
      // Rollback token if email fails
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      console.error('[forgotPassword] Email send error:', emailErr.message);
      return res.status(500).json({ message: 'Email could not be sent. Please try again later.' });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password using token
 * @route   PUT /api/auth/reset-password/:token
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    // Hash the incoming raw token to match what's stored
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired. Please request a new one.' });
    }

    // Set new password and clear token
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: 'Password reset successful! You can now log in with your new password.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, phoneNumber, address, organization } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) return res.status(404).json({ message: 'User not found' });

    // Email uniqueness check (only if changed)
    if (email && email.toLowerCase() !== user.email) {
      const exists = await User.findOne({ email: email.toLowerCase() });
      if (exists) return res.status(400).json({ message: 'Email already in use by another account.' });
      user.email = email.toLowerCase();
    }

    if (name)         user.name         = name.trim();
    if (phoneNumber)  user.phoneNumber  = phoneNumber.trim();
    if (address  !== undefined) user.address      = address.trim();
    if (organization !== undefined) user.organization = organization.trim();

    // Handle profile photo upload
    if (req.file) {
      try {
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: 'resqmeal/avatars', transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }] },
            (error, result) => error ? reject(error) : resolve(result)
          );
          stream.end(req.file.buffer);
        });
        user.profileImage = result.secure_url;
      } catch (uploadErr) {
        console.error('[updateProfile] Photo upload failed:', uploadErr.message);
        // Don't block the save — just skip photo update
      }
    }

    await user.save({ validateBeforeSave: false });

    res.json({
      _id:          user._id,
      name:         user.name,
      email:        user.email,
      role:         user.role,
      phoneNumber:  user.phoneNumber,
      profileImage: user.profileImage,
      address:      user.address,
      organization: user.organization,
      loginActivity: user.loginActivity,
      createdAt:    user.createdAt,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change current user password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete current user account permanently
 * @route   DELETE /api/auth/account
 * @access  Private
 */
const Donation = require('../models/Donation');

const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ message: 'Please provide your password to confirm account deletion.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password. Account deletion cancelled.' });
    }

    // Cascade: anonymize donations instead of deleting (so NGO records stay intact)
    await Donation.updateMany(
      { donor: user._id },
      { $unset: { donor: 1 }, $set: { donorName: user.name + ' (deleted)' } }
    );

    // Remove role-specific profile
    if (user.role === 'ngo_admin') {
      await NGOProfile.deleteOne({ user: user._id });
    } else if (user.role === 'volunteer') {
      await VolunteerProfile.deleteOne({ user: user._id });
    }

    await User.deleteOne({ _id: user._id });

    res.json({ message: 'Account deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout from all devices (invalidate all tokens)
 * @route   POST /api/auth/logout-all
 * @access  Private
 */
const logoutAllDevices = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.lastLogoutAll = Date.now();
    await user.save();

    res.json({ message: 'Successfully logged out from all devices.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
  deleteAccount,
  logoutAllDevices
};
