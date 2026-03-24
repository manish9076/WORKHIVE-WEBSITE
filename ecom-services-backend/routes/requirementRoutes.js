// routes/requirementRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
    createRequirement,
    getAgentRequirements,
    updateRequirement,
    submitDraft,
    cancelRequirement,
    getRequirementById,
    getAllRequirements,
    reviewRequirement,
    assignWorkSeeker,
    getRequirementStats
} = require("../controllers/requirementController");

// Admin routes (must be before /:id to avoid being caught by the param route)
router.get("/", protect, authorize("admin"), getAllRequirements);
router.get("/admin/stats", protect, authorize("admin"), getRequirementStats);
router.patch("/:id/review", protect, authorize("admin"), reviewRequirement);
router.post("/:id/assign", protect, authorize("admin"), assignWorkSeeker);

// Agent routes
router.post("/", protect, authorize("agent"), createRequirement);
router.get("/my-requirements", protect, authorize("agent"), getAgentRequirements);
router.put("/:id", protect, authorize("agent"), updateRequirement);
router.patch("/:id/submit", protect, authorize("agent"), submitDraft);
router.patch("/:id/cancel", protect, authorize("agent"), cancelRequirement);

// Shared route (agent sees their own, admin sees all) - must be last
router.get("/:id", protect, authorize("agent", "admin"), getRequirementById);

module.exports = router;
