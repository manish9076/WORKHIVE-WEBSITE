// controllers/agentController.js
const crypto = require('crypto');
const User = require('../models/User');
const AgentInvitation = require('../models/AgentInvitation');
const WorkSeeker = require('../models/WorkSeeker');
const Booking = require('../models/Booking');
const { sendAgentInvitationEmail, sendBookingAssignedEmail } = require('../services/emailService');
const jwt = require('jsonwebtoken');

// Generate Invite Link (Admin only)
exports.generateInviteLink = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            // If the agent was removed (inactive), archive the old account to allow fresh signup
            if (existingUser.role === 'agent' && existingUser.status === 'inactive') {
                // Change the old account's email to preserve it for requirement references
                // Format: archived_<timestamp>_<originalEmail>
                const archivedEmail = `archived_${Date.now()}_${existingUser.email}`;
                await User.findByIdAndUpdate(existingUser._id, {
                    email: archivedEmail,
                    status: 'archived' // Mark as archived (different from inactive)
                });
                // Requirements submitted by this agent are preserved (submittedBy still references this account)
            } else {
                return res.status(400).json({ message: 'User with this email already exists' });
            }
        }

        // Cancel any existing pending invitations for this email
        await AgentInvitation.updateMany(
            { email, isUsed: false },
            { isUsed: true }
        );

        // Generate token
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 48); // 48 hours expiry

        // Create invitation
        const invitation = await AgentInvitation.create({
            email,
            token,
            expiresAt,
            createdBy: req.user._id
        });

        // Generate link
        const inviteLink = `${process.env.FRONTEND_URL}/agent/register?token=${token}`;

        // Send email
        await sendAgentInvitationEmail(email, { inviteLink });

        res.json({
            message: 'Invitation sent successfully',
            inviteLink, // Return link for manual sharing if needed
            invitation
        });
    } catch (err) {
        console.error('Generate invite error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Validate Invitation Token
exports.validateInvitation = async (req, res) => {
    try {
        const { token } = req.params;

        const invitation = await AgentInvitation.findOne({
            token,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        });

        if (!invitation) {
            return res.status(400).json({ valid: false, message: 'Invalid or expired invitation' });
        }

        res.json({ valid: true, email: invitation.email });
    } catch (err) {
        console.error('Validate invite error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Register Agent
exports.registerAgent = async (req, res) => {
    try {
        const { token, name, password, phone } = req.body;

        // Validate token
        const invitation = await AgentInvitation.findOne({
            token,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        });

        if (!invitation) {
            return res.status(400).json({ message: 'Invalid or expired invitation' });
        }

        // Create user
        const user = await User.create({
            name,
            email: invitation.email,
            password,
            phone,
            role: 'agent',
            status: 'active'
        });

        // Mark invitation as used
        invitation.isUsed = true;
        await invitation.save();

        // Generate token
        const jwtToken = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'Agent registered successfully',
            token: jwtToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error('Register agent error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get Agent Dashboard Stats
exports.getAgentStats = async (req, res) => {
    try {
        const agentId = req.user._id;

        const totalOnboarded = await WorkSeeker.countDocuments({ onboardedBy: agentId });
        const pendingApproval = await WorkSeeker.countDocuments({ onboardedBy: agentId, status: 'pending' });
        const approved = await WorkSeeker.countDocuments({ onboardedBy: agentId, status: 'approved' });
        const rejected = await WorkSeeker.countDocuments({ onboardedBy: agentId, status: 'rejected' });

        // Recent onboardings
        const recentOnboardings = await WorkSeeker.find({ onboardedBy: agentId })
            .select('name email phone status createdAt services serviceNames')
            .sort({ createdAt: -1 })
            .limit(10);

        // Weekly stats (last 4 weeks)
        const fourWeeksAgo = new Date();
        fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);

        const weeklyData = await WorkSeeker.aggregate([
            { $match: { onboardedBy: agentId, createdAt: { $gte: fourWeeksAgo } } },
            {
                $group: {
                    _id: { $week: '$createdAt' },
                    count: { $sum: 1 },
                    approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            stats: {
                totalOnboarded,
                pendingApproval,
                approved,
                rejected
            },
            recentOnboardings,
            weeklyData
        });
    } catch (err) {
        console.error('Agent stats error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get all providers onboarded by agent with pagination and filters
exports.getMyProviders = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { status, search, page = 1, limit = 10 } = req.query;

        const query = { onboardedBy: agentId };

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

        const [providers, total] = await Promise.all([
            WorkSeeker.find(query)
                .select('-password')
                .populate('services', 'title')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            WorkSeeker.countDocuments(query)
        ]);

        res.json({
            providers,
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get my providers error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get single provider details (only if onboarded by this agent)
exports.getProviderDetails = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { id } = req.params;

        const provider = await WorkSeeker.findOne({ _id: id, onboardedBy: agentId })
            .select('-password')
            .populate('services', 'title category basePrice');

        if (!provider) {
            return res.status(404).json({ message: 'Provider not found or not authorized' });
        }

        res.json(provider);
    } catch (err) {
        console.error('Get provider details error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update agent profile
exports.updateProfile = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { name, phone, currentPassword, newPassword } = req.body;

        const agent = await User.findById(agentId);
        if (!agent) {
            return res.status(404).json({ message: 'Agent not found' });
        }

        // Update basic info
        if (name) agent.name = name;
        if (phone) agent.phone = phone;

        // Update password if provided
        if (currentPassword && newPassword) {
            const isMatch = await agent.comparePassword(currentPassword);
            if (!isMatch) {
                return res.status(400).json({ message: 'Current password is incorrect' });
            }
            agent.password = newPassword;
        }

        await agent.save();

        res.json({
            message: 'Profile updated successfully',
            user: {
                id: agent._id,
                name: agent.name,
                email: agent.email,
                phone: agent.phone,
                role: agent.role
            }
        });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get agent profile
exports.getProfile = async (req, res) => {
    try {
        const agent = await User.findById(req.user._id).select('-password');
        if (!agent) {
            return res.status(404).json({ message: 'Agent not found' });
        }
        res.json(agent);
    } catch (err) {
        console.error('Get profile error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// List Agents (Admin only)
exports.listAgents = async (req, res) => {
    try {
        // Exclude archived agents (they're preserved only for requirement references)
        const agents = await User.find({ role: 'agent', status: { $ne: 'archived' } })
            .select('-password')
            .sort({ createdAt: -1 });

        // Get stats for each agent
        const agentsWithStats = await Promise.all(agents.map(async (agent) => {
            const onboardedCount = await WorkSeeker.countDocuments({ onboardedBy: agent._id });
            return {
                ...agent.toObject(),
                onboardedCount
            };
        }));

        // Get pending invitations
        const pendingInvitations = await AgentInvitation.find({
            isUsed: false,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        res.json({
            agents: agentsWithStats,
            pendingInvitations
        });
    } catch (err) {
        console.error('List agents error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Remove/Deactivate Agent (Admin only) - Soft delete
exports.removeAgent = async (req, res) => {
    try {
        const { id } = req.params;

        const agent = await User.findOne({ _id: id, role: 'agent' });
        if (!agent) {
            return res.status(404).json({ message: 'Agent not found' });
        }

        // Soft delete - set status to inactive
        agent.status = 'inactive';
        await agent.save();

        // Optionally: Invalidate all tokens for this agent
        // You could add to TokenBlacklist or implement token versioning

        res.json({
            success: true,
            message: 'Agent removed successfully. Their submitted requirements are preserved.',
            agent: {
                id: agent._id,
                name: agent.name,
                email: agent.email,
                status: agent.status
            }
        });
    } catch (err) {
        console.error('Remove agent error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Restore Agent (Admin only) - Reactivate
exports.restoreAgent = async (req, res) => {
    try {
        const { id } = req.params;

        const agent = await User.findOne({ _id: id, role: 'agent' });
        if (!agent) {
            return res.status(404).json({ message: 'Agent not found' });
        }

        agent.status = 'active';
        await agent.save();

        res.json({
            success: true,
            message: 'Agent restored successfully',
            agent: {
                id: agent._id,
                name: agent.name,
                email: agent.email,
                status: agent.status
            }
        });
    } catch (err) {
        console.error('Restore agent error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get bookings for agent's providers (unassigned + assigned to their providers)
exports.getAgentBookings = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { status, page = 1, limit = 10 } = req.query;

        // Get all provider IDs under this agent
        const providers = await WorkSeeker.find({ onboardedBy: agentId, status: 'approved' }).select('_id');
        const providerIds = providers.map(p => p._id);

        // Build query: unassigned bookings OR assigned to agent's providers
        const query = {
            $or: [
                { assignedTo: { $exists: false } },
                { assignedTo: null },
                { assignedTo: { $in: providerIds } }
            ],
            status: { $nin: ['cancelled'] }
        };

        // Filter by status if provided
        if (status && status !== 'all') {
            if (status === 'unassigned') {
                query.$or = [{ assignedTo: { $exists: false } }, { assignedTo: null }];
                delete query.status;
                query.status = { $in: ['pending', 'confirmed'] };
            } else if (status === 'assigned') {
                query.$or = [{ assignedTo: { $in: providerIds } }];
                query.status = 'assigned';
            } else {
                query.status = status;
            }
        }

        const skip = (page - 1) * limit;

        const [bookings, total] = await Promise.all([
            Booking.find(query)
                .populate('user', 'name email phone')
                .populate('assignedTo', 'name phone email photo')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Booking.countDocuments(query)
        ]);

        // Get counts for different statuses
        const unassignedCount = await Booking.countDocuments({
            $or: [{ assignedTo: { $exists: false } }, { assignedTo: null }],
            status: { $in: ['pending', 'confirmed'] }
        });

        const assignedToMyProviders = await Booking.countDocuments({
            assignedTo: { $in: providerIds },
            status: { $nin: ['cancelled', 'completed'] }
        });

        const completedByMyProviders = await Booking.countDocuments({
            assignedTo: { $in: providerIds },
            status: 'completed'
        });

        res.json({
            bookings,
            stats: {
                unassigned: unassignedCount,
                assignedToMyProviders,
                completedByMyProviders
            },
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get agent bookings error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Assign booking to a provider
exports.assignBooking = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { bookingId } = req.params;
        const { providerId } = req.body;

        // Verify provider belongs to this agent
        const provider = await WorkSeeker.findOne({
            _id: providerId,
            onboardedBy: agentId,
            status: 'approved'
        });

        if (!provider) {
            return res.status(400).json({ message: 'Provider not found or not approved' });
        }

        // Get the booking
        const booking = await Booking.findById(bookingId).populate('user', 'name email');
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Check if already assigned
        if (booking.assignedTo && booking.status === 'in-progress') {
            return res.status(400).json({ message: 'Booking is already in progress' });
        }

        // Generate OTP for job start
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Assign the booking
        booking.assignedTo = providerId;
        booking.assignedBy = agentId;
        booking.assignedAt = new Date();
        booking.status = 'assigned';
        booking.startJobOtp = otp;

        await booking.save();

        // Send email notification to provider
        if (provider.email) {
            try {
                await sendBookingAssignedEmail(provider.email, {
                    providerName: provider.name,
                    bookingId: booking._id.toString(),
                    customerName: booking.user?.name || 'Customer',
                    scheduledDate: booking.scheduledDate,
                    scheduledTime: booking.scheduledTime,
                    address: booking.address,
                    services: booking.items.map(i => i.subServiceName).join(', ')
                });
            } catch (emailErr) {
                console.error('Failed to send assignment email:', emailErr);
            }
        }

        // Populate for response
        await booking.populate('assignedTo', 'name phone email photo');

        res.json({
            message: 'Booking assigned successfully',
            booking
        });
    } catch (err) {
        console.error('Assign booking error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Reassign booking to different provider
exports.reassignBooking = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { bookingId } = req.params;
        const { providerId, reason } = req.body;

        // Get agent's providers
        const providers = await WorkSeeker.find({ onboardedBy: agentId, status: 'approved' }).select('_id');
        const providerIds = providers.map(p => p._id.toString());

        // Verify new provider belongs to agent
        if (!providerIds.includes(providerId)) {
            return res.status(400).json({ message: 'Provider not authorized' });
        }

        // Get booking - must be assigned to one of agent's providers
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Can only reassign if not completed
        if (booking.status === 'completed') {
            return res.status(400).json({ message: 'Cannot reassign completed booking' });
        }

        // Check if current assignment is to agent's provider (or unassigned)
        if (booking.assignedTo && !providerIds.includes(booking.assignedTo.toString())) {
            return res.status(403).json({ message: 'Not authorized to reassign this booking' });
        }

        const newProvider = await WorkSeeker.findById(providerId);

        // Generate new OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        booking.assignedTo = providerId;
        booking.assignedBy = agentId;
        booking.assignedAt = new Date();
        booking.status = 'assigned';
        booking.startJobOtp = otp;
        if (reason) {
            booking.notes = (booking.notes ? booking.notes + '\n' : '') + `Reassigned: ${reason}`;
        }

        await booking.save();

        // Notify new provider
        if (newProvider?.email) {
            try {
                await sendBookingAssignedEmail(newProvider.email, {
                    providerName: newProvider.name,
                    bookingId: booking._id.toString(),
                    scheduledDate: booking.scheduledDate,
                    scheduledTime: booking.scheduledTime,
                    address: booking.address,
                    services: booking.items.map(i => i.subServiceName).join(', ')
                });
            } catch (emailErr) {
                console.error('Failed to send reassignment email:', emailErr);
            }
        }

        await booking.populate('assignedTo', 'name phone email photo');

        res.json({
            message: 'Booking reassigned successfully',
            booking
        });
    } catch (err) {
        console.error('Reassign booking error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get available providers for assignment (agent's approved providers)
exports.getAvailableProviders = async (req, res) => {
    try {
        const agentId = req.user._id;
        const { serviceId } = req.query;

        const query = {
            onboardedBy: agentId,
            status: 'approved'
        };

        // Filter by service if provided
        if (serviceId) {
            query.services = serviceId;
        }

        const providers = await WorkSeeker.find(query)
            .select('name phone email photo services averageRating totalReviews')
            .populate('services', 'title');

        // Get current workload for each provider
        const providersWithWorkload = await Promise.all(providers.map(async (provider) => {
            const activeBookings = await Booking.countDocuments({
                assignedTo: provider._id,
                status: { $in: ['assigned', 'in-progress'] }
            });
            const completedBookings = await Booking.countDocuments({
                assignedTo: provider._id,
                status: 'completed'
            });
            return {
                ...provider.toObject(),
                activeBookings,
                completedBookings
            };
        }));

        res.json(providersWithWorkload);
    } catch (err) {
        console.error('Get available providers error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
