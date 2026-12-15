// All values can be overridden with environment variables (see .env.example).
const num = (v, d) => (v !== undefined && v !== '' && !isNaN(+v) ? +v : d);

module.exports = {
  port: num(process.env.PORT, 4000),
  dbFile: process.env.DB_FILE || __dirname + '/data/jeevaniti.db',
  // Slot booking (brief: exact timings still to be confirmed)
  blockStarts: (process.env.BLOCK_STARTS || '8,12,16,20').split(',').map(Number), // 24h start of each time block
  blockHours: num(process.env.BLOCK_HOURS, 4),
  slotMinutes: num(process.env.SLOT_MINUTES, 15),
  daysAhead: num(process.env.DAYS_AHEAD, 7),
  // How long a "someone is viewing" (yellow) hold lasts without a heartbeat
  holdSeconds: num(process.env.HOLD_SECONDS, 120),
  timezone: process.env.TZ_NAME || 'Asia/Kolkata',
  verifiedLabel: process.env.VERIFIED_LABEL || 'Verified by Jeevan Niti',
};
