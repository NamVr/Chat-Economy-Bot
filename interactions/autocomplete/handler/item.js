/**
 * @file Item Suggestion Auto-Complete
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.0.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

const manager = require('../../../functions/database');

/**
 * @type {import("../../../typings").AutocompleteInteraction}
 */
module.exports = {
	name: 'item',

	async execute(interaction) {
		const shopDB = manager.getShopDB();

		// Preparation for the autocomplete request.

		const focusedValue = interaction.options.getFocused().toLowerCase();

		// Extract choices automatically from the database file.

		const choices = shopDB.map((m) => m.name);

		// Filter choices according to user input (Discord allows max 25 choices, max 100 chars each).

		const filtered = choices
			.filter((choice) => choice.toLowerCase().includes(focusedValue))
			.slice(0, 25);

		// Respond the request here.
		await interaction.respond(
			filtered.map((choice) => ({
				name: choice.slice(0, 100),
				value: choice.slice(0, 100),
			})),
		);

		return;
	},
};
