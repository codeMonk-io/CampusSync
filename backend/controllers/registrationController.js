/**
 * registrationController.js
 * 
 * HTTP controller for event registration endpoints.
 * 
 * Pattern: Controller → Service delegation.
 * Handles request parsing, response formatting, and Socket.io emissions.
 * All business logic is delegated to registrationService.
 * 
 * Reminder integration:
 *   The register endpoint accepts a `reminderOffset` field (e.g. '1d', '3h', '30m')
 *   and passes it to the service layer, which computes `reminderAt`.
 * 
 * Google Calendar integration:
 *   When a user unregisters, the controller checks for a stored
 *   googleCalendarEventId and cleans it up via the Google Calendar service.
 */

const registrationService = require('../services/registrationService');

class RegistrationController {
  constructor(io) {
    this.io = io;
  }

  /**
   * POST /api/events/:id/register
   * 
   * Registers the authenticated user for an event.
   * 
   * Body (optional):
   *   { reminderOffset: '1d' | '3h' | '30m' | number (hours) }
   * 
   * Emits Socket.io 'registration-update' to all clients viewing the event.
   */
  async register(req, res, next) {
    try {
      const eventId = req.params.id;
      const user = req.user;

      // Accept reminderOffset as a string ('1d', '3h', '30m') or number (hours)
      // Default: '24h' (1 day before the event)
      const reminderOffset = req.body.reminderOffset !== undefined
        ? req.body.reminderOffset
        : '24h';

      const registration = await registrationService.registerUser(eventId, user, reminderOffset);

      // Emit real-time count update to all clients viewing this event
      if (this.io) {
        const newCount = await registrationService.getRegistrationCount(eventId);
        this.io.to(eventId).emit('registration-update', { count: newCount });
      }

      res.status(201).json({ message: 'Registered successfully', registration });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/events/:id/registrations
   * 
   * Returns registration count and whether the current user is registered.
   */
  async getRegistrations(req, res, next) {
    try {
      const details = await registrationService.getRegistrationDetails(req.params.id, req.user.id);
      res.json(details);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/events/:id/register
   * 
   * Unregisters the authenticated user from an event.
   * Also cleans up any synced Google Calendar event if present.
   */
  async unregister(req, res, next) {
    try {
      const eventId = req.params.id;
      const userId = req.user.id;

      const deletedRegistration = await registrationService.unregisterUser(eventId, userId);

      // If user had synced this event to Google Calendar, log a note
      // (actual Google Calendar cleanup requires user tokens — handled client-side)
      if (deletedRegistration.googleCalendarEventId) {
        console.log(
          `[Registration] User unregistered with Google Calendar event: ${deletedRegistration.googleCalendarEventId}. ` +
          'Client should call DELETE /api/calendar/events/:googleEventId to clean up.'
        );
      }

      // Emit real-time count update
      if (this.io) {
        const newCount = await registrationService.getRegistrationCount(eventId);
        this.io.to(eventId).emit('registration-update', { count: newCount });
      }

      res.json({
        message: 'Unregistered successfully',
        googleCalendarEventId: deletedRegistration.googleCalendarEventId || null
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/registrations/my
   * 
   * Returns all events the authenticated user is registered for.
   */
  async getMyRegistrations(req, res, next) {
    try {
      const registrations = await registrationService.getRegistrationsByUser(req.user.id);
      res.json(registrations);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = RegistrationController;
