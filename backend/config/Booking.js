const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  designation: { type: String, required: true, trim: true },
  phone:       { type: String, required: true, trim: true },
  org:         { type: String, required: true, trim: true },
  email:       { type: String, required: true, trim: true, lowercase: true },
  date:        { type: String, required: true },   // YYYY-MM-DD
  start:       { type: String, required: true },   // HH:MM
  end:         { type: String, required: true },   // HH:MM
  purpose:     { type: String, default: '' },
  status:      { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  calendarEventId: { type: String, default: null },  // Google Calendar event ID
}, { timestamps: true });

// Index for fast conflict checking
bookingSchema.index({ date: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
