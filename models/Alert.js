const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Flood', 'Earthquake', 'Cyclone', 'Fire', 'Heatwave', 'Medical'],
      required: true
    },
    severity: { type: String, enum: ['Low', 'Moderate', 'High', 'Critical'], default: 'Moderate' },
    region: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Acknowledged', 'Resolved'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);
