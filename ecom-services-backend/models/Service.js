// models/Service.js
const mongoose = require('mongoose');

// Sub-service schema (tiers/options within a service)
// E.g., for "Washing Machine Repair": Motor issue, Drum issue, Drainage problem
const subServiceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: true
  },
  discountPrice: {
    type: Number  // Optional discounted price
  },
  duration: {
    type: String  // e.g., "45 mins", "1-2 hours"
  },
  warranty: {
    type: String  // e.g., "30 days warranty"
  },
  includes: [{
    type: String  // What's included, e.g., ["Inspection", "Repair", "Testing"]
  }],
  excludes: [{
    type: String  // What's not included
  }],
  isPopular: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, { _id: true });

// Main Service Schema
const serviceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },

  // Reference to Category
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },

  // Service type
  serviceType: {
    type: String,
    enum: ['instant', 'permanent'],
    required: true
  },

  // Base price (minimum/starting price)
  basePrice: {
    type: Number,
    required: true
  },

  // Sub-services / Tiers / Options
  subServices: [subServiceSchema],

  // For permanent services (cook, driver, maid, etc.)
  permanentDetails: {
    salaryPerMonth: { type: Number },
    workingHoursPerDay: { type: Number },
    experienceRequired: { type: String },  // e.g., "1-2 years", "Fresher OK"
    benefits: [{ type: String }],  // e.g., ["Meals provided", "Weekly off"]
  },

  // Media
  image: { type: String },  // Main service image
  images: [{ type: String }],  // Gallery images
  icon: { type: String },  // Icon for list view

  // Rating & Reviews (can be extended later)
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  reviewCount: {
    type: Number,
    default: 0
  },

  // Tags for search
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],

  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },

  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
}, { timestamps: true });

// Auto-generate slug from title
serviceSchema.pre('save', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Index for search
serviceSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Service', serviceSchema);