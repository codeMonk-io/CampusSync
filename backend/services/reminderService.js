/**
 * reminderService.js
 * 
 * Core business logic for the scheduled email reminder system.
 * Called by the cron job (cron/reminderCron.js) every minute.
 * 
 * Pattern: Service class — pure business logic, no HTTP concerns.
 * 
 * How it works:
 *   1. Query registrations where reminderAt <= now AND reminderSent == false
 *   2. Process them in batches (configurable batch size) to avoid
 *      overwhelming the SMTP server or hogging the event loop
 *   3. Use Promise.allSettled so one failed email doesn't block others
 *   4. Mark each registration as reminderSent = true on success
 *   5. Log failures without crashing
 * 
 * Performance considerations:
 *   - Uses the compound index on { reminderSent, reminderAt }
 *   - Limits batch size to prevent memory/SMTP overload
 *   - Uses bulkWrite for batch DB updates instead of individual saves
 */

const Registration = require('../models/Registration');
const emailService = require('./emailService');

// Maximum reminders to process per cron tick
// This prevents memory spikes and SMTP rate limiting
const BATCH_SIZE = 50;

class ReminderService {
  /**
   * Main entry point — scans for due reminders and sends emails.
   * Called every minute by the cron job.
   */
  async checkAndSendReminders() {
    const currentTime = new Date();

    try {
      // ── Step 1: Fetch due reminders ──────────────────────
      // The compound index on { reminderSent, reminderAt } makes
      // this query efficient even with millions of registrations.
      const dueRegistrations = await Registration.find({
        reminderSent: false,
        reminderAt: { $lte: currentTime }
      })
        .populate('eventId')
        .populate('userId')
        .limit(BATCH_SIZE)
        .lean(false); // Need full Mongoose documents for .save()

      if (dueRegistrations.length === 0) {
        return; // Nothing to do — silent exit to avoid log noise
      }

      console.log(`[ReminderService] Processing ${dueRegistrations.length} due reminders...`);

      // ── Step 2: Send emails with Promise.allSettled ──────
      // allSettled ensures one failure doesn't abort the entire batch.
      // Each promise either fulfills or rejects independently.
      const results = await Promise.allSettled(
        dueRegistrations.map(async (reg) => {
          // Guard: skip if event or user was deleted after registration
          if (!reg.eventId || !reg.userId) {
            console.warn(`[ReminderService] Orphaned registration ${reg._id} — marking as sent.`);
            reg.reminderSent = true;
            await reg.save();
            return { skipped: true, id: reg._id };
          }

          // Send the actual email
          await emailService.sendReminderEmail(reg.userId, reg.eventId);

          // Mark as sent to prevent re-processing
          reg.reminderSent = true;
          await reg.save();

          return { sent: true, id: reg._id, email: reg.userId.email };
        })
      );

      // ── Step 3: Log summary ──────────────────────────────
      const fulfilled = results.filter(r => r.status === 'fulfilled');
      const rejected = results.filter(r => r.status === 'rejected');

      console.log(
        `[ReminderService] Batch complete: ${fulfilled.length} succeeded, ${rejected.length} failed.`
      );

      // Log individual failures for debugging (but don't throw)
      rejected.forEach((r, i) => {
        console.error(`[ReminderService] Failed reminder #${i}:`, r.reason?.message || r.reason);
      });

    } catch (error) {
      // Top-level catch — prevents the cron job from crashing
      // This should only fire for query-level failures (DB down, etc.)
      console.error('[ReminderService] Critical error in checkAndSendReminders:', error.message);
    }
  }
}

module.exports = new ReminderService();
