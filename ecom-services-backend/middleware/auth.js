// middleware/auth.js
const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../models/TokenBlacklist');
const User = require('../models/User');
const WorkSeeker = require('../models/WorkSeeker');

exports.protect = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    // check blacklist
    const black = await TokenBlacklist.findOne({ token });
    if (black) return res.status(401).json({ message: 'Token invalidated' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Check if this is a work seeker token
    if (payload.role === 'workseeker') {
      const workSeeker = await WorkSeeker.findById(payload.id).select('-password');
      if (!workSeeker) return res.status(401).json({ message: 'Work seeker not found' });

      // Check if still approved
      if (workSeeker.status !== 'approved') {
        return res.status(403).json({ message: 'Account is not active' });
      }

      req.user = workSeeker; // Set as req.user for compatibility
      req.workSeeker = workSeeker;
      req.accountType = 'workseeker';
    } else {
      const user = await User.findById(payload.id).select('-password');
      if (!user) return res.status(401).json({ message: 'User not found' });

      // Check if agent is inactive (removed)
      if (user.role === 'agent' && user.status === 'inactive') {
        return res.status(403).json({ message: 'Your account has been deactivated. Please contact admin.' });
      }

      req.user = user;
      req.accountType = 'user';
    }

    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Admin only' });
};

// Role-based authorization middleware
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${roles.join(' or ')}`
      });
    }

    next();
  };
};

// Middleware for work seeker authentication
exports.protectWorkSeeker = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    // check blacklist
    const black = await TokenBlacklist.findOne({ token });
    if (black) return res.status(401).json({ message: 'Token invalidated' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Check if this is a work seeker token
    if (payload.role !== 'workseeker') {
      return res.status(403).json({ message: 'Work seeker access only' });
    }

    const workSeeker = await WorkSeeker.findById(payload.id).select('-password');
    if (!workSeeker) return res.status(401).json({ message: 'Work seeker not found' });

    // Check if still approved
    if (workSeeker.status !== 'approved') {
      return res.status(403).json({ message: 'Account is not active' });
    }

    req.workSeeker = workSeeker;
    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Combined middleware - allows both user and work seeker
exports.protectAny = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    const black = await TokenBlacklist.findOne({ token });
    if (black) return res.status(401).json({ message: 'Token invalidated' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (payload.role === 'workseeker') {
      const workSeeker = await WorkSeeker.findById(payload.id).select('-password');
      if (!workSeeker) return res.status(401).json({ message: 'Work seeker not found' });
      req.workSeeker = workSeeker;
      req.accountType = 'workseeker';
    } else {
      const user = await User.findById(payload.id).select('-password');
      if (!user) return res.status(401).json({ message: 'User not found' });
      req.user = user;
      req.accountType = 'user';
    }

    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

exports.optionalAuth = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.split(' ')[1];

    if (!token) return next();

    // check blacklist
    const black = await TokenBlacklist.findOne({ token });
    if (black) return next();

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (payload.role === 'workseeker') {
      const workSeeker = await WorkSeeker.findById(payload.id).select('-password');
      if (workSeeker) {
        req.user = workSeeker;
        req.workSeeker = workSeeker;
        req.accountType = 'workseeker';
      }
    } else {
      const user = await User.findById(payload.id).select('-password');
      if (user) {
        req.user = user;
        req.accountType = 'user';
      }
    }

    next();
  } catch (err) {
    next();
  }
};
