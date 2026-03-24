// models/WorkSeeker.js
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const workSeekerSchema = new mongoose.Schema({
    // Basic Info
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },

    // Profile
    photo: { type: String }, // base64 or URL
    address: { type: String },
    city: { type: String },

    // Professional Info
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    serviceNames: [{ type: String }], // Store service names for quick access
    experience: { type: String }, // e.g., "2 years", "5+ years"
    experienceYears: { type: Number, default: 0 },
    skills: [{ type: String }],
    bio: { type: String },

    // Documents
    resume: { type: String }, // base64 or URL
    idProof: { type: String }, // base64 or URL

    // Verification
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'suspended'],
        default: 'pending'
    },
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String },
    onboardedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Agent who onboarded this seeker

    // Stats
    completedJobs: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },

    // Availability
    isAvailable: { type: Boolean, default: true },
    workingDays: [{ type: String }], // ['Monday', 'Tuesday', ...]
    workingHours: {
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' }
    }
}, { timestamps: true });

// Hash password before save
workSeekerSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password method
workSeekerSchema.methods.comparePassword = function (candidate) {
    return bcrypt.compare(candidate, this.password);
};

// Update average rating
workSeekerSchema.methods.updateRating = async function (newRating) {
    const totalRatingPoints = this.averageRating * this.totalReviews;
    this.totalReviews += 1;
    this.averageRating = (totalRatingPoints + newRating) / this.totalReviews;
    await this.save();
};

module.exports = mongoose.model('WorkSeeker', workSeekerSchema);
