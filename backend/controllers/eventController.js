const eventService = require('../services/eventService');

class EventController {
  async getEvents(req, res, next) {
    try {
      const { sort, status, type } = req.query;
      const events = await eventService.getEvents(status, sort, type);
      res.json(events);
    } catch (error) {
      next(error);
    }
  }

  async getTrending(req, res, next) {
    try {
      const events = await eventService.getTrendingEvents(5);
      res.json(events);
    } catch (error) {
      next(error);
    }
  }

  async getRecommended(req, res, next) {
    try {
      const events = await eventService.getRecommendedEvents(req.user.id, 5);
      res.json(events);
    } catch (error) {
      next(error);
    }
  }

  async createEvent(req, res, next) {
    try {
      const savedEvent = await eventService.createEvent(req.body, req.user.id);
      res.status(201).json(savedEvent);
    } catch (error) {
      next(error);
    }
  }

  async getEventById(req, res, next) {
    try {
      const event = await eventService.getEventById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });
      res.json(event);
    } catch (error) {
      next(error);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const updatedEvent = await eventService.updateEvent(req.params.id, req.body, req.user.id);
      res.json(updatedEvent);
    } catch (error) {
      next(error);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      await eventService.deleteEvent(req.params.id, req.user.id);
      res.json({ message: 'Event deleted' });
    } catch (error) {
      next(error);
    }
  }

  // ============ Event Details & Notices Endpoints ============

  /**
   * PATCH /events/:id — Update event description.
   * Only the organizer (event.organizer === req.user.id) may call this.
   */
  async patchDescription(req, res, next) {
    try {
      const event = await eventService.getEventById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });

      // Role-based check: only the event organizer may edit
      const organizerId = event.organizer?._id?.toString() || event.organizer?.toString();
      if (organizerId !== req.user.id) {
        return res.status(403).json({ message: 'Only the organizer can edit this event' });
      }

      const { description } = req.body;
      if (typeof description !== 'string') {
        return res.status(400).json({ message: 'description is required and must be a string' });
      }

      const updated = await eventService.updateDescription(req.params.id, description);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /events/:id/notices — Add a notice to the event.
   * Only the organizer may call this.
   */
  async addNotice(req, res, next) {
    try {
      const event = await eventService.getEventById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });

      const organizerId = event.organizer?._id?.toString() || event.organizer?.toString();
      if (organizerId !== req.user.id) {
        return res.status(403).json({ message: 'Only the organizer can add notices' });
      }

      const { notice } = req.body;
      if (!notice || typeof notice !== 'string' || !notice.trim()) {
        return res.status(400).json({ message: 'notice is required and must be a non-empty string' });
      }

      const updated = await eventService.addNotice(req.params.id, notice.trim());
      res.status(201).json(updated);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /events/:id/notices/:index — Remove a notice by array index.
   * Only the organizer may call this.
   */
  async deleteNotice(req, res, next) {
    try {
      const event = await eventService.getEventById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });

      const organizerId = event.organizer?._id?.toString() || event.organizer?.toString();
      if (organizerId !== req.user.id) {
        return res.status(403).json({ message: 'Only the organizer can delete notices' });
      }

      const index = parseInt(req.params.index, 10);
      if (isNaN(index)) {
        return res.status(400).json({ message: 'Invalid notice index' });
      }

      const updated = await eventService.removeNotice(req.params.id, index);
      if (!updated) return res.status(404).json({ message: 'Event not found' });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new EventController();
