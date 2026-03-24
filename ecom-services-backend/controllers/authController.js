// controllers/authController.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const WorkSeeker = require('../models/WorkSeeker');
const TokenBlacklist = require('../models/TokenBlacklist');
const { sendWelcomeEmail } = require('../services/emailService');

const signToken = (user, role = 'user') => {
  return jwt.sign({ id: user._id, email: user.email, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRY || '7d' });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const user = await User.create({ name, email, password });
    const token = signToken(user);

    // Send welcome email
    sendWelcomeEmail(email, { name }).catch(err => {
      console.error('Failed to send welcome email:', err);
    });

    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for email:', email);
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    // First check in User collection
    const user = await User.findOne({ email });
    if (user) {
      const match = await user.comparePassword(password);
      if (match) {
        const token = signToken(user, user.role);
        return res.json({
          token,
          user: { id: user._id, name: user.name, email: user.email, role: user.role },
          accountType: 'user'
        });
      }
    }

    // Check in WorkSeeker collection
    const workSeeker = await WorkSeeker.findOne({ email });
    console.log('Found work seeker:', workSeeker);
    if (workSeeker) {
      const match = await workSeeker.comparePassword(password);
      if (match) {
        // Check work seeker status
        if (workSeeker.status === 'pending') {
          return res.status(403).json({
            message: 'Your account is pending verification. Please wait for admin approval.',
            status: 'pending',
            accountType: 'workseeker'
          });
        }

        if (workSeeker.status === 'rejected') {
          return res.status(403).json({
            message: 'Your application was rejected. Please contact support for more information.',
            status: 'rejected',
            reason: workSeeker.rejectionReason,
            accountType: 'workseeker'
          });
        }

        if (workSeeker.status === 'suspended') {
          return res.status(403).json({
            message: 'Your account has been suspended. Please contact support.',
            status: 'suspended',
            accountType: 'workseeker'
          });
        }

        // Approved work seeker - generate token
        const token = signToken(workSeeker, 'workseeker');
        return res.json({
          token,
          user: {
            id: workSeeker._id,
            name: workSeeker.name,
            email: workSeeker.email,
            role: 'workseeker',
            phone: workSeeker.phone,
            photo: workSeeker.photo,
            status: workSeeker.status
          },
          accountType: 'workseeker'
        });
      }
    }

    // No match found
    return res.status(400).json({ message: 'Invalid credentials' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(400).json({ message: 'Token required' });
    const token = authHeader.split(' ')[1];
    const payload = jwt.decode(token);
    const expiresAt = payload && payload.exp ? new Date(payload.exp * 1000) : undefined;
    await TokenBlacklist.create({ token, expiresAt });
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get all users
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role } = req.query;

    const query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get user stats
exports.getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const regularUsers = await User.countDocuments({ role: 'user' });

    // Get users registered in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    res.json({
      totalUsers,
      adminUsers,
      regularUsers,
      newUsers
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Delete user
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting yourself
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot delete yourself' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Update user role
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.json({ message: 'User role updated', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
