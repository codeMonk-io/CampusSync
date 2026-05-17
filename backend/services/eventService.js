const Event = require('../models/Event');
const Registration = require('../models/Registration');

class EventService {
  async getEvents(status, sort, type) {
    let query = {};
    if (status) {
      query.status = status;
    }
    if (type) {
      query.type = type;
    }
    
    let sortOption = {};
    if (sort === "nearest") {
      sortOption.date = 1;
    } else if (sort === "latest") {
      sortOption.date = -1;
    } else if (sort === 'trending') {
      sortOption.score = -1;
    } else if (sort === 'participants') {
      // Will be handled via aggregation below
    } else {
      sortOption.date = 1; // Default: nearest first
    }
    
    // Use aggregation to include participant count
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: "registrations",
          localField: "_id",
          foreignField: "eventId",
          as: "registrations"
        }
      },
      {
        $addFields: {
          participantCount: { $size: "$registrations" }
        }
      },
      { $project: { registrations: 0 } }
    ];

    if (sort === 'participants') {
      pipeline.push({ $sort: { participantCount: -1 } });
    } else if (Object.keys(sortOption).length > 0) {
      pipeline.push({ $sort: sortOption });
    }

    return await Event.aggregate(pipeline);
  }

  async createEvent(eventData, organizerId) {
    const newEvent = new Event({
      ...eventData,
      organizer: organizerId
    });
    return await newEvent.save();
  }

  async getEventById(id) {
    const event = await Event.findByIdAndUpdate(
      id,
      { $inc: { viewCount: 1 } },
      { returnDocument: 'after' }
    ).populate('organizer', 'name email'); // Populate organizer name & email for the modal

    // Recalculate score on view
    if (event) {
      await this.updateEventScore(event._id);
    }

    // Get participant count
    const participantCount = await Registration.countDocuments({ eventId: id });

    return event ? { ...event.toObject(), participantCount } : null;
  }

  async updateEvent(id, updateData, userId) {
    const event = await Event.findById(id);
    if (!event) {
        const err = new Error('Event not found');
        err.statusCode = 404;
        throw err;
    }
    const organizerId = event.organizer?._id?.toString() || event.organizer?.toString();
    if (organizerId !== userId) {
        const err = new Error('Forbidden: Only the organizer can update this event');
        err.statusCode = 403;
        throw err;
    }
    return await Event.findByIdAndUpdate(
      id,
      updateData,
      { returnDocument: 'after' }
    );
  }

  async deleteEvent(id, userId) {
    const event = await Event.findById(id);
    if (!event) {
        const err = new Error('Event not found');
        err.statusCode = 404;
        throw err;
    }
    const organizerId = event.organizer?._id?.toString() || event.organizer?.toString();
    if (organizerId !== userId) {
        const err = new Error('Forbidden: Only the organizer can delete this event');
        err.statusCode = 403;
        throw err;
    }
    return await Event.findByIdAndDelete(id);
  }

  // Trending: top events by score
  async getTrendingEvents(limit = 5) {
    const pipeline = [
      {
        $lookup: {
          from: "registrations",
          localField: "_id",
          foreignField: "eventId",
          as: "registrations"
        }
      },
      {
        $addFields: {
          participantCount: { $size: "$registrations" }
        }
      },
      { $project: { registrations: 0 } },
      { $sort: { score: -1 } },
      { $limit: limit }
    ];

    return await Event.aggregate(pipeline);
  }

  // Recommendation: based on user's past registered event types
  async getRecommendedEvents(userId, limit = 5) {
    // Find user's past registrations
    const userRegistrations = await Registration.find({ userId }).populate('eventId');
    
    // Extract preferred event types
    const preferredTypes = [...new Set(
      userRegistrations
        .filter(r => r.eventId && r.eventId.type)
        .map(r => r.eventId.type)
    )];

    // Get IDs of already-registered events
    const registeredEventIds = userRegistrations
      .filter(r => r.eventId)
      .map(r => r.eventId._id);

    // If user has no preferences, return upcoming events
    let matchQuery;
    if (preferredTypes.length === 0) {
      matchQuery = {
        status: { $ne: 'Completed' },
        _id: { $nin: registeredEventIds }
      };
    } else {
      matchQuery = {
        type: { $in: preferredTypes },
        _id: { $nin: registeredEventIds },
        status: { $ne: 'Completed' }
      };
    }

    const pipeline = [
      { $match: matchQuery },
      {
        $lookup: {
          from: "registrations",
          localField: "_id",
          foreignField: "eventId",
          as: "registrations"
        }
      },
      {
        $addFields: {
          participantCount: { $size: "$registrations" }
        }
      },
      { $project: { registrations: 0 } },
      { $sort: { date: 1 } },
      { $limit: limit }
    ];

    return await Event.aggregate(pipeline);
  }

  // Score calculation: (2 * registrations) + views - (hoursSincePosted * 0.3)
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
      console.error("Error updating event score:", err);
    }
  }

  // ============ Event Details & Notices Methods ============

  /**
   * Update only the event description (PATCH-style partial update).
   * Returns the updated event document.
   */
  async updateDescription(eventId, description) {
    const event = await Event.findByIdAndUpdate(
      eventId,
      { $set: { description } },
      { returnDocument: 'after' }
    );
    return event;
  }

  /**
   * Add a new notice string to the event's notices array.
   * Uses $push for atomic append.
   */
  async addNotice(eventId, notice) {
    const event = await Event.findByIdAndUpdate(
      eventId,
      { $push: { notices: notice } },
      { returnDocument: 'after' }
    );
    return event;
  }

  /**
   * Remove a notice by its array index.
   * MongoDB doesn't support $pull by index, so we fetch, splice, then save.
   */
  async removeNotice(eventId, noticeIndex) {
    const event = await Event.findById(eventId);
    if (!event) return null;

    if (noticeIndex < 0 || noticeIndex >= event.notices.length) {
      const err = new Error('Notice index out of range');
      err.statusCode = 400;
      throw err;
    }

    event.notices.splice(noticeIndex, 1);
    await event.save();
    return event;
  }
}

module.exports = new EventService();
