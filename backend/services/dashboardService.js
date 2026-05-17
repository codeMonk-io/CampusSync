const mongoose = require('mongoose');
const Registration = require('../models/Registration');
const Comment = require('../models/Comment');
const Event = require('../models/Event');

class DashboardService {
  /**
   * Get advanced stats for an event for the organizer dashboard.
   * @param {string} eventId - The ID of the event.
   * @returns {Promise<object>} - Object containing detailed stats, users, and comments.
   */
  async getEventStats(eventId) {
    try {
      // 1. Fetch Event with Organizer populated
      const event = await Event.findById(eventId).populate('organizer', 'name email');
      if (!event) throw new Error('Event not found');

      // 2. Fetch all Registrations with User info populated
      // Using .lean() for better performance as we just need raw data
      const registrations = await Registration.find({ eventId })
        .populate('userId', 'name email')
        .lean();

      // 3. Fetch Recent Comments (latest 3)
      const recentComments = await Comment.find({ event: eventId })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('user', 'name')
        .lean();

      // 4. Counts
      const totalRegistrations = registrations.length;
      const totalComments = await Comment.countDocuments({ event: eventId });
      const totalViews = event.viewCount || 0;
      const capacity = event.capacity || 100;
      const likesCount = event.likesCount || 0;

      // 5. Advanced Analytics Aggregation: Registrations Over Time
      // Grouping by date ($dateToString) and counting ($sum: 1)
      const registrationsPerDay = await Registration.aggregate([
        { $match: { eventId: new mongoose.Types.ObjectId(eventId) } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 }
          }
        },
        { $project: { date: "$_id", count: 1, _id: 0 } },
        { $sort: { date: 1 } }
      ]);

      // 6. Recent Activity: Count registrations in last 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentRegistrations = await Registration.countDocuments({
        eventId,
        createdAt: { $gte: sevenDaysAgo }
      });

      // 7. Calculate Metrics
      const availableSlots = Math.max(0, capacity - totalRegistrations);
      const conversionRate = totalViews > 0 
        ? Math.round((totalRegistrations / totalViews) * 100) 
        : 0;
      
      // Compute Engagement Metric: engagementRate = totalComments / totalRegistrations
      const engagementRate = totalRegistrations > 0
        ? parseFloat(((totalComments / totalRegistrations) * 100).toFixed(2))
        : 0;

      // 8. Determine Event Status (Frontend can also do this, but server is better for consistency)
      const now = new Date();
      const eventDate = new Date(event.date);
      let eventStatus = 'Upcoming';
      
      // Basic logic for ongoing vs upcoming vs completed
      const isSameDay = now.toDateString() === eventDate.toDateString();
      if (now > eventDate && !isSameDay) {
        eventStatus = 'Completed';
      } else if (isSameDay) {
        eventStatus = 'Ongoing';
      } else {
        eventStatus = 'Upcoming';
      }

      // 9. Format Registered Users for display
      const registeredUsers = registrations
        .filter(reg => reg.userId)
        .map(reg => ({
          name: reg.userId.name,
          email: reg.userId.email,
          registeredAt: reg.createdAt
        }));

      return {
        // Basic Stats
        totalRegistrations,
        totalComments,
        totalViews,
        likesCount,
        capacity,
        availableSlots,
        conversionRate,
        
        // Advanced Analytics
        registrationsPerDay,
        recentRegistrations,
        engagementRate,
        
        // Status & Metadata
        eventStatus,
        eventInfo: {
          title: event.title,
          date: event.date,
          venue: event.venue,
          organizer: event.organizer ? event.organizer.name : 'Unknown'
        },

        // Detailed Lists
        registeredUsers,
        recentComments: recentComments.map(c => ({
          userName: c.user ? c.user.name : 'Anonymous',
          text: c.text,
          createdAt: c.createdAt
        }))
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get registration data for CSV export.
   * @param {string} eventId 
   */
  async getRegistrationDataForExport(eventId) {
    const registrations = await Registration.find({ eventId })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    
    return registrations.map(reg => ({
      name: reg.userId?.name || 'Unknown',
      email: reg.userId?.email || 'N/A',
      registrationDate: reg.createdAt ? new Date(reg.createdAt).toLocaleString() : 'N/A'
    }));
  }
}

module.exports = new DashboardService();
