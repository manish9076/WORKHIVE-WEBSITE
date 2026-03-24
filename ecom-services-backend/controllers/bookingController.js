// controllers/bookingController.js
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const {
  sendBookingConfirmationEmail,
  sendBookingCancelledEmail,
  sendJobCompletedEmail
} = require('../services/emailService');

// Create a new booking from cart
exports.createBooking = async (req, res) => {
  try {
    const { items, scheduledDate, scheduledTime, address, phone, subtotal, taxes, total, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items in booking' });
    }

    if (!scheduledDate || !scheduledTime || !address || !phone) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const booking = await Booking.create({
      user: req.user._id,
      items,
      scheduledDate,
      scheduledTime,
      address,
      phone,
      subtotal,
      taxes,
      total,
      notes,
      status: 'pending'
    });

    // Send booking confirmation email
    const user = await User.findById(req.user._id);
    if (user?.email) {
      const formattedDate = new Date(scheduledDate).toLocaleDateString('en-IN', { dateStyle: 'long' });

      sendBookingConfirmationEmail(user.email, {
        userName: user.name || 'Customer',
        bookingId: booking._id.toString(),
        scheduledDate: formattedDate,
        scheduledTime,
        items,
        subtotal,
        taxes,
        total,
        address,
        phone
      }).catch(err => {
        console.error('Failed to send booking confirmation email:', err);
      });
    }

    res.status(201).json({
      message: 'Booking created successfully',
      booking
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all bookings for logged-in user
exports.listUserBookings = async (req, res) => {
  try {
    console.log('User ID:', req.user._id);
    const bookings = await Booking.find({ user: req.user._id })
      .populate('assignedTo', 'name phone photo averageRating')
      .sort({ createdAt: -1 });

    // Add hasReview field for frontend
    const bookingsWithReviewStatus = bookings.map(booking => ({
      ...booking.toObject(),
      hasReview: booking.isReviewed
    }));

    res.json(bookingsWithReviewStatus);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single booking
exports.getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check ownership or admin
    if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('user', 'name email');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (String(booking.user._id || booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ message: 'Cannot cancel completed booking' });
    }

    booking.status = 'cancelled';
    await booking.save();

    // Send cancellation email
    const userEmail = booking.user?.email;
    if (userEmail) {
      const formattedDate = booking.scheduledDate
        ? new Date(booking.scheduledDate).toLocaleDateString('en-IN', { dateStyle: 'long' })
        : 'Not scheduled';

      sendBookingCancelledEmail(userEmail, {
        userName: booking.user?.name || 'Customer',
        bookingId: booking._id.toString(),
        scheduledDate: formattedDate,
        total: booking.total
      }).catch(err => {
        console.error('Failed to send booking cancellation email:', err);
      });
    }

    res.json({ message: 'Booking cancelled', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get all bookings
exports.getAllBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('user', 'name email')
      .populate('assignedTo', 'name phone email photo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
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

// Admin: Update booking status
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, paymentStatus, assignedTo, notes } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate('assignedTo', 'name');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const previousStatus = booking.status;

    if (status) booking.status = status;
    if (paymentStatus) booking.paymentStatus = paymentStatus;
    if (assignedTo) booking.assignedTo = assignedTo;
    if (notes) booking.notes = notes;

    await booking.save();

    // Send email when booking is marked as completed
    if (status === 'completed' && previousStatus !== 'completed') {
      const userEmail = booking.user?.email;
      if (userEmail) {
        sendJobCompletedEmail(userEmail, {
          userName: booking.user?.name || 'Customer',
          bookingId: booking._id.toString(),
          workSeekerName: booking.assignedTo?.name || 'Service Provider'
        }).catch(err => {
          console.error('Failed to send job completed email:', err);
        });
      }
    }

    res.json({ message: 'Booking updated', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get booking stats
exports.getBookingStats = async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();
    const pendingBookings = await Booking.countDocuments({ status: 'pending' });
    const confirmedBookings = await Booking.countDocuments({ status: 'confirmed' });
    const inProgressBookings = await Booking.countDocuments({ status: 'in-progress' });
    const completedBookings = await Booking.countDocuments({ status: 'completed' });
    const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' });

    // Revenue stats
    const revenueResult = await Booking.aggregate([
      { $match: { status: { $in: ['completed', 'confirmed', 'in-progress'] } } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    // Recent bookings (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentBookings = await Booking.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    res.json({
      totalBookings,
      pendingBookings,
      confirmedBookings,
      inProgressBookings,
      completedBookings,
      cancelledBookings,
      totalRevenue,
      recentBookings
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Start Job (Work Seeker)
exports.startJob = async (req, res) => {
  try {
    const { otp } = req.body;
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the assigned work seeker
    if (String(booking.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to start this job' });
    }

    // Check if job is already started
    if (booking.status === 'in-progress') {
      return res.status(400).json({ message: 'Job is already in progress' });
    }

    // Verify OTP
    if (booking.startJobOtp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // Update status
    booking.status = 'in-progress';
    booking.startedAt = new Date();
    await booking.save();

    res.json({ message: 'Job started successfully', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
