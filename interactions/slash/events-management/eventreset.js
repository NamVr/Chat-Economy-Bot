/**
 * @file Event participants role reset command.
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const { SlashCommandBuilder } = require('discord.js');
const manager = require('../../../functions/database');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	data: new SlashCommandBuilder()
		.setName('event_reset')
		.setDescription('Reset the event participants role')
		.addRoleOption((option) =>
			option
				.setName('role')
				.setDescription('The role to reset')
				.setRequired(true),
		),
	ownerOnly: true,
	cooldown: 0,

	async execute(interaction) {
		const config = manager.getConfigFile();
		if (config.internal.owner_id !== interaction.user.id) {
			return await interaction.reply({
				content: '-# Access Denied',
				ephemeral: true,
			});
		}

		if (!interaction.guild) {
			return await interaction.reply({
				content: '-# This command can only be used inside a server.',
				ephemeral: true,
			});
		}

		/** @type {import('discord.js').Role} */
		const role = interaction.options.getRole('role', true);

		if (
			role.id === interaction.guild.id ||
			role.managed ||
			!role.editable
		) {
			return await interaction.reply({
				content:
					'-# Cannot reset that role (it is `@everyone`, managed by an integration, or higher than the bot\'s role).',
				ephemeral: true,
			});
		}

		await interaction.deferReply();

		// Successful role removal counter
		let removed = 0;
		let failed = 0;

		for (const member of role.members.values()) {
			try {
				await member.roles.remove(role);
				removed++;
			} catch {
				failed++;
			}
		}

		const suffix = failed > 0 ? ` (${failed} failed)` : '';
		await interaction.editReply({
			content: `-# Removed <@&${role.id}> from **${removed}** members${suffix}`,
		});
	},
};
