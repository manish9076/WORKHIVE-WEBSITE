// models/Review.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    workSeeker: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WorkSeeker',
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: { type: String },

    // Response from work seeker (optional)
    response: { type: String },
    respondedAt: { type: Date }
}, { timestamps: true });

// Ensure one review per booking
reviewSchema.index({ booking: 1 }, { unique: true });

// Index for querying reviews by work seeker
reviewSchema.index({ workSeeker: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
