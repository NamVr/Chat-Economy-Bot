/**
 * @file Pity Shop Item Manager Auto-Complete Handler
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const { getPityShopDB } = require('../../../functions/database/pityShop');

/**
 * @type {import("../../../typings").AutocompleteInteraction}
 */
module.exports = {
	name: 'pity_item',

	async execute(interaction) {
		const shopDB = getPityShopDB();
		const focusedValue = interaction.options.getFocused().toLowerCase();

		const filtered = shopDB
			.filter((item) => item.name.toLowerCase().includes(focusedValue))
			.slice(0, 25);

		await interaction.respond(
			filtered.map((item) => ({
				name: `${item.name} (${item.price} pity points)`.slice(0, 100),
				value: item.name.slice(0, 100),
			})),
		);
	},
};
