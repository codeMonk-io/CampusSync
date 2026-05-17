const { getAuthUrl, getOAuth2Client } = require('../config/googleAuth');
const googleCalendarService = require('../services/googleCalendarService');
const { encrypt } = require('../utils/cryptoUtils');
const User = require('../models/User');
const Event = require('../models/Event');
const jwt = require('jsonwebtoken');

class CalendarController {
  /**
   * GET /api/calendar/auth
   * Redirects to Google consent screen
   */
  async redirectToGoogle(req, res, next) {
    try {
      // In a real app, you'd pass the userId in the 'state' parameter 
      // to reconnect the user session after the redirect.
      const state = jwt.sign({ userId: req.user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
      const url = getAuthUrl() + `&state=${state}`;
      res.redirect(url);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/calendar/callback
   * Exchanges code for tokens and stores them encrypted in the DB
   */
  async handleCallback(req, res, next) {
    try {
      const { code, state } = req.query;
      if (!code) throw new Error('No code provided');

      // Decode state to get the userId
      const decoded = jwt.verify(state, process.env.JWT_SECRET);
      const userId = decoded.userId;

      const client = getOAuth2Client();
      const { tokens } = await client.getToken(code);

      // Encrypt and save tokens to User
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found');

      user.googleAccessToken = encrypt(tokens.access_token);
      if (tokens.refresh_token) {
        user.googleRefreshToken = encrypt(tokens.refresh_token);
      }
      
      await user.save();

      // Redirect back to frontend dashboard
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(`${clientUrl}/dashboard?google=connected`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/calendar/add
   * Adds an event to the authenticated user's Google Calendar
   */
  async addEvent(req, res, next) {
    try {
      const { eventId } = req.body;
      const user = await User.findById(req.user.id).select('+googleAccessToken +googleRefreshToken');
      
      if (!user || !user.googleAccessToken) {
        return res.status(401).json({ message: 'Google Calendar not connected' });
      }

      const event = await Event.findById(eventId);
      if (!event) return res.status(404).json({ message: 'Event not found' });

      const gEvent = await googleCalendarService.addEventToGoogleCalendar(user, event);
      
      res.json({
        message: 'Event added to Google Calendar',
        link: gEvent.htmlLink
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CalendarController();
