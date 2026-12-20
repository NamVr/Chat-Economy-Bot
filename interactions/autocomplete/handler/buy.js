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
const { getPityShopDB } = require('../../../functions/database/pityShop');

/**
 * @type {import("../../../typings").AutocompleteInteraction}
 */
module.exports = {
	name: 'buy',

	async execute(interaction) {
		const subcommand = interaction.options.getSubcommand(false);
		const focusedValue = interaction.options.getFocused().toLowerCase();

		if (subcommand === 'pity') {
			const pityShopDB = getPityShopDB();
			const filtered = pityShopDB
				.filter((item) =>
					item.name.toLowerCase().includes(focusedValue),
				)
				.slice(0, 25);

			await interaction.respond(
				filtered.map((item) => ({
					name: `${item.name} (${item.price} pity points)`.slice(
						0,
						100,
					),
					value: item.name.slice(0, 100),
				})),
			);

			return;
		}

		const shopDB = manager.getShopDB();

		// Extract choices automatically from the database file.

		const choices = shopDB.map((m) => m.name);

		// Filter choices according to user input.

		const filtered = choices
			.filter((choice) =>
				// @ts-ignore
				choice.toLowerCase().includes(focusedValue),
			)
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
