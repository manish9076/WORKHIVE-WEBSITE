// models/TokenBlacklist.js
const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('TokenBlacklist', tokenSchema);
