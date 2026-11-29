/**
 * @file Server shop command.
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.0.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

// Deconstructed the constants we need in this file.

const { EmbedBuilder } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const manager = require('../../../functions/database');
const { getPityShopDB } = require('../../../functions/database/pityShop');
const { getEventsDB } = require('../../../functions/database/events');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('shop')
		.setDescription('Displays the server shop!')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('economy')
				.setDescription('Displays the server economy shop!'),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('pity')
				.setDescription('Displays the Pity Shop!'),
		),
	cooldown: 5,

	async execute(interaction) {
		const subcommand = interaction.options.getSubcommand();

		if (subcommand === 'pity') {
			const pityShopDB = getPityShopDB();
			const eventsDB = getEventsDB();
			const userPity =
				eventsDB.users[interaction.user.id]?.pity_points || 0;

			const description =
				pityShopDB.length > 0
					? pityShopDB
							.map(
								(item) =>
									`${item.name}: ${item.price} pity points`,
							)
							.join('\n\n')
					: 'The Pity Shop is currently empty.';

			const embed = new EmbedBuilder()
				.setTitle(`${interaction.guild.name}'s Pity Shop!`)
				.setColor('Gold')
				.setDescription(description)
				.setFooter({
					text: `Your Pity Points: ${userPity} • Use /buy pity to purchase an item`,
				})
				.setTimestamp();

			await interaction.reply({
				embeds: [embed],
			});

			return;
		}

		const shopDB = manager.getShopDB();

		// Get currency name & emoji.

		const config_currency = manager.getConfigFile().settings.currency;
		const { name, emoji } = config_currency;

		// Make a stylish embed result!

		const embed = new EmbedBuilder()
			.setTitle(`${interaction.guild.name}'s Shop!`)
			.setColor('Random')
			.setDescription(
				`${shopDB
					.map(
						(item) =>
							`${item.name}: ${item.price} ${emoji} ${name}`,
					)
					.join('\n\n')}`,
			)
			.setTimestamp();

		await interaction.reply({
			embeds: [embed],
		});

		return;
	},
};
