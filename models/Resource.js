const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Water', 'Medical', 'Shelter', 'Power', 'Food', 'Rescue Gear'],
      default: 'Medical'
    },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'units' },
    location: { type: String, default: 'Main Depot' },
    status: { type: String, enum: ['Available', 'Low Stock', 'Depleted'], default: 'Available' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
