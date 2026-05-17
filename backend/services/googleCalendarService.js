/**
 * googleCalendarService.js
 * 
 * Handles interaction with the Google Calendar API using stored user tokens.
 */

const { google } = require('googleapis');
const { getClientForUser } = require('../config/googleAuth');

class GoogleCalendarService {
  /**
   * Adds a CampusSync event to the user's Google Calendar.
   * 
   * @param {Object} user  - User model instance with tokens
   * @param {Object} event - Event model instance
   */
  async addEventToGoogleCalendar(user, event) {
    const auth = await getClientForUser(user);
    const calendar = google.calendar({ version: 'v3', auth });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const registrationLink = `${clientUrl}/events/${event._id}`;

    const calendarEvent = {
      summary: event.title,
      description: `${event.description || ''}\n\nRegister/Manage: ${registrationLink}`,
      location: event.venue || 'TBA',
      start: {
        dateTime: event.date.toISOString(),
        timeZone: 'Asia/Kolkata',
      },
      // Assume 1 hour duration if not specified
      end: {
        dateTime: new Date(event.date.getTime() + 60 * 60 * 1000).toISOString(),
        timeZone: 'Asia/Kolkata',
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 30 },
          { method: 'popup', minutes: 10 }
        ]
      }
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: calendarEvent
    });

    return response.data;
  }
}

module.exports = new GoogleCalendarService();
