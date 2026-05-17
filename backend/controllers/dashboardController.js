const { Parser } = require('json2csv');
const dashboardService = require('../services/dashboardService');
const Event = require('../models/Event');

class DashboardController {
  /**
   * GET /api/events/:id/dashboard
   * Retrieves dashboard statistics for a specific event.
   * Access: Only the event organizer.
   */
  async getDashboardStats(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      // 1. Fetch event and check if it exists
      const event = await Event.findById(id);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      // 2. Authorization check: Only organizer can access dashboard
      const organizerId = event.organizer?.toString();
      if (organizerId !== userId) {
        return res.status(403).json({ message: 'Access denied. Only the organizer can view the dashboard.' });
      }

      // 3. Fetch stats from service
      const stats = await dashboardService.getEventStats(id);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/events/:id/export
   * Exports event participants as a CSV file.
   * Access: Only the event organizer.
   */
  async exportEventParticipants(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      // 1. Fetch event and check if it exists
      const event = await Event.findById(id);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      // 2. Authorization check: Only organizer can export
      const organizerId = event.organizer?.toString();
      if (organizerId !== userId) {
        return res.status(403).json({ message: 'Access denied. Only the organizer can export participants.' });
      }

      // 3. Fetch data from service
      const data = await dashboardService.getRegistrationDataForExport(id);

      // 4. Convert to CSV using json2csv
      const fields = [
        { label: 'Name', value: 'name' },
        { label: 'Email', value: 'email' },
        { label: 'Registration Date', value: 'registrationDate' }
      ];
      const json2csvParser = new Parser({ fields });
      const csv = json2csvParser.parse(data);

      // 5. Set headers and send response
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=participants-${id}.csv`);
      return res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DashboardController();
