// models/Service.js
const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },        // Cook, Driver, Security Guard
    description: { type: String },

    category: {
      type: String,
      enum: ['cook', 'driver', 'security_guard', 'maid', 'other'],
      required: true,
    },

    // Price for temporary services (per hour / per day)
    price: { type: Number },

    type: {
      type: String,
      enum: ['repair', 'per_day', 'installation', 'other', 'permanent_service'],
      default: 'other',
    },

    // For permanent service employees
    salaryPerMonth: { type: Number },   // Example: 12000, 15000
    workingHours: { type: String },     // Example: "8 hrs/day"
    experienceInYears: { type: Number },

    durationInHours: Number,
    availablePerDay: { type: Boolean, default: false },

    image: { type: String },  // image URL

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);
