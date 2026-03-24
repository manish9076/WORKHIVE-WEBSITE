// controllers/requirementController.js
const Requirement = require("../models/Requirement");
const User = require("../models/User");
const WorkSeeker = require("../models/WorkSeeker");
const { sendEmail } = require("../services/emailService");

// Agent: Create new requirement
exports.createRequirement = async (req, res) => {
    try {
        const agentId = req.user.id;

        // Verify user is an agent
        const user = await User.findById(agentId);
        if (!user || user.role !== "agent") {
            return res.status(403).json({ message: "Only agents can submit requirements" });
        }

        const requirement = new Requirement({
            ...req.body,
            submittedBy: agentId,
            status: req.body.status === "draft" ? "draft" : "pending"
        });

        await requirement.save();
        await requirement.populate("submittedBy", "name email");

        res.status(201).json({
            success: true,
            message: requirement.status === "draft"
                ? "Requirement saved as draft"
                : "Requirement submitted for review",
            requirement
        });
    } catch (err) {
        console.error("Create requirement error:", err);
        res.status(500).json({ message: err.message || "Failed to create requirement" });
    }
};

// Agent: Get their own requirements
exports.getAgentRequirements = async (req, res) => {
    try {
        const agentId = req.user.id;
        const { status, page = 1, limit = 10 } = req.query;

        const query = { submittedBy: agentId };
        if (status && status !== "all") {
            query.status = status;
        }

        const skip = (page - 1) * limit;

        const [requirements, total] = await Promise.all([
            Requirement.find(query)
                .populate("serviceCategory", "name")
                .populate("reviewedBy", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Requirement.countDocuments(query)
        ]);

        // Get stats
        const stats = await Requirement.aggregate([
            { $match: { submittedBy: req.user._id } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        const statusCounts = {
            draft: 0,
            pending: 0,
            "under-review": 0,
            approved: 0,
            rejected: 0,
            fulfilled: 0,
            cancelled: 0
        };
        stats.forEach(s => { statusCounts[s._id] = s.count; });

        res.json({
            requirements,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / limit),
                count: total
            },
            stats: statusCounts
        });
    } catch (err) {
        console.error("Get agent requirements error:", err);
        res.status(500).json({ message: "Failed to fetch requirements" });
    }
};

// Agent: Update their requirement (only draft or rejected can be edited)
exports.updateRequirement = async (req, res) => {
    try {
        const { id } = req.params;
        const agentId = req.user.id;

        const requirement = await Requirement.findOne({ _id: id, submittedBy: agentId });

        if (!requirement) {
            return res.status(404).json({ message: "Requirement not found" });
        }

        if (!["draft", "rejected"].includes(requirement.status)) {
            return res.status(400).json({
                message: "Only draft or rejected requirements can be edited"
            });
        }

        // Update fields
        Object.keys(req.body).forEach(key => {
            if (key !== "submittedBy" && key !== "reviewedBy" && key !== "status") {
                requirement[key] = req.body[key];
            }
        });

        // If resubmitting a rejected requirement
        if (req.body.resubmit && requirement.status === "rejected") {
            requirement.status = "pending";
            requirement.rejectionReason = null;
            requirement.reviewedBy = null;
            requirement.reviewedAt = null;
            requirement.adminNotes = null;
        }

        await requirement.save();

        res.json({
            success: true,
            message: "Requirement updated successfully",
            requirement
        });
    } catch (err) {
        console.error("Update requirement error:", err);
        res.status(500).json({ message: "Failed to update requirement" });
    }
};

// Agent: Submit draft requirement
exports.submitDraft = async (req, res) => {
    try {
        const { id } = req.params;
        const agentId = req.user.id;

        const requirement = await Requirement.findOne({
            _id: id,
            submittedBy: agentId,
            status: "draft"
        });

        if (!requirement) {
            return res.status(404).json({ message: "Draft requirement not found" });
        }

        requirement.status = "pending";
        await requirement.save();

        res.json({
            success: true,
            message: "Requirement submitted for review",
            requirement
        });
    } catch (err) {
        console.error("Submit draft error:", err);
        res.status(500).json({ message: "Failed to submit requirement" });
    }
};

// Agent: Cancel requirement
exports.cancelRequirement = async (req, res) => {
    try {
        const { id } = req.params;
        const agentId = req.user.id;

        const requirement = await Requirement.findOne({ _id: id, submittedBy: agentId });

        if (!requirement) {
            return res.status(404).json({ message: "Requirement not found" });
        }

        if (["fulfilled", "cancelled"].includes(requirement.status)) {
            return res.status(400).json({ message: "Cannot cancel this requirement" });
        }

        requirement.status = "cancelled";
        await requirement.save();

        res.json({
            success: true,
            message: "Requirement cancelled",
            requirement
        });
    } catch (err) {
        console.error("Cancel requirement error:", err);
        res.status(500).json({ message: "Failed to cancel requirement" });
    }
};

// Agent: Get single requirement details
exports.getRequirementById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        let query = { _id: id };

        // Agents can only see their own requirements
        if (userRole === "agent") {
            query.submittedBy = userId;
        }

        const requirement = await Requirement.findOne(query)
            .populate("submittedBy", "name email phone")
            .populate("serviceCategory", "name icon")
            .populate("reviewedBy", "name email")
            .populate("assignedWorkers.workSeeker", "fullName phone email");

        if (!requirement) {
            return res.status(404).json({ message: "Requirement not found" });
        }

        res.json({ requirement });
    } catch (err) {
        console.error("Get requirement error:", err);
        res.status(500).json({ message: "Failed to fetch requirement" });
    }
};

// ==================== ADMIN FUNCTIONS ====================

// Admin: Get all requirements
exports.getAllRequirements = async (req, res) => {
    try {
        const { status, urgency, city, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status && status !== "all") query.status = status;
        if (urgency && urgency !== "all") query.urgency = urgency;
        if (city) query["workLocation.city"] = new RegExp(city, "i");

        const skip = (page - 1) * limit;

        const [requirements, total] = await Promise.all([
            Requirement.find(query)
                .populate("submittedBy", "name email phone")
                .populate("serviceCategory", "name")
                .sort({
                    urgency: -1,  // urgent first
                    createdAt: -1
                })
                .skip(skip)
                .limit(parseInt(limit)),
            Requirement.countDocuments(query)
        ]);

        // Get overall stats
        const stats = await Requirement.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        const statusCounts = {
            pending: 0,
            "under-review": 0,
            approved: 0,
            rejected: 0,
            fulfilled: 0,
            cancelled: 0
        };
        stats.forEach(s => { statusCounts[s._id] = s.count; });

        res.json({
            requirements,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / limit),
                count: total
            },
            stats: statusCounts
        });
    } catch (err) {
        console.error("Get all requirements error:", err);
        res.status(500).json({ message: "Failed to fetch requirements" });
    }
};

// Admin: Review requirement (approve/reject)
exports.reviewRequirement = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, adminNotes, rejectionReason } = req.body;
        const adminId = req.user.id;

        if (!["approve", "reject", "review"].includes(action)) {
            return res.status(400).json({ message: "Invalid action" });
        }

        const requirement = await Requirement.findById(id)
            .populate("submittedBy", "name email");

        if (!requirement) {
            return res.status(404).json({ message: "Requirement not found" });
        }

        if (!["pending", "under-review"].includes(requirement.status)) {
            return res.status(400).json({
                message: "Only pending or under-review requirements can be reviewed"
            });
        }

        // Update status based on action
        if (action === "review") {
            requirement.status = "under-review";
        } else if (action === "approve") {
            requirement.status = "approved";
        } else if (action === "reject") {
            if (!rejectionReason) {
                return res.status(400).json({ message: "Rejection reason is required" });
            }
            requirement.status = "rejected";
            requirement.rejectionReason = rejectionReason;
        }

        requirement.reviewedBy = adminId;
        requirement.reviewedAt = new Date();
        if (adminNotes) requirement.adminNotes = adminNotes;

        await requirement.save();

        // Send email notification to agent
        if (requirement.submittedBy?.email) {
            const statusText = action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Under Review";
            try {
                const emailHtml = `
                    <h2>Requirement Update</h2>
                    <p>Your requirement for <strong>${requirement.companyName}</strong> has been <strong>${statusText}</strong>.</p>
                    <p><strong>Service Type:</strong> ${requirement.serviceType}</p>
                    <p><strong>Workers Needed:</strong> ${requirement.numberOfWorkers}</p>
                    ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ""}
                    ${adminNotes ? `<p><strong>Admin Notes:</strong> ${adminNotes}</p>` : ""}
                    <p>Login to your dashboard for more details.</p>
                `;
                await sendEmail(
                    requirement.submittedBy.email,
                    `Requirement ${statusText} - ${requirement.companyName}`,
                    emailHtml
                );
            } catch (emailErr) {
                console.error("Failed to send notification email:", emailErr);
            }
        }

        res.json({
            success: true,
            message: `Requirement ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "marked under review"}`,
            requirement
        });
    } catch (err) {
        console.error("Review requirement error:", err);
        res.status(500).json({ message: "Failed to review requirement" });
    }
};

// Admin: Assign work seeker to requirement
exports.assignWorkSeeker = async (req, res) => {
    try {
        const { id } = req.params;
        const { workSeekerId } = req.body;

        const requirement = await Requirement.findById(id);
        if (!requirement) {
            return res.status(404).json({ message: "Requirement not found" });
        }

        if (requirement.status !== "approved") {
            return res.status(400).json({ message: "Only approved requirements can have workers assigned" });
        }

        const workSeeker = await WorkSeeker.findById(workSeekerId);
        if (!workSeeker) {
            return res.status(404).json({ message: "Work seeker not found" });
        }

        // Check if already assigned
        const alreadyAssigned = requirement.assignedWorkers.some(
            w => w.workSeeker.toString() === workSeekerId
        );
        if (alreadyAssigned) {
            return res.status(400).json({ message: "Worker already assigned to this requirement" });
        }

        requirement.assignedWorkers.push({
            workSeeker: workSeekerId,
            status: "assigned"
        });

        // Check if fully fulfilled
        if (requirement.assignedWorkers.length >= requirement.numberOfWorkers) {
            requirement.status = "fulfilled";
            requirement.fulfilledCount = requirement.assignedWorkers.length;
        }

        await requirement.save();

        res.json({
            success: true,
            message: "Work seeker assigned successfully",
            requirement
        });
    } catch (err) {
        console.error("Assign work seeker error:", err);
        res.status(500).json({ message: "Failed to assign work seeker" });
    }
};

// Admin: Get requirement stats
exports.getRequirementStats = async (req, res) => {
    try {
        const stats = await Requirement.aggregate([
            {
                $facet: {
                    byStatus: [
                        { $group: { _id: "$status", count: { $sum: 1 } } }
                    ],
                    byUrgency: [
                        { $group: { _id: "$urgency", count: { $sum: 1 } } }
                    ],
                    byCity: [
                        { $group: { _id: "$workLocation.city", count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                        { $limit: 10 }
                    ],
                    byServiceType: [
                        { $group: { _id: "$serviceType", count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                        { $limit: 10 }
                    ],
                    totalWorkers: [
                        { $group: { _id: null, total: { $sum: "$numberOfWorkers" } } }
                    ],
                    thisMonth: [
                        {
                            $match: {
                                createdAt: {
                                    $gte: new Date(new Date().setDate(1))
                                }
                            }
                        },
                        { $count: "count" }
                    ]
                }
            }
        ]);

        res.json(stats[0]);
    } catch (err) {
        console.error("Get stats error:", err);
        res.status(500).json({ message: "Failed to fetch stats" });
    }
};
