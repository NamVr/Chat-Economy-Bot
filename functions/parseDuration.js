/**
 * Maximum safe duration for Discord collectors & Node.js 32-bit timers (7 days).
 */
const MAX_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Parses a duration string like "2h 1m 30s" into milliseconds.
 * Returns 0 for invalid strings or durations exceeding MAX_DURATION_MS.
 * @param {string} durationStr
 * @returns {number}
 */
function parseDuration(durationStr) {
	if (typeof durationStr !== 'string') return 0;

	const trimmed = durationStr.trim();
	if (!trimmed) return 0;

	// Ensure the entire string consists solely of valid "<number><unit>" segments.
	if (!/^(\d+\s*[dhms])(\s+\d+\s*[dhms])*$/i.test(trimmed)) {
		return 0;
	}

	const regex = /(\d+)\s*(d|h|m|s)/gi;
	let totalMs = 0;
	let match;

	while ((match = regex.exec(trimmed)) !== null) {
		const value = parseInt(match[1], 10);
		if (!Number.isSafeInteger(value) || value < 0) return 0;

		const unit = match[2].toLowerCase();

		if (unit === 'd') totalMs += value * 24 * 60 * 60 * 1000;
		else if (unit === 'h') totalMs += value * 60 * 60 * 1000;
		else if (unit === 'm') totalMs += value * 60 * 1000;
		else if (unit === 's') totalMs += value * 1000;

		if (!Number.isSafeInteger(totalMs) || totalMs > MAX_DURATION_MS) {
			return 0;
		}
	}

	return totalMs;
}

parseDuration.MAX_DURATION_MS = MAX_DURATION_MS;

module.exports = parseDuration;
