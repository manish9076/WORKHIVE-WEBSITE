// controllers/reviewController.js
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const WorkSeeker = require('../models/WorkSeeker');

// Create a review (user reviews work seeker after job completion)
exports.createReview = async (req, res) => {
    try {
        const { bookingId, rating, comment } = req.body;
        await processReview(req, res, bookingId, rating, comment);
    } catch (err) {
        console.error('Create review error:', err);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'You have already reviewed this booking' });
        }
        res.status(500).json({ message: 'Failed to submit review' });
    }
};

// Create review by booking ID in URL
exports.createReviewByBookingId = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { rating, comment } = req.body;
        await processReview(req, res, bookingId, rating, comment);
    } catch (err) {
        console.error('Create review error:', err);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'You have already reviewed this booking' });
        }
        res.status(500).json({ message: 'Failed to submit review' });
    }
};

// Shared review processing logic
const processReview = async (req, res, bookingId, rating, comment) => {
    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    // Get the booking
    const booking = await Booking.findById(bookingId);

    if (!booking) {
        return res.status(404).json({ message: 'Booking not found' });
    }

    // Verify the user owns this booking
    if (booking.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only review your own bookings' });
    }

    // Check if booking is completed
    if (booking.status !== 'completed') {
        return res.status(400).json({ message: 'You can only review completed bookings' });
    }

    // Check if booking has an assigned work seeker
    if (!booking.assignedTo) {
        return res.status(400).json({ message: 'No work seeker was assigned to this booking' });
    }

    // Check if already reviewed
    if (booking.isReviewed) {
        return res.status(400).json({ message: 'You have already reviewed this booking' });
    }

    // Create the review
    const review = new Review({
        booking: bookingId,
        user: req.user._id,
        workSeeker: booking.assignedTo,
        rating,
        comment
    });

    await review.save();

    // Update booking
    booking.isReviewed = true;
    booking.review = review._id;
    await booking.save();

    // Update work seeker rating
    const workSeeker = await WorkSeeker.findById(booking.assignedTo);
    if (workSeeker) {
        await workSeeker.updateRating(rating);
    }

    // Populate and return
    await review.populate('user', 'name');
    await review.populate('workSeeker', 'name');

    res.status(201).json({
        message: 'Review submitted successfully',
        review
    });
};

// Get reviews for a work seeker
exports.getWorkSeekerReviews = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            Review.find({ workSeeker: req.params.workSeekerId })
                .populate('user', 'name')
                .populate('booking', 'items scheduledDate')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Review.countDocuments({ workSeeker: req.params.workSeekerId })
        ]);

        // Calculate rating distribution
        const ratingDistribution = await Review.aggregate([
            { $match: { workSeeker: require('mongoose').Types.ObjectId(req.params.workSeekerId) } },
            { $group: { _id: '$rating', count: { $sum: 1 } } },
            { $sort: { _id: -1 } }
        ]);

        res.json({
            reviews,
            ratingDistribution,
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to get reviews' });
    }
};

// Get user's reviews (reviews they've written)
exports.getMyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ user: req.user.id })
            .populate('workSeeker', 'name photo')
            .populate('booking', 'items scheduledDate total')
            .sort({ createdAt: -1 });

        res.json(reviews);
    } catch (err) {
        res.status(500).json({ message: 'Failed to get reviews' });
    }
};

// Work seeker responds to a review
exports.respondToReview = async (req, res) => {
    try {
        const { response } = req.body;

        const review = await Review.findOne({
            _id: req.params.reviewId,
            workSeeker: req.workSeeker.id
        });

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        if (review.response) {
            return res.status(400).json({ message: 'You have already responded to this review' });
        }

        review.response = response;
        review.respondedAt = new Date();
        await review.save();

        res.json({
            message: 'Response added successfully',
            review
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to respond to review' });
    }
};

// Delete review (admin only)
exports.deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.reviewId);

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        // Update booking
        await Booking.findByIdAndUpdate(review.booking, {
            isReviewed: false,
            $unset: { review: 1 }
        });

        // Recalculate work seeker rating
        const workSeeker = await WorkSeeker.findById(review.workSeeker);
        if (workSeeker && workSeeker.totalReviews > 0) {
            const totalRatingPoints = workSeeker.averageRating * workSeeker.totalReviews;
            workSeeker.totalReviews -= 1;
            if (workSeeker.totalReviews > 0) {
                workSeeker.averageRating = (totalRatingPoints - review.rating) / workSeeker.totalReviews;
            } else {
                workSeeker.averageRating = 0;
            }
            await workSeeker.save();
        }

        await Review.findByIdAndDelete(req.params.reviewId);

        res.json({ message: 'Review deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete review' });
    }
};
