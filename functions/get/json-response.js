/**
 * @file JSON Response Helper
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.0.0
 */

/**
 * Fetch JSON Response using API Link.
 * @param {string} link The API Link.
 * @param {number} [timeoutMs=10000] Request timeout in milliseconds.
 */
async function JSONResponse(link, timeoutMs = 10000) {
	const parsed = new URL(link);
	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
	}

	const response = await fetch(parsed.toString(), {
		signal: AbortSignal.timeout(timeoutMs),
	});

	if (!response.ok) {
		throw new Error(
			`HTTP ${response.status} ${response.statusText} from ${parsed.hostname}`,
		);
	}

	/**
	 * @type {any} Response Data.
	 */
	const data = await response.json();

	return data;
}

/**
 * @description Fetch JSON Response using API Link.
 */
module.exports = JSONResponse;
