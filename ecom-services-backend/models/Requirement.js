// models/Requirement.js
const mongoose = require("mongoose");

const requirementSchema = new mongoose.Schema({
    // Company/Client Details
    companyName: {
        type: String,
        required: true,
        trim: true
    },
    contactPerson: {
        type: String,
        required: true,
        trim: true
    },
    contactPhone: {
        type: String,
        required: true
    },
    contactEmail: {
        type: String,
        trim: true,
        lowercase: true
    },

    // Requirement Details
    serviceCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category"
    },
    serviceType: {
        type: String,
        required: true,
        trim: true  // e.g., "Driver", "Maid", "Cook", "Security Guard"
    },
    numberOfWorkers: {
        type: Number,
        required: true,
        min: 1
    },
    experienceRequired: {
        type: String,
        trim: true  // e.g., "2+ years", "Fresher", "5+ years"
    },
    gender: {
        type: String,
        enum: ["male", "female", "any"],
        default: "any"
    },
    ageRange: {
        min: { type: Number },
        max: { type: Number }
    },

    // Work Details
    workType: {
        type: String,
        enum: ["full-time", "part-time", "contract", "temporary"],
        default: "full-time"
    },
    workingHoursPerDay: {
        type: Number,
        min: 1,
        max: 12
    },
    workingDays: {
        type: String,  // e.g., "Monday to Saturday", "All days"
        trim: true
    },
    shiftTiming: {
        type: String,  // e.g., "9 AM - 6 PM", "Night shift"
        trim: true
    },

    // Compensation
    salaryOffered: {
        type: Number,
        required: true
    },
    salaryType: {
        type: String,
        enum: ["monthly", "daily", "hourly", "weekly"],
        default: "monthly"
    },
    additionalBenefits: {
        type: String,  // e.g., "Food, Transport, Accommodation"
        trim: true
    },

    // Location
    workLocation: {
        address: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String },
        pincode: { type: String }
    },

    // Additional Info
    description: {
        type: String,
        trim: true
    },
    specialRequirements: {
        type: String,  // e.g., "Must have driving license", "Should know cooking"
        trim: true
    },
    startDate: {
        type: Date
    },
    duration: {
        type: String,  // e.g., "6 months", "1 year", "Permanent"
        trim: true
    },
    urgency: {
        type: String,
        enum: ["low", "medium", "high", "urgent"],
        default: "medium"
    },

    // Status & Workflow
    status: {
        type: String,
        enum: ["draft", "pending", "under-review", "approved", "rejected", "fulfilled", "cancelled"],
        default: "pending"
    },

    // Agent who submitted
    submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Admin review
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    reviewedAt: {
        type: Date
    },
    adminNotes: {
        type: String
    },
    rejectionReason: {
        type: String
    },

    // Fulfillment tracking
    assignedWorkers: [{
        workSeeker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "WorkSeeker"
        },
        assignedAt: { type: Date, default: Date.now },
        status: {
            type: String,
            enum: ["assigned", "accepted", "rejected", "completed"],
            default: "assigned"
        }
    }],
    fulfilledCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Index for efficient queries
requirementSchema.index({ status: 1, createdAt: -1 });
requirementSchema.index({ submittedBy: 1, status: 1 });
requirementSchema.index({ "workLocation.city": 1, serviceType: 1 });

module.exports = mongoose.model("Requirement", requirementSchema);
