/**
 * @file Random Number Generator
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.0.0
 */

/**
 * Generates an inclusive random integer between a given range (Default 0-100).
 * @param {number} [min=0]
 * @param {number} [max=100]
 * @returns {Number} The random number.
 */
function randomNumber(min = 0, max = 100) {
	const low = Math.ceil(Math.min(min, max));
	const high = Math.floor(Math.max(min, max));
	const difference = high - low + 1;

	return Math.floor(Math.random() * difference) + low;
}

module.exports = randomNumber;
