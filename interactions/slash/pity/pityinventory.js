/**
 * @file Pity Shop inventory check command.
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { getEventsDB } = require('../../../functions/database/events');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	data: new SlashCommandBuilder()
		.setName('pity_inventory')
		.setDescription('Shows current Pity Shop inventory and pity points.')
		.addUserOption((option) =>
			option
				.setName('user')
				.setDescription(
					'To check Pity Shop inventory of a specific user.',
				),
		),
	cooldown: 5,

	async execute(interaction) {
		const user = interaction.options.getUser('user') || interaction.user;
		const eventsDB = getEventsDB();
		const userStats = Object.prototype.hasOwnProperty.call(
			eventsDB.users,
			user.id,
		)
			? eventsDB.users[user.id]
			: undefined;

		const pityPoints = userStats?.pity_points || 0;
		const items = userStats?.items || {};
		const itemEntries = Object.entries(items).filter(
			([, qty]) => Number(qty) > 0,
		);

		const embed = new EmbedBuilder()
			.setTitle(`${user.username}'s Pity Shop Inventory`)
			.setDescription(`Pity Points: **${pityPoints}**`)
			.setColor('Gold')
			.setTimestamp();

		if (itemEntries.length === 0) {
			embed.addFields({
				name: 'Items',
				value: 'No Pity Shop items purchased yet.',
			});
		} else {
			for (const [name, qty] of itemEntries.slice(0, 25)) {
				embed.addFields({
					name: `${name}`,
					value: `Amount: **${qty}**`,
					inline: true,
				});
			}
		}

		await interaction.reply({
			embeds: [embed],
		});
	},
};
