// controllers/workSeekerController.js
const WorkSeeker = require('../models/WorkSeeker');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const jwt = require('jsonwebtoken');
const {
    sendWorkSeekerRegistrationEmail,
    sendWorkSeekerApprovedEmail,
    sendWorkSeekerRejectedEmail,
    sendJobAssignedEmail,
    sendJobAssignedWithOtpEmail
} = require('../services/emailService');
// Generate JWT token for work seeker
const generateToken = (workSeeker) => {
    return jwt.sign(
        { id: workSeeker._id, email: workSeeker.email, role: 'workseeker' },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// Register new work seeker
exports.register = async (req, res) => {
    try {
        const {
            name, email, password, phone, address, city,
            services, serviceNames, experience, experienceYears,
            skills, bio, resume, idProof, photo,
            workingDays, workingHours
        } = req.body;

        // Check if email already exists
        const existingSeeker = await WorkSeeker.findOne({ email });
        if (existingSeeker) {
            return res.status(400).json({ message: 'Email already registered' });
        }

        // Create new work seeker
        const workSeeker = new WorkSeeker({
            name,
            email,
            password,
            phone,
            address,
            city,
            services: services || [],
            serviceNames: serviceNames || [],
            experience,
            experienceYears: experienceYears || 0,
            skills: skills || [],
            bio,
            resume,
            idProof,
            photo,
            workingDays: workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            workingHours: workingHours || { start: '09:00', end: '18:00' },
            status: 'pending',
            onboardedBy: req.user?.role === 'agent' ? req.user._id : undefined
        });

        await workSeeker.save();

        // Send registration confirmation email
        sendWorkSeekerRegistrationEmail(email, {
            name,
            email,
            applicationId: workSeeker._id.toString().slice(-8).toUpperCase(),
            services: serviceNames?.join(', ') || 'Not specified'
        }).catch(err => {
            console.error('Failed to send work seeker registration email:', err);
        });

        res.status(201).json({
            message: 'Registration successful. Your application is pending verification.',
            workSeeker: {
                id: workSeeker._id,
                name: workSeeker.name,
                email: workSeeker.email,
                status: workSeeker.status
            }
        });
    } catch (err) {
        console.error('WorkSeeker registration error:', err);
        res.status(500).json({ message: err.message || 'Registration failed' });
    }
};

// Login work seeker
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const workSeeker = await WorkSeeker.findOne({ email });
        if (!workSeeker) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if account is approved
        if (workSeeker.status === 'pending') {
            return res.status(403).json({
                message: 'Your account is pending verification. Please wait for admin approval.',
                status: 'pending'
            });
        }

        if (workSeeker.status === 'rejected') {
            return res.status(403).json({
                message: 'Your application was rejected. Please contact support for more information.',
                status: 'rejected',
                reason: workSeeker.rejectionReason
            });
        }

        if (workSeeker.status === 'suspended') {
            return res.status(403).json({
                message: 'Your account has been suspended. Please contact support.',
                status: 'suspended'
            });
        }

        // Check password
        const isMatch = await workSeeker.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Generate token
        const token = generateToken(workSeeker);

        res.json({
            message: 'Login successful',
            token,
            workSeeker: {
                id: workSeeker._id,
                name: workSeeker.name,
                email: workSeeker.email,
                phone: workSeeker.phone,
                photo: workSeeker.photo,
                status: workSeeker.status,
                averageRating: workSeeker.averageRating,
                completedJobs: workSeeker.completedJobs,
                isAvailable: workSeeker.isAvailable
            }
        });
    } catch (err) {
        console.error('WorkSeeker login error:', err);
        res.status(500).json({ message: 'Login failed' });
    }
};

// Get own profile
exports.getProfile = async (req, res) => {
    try {
        const workSeeker = await WorkSeeker.findById(req.workSeeker._id)
            .populate('services', 'title category')
            .select('-password');

        if (!workSeeker) {
            return res.status(404).json({ message: 'Profile not found' });
        }

        res.json(workSeeker);
    } catch (err) {
        res.status(500).json({ message: 'Failed to get profile' });
    }
};

// Update own profile
exports.updateProfile = async (req, res) => {
    try {
        const allowedUpdates = [
            'name', 'phone', 'address', 'city', 'photo', 'bio',
            'skills', 'workingDays', 'workingHours', 'isAvailable'
        ];

        const updates = {};
        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const workSeeker = await WorkSeeker.findByIdAndUpdate(
            req.workSeeker._id,
            updates,
            { new: true }
        ).select('-password');

        res.json({
            message: 'Profile updated successfully',
            workSeeker
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update profile' });
    }
};

// Get assigned jobs for work seeker
exports.getMyJobs = async (req, res) => {
    try {
        const { status, page = 1, limit = 50 } = req.query;

        // Use _id for proper ObjectId comparison
        const query = { assignedTo: req.workSeeker._id };
        if (status && status !== 'all') {
            query.status = status;
        }

        console.log('Fetching jobs for work seeker:', req.workSeeker._id);
        console.log('Query:', query);

        const skip = (page - 1) * limit;

        const [jobs, total] = await Promise.all([
            Booking.find(query)
                .populate('user', 'name email phone')
                .sort({ assignedAt: -1, createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Booking.countDocuments(query)
        ]);

        console.log('Found jobs:', jobs.length);

        res.json({
            jobs,
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error('Error fetching jobs:', err);
        res.status(500).json({ message: 'Failed to get jobs' });
    }
};

// Get single job details
exports.getJobDetails = async (req, res) => {
    try {
        const job = await Booking.findOne({
            _id: req.params.id,
            assignedTo: req.workSeeker._id
        })
            .populate('user', 'name email phone')
            .populate('review');

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        res.json(job);
    } catch (err) {
        res.status(500).json({ message: 'Failed to get job details' });
    }
};

// Accept assigned job
exports.acceptJob = async (req, res) => {
    try {
        const job = await Booking.findOne({
            _id: req.params.id,
            assignedTo: req.workSeeker._id,
            status: 'assigned'
        });

        if (!job) {
            return res.status(404).json({ message: 'Job not found or already accepted' });
        }

        job.status = 'confirmed';
        job.acceptedAt = new Date();
        await job.save();

        res.json({ message: 'Job accepted successfully', job });
    } catch (err) {
        res.status(500).json({ message: 'Failed to accept job' });
    }
};

// Mark job as in-progress
exports.startJob = async (req, res) => {
    try {
        const job = await Booking.findOne({
            _id: req.params.id,
            assignedTo: req.workSeeker._id,
            status: { $in: ['assigned', 'confirmed'] }
        });

        if (!job) {
            return res.status(404).json({ message: 'Job not found or cannot be started' });
        }

        job.status = 'in-progress';
        await job.save();

        res.json({ message: 'Job started', job });
    } catch (err) {
        res.status(500).json({ message: 'Failed to start job' });
    }
};

// Mark job as complete
exports.completeJob = async (req, res) => {
    try {
        const { notes, completionProof } = req.body;

        const job = await Booking.findOne({
            _id: req.params.id,
            assignedTo: req.workSeeker._id,
            status: 'in-progress'
        });

        if (!job) {
            return res.status(404).json({ message: 'Job not found or not in progress' });
        }

        job.status = 'completed';
        job.completedAt = new Date();
        job.completedBy = 'workseeker';
        if (notes) job.workSeekerNotes = notes;
        if (completionProof) job.completionProof = completionProof;

        await job.save();

        // Update work seeker stats
        await WorkSeeker.findByIdAndUpdate(req.workSeeker._id, {
            $inc: {
                completedJobs: 1,
                totalEarnings: job.total
            }
        });

        res.json({ message: 'Job marked as complete', job });
    } catch (err) {
        res.status(500).json({ message: 'Failed to complete job' });
    }
};

// Get work seeker stats
exports.getMyStats = async (req, res) => {
    try {
        const workSeekerId = req.workSeeker._id;

        const [
            workSeeker,
            assignedCount,
            inProgressCount,
            completedCount,
            recentJobs
        ] = await Promise.all([
            WorkSeeker.findById(workSeekerId).select('completedJobs averageRating totalReviews totalEarnings'),
            Booking.countDocuments({ assignedTo: workSeekerId, status: 'assigned' }),
            Booking.countDocuments({ assignedTo: workSeekerId, status: 'in-progress' }),
            Booking.countDocuments({ assignedTo: workSeekerId, status: 'completed' }),
            Booking.find({ assignedTo: workSeekerId })
                .sort({ createdAt: -1 })
                .limit(5)
                .select('status total scheduledDate scheduledTime')
        ]);

        res.json({
            stats: {
                completedJobs: workSeeker.completedJobs,
                averageRating: workSeeker.averageRating,
                totalReviews: workSeeker.totalReviews,
                totalEarnings: workSeeker.totalEarnings,
                assignedJobs: assignedCount,
                inProgressJobs: inProgressCount
            },
            recentJobs
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to get stats' });
    }
};

// Get my reviews
exports.getMyReviews = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            Review.find({ workSeeker: req.workSeeker._id })
                .populate('user', 'name')
                .populate('booking', 'items scheduledDate')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Review.countDocuments({ workSeeker: req.workSeeker._id })
        ]);

        res.json({
            reviews,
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

// ==================== ADMIN FUNCTIONS ====================

// Get all work seekers (admin)
exports.getAllWorkSeekers = async (req, res) => {
    try {
        const { status, page = 1, limit = 20, search } = req.query;

        const query = {};
        if (status && status !== 'all') {
            query.status = status;
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (page - 1) * limit;

        const [workSeekers, total] = await Promise.all([
            WorkSeeker.find(query)
                .select('-password')
                .populate('services', 'title')
                .populate('onboardedBy', 'name email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            WorkSeeker.countDocuments(query)
        ]);

        // Get counts by status
        const [pendingCount, approvedCount, rejectedCount] = await Promise.all([
            WorkSeeker.countDocuments({ status: 'pending' }),
            WorkSeeker.countDocuments({ status: 'approved' }),
            WorkSeeker.countDocuments({ status: 'rejected' })
        ]);

        res.json({
            workSeekers,
            stats: {
                pending: pendingCount,
                approved: approvedCount,
                rejected: rejectedCount,
                total: pendingCount + approvedCount + rejectedCount
            },
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to get work seekers' });
    }
};

// Get single work seeker details (admin)
exports.getWorkSeekerById = async (req, res) => {
    try {
        const workSeeker = await WorkSeeker.findById(req.params.id)
            .select('-password')
            .populate('services', 'title category basePrice')
            .populate('verifiedBy', 'name email')
            .populate('onboardedBy', 'name email');

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        // Get recent jobs
        const recentJobs = await Booking.find({ assignedTo: workSeeker._id })
            .populate('user', 'name')
            .sort({ createdAt: -1 })
            .limit(10)
            .select('status total scheduledDate user items');

        // Get reviews
        const reviews = await Review.find({ workSeeker: workSeeker._id })
            .populate('user', 'name')
            .sort({ createdAt: -1 })
            .limit(5);

        res.json({
            workSeeker,
            recentJobs,
            reviews
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to get work seeker details' });
    }
};

// Verify/approve work seeker (admin)
exports.verifyWorkSeeker = async (req, res) => {
    try {
        const workSeeker = await WorkSeeker.findById(req.params.id);

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        if (workSeeker.status === 'approved') {
            return res.status(400).json({ message: 'Work seeker is already approved' });
        }

        workSeeker.status = 'approved';
        workSeeker.verifiedAt = new Date();
        workSeeker.verifiedBy = req.user.id;
        workSeeker.rejectionReason = undefined;

        await workSeeker.save();

        // Send approval email
        sendWorkSeekerApprovedEmail(workSeeker.email, {
            name: workSeeker.name
        }).catch(err => {
            console.error('Failed to send work seeker approval email:', err);
        });

        res.json({
            message: 'Work seeker approved successfully',
            workSeeker: {
                id: workSeeker._id,
                name: workSeeker.name,
                email: workSeeker.email,
                status: workSeeker.status
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to verify work seeker' });
    }
};

// Reject work seeker (admin)
exports.rejectWorkSeeker = async (req, res) => {
    try {
        const { reason } = req.body;

        const workSeeker = await WorkSeeker.findById(req.params.id);

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        workSeeker.status = 'rejected';
        workSeeker.rejectionReason = reason || 'Application did not meet requirements';
        workSeeker.verifiedBy = req.user.id;

        await workSeeker.save();

        // Send rejection email
        sendWorkSeekerRejectedEmail(workSeeker.email, {
            name: workSeeker.name,
            reason: workSeeker.rejectionReason
        }).catch(err => {
            console.error('Failed to send work seeker rejection email:', err);
        });

        res.json({
            message: 'Work seeker rejected',
            workSeeker: {
                id: workSeeker._id,
                name: workSeeker.name,
                status: workSeeker.status
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to reject work seeker' });
    }
};

// Suspend work seeker (admin)
exports.suspendWorkSeeker = async (req, res) => {
    try {
        const { reason } = req.body;

        const workSeeker = await WorkSeeker.findByIdAndUpdate(
            req.params.id,
            {
                status: 'suspended',
                rejectionReason: reason || 'Account suspended by admin'
            },
            { new: true }
        );

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        res.json({
            message: 'Work seeker suspended',
            workSeeker: {
                id: workSeeker._id,
                name: workSeeker.name,
                status: workSeeker.status
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to suspend work seeker' });
    }
};

// Delete work seeker (admin)
exports.deleteWorkSeeker = async (req, res) => {
    try {
        const workSeeker = await WorkSeeker.findByIdAndDelete(req.params.id);

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        res.json({ message: 'Work seeker deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete work seeker' });
    }
};

// Get available work seekers for a booking (admin)
exports.getAvailableForBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.bookingId);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Get service IDs from booking items
        const serviceIds = booking.items.map(item => item.serviceId).filter(Boolean);

        // Find approved, available work seekers who provide these services
        const workSeekers = await WorkSeeker.find({
            status: 'approved',
            isAvailable: true,
            $or: [
                { services: { $in: serviceIds } },
                { services: { $size: 0 } } // Include those without specific services (can do any)
            ]
        })
            .select('name phone photo averageRating completedJobs services serviceNames')
            .populate('services', 'title')
            .sort({ averageRating: -1, completedJobs: -1 });

        res.json(workSeekers);
    } catch (err) {
        res.status(500).json({ message: 'Failed to get available work seekers' });
    }
};

// Assign work seeker to booking (admin)
exports.assignToBooking = async (req, res) => {
    try {
        const { workSeekerId } = req.body;
        const bookingId = req.params.bookingId;

        // Verify work seeker exists and is approved
        const workSeeker = await WorkSeeker.findOne({
            _id: workSeekerId,
            status: 'approved'
        });

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found or not approved' });
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Update booking
        const booking = await Booking.findByIdAndUpdate(
            bookingId,
            {
                assignedTo: workSeekerId,
                assignedAt: new Date(),
                assignedBy: req.user.id,
                status: 'assigned',
                startJobOtp: otp
            },
            { new: true }
        )
            .populate('assignedTo', 'name phone photo averageRating')
            .populate('user', 'name email phone');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Send job assigned email to work seeker
        const formattedDate = booking.scheduledDate
            ? new Date(booking.scheduledDate).toLocaleDateString('en-IN', { dateStyle: 'long' })
            : 'Not scheduled';

        sendJobAssignedEmail(workSeeker.email, {
            workSeekerName: workSeeker.name,
            bookingId: booking._id.toString(),
            scheduledDate: formattedDate,
            scheduledTime: booking.scheduledTime || 'Flexible',
            customerName: booking.user?.name || 'Customer',
            customerPhone: booking.contactInfo?.phone || booking.user?.phone || 'N/A',
            address: `${booking.contactInfo?.address || ''}, ${booking.contactInfo?.city || ''}`.trim() || 'Contact admin for details',
            services: booking.items?.map(item => `${item.serviceTitle} - ${item.subServiceName}`) || []
        }).catch(err => {
            console.error('Failed to send job assigned email:', err);
        });

        // Send OTP email to user (client)
        if (booking.user?.email) {
            sendJobAssignedWithOtpEmail(booking.user.email, {
                userName: booking.user.name || 'Customer',
                otp: otp,
                bookingId: booking._id.toString(),
                workSeekerName: workSeeker.name,
                workSeekerPhone: workSeeker.phone,
                scheduledDate: formattedDate,
                scheduledTime: booking.scheduledTime || 'Flexible'
            }).catch(err => {
                console.error('Failed to send OTP email to user:', err);
            });
        }

        res.json({
            message: 'Work seeker assigned successfully',
            booking
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to assign work seeker' });
    }
};

// Unassign work seeker from booking (admin)
exports.unassignFromBooking = async (req, res) => {
    try {
        const booking = await Booking.findByIdAndUpdate(
            req.params.bookingId,
            {
                $unset: { assignedTo: 1, assignedAt: 1, assignedBy: 1 },
                status: 'confirmed'
            },
            { new: true }
        );

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        res.json({
            message: 'Work seeker unassigned',
            booking
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to unassign work seeker' });
    }
};

// Get work seeker public profile
exports.getPublicProfile = async (req, res) => {
    try {
        const workSeeker = await WorkSeeker.findOne({
            _id: req.params.id,
            status: 'approved'
        })
            .select('name photo bio services serviceNames experience averageRating totalReviews completedJobs')
            .populate('services', 'title');

        if (!workSeeker) {
            return res.status(404).json({ message: 'Work seeker not found' });
        }

        const reviews = await Review.find({ workSeeker: req.params.id })
            .populate('user', 'name')
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            workSeeker,
            reviews
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to get profile' });
    }
};
