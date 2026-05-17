const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    default: ''
  },
  // Array of important notices/announcements for this event
  notices: {
    type: [String],
    default: []
  },
  type: {
    type: String,
    required: [true, 'Event type is required'],
    enum: ["Seminar", "Workshop", "Hackathon", "Other"]
  },
  date: {
    type: Date,
    required: [true, 'Event date is required']
  },
  venue: {
    type: String,
    required: [true, 'Venue is required']
  },
  daysLeft: Number,
  status: {
    type: String,
    enum: ['Upcoming', 'Planned', 'Completed'],
    default: 'Upcoming'
  },
  viewCount: {
    type: Number,
    default: 0
  },
  score: {
    type: Number,
    default: 0
  },
  capacity: {
    type: Number,
    default: 100,
    min: [1, 'Capacity must be at least 1']
  },
  likesCount: {
    type: Number,
    default: 0
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Event must have an organizer']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes to improve query performance
eventSchema.index({ status: 1, type: 1, date: 1 });
eventSchema.index({ score: -1 });
eventSchema.index({ organizer: 1 });

module.exports = mongoose.model('Event', eventSchema);
