const mongoose = require('mongoose');

const drillSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Evacuation', 'Fire Safety', 'First Aid', 'Earthquake', 'Flood Rescue'],
      default: 'Evacuation'
    },
    scheduledDate: { type: Date, required: true },
    location: { type: String, required: true, trim: true },
    participants: { type: Number, default: 25 },
    status: { type: String, enum: ['Scheduled', 'In Progress', 'Completed'], default: 'Scheduled' },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Drill', drillSchema);
