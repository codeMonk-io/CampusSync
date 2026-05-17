/**
 * registrationService.js
 * 
 * Business logic for event registration, unregistration, and related queries.
 * 
 * Pattern: Service class — encapsulates all registration-related DB operations.
 * Controllers call these methods; they never touch Mongoose directly.
 * 
 * Reminder integration:
 *   When a user registers, this service computes `reminderAt` by parsing
 *   the user-supplied offset (e.g. '1d', '3h', '30m') and subtracting
 *   it from the event's date. The cron job picks it up from there.
 */

const Registration = require('../models/Registration');
const Event = require('../models/Event');
const parseOffset = require('../utils/parseOffset');

class RegistrationService {
  /**
   * Recalculates the trending score for an event.
   * Called after registration/unregistration to keep scores fresh.
   * 
   * Formula: 2×registrations + views - 0.3×hoursSinceCreation
   * This naturally decays older events while boosting popular ones.
   */
  async updateEventScore(eventId) {
    try {
      const event = await Event.findById(eventId);
      if (!event) return;

      const registrationCount = await Registration.countDocuments({ eventId });
      const hoursSincePosted = (Date.now() - new Date(event.createdAt).getTime()) / 3600000;

      const score = (2 * registrationCount) + (event.viewCount || 0) - (hoursSincePosted * 0.3);

      event.score = Math.round(score * 100) / 100;
      await event.save();
    } catch (err) {
      console.error('Error updating event score:', err);
    }
  }

  /**
   * Registers a user for an event and computes the reminder time.
   * 
   * @param {string} eventId - MongoDB ObjectId of the event
   * @param {Object} user - Authenticated user object (from JWT middleware)
   * @param {string|number} reminderOffset - When to remind: '1d', '3h', '30m', or hours as number
   * @returns {Promise<Object>} The created registration document
   * @throws {Error} 400 if already registered, 404 if event not found
   */
  async registerUser(eventId, user, reminderOffset = '24h') {
    // Idempotency check — prevent duplicate registrations
    const existing = await Registration.findOne({ eventId, userId: user.id });
    if (existing) {
      const err = new Error('Already registered');
      err.statusCode = 400;
      throw err;
    }

    const event = await Event.findById(eventId);
    if (!event) {
      const err = new Error('Event not found');
      err.statusCode = 404;
      throw err;
    }

    // ── Compute reminderAt ──────────────────────────────────
    // Parse the user's offset preference into milliseconds,
    // then subtract from the event date to get the reminder time.
    //
    // Example: event on May 10 09:00, offset '1d'
    //   → reminderAt = May 9 09:00
    const offsetMs = parseOffset(reminderOffset);
    const reminderAt = new Date(new Date(event.date).getTime() - offsetMs);

    // Store the offset in hours for display purposes
    const offsetHours = offsetMs / (60 * 60 * 1000);

    const registration = new Registration({
      eventId,
      userId: user.id,
      reminderOffset: offsetHours,
      reminderAt
    });

    await registration.save();
    await this.updateEventScore(eventId);

    return registration;
  }

  /**
   * Returns registration count and whether the given user is registered.
   */
  async getRegistrationDetails(eventId, userId) {
    const count = await Registration.countDocuments({ eventId });
    const registration = await Registration.findOne({ eventId, userId });
    return { count, isRegistered: !!registration };
  }

  /**
   * Unregisters a user from an event.
   */
  async unregisterUser(eventId, userId) {
    const deleted = await Registration.findOneAndDelete({ eventId, userId });
    if (!deleted) {
      const err = new Error('Not registered');
      err.statusCode = 400;
      throw err;
    }

    await this.updateEventScore(eventId);

    // Return the deleted doc so the controller can clean up Google Calendar
    return deleted;
  }

  /**
   * Returns the total registration count for an event.
   */
  async getRegistrationCount(eventId) {
    return await Registration.countDocuments({ eventId });
  }

  /**
   * Returns all registrations for a user, with event details populated.
   */
  async getRegistrationsByUser(userId) {
    const registrations = await Registration.find({ userId }).populate('eventId');
    return registrations.map(r => {
      const regObj = r.toObject();
      return {
        ...regObj,
        event: regObj.eventId
      };
    });
  }
}

module.exports = new RegistrationService();
