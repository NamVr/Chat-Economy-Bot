/**
 * @file Event participants role assign command.
 * @auther Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const { VoiceChannel, StageChannel, ChannelType } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');
const manager = require('../../../functions/database');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	data: new SlashCommandBuilder()
		.setName('event_assign')
		.setDescription(
			'Assign people on certain voice channel or stage channel the event participants role',
		)
		.addChannelOption((option) =>
			option
				.setName('channel')
				.setDescription(
					'Stage or voice channel whose participants are to be assigned',
				)
				.addChannelTypes(
					ChannelType.GuildVoice,
					ChannelType.GuildStageVoice,
				)
				.setRequired(true),
		)
		.addRoleOption((option) =>
			option
				.setName('role')
				.setDescription('The role to assign')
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

		/** @type {import('discord.js').Channel} */
		const channel = interaction.options.getChannel('channel', true);
		if (
			!(channel instanceof VoiceChannel) &&
			!(channel instanceof StageChannel)
		) {
			return await interaction.reply({
				content:
					'-# Invalid channel, only stage & voice channels are accepted',
				ephemeral: true,
			});
		}

		// Fetch the role
		/** @type {import('discord.js').Role} */
		const role = interaction.options.getRole('role', true);

		if (
			role.id === interaction.guild.id ||
			role.managed ||
			!role.editable
		) {
			return await interaction.reply({
				content:
					'-# Cannot assign that role (it is `@everyone`, managed by an integration, or higher than the bot\'s role).',
				ephemeral: true,
			});
		}

		await interaction.deferReply();

		// Re-declare the channel variable for type safety
		/** @type {import('discord.js').VoiceChannel | import('discord.js').StageChannel} */
		const c = channel;

		// Successful role addition operation counter
		let succeeded = 0;
		let failed = 0;

		for (const member of c.members.values()) {
			if (member.user.bot) continue;
			try {
				await member.roles.add(role);
				succeeded++;
			} catch {
				failed++;
			}
		}

		const suffix = failed > 0 ? ` (${failed} failed)` : '';
		await interaction.editReply({
			content: `-# Added <@&${role.id}> to **${succeeded}** members${suffix}`,
		});
	},
};
