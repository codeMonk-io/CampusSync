/**
 * emailService.js
 * 
 * Centralized email utility built on Nodemailer.
 * Handles SMTP transport configuration and provides reusable email-sending methods.
 * 
 * Pattern: Service class with lazy-initialized transporter.
 * All SMTP credentials are pulled from environment variables so
 * no secrets are ever hard-coded.
 * 
 * Required env variables:
 *   SMTP_HOST       - e.g. smtp.gmail.com
 *   SMTP_PORT       - e.g. 587
 *   SMTP_SECURE     - 'true' for port 465, 'false' for STARTTLS on 587
 *   SMTP_USER       - SMTP username / email address
 *   SMTP_PASS       - SMTP password or app-specific password
 *   SMTP_FROM_NAME  - Display name for outgoing emails (optional)
 *   SMTP_FROM_EMAIL - Sender email address (optional, defaults to SMTP_USER)
 *   CLIENT_URL      - Frontend base URL for event links
 */

const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.isReady = false;
  }

  /**
   * Lazily initializes the Nodemailer transporter.
   * Called on first use to avoid crashing at import time if env vars are missing.
   */
  _initTransporter() {
    if (this.transporter) return;

    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT, 10) || 587;
    const secure = process.env.SMTP_SECURE === 'true'; // TLS on port 465
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      console.warn(
        '[EmailService] Missing SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASS). ' +
        'Email sending will be disabled.'
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      // Connection pool for better performance under load
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      // Timeouts to prevent hanging connections
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });

    // Verify connection (non-blocking, just logs result)
    this.transporter.verify()
      .then(() => {
        this.isReady = true;
        console.log('[EmailService] SMTP connection verified successfully.');
      })
      .catch((err) => {
        console.error('[EmailService] SMTP connection verification failed:', err.message);
      });
  }

  /**
   * Returns the configured "from" address string.
   */
  _getFromAddress() {
    const name = process.env.SMTP_FROM_NAME || 'CampusSync';
    const email = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;
    return `"${name}" <${email}>`;
  }

  /**
   * Sends a reminder email to a registered user about an upcoming event.
   * 
   * @param {Object} user  - User document (must have .name and .email)
   * @param {Object} event - Event document (must have .title, .date, .venue, ._id)
   * @returns {Promise<Object>} Nodemailer send result
   * @throws {Error} If transporter is not configured or send fails
   */
  async sendReminderEmail(user, event) {
    this._initTransporter();

    if (!this.transporter) {
      throw new Error('Email transporter is not configured. Check SMTP env variables.');
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const eventDate = new Date(event.date);
    const formattedDate = eventDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const formattedTime = eventDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const eventLink = `${clientUrl}/events/${event._id}`;

    const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f7; padding: 40px 0;">
        <tr>
          <td align="center">
            <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
              
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%); padding: 32px 40px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">
                    🔔 Event Reminder
                  </h1>
                  <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">
                    CampusSync
                  </p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding: 40px;">
                  <p style="color: #374151; font-size: 16px; margin: 0 0 20px; line-height: 1.6;">
                    Hi <strong>${user.name}</strong>,
                  </p>
                  <p style="color: #374151; font-size: 16px; margin: 0 0 24px; line-height: 1.6;">
                    This is a friendly reminder that you're registered for an upcoming event:
                  </p>

                  <!-- Event Card -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; margin-bottom: 28px;">
                    <tr>
                      <td style="padding: 24px;">
                        <h2 style="color: #1e1b4b; margin: 0 0 16px; font-size: 20px; font-weight: 700;">
                          ${event.title}
                        </h2>
                        <table role="presentation" cellspacing="0" cellpadding="0">
                          <tr>
                            <td style="padding: 6px 0; color: #6b7280; font-size: 14px; width: 28px; vertical-align: top;">📅</td>
                            <td style="padding: 6px 0 6px 8px; color: #374151; font-size: 14px;">
                              <strong>Date:</strong> ${formattedDate}
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #6b7280; font-size: 14px; width: 28px; vertical-align: top;">⏰</td>
                            <td style="padding: 6px 0 6px 8px; color: #374151; font-size: 14px;">
                              <strong>Time:</strong> ${formattedTime}
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #6b7280; font-size: 14px; width: 28px; vertical-align: top;">📍</td>
                            <td style="padding: 6px 0 6px 8px; color: #374151; font-size: 14px;">
                              <strong>Venue:</strong> ${event.venue || 'TBA'}
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>

                  <!-- CTA Button -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                      <td align="center">
                        <a href="${eventLink}" 
                           style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 15px; font-weight: 600; letter-spacing: 0.3px;">
                          View Event Details →
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
                  <p style="color: #9ca3af; font-size: 12px; margin: 0; line-height: 1.5;">
                    You're receiving this because you registered for this event on CampusSync.<br/>
                    If you no longer wish to attend, you can unregister from the event page.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>`;

    const mailOptions = {
      from: this._getFromAddress(),
      to: user.email,
      subject: `🔔 Reminder: "${event.title}" is coming up soon!`,
      html: htmlTemplate,
      // Plain-text fallback for clients that don't support HTML
      text: [
        `Hi ${user.name},`,
        '',
        `Reminder: You're registered for "${event.title}"`,
        `Date: ${formattedDate}`,
        `Time: ${formattedTime}`,
        `Venue: ${event.venue || 'TBA'}`,
        '',
        `View event: ${eventLink}`,
        '',
        '— CampusSync'
      ].join('\n')
    };

    const result = await this.transporter.sendMail(mailOptions);
    console.log(`[EmailService] Reminder sent to ${user.email} for "${event.title}"`);
    return result;
  }
}

module.exports = new EmailService();
