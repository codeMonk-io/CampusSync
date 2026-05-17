/**
 * Registration.js (Model)
 * 
 * Represents a user's registration for an event.
 * 
 * Key fields for the reminder system:
 *   - reminderOffset: Hours before the event to send the reminder (default 24)
 *   - reminderAt: Pre-computed timestamp for when the reminder should fire
 *   - reminderSent: Flag to prevent duplicate emails
 * 
 * Key fields for Google Calendar integration:
 *   - googleCalendarEventId: Stores the Google Calendar event ID so
 *     we can clean it up if the user unregisters
 * 
 * Indexes:
 *   - { eventId, userId } unique — prevents duplicate registrations
 *   - { reminderAt, reminderSent } compound — optimizes the cron job query
 *     that finds due, unsent reminders every minute
 */

const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // ─── Reminder System Fields ───────────────────────────────
  // How many hours before the event the user wants to be reminded
  reminderOffset: {
    type: Number,
    default: 24
  },
  // Pre-computed: event.date - (reminderOffset hours)
  // The cron job queries this field every minute
  reminderAt: {
    type: Date
  },
  // Flipped to true after the reminder email is sent
  reminderSent: {
    type: Boolean,
    default: false
  },

  // ─── Google Calendar Integration ──────────────────────────
  // Stores the Google Calendar event ID for cleanup on unregister
  googleCalendarEventId: {
    type: String,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Prevent duplicate registrations for the same user + event
registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });

// Optimize the cron job query: "find all where reminderAt <= now AND reminderSent == false"
// This compound index allows MongoDB to efficiently satisfy both conditions
// without scanning the entire collection.
registrationSchema.index({ reminderSent: 1, reminderAt: 1 });

module.exports = mongoose.model('Registration', registrationSchema);