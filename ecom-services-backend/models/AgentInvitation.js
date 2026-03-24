// models/AgentInvitation.js
const mongoose = require('mongoose');

const agentInvitationSchema = new mongoose.Schema({
    email: { type: String, required: true, lowercase: true },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    isUsed: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('AgentInvitation', agentInvitationSchema);
