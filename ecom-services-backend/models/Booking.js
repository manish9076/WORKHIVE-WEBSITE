// models/Booking.js
const mongoose = require('mongoose');

const bookingItemSchema = new mongoose.Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  serviceTitle: { type: String, required: true },
  subServiceName: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, default: 1 },
  image: { type: String }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [bookingItemSchema],
  scheduledDate: { type: String, required: true },
  scheduledTime: { type: String, required: true },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  subtotal: { type: Number, required: true },
  taxes: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'assigned', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  notes: String,

  // Payment Reference
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  merchantOrderId: { type: String },

  // Work Seeker Assignment
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkSeeker' },
  assignedAt: { type: Date },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  startJobOtp: { type: String }, // OTP for starting the job
  startedAt: { type: Date },

  // Completion
  completedAt: { type: Date },
  completedBy: { type: String, enum: ['workseeker', 'admin', 'auto'] },
  workSeekerNotes: { type: String },
  completionProof: [{ type: String }], // Photos of completed work

  // Review
  isReviewed: { type: Boolean, default: false },
  review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
