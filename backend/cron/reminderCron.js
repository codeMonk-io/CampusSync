/**
 * reminderCron.js
 * 
 * Configures and starts the cron job that periodically checks for
 * due email reminders and dispatches them.
 * 
 * Pattern: Encapsulated cron initialization — this module exposes a
 * single `start()` function called from the main server entry point
 * after MongoDB is connected. This ensures the database is ready
 * before any queries run.
 * 
 * Schedule: Runs every minute ('* * * * *') to ensure reminders
 * are sent as close to their target time as possible.
 * 
 * Resilience: The cron callback is wrapped in try/catch so that
 * an unhandled exception in one tick never kills the scheduler.
 */

const cron = require('node-cron');
const reminderService = require('../services/reminderService');

/**
 * Starts the reminder cron job.
 * Should be called once after database connection is established.
 */
function start() {
  // Validate cron expression before scheduling
  const cronExpression = '* * * * *'; // Every minute

  if (!cron.validate(cronExpression)) {
    console.error('[ReminderCron] Invalid cron expression:', cronExpression);
    return;
  }

  const task = cron.schedule(cronExpression, async () => {
    try {
      await reminderService.checkAndSendReminders();
    } catch (error) {
      // Defensive catch — reminderService already handles its own errors,
      // but this ensures the cron scheduler itself never crashes.
      console.error('[ReminderCron] Unexpected error in cron tick:', error.message);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Kolkata' // Match the server's expected timezone
  });

  console.log('[ReminderCron] ⏰ Reminder cron job started (runs every minute).');

  return task;
}

module.exports = { start };
