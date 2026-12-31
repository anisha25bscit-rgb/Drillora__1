const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Flood', 'Fire', 'Earthquake', 'Power Outage', 'Road Block', 'Medical'],
      required: true
    },
    severity: { type: String, enum: ['Low', 'Moderate', 'High', 'Critical'], default: 'Moderate' },
    location: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['Open', 'Dispatched', 'Resolved'], default: 'Open' },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reporterName: { type: String, default: 'Community Member' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);
