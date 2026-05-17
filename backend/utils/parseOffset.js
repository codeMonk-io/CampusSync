/**
 * parseOffset.js
 * 
 * Utility to convert human-readable time offset strings into milliseconds.
 * Supports formats like '1d', '3h', '30m', or plain numbers (treated as hours).
 * 
 * Pattern: Pure utility function — no side effects, easily testable.
 */

/**
 * Parses a reminder offset string into milliseconds.
 * 
 * @param {string|number} offset - Offset value. Examples: '1d', '3h', '30m', 24
 * @returns {number} Offset in milliseconds
 * @throws {Error} If the offset format is invalid
 * 
 * @example
 *   parseOffset('1d')  // => 86400000  (1 day)
 *   parseOffset('3h')  // => 10800000  (3 hours)
 *   parseOffset('30m') // => 1800000   (30 minutes)
 *   parseOffset(24)    // => 86400000  (24 hours — backward compat)
 */
function parseOffset(offset) {
  // If it's already a number, treat as hours (backward compatibility)
  if (typeof offset === 'number') {
    return offset * 60 * 60 * 1000; // hours → ms
  }

  if (typeof offset !== 'string' || offset.trim() === '') {
    throw new Error(`Invalid reminder offset: "${offset}"`);
  }

  const cleaned = offset.trim().toLowerCase();

  // Match a number followed by an optional unit character
  const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*(d|h|m)?$/);

  if (!match) {
    throw new Error(
      `Invalid reminder offset format: "${offset}". Use formats like '1d', '3h', '30m', or a plain number (hours).`
    );
  }

  const value = parseFloat(match[1]);
  const unit = match[2] || 'h'; // Default to hours if no unit given

  const multipliers = {
    d: 24 * 60 * 60 * 1000,  // days → ms
    h: 60 * 60 * 1000,       // hours → ms
    m: 60 * 1000              // minutes → ms
  };

  return value * multipliers[unit];
}

module.exports = parseOffset;
