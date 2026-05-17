/**
 * googleAuth.js
 * 
 * Production-grade Google OAuth2 configuration with token persistence.
 */

const { google } = require('googleapis');
const { encrypt } = require('../utils/cryptoUtils');

const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

/**
 * Creates a raw OAuth2 client from environment variables
 */
function getOAuth2Client() {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  return client;
}

/**
 * Generates the authorization URL
 */
function getAuthUrl() {
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: 'offline', // Required to get a refresh_token
    scope: SCOPES,
    prompt: 'consent'
  });
}

/**
 * Creates an authorized client for a specific user.
 * Implements auto-token-refresh logic.
 */
async function getClientForUser(user) {
  const client = getOAuth2Client();
  const { decrypt } = require('../utils/cryptoUtils');

  // Pull tokens from user (need to have been selected via .select('+field'))
  const tokens = {
    access_token: decrypt(user.googleAccessToken),
    refresh_token: decrypt(user.googleRefreshToken)
  };

  client.setCredentials(tokens);

  // Listen for token refresh events and save them to the DB automatically
  client.on('tokens', async (newTokens) => {
    if (newTokens.access_token) {
      user.googleAccessToken = encrypt(newTokens.access_token);
    }
    if (newTokens.refresh_token) {
      user.googleRefreshToken = encrypt(newTokens.refresh_token);
    }
    await user.save();
    console.log('[GoogleAuth] Tokens refreshed and saved for user:', user.email);
  });

  return client;
}

module.exports = {
  getAuthUrl,
  getOAuth2Client,
  getClientForUser
};
